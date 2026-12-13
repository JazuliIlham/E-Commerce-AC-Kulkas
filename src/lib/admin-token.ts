const encoder = new TextEncoder();

function getSigningSecret(): string {
  return (
    process.env.ADMIN_SESSION_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.MIDTRANS_SERVER_KEY ||
    "jazuli-local-admin-secret-change-in-prod"
  );
}

async function importHmacKey() {
  return globalThis.crypto.subtle.importKey(
    "raw",
    encoder.encode(getSigningSecret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

function toBase64Url(bytes: Uint8Array): string {
  let str = "";
  for (let i = 0; i < bytes.length; i++) {
    str += String.fromCharCode(bytes[i]);
  }
  return btoa(str).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(input: string): Uint8Array | null {
  try {
    const padded = input.replace(/-/g, "+").replace(/_/g, "/") +
      "=".repeat((4 - (input.length % 4)) % 4);
    const bin = atob(padded);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      out[i] = bin.charCodeAt(i);
    }
    return out;
  } catch {
    return null;
  }
}

export async function createSignedAdminToken(email: string): Promise<string> {
  const payload = JSON.stringify({
    email,
    role: "admin",
    exp: Date.now() + 12 * 60 * 60 * 1000,
  });
  const payloadB64 = toBase64Url(encoder.encode(payload));
  const key = await importHmacKey();
  const sig = new Uint8Array(
    await globalThis.crypto.subtle.sign("HMAC", key, encoder.encode(payloadB64))
  );
  return `${payloadB64}.${toBase64Url(sig)}`;
}

export async function verifySignedAdminToken(
  token: string | undefined
): Promise<{ email: string } | null> {
  if (!token || !token.includes(".")) return null;
  const [payloadB64, sigB64] = token.split(".");
  if (!payloadB64 || !sigB64) return null;

  const sigBytes = fromBase64Url(sigB64);
  const payloadBytes = fromBase64Url(payloadB64);
  if (!sigBytes || !payloadBytes) return null;

  const key = await importHmacKey();
  const sigBuffer = new ArrayBuffer(sigBytes.byteLength);
  new Uint8Array(sigBuffer).set(sigBytes);
  const valid = await globalThis.crypto.subtle.verify(
    "HMAC",
    key,
    sigBuffer,
    encoder.encode(payloadB64)
  );
  if (!valid) return null;

  try {
    const parsed = JSON.parse(new TextDecoder().decode(payloadBytes)) as {
      email?: string;
      role?: string;
      exp?: number;
    };
    if (
      parsed.role !== "admin" ||
      !parsed.email ||
      !parsed.exp ||
      parsed.exp < Date.now()
    ) {
      return null;
    }
    return { email: parsed.email };
  } catch {
    return null;
  }
}

export async function createSignedCustomerToken(params: {
  userId: string;
  email: string;
  name: string;
}): Promise<string> {
  const payload = JSON.stringify({
    userId: params.userId,
    email: params.email,
    name: params.name,
    role: "customer",
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
  });
  const payloadB64 = toBase64Url(encoder.encode(payload));
  const key = await importHmacKey();
  const sig = new Uint8Array(
    await globalThis.crypto.subtle.sign("HMAC", key, encoder.encode(payloadB64))
  );
  return `${payloadB64}.${toBase64Url(sig)}`;
}

export async function verifySignedCustomerToken(
  token: string | undefined
): Promise<{ userId: string; email: string; name: string } | null> {
  if (!token || !token.includes(".")) return null;
  const [payloadB64, sigB64] = token.split(".");
  if (!payloadB64 || !sigB64) return null;

  const sigBytes = fromBase64Url(sigB64);
  const payloadBytes = fromBase64Url(payloadB64);
  if (!sigBytes || !payloadBytes) return null;

  const key = await importHmacKey();
  const sigBuffer = new ArrayBuffer(sigBytes.byteLength);
  new Uint8Array(sigBuffer).set(sigBytes);
  const valid = await globalThis.crypto.subtle.verify(
    "HMAC",
    key,
    sigBuffer,
    encoder.encode(payloadB64)
  );
  if (!valid) return null;

  try {
    const parsed = JSON.parse(new TextDecoder().decode(payloadBytes)) as {
      userId?: string;
      email?: string;
      name?: string;
      role?: string;
      exp?: number;
    };
    if (
      parsed.role !== "customer" ||
      !parsed.userId ||
      !parsed.email ||
      !parsed.exp ||
      parsed.exp < Date.now()
    ) {
      return null;
    }
    return {
      userId: parsed.userId,
      email: parsed.email,
      name: parsed.name || parsed.email,
    };
  } catch {
    return null;
  }
}
