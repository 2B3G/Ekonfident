// Set EXPO_PUBLIC_API_URL in .env, e.g. EXPO_PUBLIC_API_URL=http://192.168.1.20:3000
// (use your computer's LAN IP on a physical device; Android emulator: http://10.0.2.2:3000)
export const API_URL =
  process.env.EXPO_PUBLIC_API_URL || "http://192.168.1.197:3000";

export async function apiRequest(path, { method = "GET", body, token } = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  let res;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers: {
        ...(body ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
  } catch (e) {
    const err = new Error(
      "Brak połączenia z serwerem. Sprawdź internet i spróbuj ponownie.",
    );
    err.network = true;
    throw err;
  } finally {
    clearTimeout(timeout);
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Błąd serwera (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}
