import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import CryptoJS from 'crypto-js';

// ============================================================================
// TYPES & INTERFACES
// ============================================================================

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  receiver_id?:  string;
  encrypted_content:  string;
  content?:  string;
  plain_preview?: string;
  type: 'text' | 'image' | 'video' | 'audio' | 'file' | 'voice_note';
  media_url?: string;
  media_type?: string;
  media_size?: number;
  reply_to_id?: string;
  is_paid:  boolean;
  price?: number;
  created_at: string;
  read_at?: string;
  delivered_at?: string;
  reactions?:  any[];
}

export interface Conversation {
  id: string;
  type: 'direct' | 'group';
  name?:  string;
  avatar_url?:  string;
  created_at: string;
  updated_at: string;
  last_message?:  Message;
  unread_count?: number;
  participants?:  any[];
}

export type CallStatus = 'idle' | 'ringing' | 'connecting' | 'connected' | 'ended' | 'failed';

interface ParticipantKeyMap {
  [userId: string]: string;
}

interface UseMessagesOptions {
  conversationId:  string;
  enabled?: boolean;
  pageSize?: number;
}

// ============================================================================
// ENCRYPTION UTILITIES
// ============================================================================

const ENCRYPTION_KEY = import.meta.env.VITE_ENCRYPTION_KEY || 'default-key-change-in-production';

export function encryptMessage(content: string): string {
  try {
    if (!content || typeof content !== 'string') {
      console.error('Invalid content for encryption:', content);
      return '';
    }
    return CryptoJS.AES. encrypt(content, ENCRYPTION_KEY).toString();
  } catch (error) {
    console.error('Encryption error:', error);
    return content;
  }
}

export function decryptMessage(encryptedContent: string): string {
  try {
    const bytes = CryptoJS.AES.decrypt(encryptedContent, ENCRYPTION_KEY);
    return bytes.toString(CryptoJS.enc.Utf8) || encryptedContent;
  } catch (error) {
    console.error('Decryption error:', error);
    return encryptedContent;
  }
}

// ============================================================================
// MESSAGES HOOK
// ============================================================================

