const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
require('dotenv').config();
const pool = require('./db');

const app = express();
const configuredOrigins = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);
const allowedOrigins = new Set([
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'https://civime.com',
  'https://www.civime.com',
  ...configuredOrigins,
]);
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.has(origin)) return callback(null, true);
    return callback(new Error('Origin is not allowed'));
  },
}));
app.use(express.json({ limit: '2mb' }));

function rateLimit(maxRequests, windowMs) {
  const windows = new Map();
  return (req, res, next) => {
    const now = Date.now();
    const key = req.ip || req.socket.remoteAddress || 'unknown';
    const window = windows.get(key);
    if (!window || now - window.startedAt >= windowMs) {
      windows.set(key, { startedAt: now, count: 1 });
      return next();
    }
    window.count += 1;
    if (window.count > maxRequests) {
      res.set('Retry-After', String(Math.ceil((windowMs - (now - window.startedAt)) / 1000)));
      return res.status(429).json({ error: 'Too many requests. Please try again shortly.' });
    }
    next();
  };
}

app.use('/api/auth/login', rateLimit(10, 15 * 60 * 1000));
app.use('/api/auth/register', rateLimit(8, 60 * 60 * 1000));
app.use('/api/contact', rateLimit(15, 60 * 60 * 1000));

function sendServerError(res, error, operation) {
  console.error(`${operation} failed:`, error);
  if (!res.headersSent) res.status(500).json({ error: 'Something went wrong. Please try again.' });
}

function validDateOnly(value) {
  if (value === undefined || value === null || value === '') return true;
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function invalidOptionalText(value, maxLength) {
  return value !== undefined && value !== null && (typeof value !== 'string' || value.length > maxLength);
}

function invalidProfilePhoto(value) {
  if (value === undefined || value === null || value === '') return false;
  return typeof value !== 'string' || value.length > 1_400_000 ||
    !/^data:image\/(?:jpeg|jpg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(value);
}

const completeEngineerProfileSql = `
  NULLIF(BTRIM(u.full_name), '') IS NOT NULL AND
  NULLIF(BTRIM(u.email), '') IS NOT NULL AND
  NULLIF(BTRIM(u.phone), '') IS NOT NULL AND
  NULLIF(BTRIM(u.location), '') IS NOT NULL AND
  NULLIF(BTRIM(u.specialization), '') IS NOT NULL AND
  NULLIF(BTRIM(u.qualifications), '') IS NOT NULL`;

async function getPublicEngineers() {
  const result = await pool.query(
    `SELECT u.id::text AS id, u.full_name AS name, COALESCE(NULLIF(u.profile_photo, ''), e.image) AS image,
            u.specialization AS role, u.location, u.qualifications AS detail,
            COALESCE(e.skills, ARRAY[u.specialization]) AS skills
     FROM provider_profiles pp
     JOIN users u ON u.id = pp.user_id
     LEFT JOIN engineers e ON e.id = u.id::text
     WHERE u.role = 'provider' AND pp.is_verified IS TRUE
       AND ${completeEngineerProfileSql}
     ORDER BY u.created_at DESC`
  );
  return result.rows.map((row) => ({
    id: row.id,
    name: row.name,
    image: row.image || undefined,
    role: row.role,
    location: row.location,
    detail: row.detail,
    skills: row.skills || [],
    portfolio: '',
    verified: true,
  }));
}

function isCompleteEngineerProfile(user) {
  return ['full_name', 'email', 'phone', 'location', 'specialization', 'qualifications']
    .every((key) => typeof user[key] === 'string' && user[key].trim().length > 0);
}

async function getPublicProjects() {
  const result = await pool.query(
    `SELECT cp.id, cp.title, cp.image, cp.type, cp.location, cp.brief,
            cp.created_at, cp.completed_at, u.full_name AS engineer_name
     FROM customer_projects cp
     JOIN users u ON u.id::text = cp.engineer_id
     WHERE cp.status = 'complete'
       AND cp.accepted_at IS NOT NULL
       AND cp.completed_at IS NOT NULL
       AND cp.engineer_id IS NOT NULL
     ORDER BY cp.completed_at DESC`
  );
  return result.rows.map((row, index) => ({
    id: row.id,
    title: row.title,
    image: row.image || '',
    gallery: row.image || '',
    category: row.type || 'Completed project',
    location: row.location || 'Location not provided',
    type: 'Completed project',
    meta: row.engineer_name ? `Completed with ${row.engineer_name}` : 'Completed CIVIME project',
    detail: row.brief || 'A completed project shared by its customer and engineer.',
    requirements: [],
    budget: 4,
    order: index,
  }));
}

// In production, set a stable, randomly generated AUTH_SECRET in the environment.
// The generated fallback keeps local development usable and invalidates sessions on restart.
if (process.env.NODE_ENV === 'production' &&
    (!process.env.AUTH_SECRET || Buffer.byteLength(process.env.AUTH_SECRET, 'utf8') < 32 ||
     process.env.AUTH_SECRET.includes('replace-with'))) {
  throw new Error('Set AUTH_SECRET to a unique random value of at least 32 bytes in production.');
}
const authSecret = process.env.AUTH_SECRET || crypto.randomBytes(32).toString('hex');

function createAuthToken(user) {
  const payload = Buffer.from(JSON.stringify({
    sub: user.id,
    role: user.role,
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
  })).toString('base64url');
  const signature = crypto.createHmac('sha256', authSecret).update(payload).digest('base64url');
  return `${payload}.${signature}`;
}

function authenticate(req, res, next) {
  const token = req.get('authorization')?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return res.status(401).json({ error: 'Authentication required' });

  try {
    const [payload, signature, extra] = token.split('.');
    if (!payload || !signature || extra) throw new Error('Invalid token');
    const expected = crypto.createHmac('sha256', authSecret).update(payload).digest();
    const received = Buffer.from(signature, 'base64url');
    if (expected.length !== received.length || !crypto.timingSafeEqual(expected, received)) {
      throw new Error('Invalid token');
    }
    const claims = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!claims.sub || !claims.role || !Number.isFinite(claims.exp) || claims.exp <= Date.now()) {
      throw new Error('Expired token');
    }
    req.user = { id: claims.sub, role: claims.role };
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired session' });
  }
}

function requireRoles(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'You do not have permission to do that' });
    }
    next();
  };
}

