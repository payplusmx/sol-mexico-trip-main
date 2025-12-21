/**
 * Enterprise-Grade End-to-End Encryption Service
 */

// Types
export interface EncryptedData {
  ciphertext: string;
  iv: string;
  timestamp: number;
  version: string;
}

export interface KeyPair {
  publicKey: CryptoKey;
  privateKey: CryptoKey;
}

export interface DerivedKeyResult {
  key: CryptoKey;
  salt: string;
}

// Constants
const ENCRYPTION_VERSION = '1.0.0';
const AES_ALGORITHM = 'AES-GCM';
const AES_KEY_LENGTH = 256;
const IV_LENGTH = 12;
const SALT_LENGTH = 32;
const PBKDF2_ITERATIONS = 210000;
const HASH_ALGORITHM = 'SHA-256';
const MAX_ENCRYPT_SIZE = 10 * 1024 * 1024;
const MAX_OPERATIONS_PER_MINUTE = 100;
const RATE_LIMIT_WINDOW = 60000;
const SHARED_SECRET_LENGTH = 32;

const rateLimitMap = new Map<string, { count: number; resetTime: number }>();

export class EncryptionService {
  private static instance: EncryptionService;
  private keyCache: Map<string, { key: CryptoKey; expires: number }>;
  private secretCache: Map<string, { secret: string; expires: number }>;
  private readonly CACHE_TTL = 5 * 60 * 1000;

  private constructor() {
    this.keyCache = new Map();
    this.secretCache = new Map();
    this.startCacheCleanup();
  }

  public static getInstance(): EncryptionService {
    if (!EncryptionService.instance) {
      EncryptionService.instance = new EncryptionService();
    }
    return EncryptionService.instance;
  }

  generateSharedSecret(): string {
    try {
      const secretBytes = crypto.getRandomValues(new Uint8Array(SHARED_SECRET_LENGTH));
      const secret = this.arrayToBase64(secretBytes);
      this.logAudit('shared_secret_generated', { length: SHARED_SECRET_LENGTH });
      return secret;
    } catch (error) {
      this.handleError('Failed to generate shared secret', error);
      throw new Error('Shared secret generation failed');
    }
  }

  async encryptWithSecret(text: string, secret: string): Promise<string> {
    this.validateInput(text, 'text');
    this.validateInput(secret, 'secret');
    this.checkRateLimit('encrypt');

    try {
      const key = await this.secretToKey(secret);
      const encryptedData = await this.encrypt(text, key);
      return JSON.stringify(encryptedData);
    } catch (error) {
      this.handleError('Encryption with secret failed', error);
      throw new Error('Encryption failed');
    }
  }

  async decryptWithSecret(encryptedText: string, secret: string): Promise<string> {
    this. validateInput(encryptedText, 'encryptedText');
    this.validateInput(secret, 'secret');
    this.checkRateLimit('decrypt');

    try {
      const key = await this.secretToKey(secret);
      
      let encryptedData: EncryptedData;
      try {
        encryptedData = JSON.parse(encryptedText);
      } catch {
        return await this.decryptLegacy(encryptedText, key);
      }
      
      return await this.decrypt(encryptedData, key);
    } catch (error) {
      this.handleError('Decryption with secret failed', error);
      throw new Error('Decryption failed - data may be corrupted');
    }
  }

  private async secretToKey(secret: string): Promise<CryptoKey> {
    const cached = this.secretCache.get(secret);
    if (cached && cached.expires > Date.now()) {
      return await this.importKey(cached.secret);
    }

    try {
      const secretBytes = this.base64ToArray(secret);
      
      const baseKey = await crypto.subtle.importKey(
        'raw',
        secretBytes as unknown as ArrayBuffer,
        'HKDF',
        false,
        ['deriveKey']
      );

      const salt = new Uint8Array(16);
      const info = new TextEncoder().encode('message-encryption');

      const key = await crypto.subtle.deriveKey(
        {
          name: 'HKDF',
          hash: HASH_ALGORITHM,
          salt: salt as unknown as ArrayBuffer,
          info: info as unknown as ArrayBuffer,
        },
        baseKey,
        {
          name: AES_ALGORITHM,
          length: AES_KEY_LENGTH,
        },
        true,
        ['encrypt', 'decrypt']
      );

      const exported = await this.exportKey(key);
      this.secretCache.set(secret, {
        secret: exported,
        expires: Date.now() + this.CACHE_TTL,
      });

      return key;
    } catch (error) {
      this.handleError('Secret to key conversion failed', error);
      throw new Error('Invalid secret');
    }
  }