export function useMessages({ 
  conversationId, 
  enabled = true, 
  pageSize = 50 
}: UseMessagesOptions) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [encryptionReady, setEncryptionReady] = useState(false);
  const pageRef = useRef(0);
  const participantKeysRef = useRef<ParticipantKeyMap>({});

  const loadParticipantKeys = useCallback(async () => {
    if (!conversationId) return;

    try {
      const { data: participants } = await supabase
        . from('conversation_participants')
        .select('user_id, public_key')
        .eq('conversation_id', conversationId);

      if (participants) {
        const keyMap: ParticipantKeyMap = {};
        participants.forEach((p: any) => {
          if (p.public_key) {
            keyMap[p.user_id] = p.public_key;
          }
        });
        participantKeysRef. current = keyMap;
        setEncryptionReady(Object.keys(keyMap).length > 0);
      }
    } catch (error) {
      console.error('Failed to load participant keys:', error);
    }
  }, [conversationId]);

  const decryptMessageContent = useCallback(async (msg: any): Promise<Message> => {
    if (!msg.encrypted_content || !participantKeysRef.current[msg.sender_id]) {
      return {
        ... msg,
        content: msg.plain_preview || msg.encrypted_content || '',
      };
    }

    try {
      const decrypted = decryptMessage(msg. encrypted_content);
      return {
        ...msg,
        content: decrypted || msg.plain_preview || msg.encrypted_content,
      };
    } catch (error) {
      console.error('Failed to decrypt message:', error);
      return {
        ... msg,
        content: msg. plain_preview || '[Encrypted]',
      };
    }
  }, []);

  const fetchMessages = useCallback(async (page: number = 0) => {
    if (!conversationId || !enabled) return;

    try {
      if (page === 0) {
        setIsLoading(true);
      } else {
        setIsLoadingMore(true);
      }

      const from = page * pageSize;
      const to = from + pageSize - 1;

      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending:  false })
        .range(from, to);

      if (error) throw error;

      if (data) {
        const decryptedMessages = await Promise.all(
          data.map(msg => decryptMessageContent(msg))
        );

        if (page === 0) {
          setMessages(decryptedMessages. reverse());
        } else {
          setMessages(prev => [...decryptedMessages. reverse(), ...prev]);
        }

        setHasMore(data.length === pageSize);
        pageRef.current = page;
      }
    } catch (error) {
      console.error('Failed to fetch messages:', error);
    } finally {
      setIsLoading(false);
      setIsLoadingMore(false);
    }
  }, [conversationId, enabled, pageSize, decryptMessageContent]);

  const loadMore = useCallback(() => {
    if (!isLoadingMore && hasMore) {
      fetchMessages(pageRef.current + 1);
    }
  }, [isLoadingMore, hasMore, fetchMessages]);

  const sendMessage = useCallback(async (
    content: string,
    options: {
      type?:  'text' | 'image' | 'video' | 'audio' | 'file' | 'voice_note';
      media_url?: string;
      media_type?: string;
      media_size?: number;
      reply_to_id?: string;
      is_paid?: boolean;
      price?: number;
    } = {}
  ) => {
    if (!conversationId) return null;

    try {
      setIsSending(true);

      const { data:  { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const contentStr = String(content || '').trim();

      const encryptedContent = encryptMessage(contentStr);
      const plainPreview = contentStr. substring(0, 100);

      const messageData = {
        conversation_id: conversationId,
        sender_id: user.id,
        encrypted_content: encryptedContent,
        plain_preview: plainPreview,
        message_type: options.type || 'text',
        media_url: options.media_url,
        media_type: options.media_type,
        media_size: options. media_size,
        reply_to_id: options.reply_to_id,
        is_paid: options.is_paid || false,
        price: options. price,
      };

      const { data, error } = await supabase
        .from('messages')
        .insert(messageData)
        .select()
        .single();

      if (error) throw error;

      return data;
    } catch (error) {
      console.error('Failed to send message:', error);
      return null;
    } finally {
      setIsSending(false);
    }
  }, [conversationId]);

  const markAsRead = useCallback(async (messageId: string) => {
    try {
      // Using update with any to bypass TypeScript check since schema might have read_at
      await supabase
        .from('messages')
        .update({ read_at: new Date().toISOString() } as any)
        .eq('id', messageId);
    } catch (error) {
      console.error('Failed to mark message as read:', error);
    }
  }, []);

  const deleteMessage = useCallback(async (messageId: string) => {
    try {
      await supabase
        .from('messages')
        .delete()
        .eq('id', messageId);

      setMessages(prev => prev.filter(m => m.id !== messageId));
    } catch (error) {
      console.error('Failed to delete message:', error);
    }
  }, []);

  const editMessage = useCallback(async (messageId: string, newContent: string) => {
    try {
      const contentStr = String(newContent || '').trim();
      if (!contentStr) return;

      const encryptedContent = encryptMessage(contentStr);
      
      await supabase
        .from('messages')
        .update({ 
          encrypted_content: encryptedContent,
          plain_preview: contentStr.substring(0, 100),
          is_edited: true,
          edited_at: new Date().toISOString()
        } as any)
        .eq('id', messageId);

      setMessages(prev => prev. map(m => 
        m.id === messageId 
          ? { ... m, content: contentStr, plain_preview: contentStr.substring(0, 100) }
          : m
      ));
    } catch (error) {
      console.error('Failed to edit message:', error);
    }
  }, []);

  const addReaction = useCallback(async (messageId: string, emoji: string) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const message = messages.find(m => m.id === messageId);
      const reactions = message?.reactions || [];
      
      const updatedReactions = [...reactions, { emoji, user_id: user. id }];

      await supabase
        .from('messages')
        .update({ reactions: updatedReactions } as any)
        .eq('id', messageId);

      setMessages(prev => prev.map(m => 
        m.id === messageId ?  { ...m, reactions: updatedReactions } : m
      ));
    } catch (error) {
      console.error('Failed to add reaction:', error);
    }
  }, [messages]);

  const removeReaction = useCallback(async (messageId: string, emoji: string) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const message = messages.find(m => m.id === messageId);
      const reactions = message?.reactions || [];
      
      const updatedReactions = reactions.filter(
        (r: any) => !(r.emoji === emoji && r.user_id === user.id)
      );

      await supabase
        .from('messages')
        .update({ reactions: updatedReactions } as any)
        .eq('id', messageId);

      setMessages(prev => prev.map(m => 
        m.id === messageId ? { ...m, reactions: updatedReactions } : m
      ));
    } catch (error) {
      console.error('Failed to remove reaction:', error);
    }
  }, [messages]);

  useEffect(() => {
    if (!conversationId || !enabled) return;

    loadParticipantKeys();
    fetchMessages(0);

    const channel = supabase
      .channel(`messages-${conversationId}`)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
        filter: `conversation_id=eq.${conversationId}`,
      }, async (payload) => {
        const newMessage = await decryptMessageContent(payload.new);
        setMessages(prev => {
          if (prev.some(m => m.id === newMessage.id)) return prev;
          return [...prev, newMessage];
        });
      })
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'messages',
        filter: `conversation_id=eq.${conversationId}`,
      }, async (payload) => {
        const updatedMessage = await decryptMessageContent(payload.new);
        setMessages(prev => prev.map(m =>
          m.id === updatedMessage.id ? updatedMessage :  m
        ));
      })
      .on('postgres_changes', {
        event: 'DELETE',
        schema: 'public',
        table: 'messages',
        filter: `conversation_id=eq.${conversationId}`,
      }, (payload) => {
        setMessages(prev => prev.filter(m => m.id !== payload.old.id));
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [conversationId, enabled, loadParticipantKeys, fetchMessages, decryptMessageContent]);

  return {
    messages,
    isLoading,
    hasMore,
    isLoadingMore,
    isSending,
    encryptionReady,
    sendMessage,
    loadMore,
    markAsRead,
    deleteMessage,
    editMessage,
    addReaction,
    removeReaction,
    refetch: () => fetchMessages(0),
  };
}

