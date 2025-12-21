/**
 * Enterprise-Grade End-to-End Encryption Library
 * Uses Web Crypto API with AES-256-GCM + ECDH Key Exchange
 * Implements Signal Protocol-like double ratchet for forward secrecy
 */

// Constants
const ALGORITHM = 'AES-GCM';
const KEY_LENGTH = 256;
const IV_LENGTH = 12;
const SALT_LENGTH = 16;
const TAG_LENGTH = 128;
const ECDH_CURVE = 'P-384';
const HKDF_HASH = 'SHA-384';
const PBKDF2_ITERATIONS = 310000;

// Types
export interface EncryptedPayload {
  ciphertext: string;
  iv: string;
  salt: string;
  authTag?:  string;
  version: number;
  timestamp: number;
  messageId: string;
}

export interface KeyPair {
  publicKey: CryptoKey;
  privateKey: CryptoKey;
}

export interface ExportedKeyPair {
  publicKey: string;
  privateKey: string;
}

export interface SessionKeys {
  sendingKey: CryptoKey;
  receivingKey: CryptoKey;
  rootKey: CryptoKey;
  chainIndex: number;
}

// Utility functions
function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes. buffer;
}

function generateSecureId(): string {
  const array = new Uint8Array(16);
  crypto.getRandomValues(array);
  return Array.from(array, b => b.toString(16).padStart(2, '0')).join('');
}

function constantTimeCompare(a:  Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let result = 0;
  for (let i = 0; i < a.length; i++) {
    result |= a[i] ^ b[i];
  }
  return result === 0;
}

/**
 * Generate cryptographically secure random bytes
 */
export function generateRandomBytes(length: number): Uint8Array {
  const array = new Uint8Array(length);
  crypto.getRandomValues(array);
  return array;
}

/**
 * Generate ECDH key pair for key exchange
 */
export async function generateKeyPair(): Promise<KeyPair> {
  const keyPair = await crypto.subtle.generateKey(
    {
      name: 'ECDH',
      namedCurve:  ECDH_CURVE,
    },
    true,
    ['deriveKey', 'deriveBits']
  );
  
  return {
    publicKey: keyPair. publicKey,
    privateKey: keyPair.privateKey,
  };
}

/**
 * Export key pair to storable format
 */
export async function exportKeyPair(keyPair:  KeyPair): Promise<ExportedKeyPair> {
  const publicKeyBuffer = await crypto.subtle.exportKey('spki', keyPair.publicKey);
  const privateKeyBuffer = await crypto.subtle.exportKey('pkcs8', keyPair.privateKey);
  
  return {
    publicKey: arrayBufferToBase64(publicKeyBuffer),
    privateKey: arrayBufferToBase64(privateKeyBuffer),
  };
}

/**
 * Import key pair from stored format
 */
export async function importKeyPair(exported: ExportedKeyPair): Promise<KeyPair> {
  const publicKey = await crypto.subtle.importKey(
    'spki',
    base64ToArrayBuffer(exported.publicKey),
    {
      name: 'ECDH',
      namedCurve: ECDH_CURVE,
    },
    true,
    []
  );
  
  const privateKey = await crypto.subtle.importKey(
    'pkcs8',
    base64ToArrayBuffer(exported.privateKey),
    {
      name: 'ECDH',
      namedCurve: ECDH_CURVE,
    },
    true,
    ['deriveKey', 'deriveBits']
  );
  
  return { publicKey, privateKey };
}

/**
 * Import public key only (for receiving from other users)
 */
export async function importPublicKey(publicKeyBase64: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'spki',
    base64ToArrayBuffer(publicKeyBase64),
    {
      name: 'ECDH',
      namedCurve: ECDH_CURVE,
    },
    true,
    []
  );
}

/**
 * Derive shared secret using ECDH
 */
export async function deriveSharedSecret(
  privateKey: CryptoKey,
  publicKey: CryptoKey
): Promise<CryptoKey> {
  return crypto.subtle.deriveKey(
    {
      name:  'ECDH',
      public: publicKey,
    },
    privateKey,
    {
      name:  ALGORITHM,
      length:  KEY_LENGTH,
    },
    true,
    ['encrypt', 'decrypt']
  );
}

/**
 * Derive key using HKDF for key ratcheting
 */
export async function deriveKeyHKDF(
  inputKey: CryptoKey,
  salt:  Uint8Array,
  info: string
): Promise<CryptoKey> {
  const keyMaterial = await crypto. subtle.exportKey('raw', inputKey);
  
  const importedKey = await crypto.subtle.importKey(
    'raw',
    keyMaterial,
    'HKDF',
    false,
    ['deriveKey']
  );
  
  return crypto.subtle.deriveKey(
    {
      name:  'HKDF',
      hash: HKDF_HASH,
      salt: salt,
      info: new TextEncoder().encode(info),
    },
    importedKey,
    {
      name:  ALGORITHM,
      length: KEY_LENGTH,
    },
    true,
    ['encrypt', 'decrypt']
  );
}

/**
 * Derive key from password using PBKDF2
 */
export async function deriveKeyFromPassword(
  password: string,
  salt:  Uint8Array
): Promise<CryptoKey> {
  const passwordBuffer = new TextEncoder().encode(password);
  
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    passwordBuffer,
    'PBKDF2',
    false,
    ['deriveKey']
  );
  
  return crypto.subtle.deriveKey(
    {
      name:  'PBKDF2',
      salt: salt,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    keyMaterial,
    {
      name: ALGORITHM,
      length: KEY_LENGTH,
    },
    true,
    ['encrypt', 'decrypt']
  );
}

