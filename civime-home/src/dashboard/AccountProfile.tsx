import { useEffect, useState, type FormEvent } from "react";
import { accountInitials, accountName, type CivimeUser } from "../auth/session";

type ProfileDraft = {
  full_name: string;
  email: string;
  phone: string;
  location: string;
  specialization: string;
  qualifications: string;
  profile_photo: string;
};

async function encodeProfilePhoto(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('Choose an image file.');
  if (file.size > 12 * 1024 * 1024) throw new Error('Choose an image smaller than 12 MB.');
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, 512 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Image processing is unavailable in this browser.');
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', 0.8));
    if (!blob) throw new Error('Could not process that image.');
    if (blob.size > 900 * 1024) throw new Error('Choose a smaller image.');
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error('Could not read that image.'));
      reader.readAsDataURL(blob);
    });
  } finally {
    bitmap.close();
  }
}

function draftFromUser(user: CivimeUser): ProfileDraft {
  return {
    full_name: accountName(user) === "My account" ? "" : accountName(user),
    email: user.email ?? "",
    phone: user.phone ?? "",
    location: user.location ?? "",
    specialization: user.specialization ?? "",
    qualifications: user.qualifications ?? "",
    profile_photo: user.profile_photo ?? "",
  };
}

const inputClass =
  "min-h-11 w-full rounded-lg border border-[#c9bfad] bg-white px-3 py-2 text-sm text-ink outline-none transition focus:border-forest focus:ring-2 focus:ring-forest/15";