function requireOwnUser(req, res, next) {
  if (req.params.userId !== req.user.id) {
    return res.status(403).json({ error: 'You can only access your own account' });
  }
  next();
}

// Health check
app.get('/', (req, res) => {
  res.send('CIVIME backend is running ✅');
});

// The public catalog contains approved engineer profiles and completed accepted projects only.
app.get('/api/catalog', async (req, res) => {
  try {
    const [projects, engineers] = await Promise.all([getPublicProjects(), getPublicEngineers()]);

    res.json({
      categories: [
        'Residential',
        'Commercial',
        'Interior',
        'Renovation',
        'Infrastructure',
      ],
      specialties: [
        'Civil Engineer',
        'Structural Engineer',
        'Architect',
        'Interior Designer',
        'Site Supervisor',
        'Surveyor',
      ],
      budgets: [
        'Under ₹25 lakh',
        '₹25–75 lakh',
        '₹75 lakh–₹2 crore',
        'Over ₹2 crore',
        'Not specified',
      ],
      cities: ['Pune', 'Mumbai', 'Nashik', 'Nagpur'],
      projects,
      engineers,
    });
  } catch (err) {
    sendServerError(res, err, 'Catalog request');
  }
});

// Separate endpoints (optional for frontend)
app.get('/api/projects', async (req, res) => {
  try {
    res.json(await getPublicProjects());
  } catch (err) {
    sendServerError(res, err, 'Project list request');
  }
});

app.get('/api/engineers', async (req, res) => {
  try {
    res.json(await getPublicEngineers());
  } catch (err) {
    sendServerError(res, err, 'Engineer list request');
  }
});

app.get('/api/categories', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, name, slug FROM categories ORDER BY name'
    );
    res.json(result.rows);
  } catch (err) {
    sendServerError(res, err, 'Category list request');
  }
});

// 2. Contact form -> contact_messages
app.post('/api/contact', async (req, res) => {
  const { name, email, message } = req.body || {};
  const cleanName = typeof name === 'string' ? name.trim() : '';
  const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  const cleanMessage = typeof message === 'string' ? message.trim() : '';
  if (!cleanName || !cleanEmail || !cleanMessage) {
    return res.status(400).json({ error: 'Name, email and message are required.' });
  }
  if (cleanName.length > 120 || cleanEmail.length > 254 || cleanMessage.length > 5000 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return res.status(400).json({ error: 'Please check the contact details and message length.' });
  }
  try {
    const result = await pool.query(
      'INSERT INTO contact_messages (name, email, message) VALUES ($1,$2,$3) RETURNING *',
      [cleanName, cleanEmail, cleanMessage]
    );
    res.status(201).json({ id: result.rows[0].id, message: 'Your message was saved.' });
  } catch (err) {
    sendServerError(res, err, 'Contact form submission');
  }
});

