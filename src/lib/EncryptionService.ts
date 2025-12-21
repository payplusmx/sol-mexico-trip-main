import nacl from 'tweetnacl';
import { encodeBase64, decodeBase64, encodeUTF8, decodeUTF8 } from 'tweetnacl-util';

export class EncryptionService {
  private static instance: EncryptionService;
  private keyPair: nacl.BoxKeyPair | null = null;

  private constructor() {}

  static getInstance(): EncryptionService {
    if (!EncryptionService.instance) {
      EncryptionService.instance = new EncryptionService();
    }
    return EncryptionService.instance;
  }

  generateKeyPair(): { publicKey: string; privateKey: string } {
    this.keyPair = nacl. box.keyPair();
    return {
      publicKey: encodeBase64(this.keyPair.publicKey),
      privateKey: encodeBase64(this.keyPair.secretKey),
    };
  }

  loadKeyPair(privateKey: string) {
    const secretKey = decodeBase64(privateKey);
    const publicKey = nacl.box.keyPair.fromSecretKey(secretKey). publicKey;
    this.keyPair = { publicKey, secretKey };
  }

  encrypt(message: string, recipientPublicKey: string): string {
    if (!this.keyPair) throw new Error('Key pair not initialized');

    const nonce = nacl.randomBytes(nacl. box.nonceLength);
    const messageUint8 = encodeUTF8(message);
    const recipientPublicKeyUint8 = decodeBase64(recipientPublicKey);

    const encrypted = nacl.box(
      messageUint8,
      nonce,
      recipientPublicKeyUint8,
      this.keyPair.secretKey
    );

    if (!encrypted) throw new Error('Encryption failed');

    const fullMessage = new Uint8Array(nonce.length + encrypted.length);
    fullMessage.set(nonce);
    fullMessage.set(encrypted, nonce.length);

    return encodeBase64(fullMessage);
  }

  decrypt(encryptedMessage: string, senderPublicKey: string): string {
    if (!this.keyPair) throw new Error('Key pair not initialized');

    const messageWithNonceAsUint8Array = decodeBase64(encryptedMessage);
    const nonce = messageWithNonceAsUint8Array. slice(0, nacl.box.nonceLength);
    const message = messageWithNonceAsUint8Array.slice(nacl.box.nonceLength);
    const senderPublicKeyUint8 = decodeBase64(senderPublicKey);

    const decrypted = nacl.box. open(
      message,
      nonce,
      senderPublicKeyUint8,
      this.keyPair.secretKey
    );

    if (!decrypted) throw new Error('Failed to decrypt message');

    return decodeUTF8(decrypted);
  }

  generateSharedSecret(): string {
    const secret = nacl.randomBytes(32);
    return encodeBase64(secret);
  }

  encryptWithSecret(message: string, secret: string): string {
    const nonce = nacl.randomBytes(nacl.secretbox.nonceLength);
    const messageUint8 = encodeUTF8(message);
    const secretUint8 = decodeBase64(secret);

    const encrypted = nacl.secretbox(messageUint8, nonce, secretUint8);

    if (! encrypted) throw new Error('Encryption failed');

    const fullMessage = new Uint8Array(nonce.length + encrypted.length);
    fullMessage.set(nonce);
    fullMessage.set(encrypted, nonce.length);

    return encodeBase64(fullMessage);
  }

  decryptWithSecret(encryptedMessage: string, secret: string): string {
    try {
      const messageWithNonceAsUint8Array = decodeBase64(encryptedMessage);
      const nonce = messageWithNonceAsUint8Array.slice(0, nacl.secretbox.nonceLength);
      const message = messageWithNonceAsUint8Array. slice(nacl.secretbox. nonceLength);
      const secretUint8 = decodeBase64(secret);

      const decrypted = nacl.secretbox.open(message, nonce, secretUint8);

      if (!decrypted) throw new Error('Failed to decrypt message');

      return decodeUTF8(decrypted);
    } catch (error) {
      console.error('Decryption error:', error);
      return '[Encrypted Message]';
    }
  }

  encryptFile(fileBuffer: ArrayBuffer, secret: string): Uint8Array {
    const nonce = nacl.randomBytes(nacl.secretbox.nonceLength);
    const fileUint8 = new Uint8Array(fileBuffer);
    const secretUint8 = decodeBase64(secret);

    const encrypted = nacl.secretbox(fileUint8, nonce, secretUint8);

    if (!encrypted) throw new Error('File encryption failed');

    const fullData = new Uint8Array(nonce.length + encrypted.length);
    fullData.set(nonce);
    fullData.set(encrypted, nonce.length);

    return fullData;
  }

  decryptFile(encryptedData: Uint8Array, secret: string): Uint8Array {
    const nonce = encryptedData.slice(0, nacl.secretbox.nonceLength);
    const data = encryptedData.slice(nacl.secretbox.nonceLength);
    const secretUint8 = decodeBase64(secret);

    const decrypted = nacl.secretbox.open(data, nonce, secretUint8);

    if (!decrypted) throw new Error('Failed to decrypt file');

    return decrypted;
  }
}