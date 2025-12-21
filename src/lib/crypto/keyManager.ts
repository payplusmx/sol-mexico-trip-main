/**
 * Enterprise Key Management System
 * Handles key storage, rotation, and session management
 */

import {
  generateKeyPair,
  exportKeyPair,
  importKeyPair,
  importPublicKey,
  deriveSharedSecret,
  deriveKeyHKDF,
  encryptWithPassword,
  decryptWithPassword,
  generateKeyFingerprint,
  generateRandomBytes,
  secureWipe,
  KeyPair,
  ExportedKeyPair,
} from './encryption';

const KEY_STORAGE_PREFIX = 'e2ee_';
const SESSION_KEY_TTL = 24 * 60 * 60 * 1000; // 24 hours
const KEY_ROTATION_INTERVAL = 7 * 24 * 60 * 60 * 1000; // 7 days

export interface StoredKeyData {
  keyPair: ExportedKeyPair;
  createdAt: number;
  rotatedAt:  number;
  fingerprint: string;
}

export interface SessionData {
  odid: string;
  sendingKey: string;
  receivingKey: string;
  chainIndex: number;
  createdAt: number;
  lastUsed: number;
}

export interface KeyVerification {
  fingerprint: string;
  verified: boolean;
  verifiedAt?:  number;
  verifiedBy?: string;
}

class KeyManager {
  private memoryKeys: Map<string, CryptoKey> = new Map();
  private sessions: Map<string, SessionData> = new Map();
  private masterKey: CryptoKey | null = null;
  private initialized: boolean = false;

  /**
   * Initialize key manager with user credentials
   */
  async initialize(userId: string, password:  string): Promise<void> {
    if (this.initialized) return;

    try {
      // Derive master key from password
      const salt = this.getOrCreateSalt(userId);
      const encoder = new TextEncoder();
      const keyMaterial = await crypto.subtle.importKey(
        'raw',
        encoder. encode(password),
        'PBKDF2',
        false,
        ['deriveKey']
      );

      this.masterKey = await crypto.subtle.deriveKey(
        {
          name: 'PBKDF2',
          salt:  salt,
          iterations:  310000,
          hash: 'SHA-256',
        },
        keyMaterial,
        { name: 'AES-GCM', length: 256 },
        false,
        ['encrypt', 'decrypt']
      );

      // Load or generate identity key pair
      await this.loadOrGenerateIdentityKey(userId);
      
      // Load existing sessions
      await this.loadSessions(userId);
      
      this.initialized = true;
    } catch (error) {
      console. error('Failed to initialize key manager:', error);
      throw new Error('Key manager initialization failed');
    }
  }

  /**
   * Get or create salt for user
   */
  private getOrCreateSalt(userId: string): Uint8Array {
    const saltKey = `${KEY_STORAGE_PREFIX}salt_${userId}`;
    const storedSalt = localStorage.getItem(saltKey);
    
    if (storedSalt) {
      return new Uint8Array(JSON.parse(storedSalt));
    }
    
    const salt = generateRandomBytes(32);
    localStorage.setItem(saltKey, JSON.stringify(Array.from(salt)));
    return salt;
  }

  /**
   * Load or generate identity key pair
   */
  private async loadOrGenerateIdentityKey(userId: string): Promise<KeyPair> {
    const storageKey = `${KEY_STORAGE_PREFIX}identity_${userId}`;
    const stored = localStorage.getItem(storageKey);

    if (stored) {
      try {
        const encrypted = JSON.parse(stored);
        const decrypted = await this.decryptStoredKey(encrypted);
        const keyData:  StoredKeyData = JSON.parse(decrypted);
        
        // Check if rotation is needed
        if (Date.now() - keyData.rotatedAt > KEY_ROTATION_INTERVAL) {
          return this.rotateIdentityKey(userId, keyData);
        }
        
        const keyPair = await importKeyPair(keyData.keyPair);
        this.memoryKeys. set(`identity_${userId}`, keyPair. privateKey);
        return keyPair;
      } catch (error) {
        console.error('Failed to load identity key, generating new:', error);
      }
    }

    return this.generateAndStoreIdentityKey(userId);
  }

  /**
   * Generate and store new identity key
   */
  private async generateAndStoreIdentityKey(userId: string): Promise<KeyPair> {
    const keyPair = await generateKeyPair();
    const exported = await exportKeyPair(keyPair);
    const fingerprint = await generateKeyFingerprint(keyPair.publicKey);
    
    const keyData:  StoredKeyData = {
      keyPair: exported,
      createdAt:  Date.now(),
      rotatedAt:  Date.now(),
      fingerprint,
    };

    await this.storeEncryptedKey(`identity_${userId}`, keyData);
    this.memoryKeys. set(`identity_${userId}`, keyPair.privateKey);
    
    return keyPair;
  }