// 3. Register form -> users
app.post('/api/auth/register', async (req, res) => {
  const { full_name, email, phone, password, role, location, specialization, qualifications } = req.body || {};
  const normalizedName = typeof full_name === 'string' ? full_name.trim() : '';
  const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  const accountRole = role === 'provider' ? 'provider' : role === 'customer' || !role ? 'customer' : null;
  if (!normalizedName || normalizedName.length > 120 || !normalizedEmail || normalizedEmail.length > 254 ||
      typeof password !== 'string' || password.length < 8 || Buffer.byteLength(password, 'utf8') > 72) {
    return res.status(400).json({ error: 'Enter a name and valid email, and use a password between 8 and 72 UTF-8 bytes.' });
  }
  if (!accountRole) {
    return res.status(400).json({ error: 'Only customer and provider accounts can register' });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    return res.status(400).json({ error: 'Enter a valid email address' });
  }
  if (invalidOptionalText(phone, 40) || invalidOptionalText(location, 160) ||
      invalidOptionalText(specialization, 100) || invalidOptionalText(qualifications, 10000)) {
    return res.status(400).json({ error: 'One or more profile fields are too long or invalid.' });
  }
  let client;
  try {
    const hash = await bcrypt.hash(password, 10);
    client = await pool.connect();
    await client.query('BEGIN');
    const result = await client.query(
      `INSERT INTO users (full_name, email, phone, location, specialization, qualifications, password_hash, role)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
       RETURNING id, full_name, email, phone, location, specialization, qualifications, role, profile_photo`,
      [normalizedName, normalizedEmail, typeof phone === 'string' ? phone.trim() || null : null,
        typeof location === 'string' ? location.trim() || null : null,
        typeof specialization === 'string' ? specialization.trim() || null : null,
        typeof qualifications === 'string' ? qualifications.trim() || null : null, hash, accountRole]
    );
    const user = result.rows[0];
    if (accountRole === 'provider') {
      const providerName = user.full_name;
      await client.query(
        `INSERT INTO provider_profiles (user_id, business_name, bio, city)
         VALUES ($1,$2,$3,$4)`,
        [user.id, providerName, typeof qualifications === 'string' ? qualifications.trim() || null : null,
          typeof location === 'string' ? location.trim() || null : null]
      );
      await client.query(
          `INSERT INTO engineers (id, name, role, location, detail, skills, portfolio)
         VALUES ($1,$2,$3,$4,$5,$6,$7)
         ON CONFLICT (id) DO UPDATE SET name=EXCLUDED.name, role=EXCLUDED.role,
           location=EXCLUDED.location, detail=EXCLUDED.detail, skills=EXCLUDED.skills`,
        [user.id, user.full_name, typeof specialization === 'string' ? specialization.trim() || 'Civil Engineer' : 'Civil Engineer',
          typeof location === 'string' ? location.trim() || 'Not specified' : 'Not specified',
          typeof qualifications === 'string' ? qualifications.trim() || 'CIVIME provider profile.' : 'CIVIME provider profile.',
          typeof specialization === 'string' && specialization.trim() ? [specialization.trim()] : [], '']
      );
    }
    await client.query('COMMIT');
    res.status(201).json({
      ...user,
      is_verified: false,
      profile_complete: accountRole === 'provider' && isCompleteEngineerProfile(user),
      token: createAuthToken(user),
    });
  } catch (err) {
    if (client) await client.query('ROLLBACK').catch(() => {});
    if (err.code === '23505') {
      return res.status(409).json({ error: 'Email already registered' });
    }
    sendServerError(res, err, 'Registration');
  } finally {
    client?.release();
  }
});

// 4. Login form
app.post('/api/auth/login', async (req, res) => {
  const body = req.body || {};
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = body.password;
  if (!email || typeof password !== 'string' || Buffer.byteLength(password, 'utf8') > 72) {
    return res.status(400).json({ error: 'Email and password required' });
  }
  try {
    const result = await pool.query(`
      SELECT u.id, u.full_name, u.email, u.phone, u.location, u.specialization,
             u.qualifications, u.role, u.password_hash, u.profile_photo,
             COALESCE(pp.is_verified, FALSE) AS is_verified
      FROM users u
      LEFT JOIN provider_profiles pp ON pp.user_id = u.id
      WHERE u.email=$1`, [
      email,
    ]);
    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    const user = result.rows[0];
    const ok = await bcrypt.compare(password, user.password_hash);
    if (!ok) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    res.json({
      id: user.id,
      full_name: user.full_name,
      email: user.email,
      phone: user.phone,
      location: user.location,
      specialization: user.specialization,
      qualifications: user.qualifications,
      profile_photo: user.profile_photo,
      role: user.role,
      is_verified: user.is_verified === true,
      profile_complete: user.role === 'provider' && isCompleteEngineerProfile(user),
      token: createAuthToken(user),
    });
  } catch (err) {
    sendServerError(res, err, 'Login');
  }
});

