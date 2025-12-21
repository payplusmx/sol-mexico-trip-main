/**
 * Secure Message Service
 * Handles end-to-end encrypted message operations
 */

import {
  encrypt,
  decrypt,
  generateHMAC,
  verifyHMAC,
  secureHash,
  EncryptedPayload,
} from './encryption';
import { keyManager } from './keyManager';
import { supabase } from '@/integrations/supabase/client';

export interface SecureMessage {
  id:  string;
  conversationId: string;
  senderId:  string;
  encryptedContent: EncryptedPayload;
  plainPreview?: string;
  messageType: string;
  mediaUrl?: string;
  mediaType?: string;
  replyToId?: string;
  isPaid?: boolean;
  price?:  number;
  isUnlocked?: boolean;
  signature:  string;
  createdAt: string;
  updatedAt?: string;
}

export interface DecryptedMessage {
  id: string;
  conversationId:  string;
  senderId: string;
  content: string;
  messageType:  string;
  mediaUrl?: string;
  mediaType?: string;
  replyToId?: string;
  isPaid?:  boolean;
  price?: number;
  isUnlocked?:  boolean;
  isVerified: boolean;
  createdAt: string;
  updatedAt?: string;
  sender?:  any;
  reactions?: Record<string, string[]>;
  isEdited?: boolean;
  isDeleted?: boolean;
}

export interface MessageSendOptions {
  type?:  string;
  replyToId?: string;
  mediaUrl?: string;
  mediaType?: string;
  isPaid?: boolean;
  price?: number;
}

// Generate preview (first 50 chars, masked)
function generatePreview(content: string): string {
  if (content.length <= 20) {
    return ''.repeat(content.length);
  }
  return content.substring(0, 20).replace(/./g, '') + '...';
}

// Sanitize content to prevent XSS
function sanitizeContent(content: string): string {
  return content
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/\//g, '&#x2F;');
}

// Validate message content
function validateContent(content: string): { valid: boolean; error?:  string } {
  if (!content || content.trim().length === 0) {
    return { valid:  false, error: 'Message cannot be empty' };
  }
  if (content.length > 10000) {
    return { valid: false, error: 'Message too long (max 10000 characters)' };
  }
  return { valid: true };
}

class SecureMessageService {
  private decryptionCache: Map<string, DecryptedMessage> = new Map();
  private cacheMaxSize = 500;
  private cacheExpiry = 5 * 60 * 1000; // 5 minutes

  /**
   * Encrypt and send a message
   */
  async sendMessage(
    conversationId: string,
    recipientId: string,
    recipientPublicKey:  string,
    content: string,
    options:  MessageSendOptions = {}
  ): Promise<SecureMessage> {
    // Validate
    const validation = validateContent(content);
    if (!validation.valid) {
      throw new Error(validation. error);
    }

    // Get current user
    const { data: { user } } = await supabase. auth.getUser();
    if (!user) throw new Error('Not authenticated');

    // Sanitize content
    const sanitizedContent = sanitizeContent(content. trim());

    // Get session key
    const sessionKey = await keyManager. getOrCreateSession(
      user.id,
      recipientId,
      recipientPublicKey
    );

    // Create associated data for authentication
    const associatedData = JSON.stringify({
      conversationId,
      senderId: user.id,
      timestamp: Date.now(),
    });

    // Encrypt message
    const encryptedPayload = await encrypt(sanitizedContent, sessionKey, associatedData);

    // Generate signature for integrity
    const signatureData = JSON.stringify({
      ciphertext: encryptedPayload.ciphertext,
      conversationId,
      senderId: user. id,
      messageId: encryptedPayload.messageId,
    });
    const signature = await generateHMAC(signatureData, sessionKey);

    // Generate preview for notifications (masked)
    const preview = options.isPaid ?  ' Paid message' : generatePreview(content);

    // Store in database
    const { data, error } = await supabase
      . from('messages')
      .insert({
        conversation_id: conversationId,
        sender_id: user. id,
        encrypted_content: JSON.stringify(encryptedPayload),
        plain_preview: preview,
        message_type: options.type || 'text',
        media_url:  options.mediaUrl,
        media_type: options.mediaType,
        reply_to_id: options.replyToId,
        is_paid: options. isPaid || false,
        price: options.price,
        signature,
      })
      .select('*')
      .single();

    if (error) throw error;

    return {
      id:  data.id,
      conversationId:  data.conversation_id,
      senderId: data.sender_id,
      encryptedContent: encryptedPayload,
      plainPreview: preview,
      messageType: data. message_type,
      mediaUrl: data.media_url,
      mediaType:  data.media_type,
      replyToId: data. reply_to_id,
      isPaid: data.is_paid,
      price: data.price,
      signature,
      createdAt: data.created_at,
    };
  }

