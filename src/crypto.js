// ── AES-256-GCM Encryption Utilities ─────────────────────────────────────────
// Used to encrypt AA (Account Aggregator) data before it enters React state.
// The raw aaData plaintext never touches localStorage or network — only the
// encrypted blob is persisted and only the feature vector (no PII) is sent
// to FastAPI.

/**
 * Encrypts AA data using AES-256-GCM via the Web Crypto API.
 * @param {Object} aaData - Raw AA data { upi, telecom, geoStability, gst }
 * @returns {Promise<{ ciphertext: ArrayBuffer, iv: Uint8Array, key: CryptoKey, plaintext: Object }>}
 */
export async function encryptAaData(aaData) {
  const key = await crypto.subtle.generateKey(
    { name: 'AES-GCM', length: 256 },
    false,            // non-extractable — key never leaves the browser
    ['encrypt', 'decrypt']
  );
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encoded = new TextEncoder().encode(JSON.stringify(aaData));
  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    encoded
  );
  // Return both the encrypted blob (for audit / storage) and a transient
  // plaintext reference that stays in-memory only for feature extraction.
  return { ciphertext, iv, key, plaintext: aaData };
}

/**
 * Decrypts AA data encrypted with encryptAaData.
 * @param {{ ciphertext: ArrayBuffer, iv: Uint8Array, key: CryptoKey }} encrypted
 * @returns {Promise<Object>} Decrypted AA data
 */
export async function decryptAaData({ ciphertext, iv, key }) {
  const decrypted = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv },
    key,
    ciphertext
  );
  return JSON.parse(new TextDecoder().decode(decrypted));
}