app.patch('/api/auth/profile', authenticate, async (req, res) => {
  const { full_name, email, phone, location, specialization, qualifications, profile_photo } = req.body || {};
  const hasProfilePhoto = Object.prototype.hasOwnProperty.call(req.body || {}, 'profile_photo');
  const normalizedName = typeof full_name === 'string' ? full_name.trim() : '';
  const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  if (!normalizedName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    return res.status(400).json({ error: 'A name and valid email address are required' });
  }
  if (normalizedName.length > 120 || normalizedEmail.length > 254 || invalidOptionalText(phone, 40) ||
      invalidOptionalText(location, 160) || invalidOptionalText(specialization, 100) ||
      invalidOptionalText(qualifications, 10000) || invalidProfilePhoto(profile_photo)) {
    return res.status(400).json({ error: 'One or more profile fields are too long or invalid.' });
  }

  let client;
  try {
    client = await pool.connect();
    await client.query('BEGIN');
    const currentRes = await client.query(
      'SELECT full_name, email, phone, location, specialization, qualifications FROM users WHERE id=$1',
      [req.user.id]
    );
    if (!currentRes.rows.length) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Account not found' });
    }
    const current = currentRes.rows[0];
    const profileChanged = ['full_name', 'email', 'phone', 'location', 'specialization', 'qualifications']
      .some((key) => (current[key] || '') !== (key === 'phone' ? (typeof phone === 'string' ? phone.trim() : '') :
        key === 'location' ? (typeof location === 'string' ? location.trim() : '') :
          key === 'specialization' ? (typeof specialization === 'string' ? specialization.trim() : '') :
            key === 'qualifications' ? (typeof qualifications === 'string' ? qualifications.trim() : '') :
              key === 'full_name' ? normalizedName : normalizedEmail));
    const result = await client.query(
      `UPDATE users SET full_name=$1, email=$2, phone=$3, location=$4,
       specialization=$5, qualifications=$6,
       profile_photo=CASE WHEN $7::boolean THEN NULLIF($8::text, '') ELSE profile_photo END
       WHERE id=$9
       RETURNING id, full_name, email, phone, location, specialization, qualifications, role, profile_photo`,
      [normalizedName, normalizedEmail, typeof phone === 'string' ? phone.trim() || null : null,
        typeof location === 'string' ? location.trim() || null : null,
        typeof specialization === 'string' ? specialization.trim() || null : null,
        typeof qualifications === 'string' ? qualifications.trim() || null : null,
        hasProfilePhoto, typeof profile_photo === 'string' ? profile_photo : null, req.user.id]
    );
    if (!result.rows.length) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Account not found' });
    }
    const user = result.rows[0];
    let isVerified = false;
    if (user.role === 'provider') {
      const verification = await client.query(
        `UPDATE provider_profiles
         SET business_name=$1, bio=$2, city=$3,
             is_verified = CASE WHEN $5 THEN FALSE ELSE is_verified END
         WHERE user_id=$4
         RETURNING is_verified`,
        [user.full_name, user.qualifications || null, user.location || null, user.id, profileChanged]
      );
      isVerified = verification.rows[0]?.is_verified === true;
      await client.query(
        `UPDATE engineers SET name=$1, role=$2, location=$3, detail=$4, skills=$5 WHERE id=$6`,
        [user.full_name, user.specialization || 'Civil Engineer', user.location || 'Not specified',
          user.qualifications || 'CIVIME provider profile.', user.specialization ? [user.specialization] : [], user.id]
      );
    }
    await client.query('COMMIT');
    res.json({
      ...user,
      is_verified: isVerified,
      profile_complete: user.role === 'provider' && isCompleteEngineerProfile(user),
    });
  } catch (err) {
    if (client) await client.query('ROLLBACK').catch(() => {});
    if (err.code === '23505') return res.status(409).json({ error: 'Email already registered' });
    sendServerError(res, err, 'Profile update');
  } finally {
    client?.release();
  }
});