// ============================================================================
// CONVERSATIONS HOOK
// ============================================================================

export function useConversations() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const fetchConversations = useCallback(async () => {
    try {
      setIsLoading(true);

      const { data:  { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data:  participantData } = await supabase
        .from('conversation_participants')
        .select('conversation_id')
        .eq('user_id', user.id);

      if (! participantData || participantData.length === 0) {
        setConversations([]);
        return;
      }

      const conversationIds = participantData.map(p => p.conversation_id);

      const { data:  convs, error } = await supabase
        .from('conversations')
        .select('*')
        .in('id', conversationIds)
        .order('last_message_at', { ascending: false, nullsFirst: false });

      if (error) throw error;

      const conversationsWithParticipants = await Promise.all(
        (convs || []).map(async (conv) => {
          const { data: parts } = await supabase
            .from('conversation_participants')
            .select('user_id')
            .eq('conversation_id', conv.id);

          const otherUserId = parts?. find(p => p.user_id !== user.id)?.user_id;
          
          let conversationName = 'Unknown User';
          let conversationAvatar = null;
          
          if (otherUserId) {
            const { data: profile } = await supabase
              .from('profiles')
              .select('full_name, avatar_url')
              .eq('id', otherUserId)
              .single();

            conversationName = profile?.full_name || 'Unknown User';
            conversationAvatar = profile?.avatar_url;
          } else if (conv.group_name) {
            conversationName = conv.group_name;
          }

          // Cast to Conversation type with proper type
          const conversation:  Conversation = {
            id:  conv.id,
            type: (conv.type === 'group' ? 'group' : 'direct') as 'direct' | 'group',
            name: conversationName,
            avatar_url: conversationAvatar,
            created_at: conv.created_at,
            updated_at: conv.updated_at,
            participants: parts || [],
            unread_count: 0,
          };

          return conversation;
        })
      );

      setConversations(conversationsWithParticipants);
    } catch (error) {
      console.error('Failed to fetch conversations:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const createConversation = useCallback(async (
    participantIds: string[],
    type: 'direct' | 'group' = 'direct',
    name?:  string
  ) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { data: conversation, error } = await supabase
        .from('conversations')
        .insert({
          type,
          is_group: type === 'group',
          group_name: type === 'group' ? name :  undefined,
          is_encrypted: false,
          encrypted_key: `key-${Date.now()}`,
        })
        .select()
        .single();

      if (error) throw error;

      const participants = [user.id, ...participantIds]. map(id => ({
        conversation_id: conversation.id,
        user_id: id,
      }));

      await supabase
        .from('conversation_participants')
        .insert(participants);

      await fetchConversations();
      return conversation;
    } catch (error) {
      console.error('Failed to create conversation:', error);
      return null;
    }
  }, [fetchConversations]);

  const deleteConversation = useCallback(async (conversationId: string) => {
    try {
      await supabase
        .from('conversations')
        .delete()
        .eq('id', conversationId);

      setConversations(prev => prev. filter(c => c.id !== conversationId));
    } catch (error) {
      console.error('Failed to delete conversation:', error);
    }
  }, []);

  const muteConversation = useCallback(async (conversationId: string) => {
    try {
      console.log('Mute conversation:', conversationId);
    } catch (error) {
      console.error('Failed to mute conversation:', error);
    }
  }, []);

  const unmuteConversation = useCallback(async (conversationId: string) => {
    try {
      console.log('Unmute conversation:', conversationId);
    } catch (error) {
      console.error('Failed to unmute conversation:', error);
    }
  }, []);

  const pinConversation = useCallback(async (conversationId: string) => {
    try {
      console.log('Pin conversation:', conversationId);
    } catch (error) {
      console.error('Failed to pin conversation:', error);
    }
  }, []);

  const unpinConversation = useCallback(async (conversationId: string) => {
    try {
      console.log('Unpin conversation:', conversationId);
    } catch (error) {
      console.error('Failed to unpin conversation:', error);
    }
  }, []);

  useEffect(() => {
    fetchConversations();

    const channel = supabase
      .channel('conversations')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'conversations',
      }, () => {
        fetchConversations();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchConversations]);

  return {
    conversations,
    isLoading,
    createConversation,
    deleteConversation,
    muteConversation,
    unmuteConversation,
    pinConversation,
    unpinConversation,
    refetch: fetchConversations,
  };
}