  /**
   * Rotate identity key while maintaining continuity
   */
  private async rotateIdentityKey(userId: string, oldKeyData:  StoredKeyData): Promise<KeyPair> {
    const newKeyPair = await generateKeyPair();
    const exported = await exportKeyPair(newKeyPair);
    const fingerprint = await generateKeyFingerprint(newKeyPair.publicKey);
    
    // Archive old key
    const archiveKey = `${KEY_STORAGE_PREFIX}archive_${userId}_${Date.now()}`;
    localStorage.setItem(archiveKey, JSON. stringify(oldKeyData));
    
    const keyData: StoredKeyData = {
      keyPair: exported,
      createdAt: oldKeyData.createdAt,
      rotatedAt: Date. now(),
      fingerprint,
    };

    await this. storeEncryptedKey(`identity_${userId}`, keyData);
    this.memoryKeys.set(`identity_${userId}`, newKeyPair.privateKey);
    
    return newKeyPair;
  }

  /**
   * Encrypt and store key data
   */
  private async storeEncryptedKey(key: string, data:  StoredKeyData): Promise<void> {
    if (!this.masterKey) throw new Error('Key manager not initialized');
    
    const plaintext = JSON.stringify(data);
    const iv = generateRandomBytes(12);
    const encoder = new TextEncoder();
    
    const ciphertext = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      this.masterKey,
      encoder.encode(plaintext)
    );
    
    const encrypted = {
      ciphertext: Array.from(new Uint8Array(ciphertext)),
      iv: Array. from(iv),
    };
    
