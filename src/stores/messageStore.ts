import { create } from 'zustand';
import { supabase } from '@/integrations/supabase/client';
import { RealtimeChannel } from '@supabase/supabase-js';
import { EncryptionService } from '@/lib/encryption';

interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  encrypted_content: string;
  message_type: 'text' | 'image' | 'audio' | 'file' | 'video';
  media_url?: string;
  created_at: string;
  updated_at: string;
  is_edited: boolean;
  is_deleted: boolean;
}

interface Conversation {
  id: string;
  is_group: boolean;
  group_name?:  string;
  encrypted_key:  string;
  created_at:  string;
  updated_at:  string;
}

interface MessageStore {
  conversations: Conversation[];
  currentConversation: Conversation | null;
  messages: Message[];
  loading: boolean;
  error:  string | null;
  channel:  RealtimeChannel | null;
  
  fetchConversations:  () => Promise<void>;
  selectConversation: (conversationId: string) => Promise<void>;
  sendMessage: (content: string, type: 'text' | 'image' | 'audio' | 'file', mediaUrl?: string) => Promise<void>;
  createConversation: (participantIds: string[], isGroup?:  boolean, groupName?: string) => Promise<string>;
  subscribeToMessages: (conversationId:  string) => void;
  unsubscribe: () => void;
  uploadMedia: (file: File) => Promise<string>;
}

export const useMessageStore = create<MessageStore>((set, get) => ({
  conversations:  [],
  currentConversation:  null,
  messages: [],
  loading: false,
  error: null,
  channel: null,

  fetchConversations:  async () => {
    set({ loading: true, error: null });
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      // Get conversation IDs for this user
      const { data: participants, error: participantsError } = await supabase
        . from('conversation_participants')
        .select('conversation_id')
        .eq('user_id', user.id);

      if (participantsError) throw participantsError;

      if (! participants || participants.length === 0) {
        set({ conversations: [], loading: false });
        return;
      }

      const conversationIds = participants.map(p => p.conversation_id);

      // Fetch conversations
      const { data: conversations, error: convError } = await supabase
        .from('conversations')
        .select('*')
        .in('id', conversationIds)
        .order('updated_at', { ascending: false });

      if (convError) throw convError;

      set({ conversations: conversations || [], loading: false });
    } catch (error: any) {
      console.error('[MessageStore] Error fetching conversations:', error);
      set({ error:  error.message, loading: false });
    }
  },

  selectConversation: async (conversationId: string) => {
    set({ loading: true, error: null });
    try {
      const { data: conversation, error: convError } = await supabase
        .from('conversations')
        .select('*')
        .eq('id', conversationId)
        .single();

      if (convError) throw convError;

      const { data: messages, error: messagesError } = await supabase
        .from('messages')
        .select('*')
        .eq('conversation_id', conversationId)
        .is('deleted_at', null)
        .order('created_at', { ascending: true });

      if (messagesError) throw messagesError;

      set({
        currentConversation: conversation,
        messages: messages || [],
        loading: false,
      });

      get().subscribeToMessages(conversationId);
    } catch (error: any) {
      console.error('[MessageStore] Error selecting conversation:', error);
      set({ error: error.message, loading: false });
    }
  },

  createConversation: async (participantIds: string[], isGroup = false, groupName?: string) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const encryption = EncryptionService.getInstance();
      const sharedKey = encryption.generateSharedSecret();

      // Create conversation
      const { data: conversation, error: convError } = await supabase
        . from('conversations')
        .insert({
          is_group: isGroup,
          group_name:  groupName,
          encrypted_key: sharedKey,
        })
        .select()
        .single();

      if (convError) throw convError;
      if (!conversation) throw new Error('Failed to create conversation');

      // Add all participants (including current user)
      const allParticipantIds = [...new Set([user.id, ...participantIds])];
      
      const participants = allParticipantIds.map((userId, index) => ({
        conversation_id: conversation.id,
        user_id: userId,
        is_admin: index === 0, // First user (creator) is admin
      }));

      const { error:  participantsError } = await supabase
        .from('conversation_participants')
        .insert(participants);

      if (participantsError) throw participantsError;

      // Refresh conversations list
      await get().fetchConversations();
      
      return conversation.id;

    } catch (error: any) {
      console.error('[MessageStore] Error creating conversation:', error);
      set({ error: error.message });
      throw error;
    }
  },

  sendMessage: async (content: string, type: 'text' | 'image' | 'audio' | 'file' = 'text', mediaUrl?: string) => {
    try {
      const { currentConversation } = get();
      if (!currentConversation) throw new Error('No active conversation');

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const encryption = EncryptionService.getInstance();
      const encryptedContent = encryption.encrypt(content, currentConversation.encrypted_key);

      const { error } = await supabase
        . from('messages')
        .insert({
          conversation_id: currentConversation.id,
          sender_id: user.id,
          encrypted_content: encryptedContent,
          message_type: type,
          media_url: mediaUrl,
        });

      if (error) throw error;

    } catch (error: any) {
      console.error('[MessageStore] Error sending message:', error);
      set({ error: error.message });
      throw error;
    }
  },

  subscribeToMessages: (conversationId:  string) => {
    const { channel } = get();
    if (channel) channel.unsubscribe();

    const newChannel = supabase
      .channel(`messages:${conversationId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          set((state) => ({
            messages: [...state.messages, payload.new as Message],
          }));
        }
      )
      .subscribe();

    set({ channel: newChannel });
  },

  unsubscribe: () => {
    const { channel } = get();
    if (channel) {
      channel.unsubscribe();
      set({ channel: null });
    }
  },

  uploadMedia: async (file: File) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const fileExt = file.name.split('. ').pop();
      const fileName = `${user.id}/${Date.now()}.${fileExt}`;

      const { error:  uploadError } = await supabase. storage
        .from('message-media')
        .upload(fileName, file);

      if (uploadError) throw uploadError;

      const { data } = supabase.storage
        .from('message-media')
        .getPublicUrl(fileName);

      return data.publicUrl;
    } catch (error: any) {
      console.error('[MessageStore] Error uploading media:', error);
      throw error;
    }
  },
}));

export default useMessageStore;