  async generateKey(): Promise<CryptoKey> {
    try {
      const key = await crypto.subtle.generateKey(
        {
          name:  AES_ALGORITHM,
          length: AES_KEY_LENGTH,
        },
        true,
        ['encrypt', 'decrypt']
      );

      this.logAudit('key_generated', { algorithm: AES_ALGORITHM });
      return key;
    } catch (error) {
      this.handleError('Failed to generate encryption key', error);
      throw new Error('Key generation failed');
    }
  }

  async deriveKey(password: string, salt?: Uint8Array): Promise<DerivedKeyResult> {
    this.validatePassword(password);

    const actualSalt = salt || this.generateSalt();
    const cacheKey = await this.hashPassword(password + this.arrayToBase64(actualSalt));

    const cached = this.keyCache.get(cacheKey);
    if (cached && cached. expires > Date.now()) {
      return {
        key: cached.key,
        salt: this.arrayToBase64(actualSalt),
      };
    }

    try {
      const encoder = new TextEncoder();
      const keyMaterial = await crypto.subtle.importKey(
        'raw',
        encoder.encode(password),
        'PBKDF2',
        false,
        ['deriveKey']
      );

      const key = await crypto.subtle.deriveKey(
        {
          name: 'PBKDF2',
          salt: actualSalt as unknown as ArrayBuffer,
          iterations: PBKDF2_ITERATIONS,
          hash: HASH_ALGORITHM,
        },
        keyMaterial,
        {
          name: AES_ALGORITHM,
          length: AES_KEY_LENGTH,
        },
        true,
        ['encrypt', 'decrypt']
      );

      this.keyCache.set(cacheKey, {
        key,
        expires: Date.now() + this.CACHE_TTL,
      });

      this.logAudit('key_derived', { iterations: PBKDF2_ITERATIONS });

      return {
        key,
        salt: this.arrayToBase64(actualSalt),
      };
    } catch (error) {
      this.handleError('Failed to derive key', error);
      throw new Error('Key derivation failed');
    }
  }

  async encrypt(text: string, key: CryptoKey): Promise<EncryptedData> {
    this.validateInput(text, 'text');

    const textSize = new TextEncoder().encode(text).length;
    if (textSize > MAX_ENCRYPT_SIZE) {
      throw new Error(`Text exceeds maximum size of ${MAX_ENCRYPT_SIZE} bytes`);
    }

    try {
      const encoder = new TextEncoder();
      const iv = this.generateIV();
      
      const encrypted = await crypto.subtle.encrypt(
        {
          name: AES_ALGORITHM,
          iv: iv as unknown as ArrayBuffer,
        },
        key,
        encoder.encode(text)
      );

      const result:  EncryptedData = {
        ciphertext: this.arrayToBase64(new Uint8Array(encrypted)),
        iv: this.arrayToBase64(iv),
        timestamp:  Date.now(),
        version: ENCRYPTION_VERSION,
      };

      this.logAudit('encryption_success', { size: textSize });
      return result;
    } catch (error) {
      this.handleError('Encryption failed', error);
      throw new Error('Encryption operation failed');
    }
  }

  async decrypt(encryptedData: EncryptedData, key: CryptoKey): Promise<string> {
    try {
      const iv = this.base64ToArray(encryptedData.iv);
      const ciphertext = this. base64ToArray(encryptedData.ciphertext);

      if (iv.length !== IV_LENGTH) {
        throw new Error('Invalid IV length');
      }

      const decrypted = await crypto.subtle. decrypt(
        {
          name: AES_ALGORITHM,
          iv: iv as unknown as ArrayBuffer,
        },
        key,
        ciphertext as unknown as ArrayBuffer
      );

      const result = new TextDecoder().decode(decrypted);
      this.logAudit('decryption_success', { version: encryptedData.version });

      return result;
    } catch (error) {
      this.handleError('Decryption failed', error);
      throw new Error('Decryption failed - data may be corrupted or key is incorrect');
    }
  }

  private async decryptLegacy(encryptedText: string, key: CryptoKey): Promise<string> {
    try {
      const combined = this.base64ToArray(encryptedText);
      const encryptedData:  EncryptedData = {
        ciphertext: this.arrayToBase64(combined. slice(IV_LENGTH)),
        iv: this.arrayToBase64(combined. slice(0, IV_LENGTH)),
        timestamp: Date.now(),
        version: '0.0.0',
      };
      return await this.decrypt(encryptedData, key);
    } catch (error) {
      this.handleError('Legacy decryption failed', error);
      throw new Error('Failed to decrypt legacy format');
    }
  }

  async hashPassword(password: string): Promise<string> {
    this.validatePassword(password);

    try {
      const encoder = new TextEncoder();
      const data = encoder.encode(password);
      const hashBuffer = await crypto.subtle.digest(HASH_ALGORITHM, data);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      return hashArray.map(b => b. toString(16).padStart(2, '0')).join('');
    } catch (error) {
      this.handleError('Password hashing failed', error);
      throw new Error('Hash operation failed');
    }
  }

