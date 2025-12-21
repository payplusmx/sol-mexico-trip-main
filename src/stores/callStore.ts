import { create } from 'zustand';
import { supabase } from '@/integrations/supabase/client';
import { WebRTCService } from '@/lib/webrtc';

interface CallParticipant {
  userId: string;
  status: 'ringing' | 'joined' | 'left' | 'declined';
  profile?: any;
  stream?: MediaStream;
}

interface ActiveCall {
  id: string;
  conversation_id: string;
  caller_id: string;
  status: 'ringing' | 'active' | 'ended';
  participants: CallParticipant[];
  started_at: string;
}

interface IncomingCall {
  id: string;
  caller: any;
  conversation_id: string;
}

interface CallStore {
  activeCall: ActiveCall | null;
  incomingCall: IncomingCall | null;
  isMuted: boolean;
  isConnecting: boolean;
  error: string | null;
  callChannel: any;

  // Actions
  initiateCall: (conversationId: string, participantIds: string[]) => Promise<void>;
  answerCall: (callId: string) => Promise<void>;
  declineCall: (callId: string) => Promise<void>;
  endCall: () => Promise<void>;
  toggleMute: () => void;
  subscribeToIncomingCalls: () => void;
  unsubscribeFromCalls: () => void;
}

export const useCallStore = create<CallStore>((set, get) => ({
  activeCall: null,
  incomingCall: null,
  isMuted: false,
  isConnecting: false,
  error: null,
  callChannel: null,

  initiateCall: async (conversationId: string, participantIds: string[]) => {
    set({ isConnecting: true, error: null });
    try {
      const webrtc = WebRTCService.getInstance();
      const callId = await webrtc.startCall(conversationId, participantIds);

      const { data: { user } } = await supabase.auth.getUser();
      
      // Fetch call details
      const { data: call } = await supabase
        . from('voice_calls')
        .select(`
          *,
          call_participants (
            user_id,
            status,
            profiles (*)
          )
        `)
        .eq('id', callId)
        .single();

      if (call) {
        set({
          activeCall: {
            id: call.id,
            conversation_id: call.conversation_id,
            caller_id: call.caller_id,
            status: call.status,
            started_at: call.started_at,
            participants: call.call_participants.map((p: any) => ({
              userId: p.user_id,
              status: p.status,
              profile: p.profiles,
            })),
          },
          isConnecting: false,
        });

        // Setup remote stream callback
        webrtc.onRemoteStream = (userId: string, stream: MediaStream) => {
          const { activeCall } = get();
          if (! activeCall) return;

          const updatedParticipants = activeCall.participants.map(p =>
            p.userId === userId ?  { ...p, stream } : p
          );

          set({
            activeCall: {
              ... activeCall,
              participants: updatedParticipants,
            },
          });
        };
      }
    } catch (error: any) {
      set({ error: error.message, isConnecting: false });
      throw error;
    }
  },

  answerCall: async (callId: string) => {
    set({ isConnecting: true, error: null });
    try {
      const webrtc = WebRTCService.getInstance();
      await webrtc.joinCall(callId);

      // Fetch call details
      const { data: call } = await supabase
        .from('voice_calls')
        .select(`
          *,
          call_participants (
            user_id,
            status,
            profiles (*)
          )
        `)
        .eq('id', callId)
        .single();

      if (call) {
        set({
          activeCall: {
            id: call.id,
            conversation_id: call.conversation_id,
            caller_id: call. caller_id,
            status: call.status,
            started_at: call.started_at,
            participants: call.call_participants.map((p: any) => ({
              userId: p. user_id,
              status: p.status,
              profile: p.profiles,
            })),
          },
          incomingCall: null,
          isConnecting: false,
        });

        // Setup remote stream callback
        webrtc.onRemoteStream = (userId: string, stream: MediaStream) => {
          const { activeCall } = get();
          if (!activeCall) return;

          const updatedParticipants = activeCall.participants.map(p =>
            p.userId === userId ? { ...p, stream } : p
          );

          set({
            activeCall: {
              ...activeCall,
              participants: updatedParticipants,
            },
          });
        };
      }
    } catch (error: any) {
      set({ error: error.message, isConnecting: false });
      throw error;
    }
  },

  declineCall: async (callId: string) => {
    try {
      const webrtc = WebRTCService.getInstance();
      await webrtc.declineCall(callId);
      set({ incomingCall: null });
    } catch (error: any) {
      set({ error: error.message });
    }
  },

  endCall: async () => {
    try {
      const webrtc = WebRTCService. getInstance();
      await webrtc.endCall();
      set({ activeCall: null, isMuted: false });
    } catch (error: any) {
      set({ error: error.message });
      throw error;
    }
  },

  toggleMute: () => {
    const webrtc = WebRTCService.getInstance();
    const isMuted = webrtc.toggleMute();
    set({ isMuted });
  },

  subscribeToIncomingCalls: () => {
    const channel = supabase
      .channel('incoming-calls')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'call_participants',
        },
        async (payload) => {
          const { data: { user } } = await supabase.auth.getUser();
          if (payload.new. user_id !== user?. id) return;
          if (payload.new.status !== 'ringing') return;

          // Fetch call details
          const { data: call } = await supabase
            .from('voice_calls')
            .select(`
              *,
              profiles:caller_id (*)
            `)
            .eq('id', payload.new.call_id)
            .single();

          if (call && call.status === 'ringing') {
            set({
              incomingCall: {
                id: call.id,
                caller: call.profiles,
                conversation_id: call. conversation_id,
              },
            });
          }
        }
      )
      .subscribe();

    set({ callChannel: channel });
  },

  unsubscribeFromCalls: () => {
    const { callChannel } = get();
    if (callChannel) {
      callChannel.unsubscribe();
      set({ callChannel: null });
    }
  },
}));