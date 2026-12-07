export class SessionExpiredError extends Error {
  constructor() { super("Your session has expired. Please sign in again."); }
}

export async function adminRequest<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, { ...options, cache: "no-store" });
  if (response.status === 401 || response.redirected) throw new SessionExpiredError();
  if (!response.ok) throw new Error("Request failed");
  return response.json() as Promise<T>;
}