export function AccountProfile({
  user,
  engineer,
  onSave,
}: {
  user: CivimeUser;
  engineer: boolean;
  onSave: (next: CivimeUser) => Promise<void> | void;
}) {
  const [draft, setDraft] = useState(() => draftFromUser(user));
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [photoError, setPhotoError] = useState("");

  useEffect(() => setDraft(draftFromUser(user)), [user]);

  function update<K extends keyof ProfileDraft>(key: K, value: ProfileDraft[K]) {
    setSaved(false);
    setDraft((current) => ({ ...current, [key]: value }));
  }

  async function choosePhoto(file?: File) {
    if (!file) return;
    setPhotoError('');
    try {
      update('profile_photo', await encodeProfilePhoto(file));
    } catch (error) {
      setPhotoError(error instanceof Error ? error.message : 'Could not process that image.');
    }
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setSaved(false);
    setSaveError("");
    try {
      await onSave({ ...user, ...draft, name: draft.full_name });
      setSaved(true);
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : "Could not save profile");
    } finally {
      setSaving(false);
    }
  }

  const fields: [keyof ProfileDraft, string][] = engineer
    ? [
        ["specialization", "Specialisation"],
        ["location", "Based in"],
      ]
    : [["location", "Location"]];
  const profilePercent = Math.round(
    ([draft.full_name, draft.email, draft.phone, draft.location, draft.specialization, draft.qualifications].filter((value) => value.trim()).length / 6) * 100,
  );

  return (
    <div className="mx-auto max-w-[1180px] px-4 py-8 sm:px-[5%]">
      <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="flex items-center gap-2 text-sm font-bold tracking-wide text-rust before:h-px before:w-5 before:bg-current">
            ACCOUNT
          </p>
          <h1 id="profile-heading" className="mt-1 font-display text-[clamp(2rem,3.5vw,3rem)] leading-tight font-bold tracking-[-.03em] text-forest">
            My Profile
          </h1>
          <p className="mt-1 text-sm text-[#514d43]">
            Keep your CIVIME account details up to date.
          </p>
        </div>
        <span className="rounded-full border border-[#d9d0bd] bg-[#fbf8ef] px-3 py-1.5 text-sm font-semibold text-forest">
          {engineer ? "Engineer profile" : "Customer profile"}
        </span>
      </header>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.5fr)]">
        <section className="rounded-xl border border-[#ded4c1] bg-[#fbf8ef] p-5 shadow-[0_2px_7px_#36200b0d]">
          <div className="flex items-center gap-3">
            {draft.profile_photo ? (
              <img src={draft.profile_photo} alt={`${accountName(user)} profile`} className="size-14 shrink-0 rounded-full object-cover" />
            ) : (
              <span className="grid size-14 shrink-0 place-items-center rounded-full bg-forest text-lg font-bold text-white">
                {accountInitials(user)}
              </span>
            )}
            <div className="min-w-0">
              <h2 className="truncate text-lg font-bold text-ink">{accountName(user)}</h2>
              <p className="text-sm text-[#514d43]">
                {engineer ? draft.specialization || "CIVIME Engineer" : "CIVIME Customer"}
              </p>
            </div>
          </div>
          <dl className="mt-5 grid gap-3 border-t border-[#e4dccd] pt-4 text-sm">
            <div>
              <dt className="font-semibold text-[#514d43]">Email</dt>
              <dd className="mt-0.5 break-all">{draft.email || "Add an email address"}</dd>
            </div>
            {draft.phone && (
              <div>
                <dt className="font-semibold text-[#514d43]">Phone</dt>
                <dd className="mt-0.5">{draft.phone}</dd>
              </div>
            )}
            {engineer && (
              <div>
                <dt className="font-semibold text-[#514d43]">Profile status</dt>
                <dd className="mt-1 flex items-center gap-2">
                  <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#e2dacb]">
                    <span
                      className="block h-full rounded-full bg-forest"
                      style={{ width: `${profilePercent}%` }}
                    />
                  </span>
                  <span>{profilePercent}% complete</span>
                </dd>
                <dd className="mt-2 text-sm font-semibold text-forest">
                  {user.is_verified
                    ? "Verified by CIVIME"
                    : profilePercent === 100
                      ? "Complete · waiting for CIVIME verification"
                      : "Complete all required fields to request CIVIME verification"}
                </dd>
              </div>
            )}
          </dl>
        </section>

        <form
          onSubmit={save}
          className="grid gap-4 rounded-xl border border-[#ded4c1] bg-[#fbf8ef] p-5 shadow-[0_2px_7px_#36200b0d]"
        >
          <div>
            <h2 className="text-lg font-bold text-forest">Personal information</h2>
            <p className="mt-1 text-sm text-[#514d43]">
              This information is used to identify you in your workspace.
            </p>
          </div>
          <div className="grid gap-2 border-b border-[#e4dccd] pb-4">
            <span className="text-sm font-semibold">Profile photo</span>
            <div className="flex flex-wrap items-center gap-3">
              {draft.profile_photo ? (
                <img src={draft.profile_photo} alt="Profile photo preview" className="size-16 rounded-full border border-[#ded4c1] object-cover" />
              ) : (
                <span className="grid size-16 place-items-center rounded-full bg-forest text-lg font-bold text-white">{accountInitials(user)}</span>
              )}
              <label className="inline-flex min-h-11 cursor-pointer items-center rounded-full border border-[#c9bfad] bg-white px-4 text-sm font-semibold text-forest hover:bg-[#f4f0e7]">
                Choose photo
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="sr-only"
                  onChange={(event) => {
                    const file = event.currentTarget.files?.[0];
                    event.currentTarget.value = '';
                    void choosePhoto(file);
                  }}
                />
              </label>
              {draft.profile_photo && (
                <button type="button" onClick={() => update('profile_photo', '')} className="min-h-11 px-2 text-sm font-semibold text-[#913b11] underline underline-offset-4">Remove photo</button>
              )}
              <p className="w-full text-xs text-[#514d43]">PNG, JPG, or WebP. The photo is resized before it is saved.</p>
            </div>
            {photoError && <p role="alert" className="text-sm font-semibold text-red-700">{photoError}</p>}
          </div>
          <label className="grid gap-1 text-sm font-semibold">
            Full name
            <input
              required
              value={draft.full_name}
              onChange={(event) => update("full_name", event.target.value)}
              className={inputClass}
            />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-1 text-sm font-semibold">
              Email
              <input
                type="email"
                required
                value={draft.email}
                onChange={(event) => update("email", event.target.value)}
                className={inputClass}
              />
            </label>
            <label className="grid gap-1 text-sm font-semibold">
              Phone
              <input
                type="tel"
                required={engineer}
                value={draft.phone}
                onChange={(event) => update("phone", event.target.value)}
                className={inputClass}
              />
            </label>
          </div>
          {fields.map(([key, label]) => (
            <label key={key} className="grid gap-1 text-sm font-semibold">
              {label}
              <input
                required={engineer}
                value={draft[key]}
                onChange={(event) => update(key, event.target.value)}
                className={inputClass}
              />
            </label>
          ))}
          {engineer && (
            <label className="grid gap-1 text-sm font-semibold">
              Qualifications and professional details
              <textarea
                required
                rows={4}
                value={draft.qualifications}
                onChange={(event) => update("qualifications", event.target.value)}
                className={`${inputClass} resize-y`}
              />
            </label>
          )}
          <div className="flex flex-wrap items-center gap-3 border-t border-[#e4dccd] pt-4">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex min-h-11 items-center justify-center rounded-full bg-forest px-5 text-sm font-bold text-white transition hover:bg-[#294e3e]"
            >
              {saving ? "Saving…" : "Save profile"}
            </button>
            {saved && <p role="status" className="text-sm font-semibold text-forest">Profile saved.</p>}
            {saveError && <p role="alert" className="text-sm font-semibold text-red-700">{saveError}</p>}
          </div>
        </form>
      </div>
    </div>
  );
}
