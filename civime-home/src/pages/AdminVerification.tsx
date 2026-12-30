import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { clearCivimeUser, authHeaders, readCivimeUser, type CivimeUser } from "../auth/session";
import { apiFetch } from "../config/api";

type EngineerReview = {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  profile_photo: string | null;
  location: string | null;
  specialization: string | null;
  qualifications: string | null;
  profile_complete: boolean;
  is_verified: boolean;
};

export default function AdminVerification() {
  const navigate = useNavigate();
  const [user] = useState<CivimeUser>(() => readCivimeUser() ?? {});
  const [engineers, setEngineers] = useState<EngineerReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState("");

  useEffect(() => {
    if (user.role !== "admin") {
      setLoading(false);
      setError(user.id ? "This account does not have CIVIME admin access." : "Sign in with a CIVIME admin account to review engineers.");
      return;
    }
    let active = true;
    apiFetch("/api/admin/engineers", { headers: authHeaders(user) })
      .then(async response => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Could not load engineer profiles.");
        return data;
      })
      .then((data: EngineerReview[]) => { if (active) setEngineers(Array.isArray(data) ? data : []); })
      .catch(reason => { if (active) setError(reason instanceof Error ? reason.message : "Could not load engineer profiles."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [user]);

  async function setVerified(engineer: EngineerReview, verified: boolean) {
    setSaving(engineer.id);
    setError("");
    try {
      const response = await apiFetch(`/api/admin/engineers/${engineer.id}/verification`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", ...authHeaders(user) },
        body: JSON.stringify({ verified }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not update verification.");
      setEngineers(items => items.map(item => item.id === engineer.id ? { ...item, is_verified: data.is_verified } : item));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not update verification.");
    } finally {
      setSaving("");
    }
  }

  return <main className="min-h-screen bg-[#f7f3e9] px-4 py-7 text-ink sm:px-8">
    <div className="mx-auto max-w-5xl">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-5">
        <div><p className="text-sm font-bold tracking-wide text-rust">CIVIME ADMIN</p><h1 className="mt-1 font-display text-3xl font-bold text-forest">Engineer verification</h1><p className="mt-1 text-sm text-[#514d43]">Review complete profiles before they appear in the public engineer directory.</p></div>
        <button type="button" className="min-h-11 rounded-full border border-line px-4 text-sm font-bold" onClick={() => { clearCivimeUser(); navigate("/login", { replace: true }); }}>Log out</button>
      </header>
      {error && <p role="alert" className="mt-5 rounded-lg border border-[#e9b4a3] bg-white p-4 text-sm font-semibold text-[#8b2b16]">{error}</p>}
      {loading ? <p role="status" className="mt-5 rounded-lg border border-line bg-white p-4 text-sm">Loading engineer profiles…</p> : !error && <section className="mt-5 grid gap-3" aria-label="Engineer profiles awaiting review">
        {engineers.map(engineer => <article key={engineer.id} className="rounded-xl border border-line bg-white p-4 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex min-w-0 items-start gap-3"><div className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-full bg-[#e2efe2] font-bold text-forest">{engineer.profile_photo ? <img src={engineer.profile_photo} alt={`${engineer.full_name} profile`} className="h-full w-full object-cover" /> : engineer.full_name.split(/\s+/).slice(0, 2).map(part => part[0]).join("").toUpperCase()}</div><div className="min-w-0"><h2 className="font-display text-xl font-bold text-forest">{engineer.full_name}</h2><p className="mt-1 text-sm">{engineer.specialization || "Specialization missing"} · {engineer.location || "Location missing"}</p><p className="mt-1 break-all text-sm text-[#514d43]">{engineer.email} · {engineer.phone || "Phone missing"}</p><p className="mt-3 max-w-3xl whitespace-pre-wrap text-sm leading-relaxed">{engineer.qualifications || "Qualifications missing"}</p></div></div>
            <div className="flex shrink-0 flex-col items-start gap-2">
              <span className={`rounded-full px-3 py-1 text-xs font-bold ${engineer.is_verified ? "bg-[#e2efe2] text-forest" : "bg-[#f5e7c8] text-[#744609]"}`}>{engineer.is_verified ? "Verified" : engineer.profile_complete ? "Ready for review" : "Profile incomplete"}</span>
              <button type="button" disabled={!engineer.profile_complete || saving === engineer.id} onClick={() => void setVerified(engineer, !engineer.is_verified)} className="min-h-11 rounded-lg bg-forest px-4 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50">{saving === engineer.id ? "Saving…" : engineer.is_verified ? "Remove verification" : "Approve profile"}</button>
            </div>
          </div>
        </article>)}
        {!engineers.length && <p className="rounded-xl border border-line bg-white p-4 text-sm">No engineer accounts are registered yet.</p>}
      </section>}
    </div>
  </main>;
}
