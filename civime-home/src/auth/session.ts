export type CivimeUser = {
  id?: string;
  token?: string;
  full_name?: string;
  name?: string;
  email?: string;
  phone?: string;
  role?: string;
  location?: string;
  specialization?: string;
  qualifications?: string;
  profile_photo?: string | null;
  is_verified?: boolean;
  profile_complete?: boolean;
};

export const USER_STORAGE_KEY = "civime_user";

export function readCivimeUser(): CivimeUser | null {
  for (const storage of [localStorage, sessionStorage]) {
    try {
      const value: unknown = JSON.parse(storage.getItem(USER_STORAGE_KEY) ?? "null");
      if (value && typeof value === "object" && !Array.isArray(value)) return value as CivimeUser;
    } catch {
      // Ignore malformed or unavailable browser storage and check the other store.
    }
  }
  return null;
}

export function saveCivimeUser(user: CivimeUser, remember?: boolean): void {
  const persist = remember ?? localStorage.getItem(USER_STORAGE_KEY) !== null;
  const target = persist ? localStorage : sessionStorage;
  const other = persist ? sessionStorage : localStorage;
  target.setItem(USER_STORAGE_KEY, JSON.stringify(user));
  other.removeItem(USER_STORAGE_KEY);
}

export function clearCivimeUser(): void {
  localStorage.removeItem(USER_STORAGE_KEY);
  sessionStorage.removeItem(USER_STORAGE_KEY);
}

export function isEngineer(user: CivimeUser | null): boolean {
  return user?.role === "engineer" || user?.role === "provider";
}

export function authHeaders(user: CivimeUser | null = readCivimeUser()): Record<string, string> {
  return user?.token ? { Authorization: `Bearer ${user.token}` } : {};
}

export function dashboardPath(user: CivimeUser | null): string {
  if (user?.role === "admin") return "/admin/engineers";
  return isEngineer(user) ? "/engineer/dashboard" : "/customer/dashboard";
}

export function accountName(user: CivimeUser | null): string {
  return user?.full_name?.trim() || user?.name?.trim() || "My account";
}

export function accountInitials(user: CivimeUser | null): string {
  const initials = accountName(user)
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
  return initials || "C";
}