// ============================================================================
// PRESENCE HOOK
// ============================================================================

export function usePresence(options?:  { conversationId?: string; enabled?: boolean } | string) {
  const conversationId = typeof options === 'string' ? options : options?.conversationId;
  const enabled = typeof options === 'object' ?  options?. enabled ??  true : true;
  
  const [onlineUsers, setOnlineUsers] = useState<string[]>([]);
  const conversationIdRef = useRef<string | null>(null);

  const setCurrentConversation = useCallback((convId: string | null) => {
    conversationIdRef.current = convId;
  }, []);

  useEffect(() => {
    if (!conversationId || !enabled) return;

    const channel = supabase
      . channel(`presence-${conversationId}`)
      .on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState();
        const users = Object.keys(state).map(key => (state[key][0] as any)?.user_id).filter(Boolean);
        setOnlineUsers(users as string[]);
      })
      .on('presence', { event: 'join' }, ({ newPresences }) => {
        const userId = newPresences[0]?.user_id;
        if (userId) {
          setOnlineUsers(prev => [...new Set([...prev, userId])]);
        }
      })
      .on('presence', { event: 'leave' }, ({ leftPresences }) => {
        const userId = leftPresences[0]?.user_id;
        if (userId) {
          setOnlineUsers(prev => prev.filter(id => id !== userId));
        }
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          const { data: { user } } = await supabase.auth.getUser();
          if (user) {
            await channel.track({ 
              user_id: user. id,
              online_at: new Date().toISOString(),
            });
          }
        }
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [conversationId, enabled]);

  return { 
    onlineUsers, 
    currentConversation: null, 
    setCurrentConversation 
  };
}

// ============================================================================
// BLOCK USER HOOK
// ============================================================================

