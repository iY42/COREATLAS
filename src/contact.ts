export interface ContactMessage {
  name: string;
  email: string;
  message: string;
}
export interface SupabaseConfig {
  url: string;
  key: string;
}

/** The same limits are enforced again by the database (supabase/schema.sql). */
export function validateContact(m: ContactMessage): string | null {
  if (m.name.trim().length < 2 || m.name.length > 80) return "Enter a name of 2 to 80 characters.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m.email) || m.email.length > 160) return "Enter a valid email.";
  if (m.message.trim().length < 10 || m.message.length > 2000) return "Write 10 to 2000 characters.";
  return null;
}

export const isConfigured = (c: SupabaseConfig): boolean =>
  /^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(c.url) && c.key.length > 20;

export async function sendContact(config: SupabaseConfig, m: ContactMessage): Promise<boolean> {
  const headers: Record<string, string> = {
    apikey: config.key,
    "Content-Type": "application/json",
    Prefer: "return=minimal",
  };
  // Legacy anon keys are JWTs and also go in Authorization; sb_publishable_ keys do not.
  if (config.key.startsWith("eyJ")) headers.Authorization = `Bearer ${config.key}`;
  const response = await fetch(`${config.url.replace(/\/$/, "")}/rest/v1/contact_messages`, {
    method: "POST",
    headers,
    body: JSON.stringify({ name: m.name.trim(), email: m.email.trim(), message: m.message.trim() }),
  });
  return response.ok;
}