    localStorage.setItem(`${KEY_STORAGE_PREFIX}${key}`, JSON.stringify(encrypted));
  }

  /**
   * Decrypt stored key data
   */
  private async decryptStoredKey(encrypted: { ciphertext: number[]; iv: number[] }): Promise<string> {
    if (!this.masterKey) throw new Error('Key manager not initialized');
    
    const ciphertext = new Uint8Array(encrypted.ciphertext);
    const iv = new Uint8Array(encrypted.iv);
    
    const plaintext = await crypto. subtle.decrypt(
      { name: 'AES-GCM', iv },
      this.masterKey,
      ciphertext
    );
    
    return new TextDecoder().decode(plaintext);
  }

  /**
   * Get or create session with another user
   */
  async getOrCreateSession(userId: string, recipientId: string, recipientPublicKey: string): Promise<CryptoKey> {
    const sessionId = this.getSessionId(userId, recipientId);
    
    // Check memory cache
    const cachedKey = this.memoryKeys.get(`session_${sessionId}`);
    if (cachedKey) {
      this.updateSessionLastUsed(sessionId);
      return cachedKey;
    }
    
    // Check stored sessions
    const storedSession = this.sessions. get(sessionId);
    if (storedSession && Date.now() - storedSession.createdAt < SESSION_KEY_TTL) {
      const key = await this.importSessionKey(storedSession.sendingKey);
      this.memoryKeys.set(`session_${sessionId}`, key);
      this.updateSessionLastUsed(sessionId);
      return key;
    }
    
    // Create new session
    return this.createSession(userId, recipientId, recipientPublicKey);
  }

  /**
   * Create new session with key exchange
   */
  private async createSession(userId: string, recipientId: string, recipientPublicKey: string): Promise<CryptoKey> {
    const sessionId = this. getSessionId(userId, recipientId);
    const privateKey = this.memoryKeys.get(`identity_${userId}`);
    
    if (!privateKey) throw new Error('Identity key not found');
    
    const recipientKey = await importPublicKey(recipientPublicKey);
    const sharedSecret = await deriveSharedSecret(privateKey, recipientKey);
    
    // Derive session keys using HKDF
    const salt = generateRandomBytes(32);
    const sendingKey = await deriveKeyHKDF(sharedSecret, salt, `${userId}_to_${recipientId}`);
    const receivingKey = await deriveKeyHKDF(sharedSecret, salt, `${recipientId}_to_${userId}`);
    
    // Export and store session
    const sendingKeyRaw = await crypto.subtle.exportKey('raw', sendingKey);
    const receivingKeyRaw = await crypto. subtle.exportKey('raw', receivingKey);
    
    const sessionData: SessionData = {
      odid: recipientId,
      sendingKey: btoa(String.fromCharCode(... new Uint8Array(sendingKeyRaw))),
      receivingKey: btoa(String.fromCharCode(...new Uint8Array(receivingKeyRaw))),
      chainIndex:  0,
      createdAt: Date.now(),
      lastUsed: Date.now(),
    };
    
    this.sessions.set(sessionId, sessionData);
    this.memoryKeys.set(`session_${sessionId}`, sendingKey);
    this.memoryKeys. set(`session_${sessionId}_recv`, receivingKey);
    
    await this.saveSessions(userId);
    
    return sendingKey;
  }

  /**
   * Import session key from stored format
   */
  private async importSessionKey(keyBase64: string): Promise<CryptoKey> {
    const keyBuffer = Uint8Array.from(atob(keyBase64), c => c.charCodeAt(0));
    return crypto.subtle.importKey(
      'raw',
      keyBuffer,
      { name: 'AES-GCM', length: 256 },
      true,
      ['encrypt', 'decrypt']
    );
  }

  /**
   * Get session ID for two users
   */
  private getSessionId(userId1: string, userId2: string): string {
    return [userId1, userId2].sort().join('_');
  }

  /**
   * Update session last used timestamp
   */
  private updateSessionLastUsed(sessionId: string): void {
    const session = this.sessions. get(sessionId);
    if (session) {
      session.lastUsed = Date.now();
    }
  }

  /**
   * Load sessions from storage
   */
  private async loadSessions(userId: string): Promise<void> {
    const storageKey = `${KEY_STORAGE_PREFIX}sessions_${userId}`;
    const stored = localStorage. getItem(storageKey);
    
    if (stored) {
      try {
        const encrypted = JSON.parse(stored);
        const decrypted = await this.decryptStoredKey(encrypted);
        const sessions:  SessionData[] = JSON.parse(decrypted);
        
        // Filter expired sessions
        const validSessions = sessions. filter(s => Date.now() - s.createdAt < SESSION_KEY_TTL);
        validSessions.forEach(s => this.sessions. set(this.getSessionId(userId, s.odid), s));
      } catch (error) {
        console. error('Failed to load sessions:', error);
      }
    }
  }

  /**
   * Save sessions to storage
   */
  private async saveSessions(userId: string): Promise<void> {
    if (!this.masterKey) return;
    
    const sessionsArray = Array.from(this.sessions.values());
    const plaintext = JSON.stringify(sessionsArray);
    const iv = generateRandomBytes(12);
    const encoder = new TextEncoder();
    
    const ciphertext = await crypto.subtle. encrypt(
      { name: 'AES-GCM', iv },
      this.masterKey,
      encoder.encode(plaintext)
    );
    
    const encrypted = {
      ciphertext: Array.from(new Uint8Array(ciphertext)),
      iv: Array.from(iv),
    };
    
    localStorage.setItem(`${KEY_STORAGE_PREFIX}sessions_${userId}`, JSON.stringify(encrypted));
  }

  /**
   * Get public key for sharing
   */
  async getPublicKey(userId: string): Promise<string> {
    const storageKey = `${KEY_STORAGE_PREFIX}identity_${userId}`;
    const stored = localStorage.getItem(storageKey);
    
    if (stored) {
      const encrypted = JSON.parse(stored);
      const decrypted = await this.decryptStoredKey(encrypted);
      const keyData: StoredKeyData = JSON. parse(decrypted);
      return keyData.keyPair.publicKey;
    }
    
    throw new Error('Identity key not found');
  }

  /**
   * Get key fingerprint for verification
   */
  async getFingerprint(userId:  string): Promise<string> {
    const storageKey = `${KEY_STORAGE_PREFIX}identity_${userId}`;
    const stored = localStorage. getItem(storageKey);
    
    if (stored) {
      const encrypted = JSON.parse(stored);
      const decrypted = await this.decryptStoredKey(encrypted);
      const keyData: StoredKeyData = JSON.parse(decrypted);
      return keyData. fingerprint;
    }
    
    throw new Error('Identity key not found');
  }

  /**
   * Verify another user's key fingerprint
   */
  async verifyUserKey(userId: string, expectedFingerprint: string): Promise<boolean> {
    const publicKey = await importPublicKey(await this.getPublicKey(userId));
    const actualFingerprint = await generateKeyFingerprint(publicKey);
    return actualFingerprint === expectedFingerprint;
  }

  /**
   * Clear all keys and sessions (logout)
   */
  async clearAll(userId: string): Promise<void> {
    // Clear memory
    this.memoryKeys.forEach((_, key) => {
      this.memoryKeys. delete(key);
    });
    this.sessions.clear();
    this.masterKey = null;
    this.initialized = false;
    
    // Clear storage (keep archived keys for recovery)
    const keysToRemove = Object.keys(localStorage).filter(
      key => key. startsWith(KEY_STORAGE_PREFIX) && !key.includes('archive')
    );
    keysToRemove.forEach(key => localStorage.removeItem(key));
  }

  /**
   * Check if key manager is initialized
   */
  isInitialized(): boolean {
    return this.initialized;
  }
}

// Singleton instance
export const keyManager = new KeyManager();