export function useBlockUser() {
  const [isBlocking, setIsBlocking] = useState(false);
  const [blockedUsers, setBlockedUsers] = useState<string[]>([]);

  const fetchBlockedUsers = useCallback(async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from('blocked_users')
        .select('blocked_id')
        .eq('blocker_id', user.id);

      if (error) throw error;

      if (data) {
        setBlockedUsers(data. map(b => b.blocked_id));
      }
    } catch (error) {
      console.error('Failed to fetch blocked users:', error);
    }
  }, []);

  const blockUser = useCallback(async (userId: string) => {
    setIsBlocking(true);
    try {
      const { data:  { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { error } = await supabase
        .from('blocked_users')
        .insert({
          blocker_id: user.id,
          blocked_id: userId,
        });

      if (error) throw error;

      setBlockedUsers(prev => [...prev, userId]);
      return true;
    } catch (error) {
      console.error('Failed to block user:', error);
      return false;
    } finally {
      setIsBlocking(false);
    }
  }, []);

  const unblockUser = useCallback(async (userId: string) => {
    setIsBlocking(true);
    try {
      const { data:  { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { error } = await supabase
        .from('blocked_users')
        .delete()
        .eq('blocker_id', user.id)
        .eq('blocked_id', userId);

      if (error) throw error;

      setBlockedUsers(prev => prev.filter(id => id !== userId));
      return true;
    } catch (error) {
      console.error('Failed to unblock user:', error);
      return false;
    } finally {
      setIsBlocking(false);
    }
  }, []);

  const isUserBlocked = useCallback((userId: string) => {
    return blockedUsers.includes(userId);
  }, [blockedUsers]);

  useEffect(() => {
    fetchBlockedUsers();
  }, [fetchBlockedUsers]);

  return {
    blockedUsers,
    isBlocking,
    blockUser,
    unblockUser,
    isUserBlocked,
    refetch: fetchBlockedUsers,
  };
}

// ============================================================================
// TYPING INDICATOR HOOK
// ============================================================================

export function useTypingIndicator(options:  { conversationId?: string; enabled?: boolean } = {}) {
  const { conversationId = '', enabled = true } = options;
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  const typingTimeoutRef = useRef<NodeJS. Timeout | null>(null);

  const startTyping = useCallback(async () => {
    if (!conversationId || !enabled) return;

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    await supabase
      .from('typing_indicators')
      .upsert({
        conversation_id: conversationId,
        user_id: user.id,
        is_typing: true,
      });

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef. current = setTimeout(() => {
      stopTyping();
    }, 3000);
  }, [conversationId, enabled]);

  const stopTyping = useCallback(async () => {
    if (!conversationId || !enabled) return;

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    await supabase
      .from('typing_indicators')
      .delete()
      .eq('conversation_id', conversationId)
      .eq('user_id', user.id);

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
  }, [conversationId, enabled]);

  useEffect(() => {
    if (!conversationId || !enabled) return;

    const channel = supabase
      .channel(`typing-${conversationId}`)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'typing_indicators',
        filter: `conversation_id=eq.${conversationId}`
      }, async (payload) => {
        const { data: { user } } = await supabase.auth.getUser();
        
        if (payload.eventType === 'INSERT' || payload.eventType === 'UPDATE') {
          const typingUser = (payload.new as any).user_id;
          if (typingUser !== user?. id) {
            setTypingUsers(prev => {
              if (!prev.includes(typingUser)) {
                return [...prev, typingUser];
              }
              return prev;
            });
          }
        } else if (payload.eventType === 'DELETE') {
          const userId = (payload.old as any).user_id;
          setTypingUsers(prev => prev. filter(id => id !== userId));
        }
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
      stopTyping();
    };
  }, [conversationId, enabled, stopTyping]);

  return {
    typingUsers,
    startTyping,
    stopTyping,
  };
}

// ============================================================================
// CHAT SHREDDER HOOK
// ============================================================================

export function useChatShredder() {
  const [isShredding, setIsShredding] = useState(false);

  const shredConversation = useCallback(async (conversationId: string) => {
    setIsShredding(true);
    try {
      await supabase
        .from('messages')
        .delete()
        .eq('conversation_id', conversationId);

      await supabase
        .from('conversations')
        .delete()
        .eq('id', conversationId);

      return true;
    } catch (error) {
      console.error('Failed to shred conversation:', error);
      return false;
    } finally {
      setIsShredding(false);
    }
  }, []);

  return {
    isShredding,
    shredConversation,
  };
}

// ============================================================================
// EXPORTS
// ============================================================================

export { useWebRTC, type Call } from './useWebRTC';