// Only an authenticated CIVIME admin can approve a complete engineer profile.
app.get('/api/admin/engineers', authenticate, requireRoles('admin'), async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT u.id::text AS id, u.full_name, u.email, u.phone, u.location, u.profile_photo,
              u.specialization, u.qualifications, pp.is_verified,
              (${completeEngineerProfileSql}) AS profile_complete
       FROM provider_profiles pp JOIN users u ON u.id=pp.user_id
       WHERE u.role='provider'
       ORDER BY pp.is_verified ASC, u.created_at DESC`
    );
    res.json(result.rows);
  } catch (err) {
    sendServerError(res, err, 'Engineer verification queue');
  }
});

app.patch('/api/admin/engineers/:userId/verification', authenticate, requireRoles('admin'), async (req, res) => {
  const verified = req.body?.verified;
  if (typeof verified !== 'boolean') {
    return res.status(400).json({ error: 'verified must be true or false' });
  }
  try {
    const result = await pool.query(
      `UPDATE provider_profiles pp
       SET is_verified=$1
       FROM users u
       WHERE pp.user_id=u.id AND u.id=$2 AND u.role='provider'
         AND ($1 = FALSE OR (${completeEngineerProfileSql}))
       RETURNING pp.user_id, pp.is_verified`,
      [verified, req.params.userId]
    );
    if (!result.rows.length) {
      return res.status(404).json({ error: 'Engineer not found or profile is incomplete.' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    sendServerError(res, err, 'Engineer verification update');
  }
});
// --- Customer Dashboard APIs ---

// 1. Get customer profile + bookings + reviews + favorites
app.get('/api/customer/:userId/dashboard', authenticate, requireRoles('customer'), requireOwnUser, async (req, res) => {
  const { userId } = req.params;
  try {
    const userRes = await pool.query(
      'SELECT id, full_name, email, phone, profile_photo, role, created_at FROM users WHERE id=$1',
      [userId]
    );
    if (!userRes.rows.length) {
      return res.status(404).json({ error: 'Customer not found' });
    }

    const bookingsRes = await pool.query(
      'SELECT * FROM bookings WHERE customer_id=$1 ORDER BY created_at DESC',
      [userId]
    );

    const reviewsRes = await pool.query(
      'SELECT * FROM reviews WHERE customer_id=$1 ORDER BY created_at DESC',
      [userId]
    );

    const favRes = await pool.query(
      'SELECT * FROM customer_favorites WHERE customer_id=$1 ORDER BY created_at DESC',
      [userId]
    );

    res.json({
      profile: userRes.rows[0],
      bookings: bookingsRes.rows,
      reviews: reviewsRes.rows,
      favorites: favRes.rows,
    });
  } catch (err) {
    sendServerError(res, err, 'Customer dashboard request');
  }
});

// 2. Create booking / project request
app.post('/api/bookings', authenticate, requireRoles('customer'), async (req, res) => {
  const {
    customer_id,
    service_id,
    project_id,
    engineer_id,
    title,
    category,
    location,
    budget,
    scheduled_at,
    notes,
  } = req.body || {};

  const cleanTitle = typeof title === 'string' ? title.trim() : '';
  const cleanNotes = typeof notes === 'string' ? notes.trim() : '';
  if ([service_id, project_id, engineer_id].some((value) => value !== undefined && value !== null &&
      (typeof value !== 'string' || value.length > 80)) ||
      invalidOptionalText(title, 200) || invalidOptionalText(notes, 5000) ||
      invalidOptionalText(category, 100) || invalidOptionalText(location, 160) ||
      invalidOptionalText(budget, 80) ||
      (scheduled_at !== undefined && scheduled_at !== null && typeof scheduled_at !== 'string')) {
    return res.status(400).json({ error: 'Check the project request fields.' });
  }
  if (!service_id && !project_id && !engineer_id) {
    return res.status(400).json({ error: 'Choose a service, project, or engineer for this request.' });
  }
  if (cleanTitle.length > 200 || cleanNotes.length > 5000) {
    return res.status(400).json({ error: 'The title or notes are too long.' });
  }
  if (scheduled_at && !Number.isFinite(Date.parse(scheduled_at))) {
    return res.status(400).json({ error: 'Enter a valid scheduled date.' });
  }

  try {
    if (engineer_id) {
      const engineerRes = await pool.query(
        `SELECT 1 FROM provider_profiles pp JOIN users u ON u.id=pp.user_id
         WHERE u.id::text=$1 AND u.role='provider' AND pp.is_verified IS TRUE
           AND ${completeEngineerProfileSql}`,
        [engineer_id]
      );
      if (!engineerRes.rows.length) {
        return res.status(400).json({ error: 'Choose a verified engineer with a complete profile.' });
      }
    }
    const result = await pool.query(
      `INSERT INTO bookings
       (customer_id, service_id, project_id, engineer_id, title, category, location, budget, scheduled_at, notes)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
       RETURNING *`,
      [
        req.user.id,
        service_id || null,
        project_id || null,
        engineer_id || null,
        cleanTitle || null,
        category || null,
        location || null,
        budget || null,
        scheduled_at || null,
        cleanNotes || null,
      ]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    sendServerError(res, err, 'Booking creation');
  }
});

// Providers see only requests addressed to their own directory profile.
app.get('/api/provider/workspace', authenticate, requireRoles('provider'), async (req, res) => {
  try {
    const [bookingResult, customerProjectResult] = await Promise.all([pool.query(
      `SELECT b.id, b.project_id, b.title, b.category, b.location, b.budget,
              b.scheduled_at, b.status, b.created_at, p.image,
              u.full_name AS client_name
       FROM bookings b
       JOIN users u ON u.id = b.customer_id
       LEFT JOIN projects p ON p.id = b.project_id
       WHERE b.engineer_id = $1
       ORDER BY b.created_at DESC`,
      [req.user.id]
    ), pool.query(
      `SELECT cp.id, cp.title, cp.type, cp.location, cp.status,
              cp.progress, cp.image, cp.end_date, cp.created_at,
              u.full_name AS client_name
       FROM customer_projects cp
       JOIN users u ON u.id=cp.customer_id
       WHERE cp.engineer_id=$1 AND cp.status IN ('awaiting','progress','complete')
       ORDER BY cp.created_at DESC`,
      [req.user.id]
    )]);
    const toProject = (row) => ({
      id: row.id,
      title: row.title || 'Project inquiry',
      client: row.client_name,
      location: row.location || 'Location not provided',
      discipline: row.category || 'General inquiry',
      image: row.image ? `/civime/${row.image}.webp` : '',
      progress: row.status === 'completed' ? 100 : 0,
      due: row.scheduled_at ? new Date(row.scheduled_at).toLocaleDateString('en-GB') : 'To be agreed',
      source: 'booking',
    });
    const bookingRequests = bookingResult.rows.filter((row) => row.status === 'pending').map((row) => ({
      id: row.id,
      title: row.title || 'Project inquiry',
      client: row.client_name,
      location: row.location || 'Location not provided',
      discipline: row.category || 'General inquiry',
      budget: 'To be discussed',
      received: new Date(row.created_at).toLocaleDateString('en-GB'),
      image: row.image ? `/civime/${row.image}.webp` : '',
      source: 'booking',
    }));
    const customerRequests = customerProjectResult.rows.filter((row) => row.status === 'awaiting').map((row) => ({
      id: row.id,
      title: row.title,
      client: row.client_name,
      location: row.location || 'Location not provided',
      discipline: row.type || 'Project',
      budget: 'To be discussed',
      received: new Date(row.created_at).toLocaleDateString('en-GB'),
      image: row.image || '',
      source: 'customer_project',
    }));
    const customerProjects = customerProjectResult.rows.filter((row) => ['progress', 'complete'].includes(row.status)).map((row) => ({
      id: row.id,
      title: row.title,
      client: row.client_name,
      location: row.location || 'Location not provided',
      discipline: row.type || 'Project',
      image: row.image || '',
      progress: row.progress || 0,
      due: row.end_date ? dateOnly(row.end_date) : 'To be agreed',
      status: row.status,
      source: 'customer_project',
    }));
    const requests = [...bookingRequests, ...customerRequests];
    const projects = [
      ...bookingResult.rows.filter((row) => ['confirmed', 'completed'].includes(row.status)).map(toProject),
      ...customerProjects,
    ];
    res.json({ projects, requests });
  } catch (err) {
    sendServerError(res, err, 'Provider workspace request');
  }
});

app.patch('/api/provider/bookings/:id/status', authenticate, requireRoles('provider'), async (req, res) => {
  const status = req.body?.status;
  if (!['confirmed', 'cancelled'].includes(status)) {
    return res.status(400).json({ error: 'Choose confirmed or cancelled.' });
  }
  try {
    const result = await pool.query(
      `UPDATE bookings SET status=$1
       WHERE id=$2 AND engineer_id=$3 AND status='pending'
       RETURNING id, status`,
      [status, req.params.id, req.user.id]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Request not found or already reviewed.' });
    res.json(result.rows[0]);
  } catch (err) {
    sendServerError(res, err, 'Provider request update');
  }
});

app.patch('/api/provider/customer-projects/:id/decision', authenticate, requireRoles('provider'), async (req, res) => {
  const accept = req.body?.accept;
  if (typeof accept !== 'boolean') {
    return res.status(400).json({ error: 'Choose whether to accept this project.' });
  }
  try {
    const result = accept
      ? await pool.query(
        `UPDATE customer_projects
         SET status='progress', progress=0, accepted_at=NOW(), completed_at=NULL
         WHERE id=$1 AND engineer_id=$2 AND status='awaiting' AND accepted_at IS NULL
           AND EXISTS (
             SELECT 1 FROM provider_profiles pp JOIN users u ON u.id=pp.user_id
             WHERE u.id::text=$2 AND u.role='provider' AND pp.is_verified IS TRUE
               AND ${completeEngineerProfileSql}
           )
         RETURNING id, title, type, location, image, end_date, status, progress`,
        [req.params.id, req.user.id]
      )
      : await pool.query(
        `UPDATE customer_projects
         SET status='declined', engineer_id=NULL, accepted_at=NULL, progress=0
         WHERE id=$1 AND engineer_id=$2 AND status='awaiting' AND accepted_at IS NULL
         RETURNING id, status`,
        [req.params.id, req.user.id]
      );
    if (!result.rows.length) return res.status(404).json({ error: 'Project request not found or already reviewed.' });
    res.json(result.rows[0]);
  } catch (err) {
    sendServerError(res, err, 'Customer project decision');
  }
});

app.patch('/api/provider/customer-projects/:id/progress', authenticate, requireRoles('provider'), async (req, res) => {
  const progress = req.body?.progress;
  if (!Number.isInteger(progress) || progress < 0 || progress > 100) {
    return res.status(400).json({ error: 'Progress must be a whole number from 0 to 100.' });
  }
  try {
    const result = await pool.query(
      `UPDATE customer_projects
       SET progress=$1,
           status=CASE WHEN $1=100 THEN 'complete' ELSE 'progress' END,
           completed_at=CASE WHEN $1=100 THEN COALESCE(completed_at,NOW()) ELSE NULL END,
           end_date=CASE WHEN $1=100 THEN CURRENT_DATE ELSE end_date END
       WHERE id=$2 AND engineer_id=$3 AND accepted_at IS NOT NULL
         AND status IN ('progress','complete')
       RETURNING id, progress, status, completed_at`,
      [progress, req.params.id, req.user.id]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Accepted project not found.' });
    res.json(result.rows[0]);
  } catch (err) {
    sendServerError(res, err, 'Customer project progress update');
  }
});

// 3. Update booking status
app.patch('/api/bookings/:id/status', authenticate, requireRoles('admin'), async (req, res) => {
  const { id } = req.params;
  const { status } = req.body || {};
  const allowed = ['pending', 'confirmed', 'completed', 'cancelled'];
  if (!allowed.includes(status)) {
    return res.status(400).json({ error: 'Invalid status' });
  }
  try {
    const result = await pool.query(
      'UPDATE bookings SET status=$1 WHERE id=$2 RETURNING *',
      [status, id]
    );
    if (!result.rows.length) {
      return res.status(404).json({ error: 'Booking not found' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    sendServerError(res, err, 'Booking status update');
  }
});

// 4. Favorites (optional if UI uses save/heart)
app.post('/api/customer/:userId/favorites', authenticate, requireRoles('customer'), requireOwnUser, async (req, res) => {
  const { userId } = req.params;
  const { item_type, item_id } = req.body || {};
  if (!['project', 'engineer'].includes(item_type) || typeof item_id !== 'string' || !item_id.trim() || item_id.length > 80) {
    return res.status(400).json({ error: 'item_type and item_id required' });
  }
  try {
    const result = await pool.query(
      `INSERT INTO customer_favorites (customer_id, item_type, item_id)
       VALUES ($1,$2,$3)
       ON CONFLICT (customer_id, item_type, item_id) DO NOTHING
       RETURNING *`,
      [userId, item_type, item_id]
    );
    res.status(201).json(result.rows[0] || { message: 'Already saved' });
  } catch (err) {
    sendServerError(res, err, 'Customer favorite update');
  }
});
// --- Customer Projects CRUD (for CustomerWorkspace) ---

const dateOnly = (value) => {
  if (!value) return '';
  if (value instanceof Date) {
    const year = value.getFullYear();
    const month = String(value.getMonth() + 1).padStart(2, '0');
    const day = String(value.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
  return String(value).slice(0, 10);
};

const mapCustomerProject = (row) => ({
  id: row.id,
  title: row.title,
  image: row.image || '',
  created: dateOnly(row.created),
  end: dateOnly(row.end_date),
  progress: row.progress ?? 0,
  type: row.type || 'Residential',
  location: row.location || '',
  status: row.status || 'draft',
  engineerId: row.engineer_id || undefined,
  acceptedAt: row.accepted_at ? new Date(row.accepted_at).toISOString() : undefined,
  brief: row.brief || undefined,
  conceptDate: dateOnly(row.concept_date) || undefined,
  plan: row.plan || undefined,
});

// GET user's dashboard projects
app.get('/api/customer/:userId/projects', authenticate, requireRoles('customer'), requireOwnUser, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM customer_projects WHERE customer_id=$1 ORDER BY created_at DESC',
      [req.params.userId]
    );
    res.json(result.rows.map(mapCustomerProject));
  } catch (err) {
    sendServerError(res, err, 'Customer project list request');
  }
});

// Customer project drafts and assignment requests. Clients cannot set progress or status.
app.post('/api/customer/projects', authenticate, requireRoles('customer'), async (req, res) => {
  const { title, image, type, engineerId, brief, location, plan } = req.body || {};
  if (typeof title !== 'string' || !title.trim() || title.trim().length > 200 ||
      (image !== undefined && image !== null && (typeof image !== 'string' || image.length > 1_500_000)) ||
      invalidOptionalText(type, 100) || invalidOptionalText(engineerId, 80) ||
      invalidOptionalText(location, 160) ||
      (brief != null && (typeof brief !== 'string' || brief.length > 10000)) ||
      (plan != null && (typeof plan !== 'string' || plan.length > 10000))) {
    return res.status(400).json({ error: 'Check the project details and image size.' });
  }

  try {
    const assignedEngineerId = typeof engineerId === 'string' && engineerId.trim() ? engineerId.trim() : null;
    if (assignedEngineerId) {
      const engineerRes = await pool.query(
        `SELECT 1 FROM provider_profiles pp JOIN users u ON u.id=pp.user_id
         WHERE u.id::text=$1 AND u.role='provider' AND pp.is_verified IS TRUE
           AND ${completeEngineerProfileSql}`,
        [assignedEngineerId]
      );
      if (!engineerRes.rows.length) {
        return res.status(400).json({ error: 'Choose a verified engineer with a complete profile.' });
      }
    }

    const result = await pool.query(
      `INSERT INTO customer_projects
       (id, customer_id, title, image, created, progress, type, status, engineer_id, brief, plan, location)
       VALUES ($1,$2,$3,$4,CURRENT_DATE,0,$5,$6,$7,$8,$9,$10)
       RETURNING *`,
      [crypto.randomUUID(), req.user.id, title.trim(), image || null, type || 'Residential',
        assignedEngineerId ? 'awaiting' : 'draft', assignedEngineerId, brief || null, plan || null,
        typeof location === 'string' ? location.trim() || null : null]
    );
    res.status(201).json(mapCustomerProject(result.rows[0]));
  } catch (err) {
    sendServerError(res, err, 'Customer project creation');
  }
});

// Customers can edit details and assignment only before an engineer accepts the project.
app.patch('/api/customer/projects/:id', authenticate, requireRoles('customer'), async (req, res) => {
  const { id } = req.params;
  const { title, image, type, engineerId, brief, location, plan } = req.body || {};
  const hasEngineerId = Object.prototype.hasOwnProperty.call(req.body || {}, 'engineerId');
  if ((title !== undefined && (typeof title !== 'string' || !title.trim() || title.trim().length > 200)) ||
      (image !== undefined && image !== null && (typeof image !== 'string' || image.length > 1_500_000)) ||
      invalidOptionalText(type, 100) || invalidOptionalText(engineerId, 80) ||
      invalidOptionalText(location, 160) ||
      (brief != null && (typeof brief !== 'string' || brief.length > 10000)) ||
      (plan != null && (typeof plan !== 'string' || plan.length > 10000))) {
    return res.status(400).json({ error: 'Check the project details and image size.' });
  }

  try {
    const assignedEngineerId = typeof engineerId === 'string' && engineerId.trim() ? engineerId.trim() : null;
    if (hasEngineerId && assignedEngineerId) {
      const engineerRes = await pool.query(
        `SELECT 1 FROM provider_profiles pp JOIN users u ON u.id=pp.user_id
         WHERE u.id::text=$1 AND u.role='provider' AND pp.is_verified IS TRUE
           AND ${completeEngineerProfileSql}`,
        [assignedEngineerId]
      );
      if (!engineerRes.rows.length) {
        return res.status(400).json({ error: 'Choose a verified engineer with a complete profile.' });
      }
    }

    const result = await pool.query(
      `UPDATE customer_projects SET
         title=COALESCE($1,title), image=COALESCE($2,image), type=COALESCE($3,type),
         location=COALESCE($4,location), brief=COALESCE($5,brief), plan=COALESCE($6,plan),
         engineer_id=CASE WHEN $7::boolean THEN $8::text ELSE engineer_id END,
         status=CASE WHEN $7::boolean THEN CASE WHEN $8::text IS NULL THEN 'draft' ELSE 'awaiting' END ELSE status END,
         progress=CASE WHEN $7::boolean THEN 0 ELSE progress END,
         accepted_at=CASE WHEN $7::boolean THEN NULL ELSE accepted_at END
       WHERE id=$9 AND customer_id=$10 AND accepted_at IS NULL
         AND status IN ('draft','awaiting','declined')
       RETURNING *`,
      [title ?? null, image ?? null, type ?? null, location ?? null, brief ?? null, plan ?? null,
        hasEngineerId, assignedEngineerId, id, req.user.id]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Project not found or already accepted.' });
    res.json(mapCustomerProject(result.rows[0]));
  } catch (err) {
    sendServerError(res, err, 'Customer project update');
  }
});

app.delete('/api/customer/projects/:id', authenticate, requireRoles('customer'), async (req, res) => {
  try {
    const result = await pool.query(
      `DELETE FROM customer_projects
       WHERE id=$1 AND customer_id=$2 AND accepted_at IS NULL
         AND status IN ('draft','awaiting','declined')
       RETURNING id`,
      [req.params.id, req.user.id]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Project not found or already accepted.' });
    res.json({ message: 'Deleted' });
  } catch (err) {
    sendServerError(res, err, 'Customer project deletion');
  }
});
app.use('/api', (req, res) => res.status(404).json({ error: 'API route not found.' }));

const PORT = process.env.PORT || 5000;
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  console.error('Request parsing or middleware error:', err);
  if (err.status === 413) return res.status(413).json({ error: 'Request is too large.' });
  if (err.status >= 400 && err.status < 500) return res.status(err.status).json({ error: 'Invalid request.' });
  return res.status(500).json({ error: 'Something went wrong. Please try again.' });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Backend running on http://localhost:${PORT}`);
});