  generateSalt(): Uint8Array {
    return crypto.getRandomValues(new Uint8Array(SALT_LENGTH));
  }

  private generateIV(): Uint8Array {
    return crypto.getRandomValues(new Uint8Array(IV_LENGTH));
  }

  async exportKey(key: CryptoKey): Promise<string> {
    try {
      const exported = await crypto.subtle.exportKey('raw', key);
      return this.arrayToBase64(new Uint8Array(exported));
    } catch (error) {
      this.handleError('Key export failed', error);
      throw new Error('Failed to export key');
    }
  }

  async importKey(keyData: string): Promise<CryptoKey> {
    try {
      const keyArray = this.base64ToArray(keyData);
      return await crypto.subtle.importKey(
        'raw',
        keyArray as unknown as ArrayBuffer,
        {
          name: AES_ALGORITHM,
          length: AES_KEY_LENGTH,
        },
        true,
        ['encrypt', 'decrypt']
      );
    } catch (error) {
      this.handleError('Key import failed', error);
      throw new Error('Failed to import key');
    }
  }

  clearCache(): void {
    this.keyCache.clear();
    this.secretCache.clear();
    this.logAudit('cache_cleared', {});
  }

  private arrayToBase64(array: Uint8Array): string {
    let binary = '';
    for (let i = 0; i < array.length; i++) {
      binary += String.fromCharCode(array[i]);
    }
    return btoa(binary);
  }

  private base64ToArray(base64: string): Uint8Array {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }

  private validateInput(value: any, name: string): void {
    if (value === null || value === undefined) {
      throw new Error(`${name} cannot be null or undefined`);
    }
    if (typeof value === 'string' && value.length === 0) {
      throw new Error(`${name} cannot be empty`);
    }
  }

  private validatePassword(password: string): void {
    if (!password || typeof password !== 'string') {
      throw new Error('Password must be a non-empty string');
    }
    if (password.length < 8) {
      throw new Error('Password must be at least 8 characters long');
    }
  }

  private checkRateLimit(operation: string): void {
    const now = Date.now();
    const limit = rateLimitMap.get(operation);

    if (limit) {
      if (now < limit.resetTime) {
        if (limit.count >= MAX_OPERATIONS_PER_MINUTE) {
          throw new Error('Rate limit exceeded.  Please try again later.');
        }
        limit.count++;
      } else {
        rateLimitMap.set(operation, { count: 1, resetTime:  now + RATE_LIMIT_WINDOW });
      }
    } else {
      rateLimitMap.set(operation, { count: 1, resetTime: now + RATE_LIMIT_WINDOW });
    }
  }

  private startCacheCleanup(): void {
    setInterval(() => {
      const now = Date.now();
      for (const [key, value] of this.keyCache. entries()) {
        if (value.expires < now) {
          this.keyCache.delete(key);
        }
      }
      for (const [key, value] of this.secretCache.entries()) {
        if (value.expires < now) {
          this.secretCache.delete(key);
        }
      }
    }, 60000);
  }

  private logAudit(event: string, metadata:  Record<string, any>): void {
    if (import.meta.env.DEV) {
      console.log(`[EncryptionService] ${event}`, metadata);
    }
  }

  private handleError(message: string, error:  unknown): void {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console. error(`[EncryptionService] ${message}: `, errorMessage);
  }
}

export const encryptionService = {
  generateKey:  () => EncryptionService.getInstance().generateKey(),
  deriveKey: (password: string, salt?: Uint8Array) => 
    EncryptionService. getInstance().deriveKey(password, salt).then(r => r.key),
  encrypt: async (text: string, key: CryptoKey) => {
    const result = await EncryptionService. getInstance().encrypt(text, key);
    const service = EncryptionService.getInstance();
    const iv = service['base64ToArray'](result.iv);
    const ciphertext = service['base64ToArray'](result.ciphertext);
    const combined = new Uint8Array(iv.length + ciphertext.length);
    combined.set(iv);
    combined.set(ciphertext, iv.length);
    return service['arrayToBase64'](combined);
  },
  decrypt: async (encryptedText: string, key: CryptoKey) => {
    const service = EncryptionService.getInstance();
    const combined = service['base64ToArray'](encryptedText);
    const encryptedData = {
      ciphertext: service['arrayToBase64'](combined.slice(IV_LENGTH)),
      iv: service['arrayToBase64'](combined.slice(0, IV_LENGTH)),
      timestamp: Date.now(),
      version: '0.0.0',
    };
    return service. decrypt(encryptedData, key);
  },
  hashPassword: (password: string) => EncryptionService.getInstance().hashPassword(password),
  generateSalt: () => EncryptionService.getInstance().generateSalt(),
};

export default EncryptionService;