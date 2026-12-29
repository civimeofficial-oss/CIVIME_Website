-- Legacy category rows for the original marketplace schema.
-- Demo accounts are intentionally omitted so no account is seeded with a fake password hash.
INSERT INTO categories (name, slug) VALUES
('App Developer', 'app-developer'),
('Electrician', 'electrician'),
('Plumber', 'plumber')
ON CONFLICT (slug) DO NOTHING;