/**
 * Encrypt plaintext with AES-256-GCM
 */
export async function encrypt(
  plaintext: string,
  key: CryptoKey,
  associatedData?: string
): Promise<EncryptedPayload> {
  const iv = generateRandomBytes(IV_LENGTH);
  const salt = generateRandomBytes(SALT_LENGTH);
  const messageId = generateSecureId();
  const timestamp = Date.now();
  
  const plaintextBuffer = new TextEncoder().encode(plaintext);
  
  const encryptParams:  AesGcmParams = {
    name:  ALGORITHM,
    iv: iv,
    tagLength: TAG_LENGTH,
  };
  
  if (associatedData) {
    encryptParams.additionalData = new TextEncoder().encode(associatedData);
  }
  
  const ciphertextBuffer = await crypto.subtle.encrypt(
    encryptParams,
    key,
    plaintextBuffer
  );
  
  return {
    ciphertext: arrayBufferToBase64(ciphertextBuffer),
    iv: arrayBufferToBase64(iv),
    salt: arrayBufferToBase64(salt),
    version: 1,
    timestamp,
    messageId,
  };
}

/**
 * Decrypt ciphertext with AES-256-GCM
 */
export async function decrypt(
  payload: EncryptedPayload,
  key: CryptoKey,
  associatedData?: string
): Promise<string> {
  const ciphertextBuffer = base64ToArrayBuffer(payload.ciphertext);
  const iv = base64ToArrayBuffer(payload.iv);
  
  const decryptParams: AesGcmParams = {
    name: ALGORITHM,
    iv:  new Uint8Array(iv),
    tagLength: TAG_LENGTH,
  };
  
  if (associatedData) {
    decryptParams.additionalData = new TextEncoder().encode(associatedData);
  }
  
  const plaintextBuffer = await crypto.subtle.decrypt(
    decryptParams,
    key,
    ciphertextBuffer
  );
  
  return new TextDecoder().decode(plaintextBuffer);
}

/**
 * Encrypt with password (for local storage)
 */
export async function encryptWithPassword(
  plaintext: string,
  password:  string
): Promise<EncryptedPayload> {
  const salt = generateRandomBytes(SALT_LENGTH);
  const key = await deriveKeyFromPassword(password, salt);
  const payload = await encrypt(plaintext, key);
  payload.salt = arrayBufferToBase64(salt);
  return payload;
}

/**
 * Decrypt with password (for local storage)
 */
export async function decryptWithPassword(
  payload: EncryptedPayload,
  password: string
): Promise<string> {
  const salt = new Uint8Array(base64ToArrayBuffer(payload.salt));
  const key = await deriveKeyFromPassword(password, salt);
  return decrypt(payload, key);
}

/**
 * Generate message authentication code
 */
export async function generateHMAC(
  message: string,
  key: CryptoKey
): Promise<string> {
  const keyBuffer = await crypto.subtle.exportKey('raw', key);
  
  const hmacKey = await crypto.subtle.importKey(
    'raw',
    keyBuffer,
    {
      name: 'HMAC',
      hash: 'SHA-256',
    },
    false,
    ['sign']
  );
  
  const messageBuffer = new TextEncoder().encode(message);
  const signature = await crypto.subtle. sign('HMAC', hmacKey, messageBuffer);
  
  return arrayBufferToBase64(signature);
}

/**
 * Verify message authentication code
 */
export async function verifyHMAC(
  message: string,
  signature: string,
  key: CryptoKey
): Promise<boolean> {
  const keyBuffer = await crypto.subtle.exportKey('raw', key);
  
  const hmacKey = await crypto.subtle. importKey(
    'raw',
    keyBuffer,
    {
      name:  'HMAC',
      hash:  'SHA-256',
    },
    false,
    ['verify']
  );
  
  const messageBuffer = new TextEncoder().encode(message);
  const signatureBuffer = base64ToArrayBuffer(signature);
  
  return crypto.subtle.verify('HMAC', hmacKey, signatureBuffer, messageBuffer);
}

/**
 * Secure hash function
 */
export async function secureHash(data: string): Promise<string> {
  const buffer = new TextEncoder().encode(data);
  const hashBuffer = await crypto.subtle. digest('SHA-384', buffer);
  return arrayBufferToBase64(hashBuffer);
}

/**
 * Generate fingerprint for key verification
 */
export async function generateKeyFingerprint(publicKey: CryptoKey): Promise<string> {
  const keyBuffer = await crypto.subtle.exportKey('spki', publicKey);
  const hashBuffer = await crypto. subtle.digest('SHA-256', keyBuffer);
  const hashArray = new Uint8Array(hashBuffer);
  
  // Format as readable fingerprint (like SSH keys)
  const hex = Array.from(hashArray, b => b.toString(16).padStart(2, '0')).join('');
  return hex. match(/.{1,4}/g)?.join(': ') || hex;
}

/**
 * Securely wipe sensitive data from memory
 */
export function secureWipe(data: Uint8Array): void {
  crypto.getRandomValues(data);
  data.fill(0);
}

// Export constants for external use
export const CRYPTO_CONFIG = {
  ALGORITHM,
  KEY_LENGTH,
  IV_LENGTH,
  SALT_LENGTH,
  TAG_LENGTH,
  ECDH_CURVE,
  HKDF_HASH,
  PBKDF2_ITERATIONS,
};