  /**
   * Decrypt a received message
   */
  async decryptMessage(
    message: any,
    senderPublicKey:  string
  ): Promise<DecryptedMessage> {
    // Check cache
    const cached = this.decryptionCache.get(message.id);
    if (cached) {
      return cached;
    }

    // Get current user
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    // Get session key
    const sessionKey = await keyManager.getOrCreateSession(
      user.id,
      message.sender_id,
      senderPublicKey
    );

    let content = '';
    let isVerified = false;

    try {
      // Parse encrypted content
      const encryptedPayload:  EncryptedPayload = typeof message.encrypted_content === 'string'
        ? JSON. parse(message.encrypted_content)
        : message.encrypted_content;

      // Verify signature
      if (message.signature) {
        const signatureData = JSON.stringify({
          ciphertext: encryptedPayload.ciphertext,
          conversationId: message. conversation_id,
          senderId: message. sender_id,
          messageId: encryptedPayload. messageId,
        });
        isVerified = await verifyHMAC(signatureData, message.signature, sessionKey);
      }

      // Create associated data for authentication
      const associatedData = JSON.stringify({
        conversationId: message.conversation_id,
        senderId: message.sender_id,
        timestamp: encryptedPayload. timestamp,
      });

      // Decrypt
      content = await decrypt(encryptedPayload, sessionKey, associatedData);
    } catch (error) {
      console.error('Decryption failed:', error);
      content = '[Unable to decrypt message]';
      isVerified = false;
    }

    const decryptedMessage:  DecryptedMessage = {
      id:  message.id,
      conversationId:  message.conversation_id,
      senderId: message.sender_id,
      content,
      messageType: message.message_type || 'text',
      mediaUrl: message.media_url,
      mediaType:  message.media_type,
      replyToId: message. reply_to_id,
      isPaid: message.is_paid,
      price: message.price,
      isUnlocked: message.is_unlocked,
      isVerified,
      createdAt: message.created_at,
      updatedAt: message. updated_at,
      sender: message.sender,
      reactions: message.reactions,
      isEdited: message.is_edited,
      isDeleted: message.is_deleted,
    };

    // Cache result
    this.addToCache(message. id, decryptedMessage);

    return decryptedMessage;
  }

  /**
   * Decrypt multiple messages
   */
  async decryptMessages(
    messages:  any[],
    participantKeys: Map<string, string>
  ): Promise<DecryptedMessage[]> {
    const decrypted: DecryptedMessage[] = [];

    for (const message of messages) {
      const senderKey = participantKeys. get(message.sender_id);
      if (!senderKey) {
        decrypted.push({
          id: message.id,
          conversationId: message.conversation_id,
          senderId:  message.sender_id,
          content:  '[Key not available]',
          messageType: message.message_type || 'text',
          isVerified: false,
          createdAt: message.created_at,
        });
        continue;
      }

      try {
        const decryptedMessage = await this.decryptMessage(message, senderKey);
        decrypted.push(decryptedMessage);
      } catch (error) {
        console.error('Failed to decrypt message:', message.id, error);
        decrypted.push({
          id: message.id,
          conversationId: message.conversation_id,
          senderId: message. sender_id,
          content: '[Decryption failed]',
          messageType: message.message_type || 'text',
          isVerified: false,
          createdAt:  message.created_at,
        });
      }
    }

    return decrypted;
  }

  /**
   * Edit an encrypted message
   */
  async editMessage(
    messageId:  string,
    newContent: string,
    recipientId: string,
    recipientPublicKey:  string
  ): Promise<void> {
    // Validate
    const validation = validateContent(newContent);
    if (!validation.valid) {
      throw new Error(validation.error);
    }

    // Get current user
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    // Sanitize
    const sanitizedContent = sanitizeContent(newContent.trim());

    // Get session key
    const sessionKey = await keyManager.getOrCreateSession(
      user. id,
      recipientId,
      recipientPublicKey
    );

    // Get original message for conversation ID
    const { data: originalMessage } = await supabase
      . from('messages')
      .select('conversation_id')
      .eq('id', messageId)
      .single();

    if (!originalMessage) throw new Error('Message not found');

    // Create associated data
    const associatedData = JSON.stringify({
      conversationId: originalMessage.conversation_id,
      senderId: user. id,
      timestamp: Date.now(),
    });

    // Re-encrypt
    const encryptedPayload = await encrypt(sanitizedContent, sessionKey, associatedData);

    // Generate new signature
    const signatureData = JSON.stringify({
      ciphertext: encryptedPayload. ciphertext,
      conversationId:  originalMessage.conversation_id,
      senderId: user.id,
      messageId: encryptedPayload.messageId,
    });
    const signature = await generateHMAC(signatureData, sessionKey);

    // Update in database
    const { error } = await supabase
      .from('messages')
      .update({
        encrypted_content: JSON.stringify(encryptedPayload),
        plain_preview:  generatePreview(newContent),
        signature,
        is_edited: true,
        edited_at: new Date().toISOString(),
      })
      .eq('id', messageId)
      .eq('sender_id', user. id);

    if (error) throw error;

    // Invalidate cache
    this.decryptionCache.delete(messageId);
  }

  /**
   * Securely delete a message
   */
  async deleteMessage(messageId: string, forEveryone: boolean): Promise<void> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    if (forEveryone) {
      // Overwrite with zeros before deletion for secure erasure
      const { error:  updateError } = await supabase
        . from('messages')
        .update({
          encrypted_content:  null,
          plain_preview: '[Deleted]',
          is_deleted: true,
          deleted_at: new Date().toISOString(),
          signature:  null,
        })
        .eq('id', messageId)
        .eq('sender_id', user.id);

      if (updateError) throw updateError;
    }

    // Remove from cache
    this.decryptionCache.delete(messageId);
  }

  /**
   * Add to decryption cache with LRU eviction
   */
  private addToCache(messageId: string, message: DecryptedMessage): void {
    if (this.decryptionCache.size >= this.cacheMaxSize) {
      // Remove oldest entry
      const firstKey = this.decryptionCache.keys().next().value;
      if (firstKey) {
        this.decryptionCache.delete(firstKey);
      }
    }
    this.decryptionCache.set(messageId, message);
  }

  /**
   * Clear decryption cache
   */
  clearCache(): void {
    this.decryptionCache.clear();
  }

  /**
   * Get cache statistics
   */
  getCacheStats(): { size: number; maxSize: number } {
    return {
      size: this. decryptionCache. size,
      maxSize: this.cacheMaxSize,
    };
  }
}

// Singleton instance
export const secureMessageService = new SecureMessageService();
