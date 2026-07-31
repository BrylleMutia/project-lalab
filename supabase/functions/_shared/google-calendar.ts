const encoder = new TextEncoder();
const decoder = new TextDecoder();

function base64url(bytes: Uint8Array) {
  return btoa(String.fromCharCode(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '');
}

function fromBase64url(value: string) {
  const normalized = value.replaceAll('-', '+').replaceAll('_', '/');
  const decoded = atob(normalized);
  return Uint8Array.from(decoded, (character) => character.charCodeAt(0));
}

async function encryptionKey(secret: string) {
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(secret));
  return crypto.subtle.importKey('raw', digest, 'AES-GCM', false, ['encrypt', 'decrypt']);
}

export async function encryptToken(value: string, secret: string) {
  const nonce = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = new Uint8Array(
    await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv: nonce },
      await encryptionKey(secret),
      encoder.encode(value),
    ),
  );
  return `${base64url(nonce)}.${base64url(ciphertext)}`;
}

export async function decryptToken(value: string, secret: string) {
  const [noncePart, ciphertextPart] = value.split('.');
  if (!noncePart || !ciphertextPart) throw new Error('Invalid credential.');
  const plaintext = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: fromBase64url(noncePart) },
    await encryptionKey(secret),
    fromBase64url(ciphertextPart),
  );
  return decoder.decode(plaintext);
}

export function googleSecrets() {
  const clientIds = (Deno.env.get('GOOGLE_OAUTH_CLIENT_IDS') ?? '')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean);
  const encryptionSecret = Deno.env.get('GOOGLE_TOKEN_ENCRYPTION_KEY');
  if (!clientIds.length || !encryptionSecret) throw new Error('google_not_configured');
  return {
    clientIds,
    clientSecret: Deno.env.get('GOOGLE_OAUTH_CLIENT_SECRET') ?? '',
    encryptionSecret,
  };
}
