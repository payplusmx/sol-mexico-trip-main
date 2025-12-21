import React, { 
  useState, 
  useRef, 
  useEffect, 
  useCallback, 
  useMemo,
  memo
} from 'react';

// ==================== ICON IMPORTS ====================
import { ArrowLeft } from 'lucide-react';
import { MessageCircle } from 'lucide-react';
import { Phone } from 'lucide-react';
import { Video } from 'lucide-react';
import { Smile } from 'lucide-react';
import { Paperclip } from 'lucide-react';
import { Send } from 'lucide-react';
import { Moon } from 'lucide-react';
import { Sun } from 'lucide-react';
import { Search } from 'lucide-react';
import { X } from 'lucide-react';
import { Settings } from 'lucide-react';
import { Shield } from 'lucide-react';
import { Check } from 'lucide-react';
import { CheckCheck } from 'lucide-react';
import { LogOut } from 'lucide-react';
import { User } from 'lucide-react';
import { PhoneOff } from 'lucide-react';
import { Mic } from 'lucide-react';
import { MicOff } from 'lucide-react';
import { VideoOff } from 'lucide-react';
import { Monitor } from 'lucide-react';
import { Keyboard } from 'lucide-react';
import { Menu } from 'lucide-react';
import { DollarSign } from 'lucide-react';
import { Gift } from 'lucide-react';
// ==================== EXTERNAL IMPORTS ====================
import { supabase } from '@/integrations/supabase/client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useToast } from '@/components/ui/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import CustomCallModal from '@/components/messaging/CustomCallModal';
import { webRTCService } from '@/lib/webrtc-service';
import { GiftShopModal } from '@/components/chat/GiftShopModal';
// ==================== ERROR BOUNDARY ====================
interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

class ErrorBoundary extends React.Component<
  { children: React.ReactNode; fallback?: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props:  any) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('âŒ [ERROR BOUNDARY] Caught error:', error, errorInfo);
    toast.error('Ha ocurrido un error.Por favor recarga la pÃ¡gina.');
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback || (
        <div className="flex flex-col items-center justify-center h-screen gap-4 p-4">
          <Shield size={64} className="text-red-500" />
          <h2 className="text-2xl font-bold">Algo saliÃ³ mal</h2>
          <p className="text-muted-foreground">Por favor recarga la pÃ¡gina</p>
          <Button onClick={() => window.location.reload()}>
            Recargar
          </Button>
        </div>
      );
    }

    return this.props.children;
  }
}

// ==================== RATE LIMITER ====================
class RateLimiter {
  private attempts: Map<string, number[]> = new Map();
  
  check(key: string, maxAttempts: number, windowMs: number): boolean {
    const now = Date.now();
    const userAttempts = this.attempts.get(key) || [];
    
    const validAttempts = userAttempts.filter(time => now - time < windowMs);
    
    if (validAttempts.length >= maxAttempts) {
      console.warn(`âš ï¸ [RATE LIMIT] ${key} exceeded ${maxAttempts} attempts in ${windowMs}ms`);
      return false;
    }
    
    validAttempts.push(now);
    this.attempts.set(key, validAttempts);
    return true;
  }
  
  reset(key: string) {
    this.attempts.delete(key);
  }
}

const rateLimiter = new RateLimiter();

// ==================== LOCAL STORAGE MANAGER ====================
class StorageManager {
  static set(key: string, value: any): void {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      console.error('âŒ [STORAGE] Error saving:', error);
    }
  }
  
  static get<T>(key: string, defaultValue: T): T {
    try {
      const item = localStorage.getItem(key);
      return item ? JSON.parse(item) : defaultValue;
    } catch (error) {
      console.error('âŒ [STORAGE] Error reading:', error);
      return defaultValue;
    }
  }
  
  static remove(key:  string): void {
    try {
      localStorage.removeItem(key);
    } catch (error) {
      console.error('âŒ [STORAGE] Error removing:', error);
    }
  }
}

// ==================== DEBOUNCE HOOK ====================
function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
}

// ==================== KEYBOARD SHORTCUTS HOOK ====================
function useKeyboardShortcuts(shortcuts: Record<string, () => void>) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const key = `${e.ctrlKey ?  'Ctrl+' : ''}${e.shiftKey ? 'Shift+' : ''}${e.altKey ? 'Alt+' :  ''}${e.key}`;
      
      if (shortcuts[key]) {
        e.preventDefault();
        shortcuts[key]();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [shortcuts]);
}

// ==================== INTERFACES ====================
interface Profile {
  id: string;
  username?:  string;
  email?: string;
  avatar_url?: string | null;
  account_status?: string;
  is_online?: boolean;
  role?: string;
  full_name?: string;
}

interface PrivateChat {
  id: string;
  user_1: string;
  user_2: string;
  last_message_at: string;
  created_at: string;
  last_message?:  string;
  user1_profile?:  Profile;
  user2_profile?: Profile;
}

interface PrivateMessage {
  id:  string;
  chat_id:  string;
  sender_id:  string;
  receiver_id:  string;
  content: string;
  is_read: boolean;
  created_at: string;
  sender_profile?: Profile;
  receiver_profile?: Profile;
  attachment_url?: string;
}

interface AuditLog {
  user_id: string;
  action: string;
  entity_type: string;
  entity_id?:  string;
  changes?: any;
}

interface CallState {
  callType: 'voice' | 'video';
  callStatus: 'idle' | 'calling' | 'ringing' | 'active' | 'ended';
  targetUserId?:  string;
  callId?: string;
  reconnectAttempts?:  number;
}

interface TypingUser {
  userId: string;
  timestamp: number;
}

interface MessageReaction {
  messageId: string;
  userId: string;
  emoji: string;
}

interface UserPreferences {
  darkMode: boolean;
  language:  'es' | 'en';
  notifications: boolean;
  soundEnabled: boolean;
}

// ==================== MAIN COMPONENT ====================
const Messages = () => {
  const queryClient = useQueryClient();
  const { toast:  uiToast } = useToast();

  // ==================== AUTH USER STATE ====================
  const [authUser, setAuthUser] = useState<any>(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setAuthUser(data.user);
    });
  }, []);

  // ==================== PERSISTENT STATE ====================
  const [preferences, setPreferences] = useState<UserPreferences>(() => 
    StorageManager.get('mensajes-preferences', {
      darkMode: false,
      language: 'es',
      notifications: true,
      soundEnabled: true
    })
  );

  useEffect(() => {
    StorageManager.set('mensajes-preferences', preferences);
  }, [preferences]);

  const [darkMode, setDarkMode] = useState(preferences.darkMode);
  const [language, setLanguage] = useState(preferences.language);

  useEffect(() => {
    setPreferences(prev => ({ ...prev, darkMode, language }));
  }, [darkMode, language]);

  // ==================== COMPONENT STATE ====================
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [emojiPickerOpen, setEmojiPickerOpen] = useState(false);
  const [messageInput, setMessageInput] = useState('');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [activeView, setActiveView] = useState<'chats' | 'contacts'>('chats');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isMobile, setIsMobile] = useState(false);
  const [mobileChatOpen, setMobileChatOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'all' | 'unread'>('all');
  const [onlineUsers, setOnlineUsers] = useState<Set<string>>(new Set());
  const [typingUsers, setTypingUsers] = useState<Map<string, TypingUser>>(new Map());
  const [reactions, setReactions] = useState<MessageReaction[]>([]);
  const [keyboardShortcutsOpen, setKeyboardShortcutsOpen] = useState(false);
  const [paidMessageMenuOpen, setPaidMessageMenuOpen] = useState(false);
  const [paidMessagePrice, setPaidMessagePrice] = useState<number | null>(null);
  
  const [callState, setCallState] = useState<CallState>({
    callType: 'voice',
    callStatus: 'idle',
    reconnectAttempts: 0
  });
  
  const [incomingCall, setIncomingCall] = useState<{
    from: string;
    callId: string;
    callType: 'audio' | 'video';
    fromUser?:  typeof enterpriseUsers[0];
  } | null>(null);

  const [callModalOpen, setCallModalOpen] = useState(false);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [isMicMuted, setIsMicMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
const [giftShopOpen, setGiftShopOpen] = useState(false);
  // ==================== REFS ====================
  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // ==================== DEBOUNCED SEARCH ====================
  const debouncedSearchQuery = useDebounce(searchQuery, 300);

  // ==================== DATA MAPPERS ====================
  const mapToProfile = useCallback((data: any): Profile => ({
    id: data.id || '',
    username: data.username || data.full_name || data.email?. split('@')[0] || 'Usuario',
    full_name: data.full_name || data.username || 'Usuario',
    email: data.email || '',
    avatar_url: data.avatar_url || null,
    account_status: data.account_status || 'active',
    is_online: data.is_online ??  false,
    role: data.role || 'user'
  }), []);

  const mapToPrivateChat = useCallback((data: any): PrivateChat => ({
    id:  data.id || '',
    user_1: data.user_1 || '',
    user_2: data.user_2 || '',
    last_message_at: data.last_message_at || new Date().toISOString(),
    created_at: data.created_at || new Date().toISOString(),
    last_message: data.last_message,
    user1_profile: data.user1_profile ?  mapToProfile(data.user1_profile) : undefined,
    user2_profile: data.user2_profile ? mapToProfile(data.user2_profile) : undefined
  }), [mapToProfile]);

  const mapToPrivateMessage = useCallback((data: any): PrivateMessage => ({
    id: data.id || '',
    chat_id:  data.chat_id || '',
    sender_id: data.sender_id || '',
    receiver_id: data.receiver_id || '',
    content: data.content || '',
    is_read:  data.is_read ?? false,
    created_at: data.created_at || new Date().toISOString(),
    sender_profile: data.sender_profile ?  mapToProfile(data.sender_profile) : undefined,
    receiver_profile: data.receiver_profile ? mapToProfile(data.receiver_profile) : undefined,
    attachment_url: data.attachment_url
  }), [mapToProfile]);

  // ==================== QUERIES ====================
  const { data:  enterpriseUsers, isLoading: usersLoading } = useQuery({
    queryKey: ['enterprise-users', authUser?.id],
    queryFn: async () => {
      if (!authUser) return [];
      
      const { data } = await supabase
        .from('profiles')
        .select('*')
        .neq('id', authUser.id)
        .order('full_name', { ascending: true }) as any;

      return (data || []).map(mapToProfile);
    },
    enabled: !!authUser,
    staleTime: 30000,
    refetchInterval: 60000
  });

  const { data: enterpriseChats } = useQuery({
    queryKey: ['enterprise-chats', authUser?.id],
    queryFn: async () => {
      if (!authUser) return [];

      const userId = authUser.id;
      const { data, error } = await supabase
        .from('private_chats')
        .select('*')
        .or(`user_1.eq.${userId},user_2.eq.${userId}`)
        .order('last_message_at', { ascending:  false });

      if (error) {
        console.error('âŒ [ENTERPRISE CHATS] Query failed:', error);
        throw error;
      }

      console.log('âœ… [ENTERPRISE CHATS] Loaded:', data?. length || 0, 'chats');
      return (data || []).map(mapToPrivateChat);
    },
    enabled: !!authUser,
    staleTime: 30000,
    refetchOnWindowFocus: true
  });

  const { data: enterpriseMessages, isLoading: messagesLoading } = useQuery({
    queryKey: ['enterprise-messages', activeChatId],
    queryFn: async () => {
      if (!authUser || !activeChatId) return [];

      const { data } = await supabase
        . from('private_messages')
        .select('*')
        .eq('chat_id', activeChatId)
        .order('created_at', { ascending: true });

      return (data || []).map(mapToPrivateMessage);
    },
    enabled:  !!authUser && !!activeChatId
  });
  // ==================== WEBRTC INITIALIZATION ====================
  const webrtcInitRef = useRef(false);

  useEffect(() => {
    if (!  authUser || webrtcInitRef.current) return;
    
    webrtcInitRef.current = true;

    webRTCService.ensureInitialized().catch(console.error);

    webRTCService.onRemoteStream = (stream: MediaStream) => {
      console.log('📺 [WEBRTC] Remote stream received');
      setRemoteStream(stream);
      setCallState(prev => ({ ...prev, callStatus: 'active', reconnectAttempts: 0 }));
    };

    webRTCService.onCallRequest = (from: string, callId: string, callType: 'audio' | 'video') => {
      console.log('ðŸ“ž [WEBRTC] Incoming call from:', from, 'type:', callType);
      
      const fromUser = enterpriseUsers?.  find(u => u.id === from);
      
      setCallState({
        callType:   callType === 'audio' ? 'voice' : 'video',
        callStatus: 'ringing',
        targetUserId:   from,
        callId,
        reconnectAttempts: 0
      });
      setCallModalOpen(true);
      
      toast.info(`${fromUser?.username || 'Usuario'} estÃ¡ llamando...`, {
        duration: 30000,
        action: {
          label: 'Responder',
          onClick: () => handleAcceptIncomingCall(from, callId, callType)
        }
      });
    };

    webRTCService.onCallAccept = () => {
      console.log('âœ… [WEBRTC] Call accepted');
      setCallState(prev => ({ ...prev, callStatus: 'active', reconnectAttempts: 0 }));
      toast.success('Llamada conectada');
    };

    webRTCService.onCallReject = () => {
      console.log('âŒ [WEBRTC] Call rejected');
      handleCallEnd();
      toast.error('Llamada rechazada');
    };

    webRTCService.onCallEnd = () => {
      console.log('ðŸ”š [WEBRTC] Call ended');
      handleCallEnd();
      toast.info('Llamada finalizada');
    };

    webRTCService.onError = (error: any) => {
      console.error('âŒ [WEBRTC] Error:', error);
      toast.error(`Error:  ${error}`);
    };

    return () => {
      console.log('ðŸ”š [WEBRTC] Cleanup');
      webrtcInitRef.current = false;
    };
  }, [authUser, enterpriseUsers]);

  // ==================== MEMOIZED COMPUTATIONS ====================
  const activeChat = useMemo(() => 
    enterpriseChats?.find(c => c.id === activeChatId),
    [enterpriseChats, activeChatId]
  );

  const activeUser = useMemo(() => {
    if (!activeChat || !authUser) return null;
    const otherUserId = activeChat.user_1 === authUser.id ? activeChat.user_2 : activeChat.user_1;
    return enterpriseUsers?. find(u => u.id === otherUserId) || null;
  }, [activeChat, authUser, enterpriseUsers]);

  const filteredChats = useMemo(() => {
    if (!enterpriseChats) return [];
    
    return enterpriseChats
      .filter(chat => {
        if (!  debouncedSearchQuery.trim()) return true;
        
        const otherUserId = chat.user_1 === authUser?. id ? chat.user_2 : chat.user_1;
        const otherUser = enterpriseUsers?.find(u => u.id === otherUserId);
        return otherUser?. username?.toLowerCase().includes(debouncedSearchQuery.toLowerCase());
      })
      .sort((a, b) => new Date(b.last_message_at).getTime() - new Date(a.last_message_at).getTime());
  }, [enterpriseChats, debouncedSearchQuery, authUser, enterpriseUsers]);

  const getFilteredContacts = useMemo(() => {
    const otherUsers = enterpriseUsers || [];

    if (! debouncedSearchQuery.trim()) {
      return { filteredFriends: [], filteredOtherUsers: otherUsers };
    }

    const query = debouncedSearchQuery.toLowerCase().trim();
    
    const filteredOtherUsers = otherUsers.filter((user:   Profile) =>
      user.username?.toLowerCase().includes(query) ||
      user.email?.toLowerCase().includes(query) ||
      user.full_name?.toLowerCase().includes(query)
    );

    return { filteredFriends: [], filteredOtherUsers };
  }, [enterpriseUsers, debouncedSearchQuery]);

  // ==================== AUDIT LOGGING ====================
  const logAuditEvent = useCallback(async (auditData: AuditLog) => {
    try {
      await supabase.from('audit_logs').insert({
        user_id: auditData.user_id,
        action: auditData.action,
        entity_type: auditData.entity_type,
        entity_id: auditData.entity_id,
        changes: auditData.changes,
        created_at: new Date().toISOString()
      });
    } catch (error) {
      console.error('âŒ [AUDIT] Error:', error);
    }
  }, []);

  // ==================== âœ… FIXED SEND MESSAGE MUTATION ====================
  const sendMessageMutation = useMutation({
    mutationFn:  async (content: string) => {
      if (!authUser || !activeChatId) throw new Error('No auth or chat');

      if (! rateLimiter.check(`send-message-${authUser.id}`, 10, 10000)) {
        throw new Error('Demasiados mensajes.Espera un momento.');
      }

      const activeChat = enterpriseChats?.find(c => c.id === activeChatId);
      const receiverId = activeChat?.user_1 === authUser.id ? activeChat?.user_2 : activeChat?.user_1;

      // âœ… BUILD MESSAGE DATA WITH PAID MESSAGE SUPPORT
      const messageData:  any = {
        chat_id: activeChatId,
        sender_id: authUser.id,
        receiver_id: receiverId,
        content:  content.trim(),
        is_read: false
      };

      // âœ… ADD PAID MESSAGE FIELDS IF PRICE IS SET
      if (paidMessagePrice !== null) {
        messageData.is_paid = true;
        messageData.price = paidMessagePrice;
      }

      const { data, error } = await supabase
        .from('private_messages')
        .insert(messageData)
        .select()
        .single();

      if (error) throw error;

      await supabase
        .from('private_chats')
        .update({
          last_message: content.trim(),
          last_message_at: new Date().toISOString()
        })
        .eq('id', activeChatId);

      return data;
    },
    onSuccess: () => {
      setMessageInput('');
      setPaidMessagePrice(null); // âœ… RESET PAID MESSAGE PRICE
      queryClient.invalidateQueries({ queryKey: ['enterprise-chats'] });
      queryClient.invalidateQueries({ queryKey: ['enterprise-messages', activeChatId] });
    },
    onError: (error: any) => {
      toast.error(error.message || 'Error al enviar mensaje');
    }
  });

  // ==================== CREATE CHAT MUTATION ====================
  const createChatMutation = useMutation({
    mutationFn:  async (otherUserId: string) => {
      if (!authUser) throw new Error('No auth');

      const existingChat = enterpriseChats?.find(chat => 
        (chat.user_1 === authUser.id && chat.user_2 === otherUserId) ||
        (chat.user_2 === authUser.id && chat.user_1 === otherUserId)
      );

      if (existingChat) return existingChat;

      const { data, error } = await supabase
        .from('private_chats')
        .insert({
          user_1: authUser.id,
          user_2: otherUserId,
          last_message_at: new Date().toISOString()
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      toast.success('Chat iniciado');
      queryClient.invalidateQueries({ queryKey: ['enterprise-chats'] });
      setActiveChatId(data.id);
      setActiveView('chats');
      
      if (isMobile) {
        setMobileChatOpen(true);
        setMobileSidebarOpen(false);
      }
    },
    onError: () => {
      toast.error('Error al crear chat');
    }
  });

  // ==================== CHAT HANDLERS ====================
  const startChat = useCallback(async (userId: string) => {
    if (!authUser) {
      toast.error('Debes iniciar sesiÃ³n');
      return;
    }

    const targetUser = enterpriseUsers?.find(u => u.id === userId);
    if (!targetUser) {
      toast.error('Usuario no encontrado');
      return;
    }

    await createChatMutation.mutateAsync(userId);

    if (isMobile) {
      setMobileSidebarOpen(false);
      setMobileChatOpen(true);
    }
  }, [authUser, enterpriseUsers, createChatMutation, isMobile]);

  // ==================== VOICE MESSAGE HANDLER ====================
  const voiceRecordingCleanupRef = useRef<(() => void) | null>(null);

  const startVoiceMessage = useCallback(async () => {
    if (!authUser || !activeChatId) {
      toast.error('No hay chat activo');
      return undefined;
    }

    if (! rateLimiter.check(`voice-message-${authUser.id}`, 3, 60000)) {
      toast.error('Demasiados mensajes de voz.Espera un momento.');
      return undefined;
    }

    let stream: MediaStream | null = null;
    let mediaRecorder: MediaRecorder | null = null;
    let recordingTimeout: NodeJS.Timeout | null = null;

    try {
      stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        }
      });

      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : 'audio/mp4';

      mediaRecorder = new MediaRecorder(stream, { mimeType });
      const chunks:  Blob[] = [];
      
      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunks.push(e.data);
        }
      };

      mediaRecorder.onstop = async () => {
        try {
          const blob = new Blob(chunks, { type: mimeType });
          
          if (blob.size > 10485760) {
            toast.error('Mensaje de voz muy largo (mÃ¡x 10MB)');
            return;
          }

          if (blob.size < 1000) {
            toast.error('Mensaje de voz muy corto');
            return;
          }

          toast.info('Subiendo mensaje de voz... ', { id: 'voice-upload', duration:  Infinity });

          const fileExt = mimeType.includes('webm') ? 'webm' : 'mp4';
          const fileName = `voice-${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
          const filePath = `${authUser.id}/${fileName}`;
          
          const { error: uploadError } = await supabase.storage
            .from('chat-media')
            .upload(filePath, blob, {
              cacheControl: '3600',
              upsert: false,
              contentType: mimeType
            });
          
          if (uploadError) throw uploadError;
          
          const { data: { publicUrl } } = supabase.storage
            .from('chat-media')
            .getPublicUrl(filePath);
          
          const activeChat = enterpriseChats?.find(c => c.id === activeChatId);
          const receiverId = activeChat?.user_1 === authUser.id ? activeChat?.user_2 : activeChat?.user_1;
          
          if (!receiverId) {
            throw new Error('No se pudo determinar el destinatario');
          }

          const duration = Math.floor(blob.size / 16000);
          const content = `ðŸŽ¤ Mensaje de voz (${duration}s)`;

          const { error: messageError } = await supabase.from('private_messages').insert({
            chat_id: activeChatId,
            sender_id: authUser.id,
            receiver_id: receiverId,
            content,
            attachment_url: publicUrl,
            is_read: false
          });

          if (messageError) throw messageError;

          await supabase.from('private_chats').update({
            last_message: content,
            last_message_at: new Date().toISOString()
          }).eq('id', activeChatId);
          
          queryClient.invalidateQueries({ queryKey: ['enterprise-messages', activeChatId] });
          queryClient.invalidateQueries({ queryKey: ['enterprise-chats'] });
          
          toast.dismiss('voice-upload');
          toast.success('ðŸŽ¤ Mensaje de voz enviado');

          await logAuditEvent({
            user_id: authUser.id,
            action: 'VOICE_MESSAGE_SENT',
            entity_type: 'message',
            entity_id: activeChatId,
            changes:  { file_size: blob.size, duration }
          });

        } catch (error:  any) {
          console.error('âŒ [VOICE MESSAGE] Upload error:', error);
          toast.dismiss('voice-upload');
          toast.error(`Error al enviar:  ${error.message || 'Desconocido'}`);
        } finally {
          if (stream) {
            stream.getTracks().forEach(track => track.stop());
          }
        }
      };

      mediaRecorder.onerror = (event: any) => {
        console.error('âŒ [VOICE MESSAGE] Recording error:', event.error);
        toast.error('Error al grabar mensaje de voz');
        if (stream) {
          stream.getTracks().forEach(track => track.stop());
        }
      };
      
      mediaRecorder.start(1000);
      
      recordingTimeout = setTimeout(() => {
        if (mediaRecorder && mediaRecorder.state === 'recording') {
          mediaRecorder.stop();
          toast.info('GrabaciÃ³n detenida (lÃ­mite de 60s alcanzado)');
        }
      }, 60000);
      
      toast.info('ðŸ”´ Grabando mensaje de voz...  (mÃ¡x 60s)', {
        duration: 60000,
        action: {
          label: 'Detener',
          onClick: () => {
            if (mediaRecorder && mediaRecorder.state === 'recording') {
              mediaRecorder.stop();
              if (recordingTimeout) clearTimeout(recordingTimeout);
            }
          }
        }
      });
      
      const cleanup = () => {
        if (mediaRecorder && mediaRecorder.state === 'recording') {
          mediaRecorder.stop();
        }
        if (recordingTimeout) {
          clearTimeout(recordingTimeout);
        }
        if (stream) {
          stream.getTracks().forEach(track => track.stop());
        }
      };

      voiceRecordingCleanupRef.current = cleanup;
      
      return cleanup;

    } catch (error: any) {
      console.error('âŒ [VOICE MESSAGE] Error:', error);
      
      if (error.name === 'NotAllowedError') {
        toast.error('Permiso de micrÃ³fono denegado');
      } else if (error.name === 'NotFoundError') {
        toast.error('No se encontrÃ³ micrÃ³fono');
      } else {
        toast.error('No se pudo grabar el mensaje de voz');
      }

      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
      if (recordingTimeout) {
        clearTimeout(recordingTimeout);
      }

      return undefined;
    }
  }, [authUser, activeChatId, enterpriseChats, queryClient, logAuditEvent]);

  useEffect(() => {
    return () => {
      if (voiceRecordingCleanupRef.current) {
        voiceRecordingCleanupRef.current();
        voiceRecordingCleanupRef.current = null;
      }
    };
  }, []);

  // ==================== MESSAGE REACTIONS ====================
  const addReaction = useCallback(async (messageId: string, emoji: string) => {
    if (!authUser) return;
    
    try {
      const existingReaction = reactions.find(
        r => r.messageId === messageId && r.userId === authUser.id && r.emoji === emoji
      );
      
      if (existingReaction) {
        setReactions(prev => prev.filter(r => r !== existingReaction));
        toast.info('ReacciÃ³n eliminada');
      } else {
        const newReaction:  MessageReaction = {
          messageId,
          userId: authUser.id,
          emoji
        };
        setReactions(prev => [...prev, newReaction]);
        toast.success(`ReacciÃ³n ${emoji} aÃ±adida`);
      }
    } catch (error) {
      console.error('âŒ [REACTION] Error:', error);
      toast.error('Error al aÃ±adir reacciÃ³n');
    }
  }, [authUser, reactions]);

  // ==================== AVATAR CLICK HANDLER ====================
  const handleAvatarClick = useCallback((userId: string) => {
    console.log('ðŸ‘¤ [AVATAR] Clicked user:', userId);
    
    const user = enterpriseUsers?.find(u => u.id === userId);
    if (!user) {
      toast.error('Usuario no encontrado');
      return;
    }

    toast.info(`Perfil de ${user.username}`, {
      description: `Email: ${user.email}\nEstado: ${user.is_online ? 'En lÃ­nea' : 'Desconectado'}`,
      duration: 5000,
      action: {
        label: 'Chatear',
        onClick: () => startChat(userId)
      }
    });
  }, [enterpriseUsers, startChat]);

  // ==================== TYPING INDICATOR ====================
  const sendTypingIndicator = useCallback(() => {
    if (!activeChatId || !authUser) return;
    
    const channel = supabase.channel(`chat-${activeChatId}`);
    channel.send({
      type: 'broadcast',
      event: 'typing',
      payload: { userId: authUser.id, timestamp: Date.now() }
    });
  }, [activeChatId, authUser]);

  useEffect(() => {
    if (! activeChatId) return;

    const channel = supabase.channel(`chat-${activeChatId}`)
      .on('broadcast', { event: 'typing' }, (payload:  any) => {
        const { userId, timestamp } = payload.payload;
        
        if (userId !== authUser?.id) {
          setTypingUsers(prev => {
            const newMap = new Map(prev);
            newMap.set(userId, { userId, timestamp });
            return newMap;
          });
          
          setTimeout(() => {
            setTypingUsers(prev => {
              const newMap = new Map(prev);
              newMap.delete(userId);
              return newMap;
            });
          }, 3000);
        }
      })
      .subscribe();

    return () => {
      channel.unsubscribe();
    };
  }, [activeChatId, authUser]);
  // ==================== CALL HANDLERS ====================
  const startVoiceCall = useCallback(async (userId: string) => {
    if (!authUser) {
      toast.error('Debes iniciar sesiÃ³n');
      return;
    }

    const targetUser = enterpriseUsers?.find(u => u.id === userId);
    if (!targetUser) {
      toast.error('Usuario no encontrado');
      return;
    }

    try {
      const { localStream, callId } = await webRTCService.initiateCall(userId, 'audio');
      
      setLocalStream(localStream);
      setCallState({ 
        callType: 'voice', 
        callStatus: 'calling', 
        targetUserId: userId, 
        callId,
        reconnectAttempts: 0
      });
      setCallModalOpen(true);
    } catch (err) {
      console.error('âŒ [CALL] Failed:', err);
      toast.error('No se pudo iniciar la llamada');
    }
  }, [authUser, enterpriseUsers]);

  const startVideoCall = useCallback(async (userId: string) => {
    if (!authUser) {
      toast.error('Debes iniciar sesiÃ³n');
      return;
    }

    const targetUser = enterpriseUsers?.find(u => u.id === userId);
    if (!targetUser) {
      toast.error('Usuario no encontrado');
      return;
    }

    try {
      const { localStream, callId } = await webRTCService.initiateCall(userId, 'video');
      
      setLocalStream(localStream);
      setCallState({ 
        callType:  'video', 
        callStatus: 'calling', 
        targetUserId: userId, 
        callId,
        reconnectAttempts: 0
      });
      setCallModalOpen(true);
    } catch (err) {
      console.error('âŒ [CALL] Failed:', err);
      toast.error('No se pudo iniciar la videollamada');
    }
  }, [authUser, enterpriseUsers]);

  const handleAcceptIncomingCall = useCallback(async (from: string, callId: string, callType: 'audio' | 'video') => {
    if (!authUser) return;

    try {
      const localStream = await webRTCService.acceptCall(callId, callType);
      
      setLocalStream(localStream);
      setCallState({
        callType:  callType === 'audio' ? 'voice' : 'video',
        callStatus: 'active',
        targetUserId: from,
        callId,
        reconnectAttempts: 0
      });
      setCallModalOpen(true);
      toast.success('Llamada aceptada');
    } catch (error) {
      console.error('âŒ [INCOMING] Error:', error);
      toast.error('Error al aceptar llamada');
      webRTCService.rejectCall(callId);
    }
  }, [authUser]);

  const handleCallEnd = useCallback(async () => {
    console.log('ðŸ”š [CALL] Ending call');

    await webRTCService.endCall(callState.callId);

    if (localStream) {
      localStream.getTracks().forEach(track => track.stop());
      setLocalStream(null);
    }
    
    setRemoteStream(null);
    setCallState({ callType: 'voice', callStatus: 'idle', reconnectAttempts: 0 });
    setCallModalOpen(false);
    setIsMicMuted(false);
    setIsVideoOff(false);
  }, [callState, localStream]);

  const toggleMic = useCallback(() => {
    if (localStream) {
      const enabled = !isMicMuted;
      localStream.getAudioTracks().forEach(track => {
        track.enabled = enabled;
      });
      setIsMicMuted(! enabled);
      webRTCService.toggleAudio(enabled, callState.callId);
    }
  }, [localStream, isMicMuted, callState.callId]);

  const toggleVideo = useCallback(() => {
    if (localStream) {
      const enabled = !isVideoOff;
      localStream.getVideoTracks().forEach(track => {
        track.enabled = enabled;
      });
      setIsVideoOff(!enabled);
      webRTCService.toggleVideo(enabled, callState.callId);
    }
  }, [localStream, isVideoOff, callState.callId]);

  // ==================== REALTIME SUBSCRIPTIONS ====================
  useEffect(() => {
    if (!authUser || !activeChatId) return;

    const subscription = supabase
      .channel(`messages-${activeChatId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'private_messages',
          filter: `chat_id=eq.${activeChatId}`
        },
        (payload) => {
          const isOwnMessage = payload.new?. sender_id === authUser.id;
          
          queryClient.invalidateQueries({ queryKey: ['enterprise-messages', activeChatId] });
          queryClient.invalidateQueries({ queryKey: ['enterprise-chats'] });
          
          if (preferences.soundEnabled && !isOwnMessage) {
            try {
              const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
              const osc = ctx.createOscillator();
              const gain = ctx.createGain();
              
              osc.connect(gain);
              gain.connect(ctx.destination);
              
              osc.frequency.value = 800;
              osc.type = 'sine';
              gain.gain.setValueAtTime(0, ctx.currentTime);
              gain.gain.linearRampToValueAtTime(0.1, ctx.currentTime + 0.01);
              gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.15);
              
              osc.start(ctx.currentTime);
              osc.stop(ctx.currentTime + 0.15);
              
              setTimeout(() => ctx.close(), 200);
            } catch (e) {
              console.warn('âš ï¸ [AUDIO] Notification sound failed:', e);
            }
          }
        }
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, [authUser, activeChatId, queryClient, preferences.soundEnabled]);

  // ==================== UI EFFECTS ====================
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [enterpriseMessages]);

  // ==================== UI HANDLERS ====================
  const handleChatSelect = useCallback(async (chatId: string) => {
    if (!authUser) {
      toast.error('Debes iniciar sesiÃ³n');
      return;
    }

    setActiveChatId(chatId);
    
    try {
      const { error } = await supabase
        .from('private_messages')
        .update({ is_read: true })
        .eq('chat_id', chatId)
        .eq('receiver_id', authUser.id)
        .eq('is_read', false);
      
      if (error) {
        console.warn('âš ï¸ [CHAT] Failed to mark as read:', error);
      }
      
      queryClient.invalidateQueries({ queryKey: ['enterprise-messages', chatId] });
      queryClient.invalidateQueries({ queryKey: ['enterprise-chats'] });

      await logAuditEvent({
        user_id: authUser.id,
        action: 'CHAT_OPENED',
        entity_type: 'chat',
        entity_id: chatId
      });
    } catch (error) {
      console.error('âŒ [CHAT] Error marking as read:', error);
    }

    if (isMobile) {
      setMobileChatOpen(true);
      setMobileSidebarOpen(false);
    }
  }, [authUser, isMobile, queryClient, logAuditEvent]);

  const handleSendMessage = useCallback(() => {
    if (!messageInput.trim()) {
      toast.error('Escribe un mensaje');
      return;
    }

    if (! activeChatId) {
      toast.error('Selecciona un chat');
      return;
    }

    if (! authUser) {
      toast.error('Debes iniciar sesiÃ³n');
      return;
    }

    if (messageInput.length > 1000) {
      toast.error('Mensaje muy largo (mÃ¡x 1000 caracteres)');
      return;
    }

    sendMessageMutation.mutate(messageInput);
  }, [messageInput, activeChatId, authUser, sendMessageMutation]);

  const handleKeyPress = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  }, [handleSendMessage]);

  const handleFileUpload = useCallback(async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    
    if (!file) return;
    
    if (! activeChatId || !authUser) {
      toast.error('No hay chat activo');
      return;
    }

    if (! rateLimiter.check(`file-upload-${authUser.id}`, 5, 60000)) {
      toast.error('Demasiados archivos.Espera un momento.');
      return;
    }

    if (file.size > 10485760) {
      toast.error('El archivo es demasiado grande (mÃ¡x 10MB)');
      return;
    }

    const validTypes = [
      'image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp',
      'video/mp4', 'video/webm', 'video/quicktime',
      'application/pdf'
    ];

    if (!validTypes.includes(file.type)) {
      toast.error('Tipo de archivo no soportado.Solo imÃ¡genes, videos o PDF.');
      return;
    }

    try {
      console.log('ðŸ“Ž [FILE] Uploading:', file.name, file.size, 'bytes', file.type);
      toast.info('Subiendo archivo... ', { duration:  Infinity, id: 'file-upload' });

      const fileExt = file.name.split('.').pop() || 'bin';
      const sanitizedFileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
      const filePath = `${authUser.id}/${sanitizedFileName}`;

      const { error: uploadError, data:  uploadData } = await supabase.storage
        .from('chat-media')
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: false,
          contentType: file.type
        });

      if (uploadError) {
        console.error('âŒ [FILE] Upload error:', uploadError);
        throw new Error(uploadError.message || 'Error al subir archivo');
      }

      console.log('âœ… [FILE] Upload success:', uploadData);

      const { data: { publicUrl } } = supabase.storage
        .from('chat-media')
        .getPublicUrl(filePath);

      console.log('ðŸ”— [FILE] Public URL:', publicUrl);

      let messageContent = '';
      const fileSizeMB = (file.size / 1048576).toFixed(2);
      
      if (file.type.startsWith('image/')) {
        messageContent = `ðŸ“· Imagen:  ${file.name} (${fileSizeMB}MB)`;
      } else if (file.type.startsWith('video/')) {
        messageContent = `ðŸŽ¥ Video: ${file.name} (${fileSizeMB}MB)`;
      } else if (file.type === 'application/pdf') {
        messageContent = `ðŸ“„ PDF: ${file.name} (${fileSizeMB}MB)`;
      } else {
        messageContent = `ðŸ“Ž Archivo: ${file.name} (${fileSizeMB}MB)`;
      }

      const activeChat = enterpriseChats?.find(c => c.id === activeChatId);
      const receiverId = activeChat?.user_1 === authUser.id ? activeChat?.user_2 : activeChat?.user_1;

      if (! receiverId) {
        throw new Error('No se pudo determinar el destinatario');
      }

      const { error: messageError } = await supabase.from('private_messages').insert({
        chat_id: activeChatId,
        sender_id: authUser.id,
        receiver_id: receiverId,
        content: messageContent,
        attachment_url: publicUrl,
        is_read: false
      });

      if (messageError) {
        console.error('âŒ [FILE] Message insert error:', messageError);
        throw new Error(messageError.message || 'Error al enviar mensaje');
      }

      const { error: chatUpdateError } = await supabase.from('private_chats').update({
        last_message:  messageContent,
        last_message_at: new Date().toISOString()
      }).eq('id', activeChatId);

      if (chatUpdateError) {
        console.warn('âš ï¸ [FILE] Chat update warning:', chatUpdateError);
      }

      queryClient.invalidateQueries({ queryKey: ['enterprise-chats'] });
      queryClient.invalidateQueries({ queryKey:  ['enterprise-messages', activeChatId] });

      await logAuditEvent({
        user_id: authUser.id,
        action: 'FILE_UPLOADED',
        entity_type:  'message',
        entity_id: activeChatId,
        changes: { 
          file_name: file.name, 
          file_size: file.size, 
          file_type: file.type 
        }
      });

      toast.dismiss('file-upload');
      toast.success('âœ… Archivo enviado correctamente');

      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }

    } catch (error:  any) {
      console.error('âŒ [FILE] Error:', error);
      toast.dismiss('file-upload');
      toast.error(`Error al subir archivo: ${error.message || 'Desconocido'}`);
    }
  }, [activeChatId, authUser, enterpriseChats, queryClient, logAuditEvent]);

  const handleBackToChats = useCallback(() => {
    if (isMobile) {
      setMobileChatOpen(false);
      setMobileSidebarOpen(true);
      setActiveChatId(null);
    }
  }, [isMobile]);

  const toggleDarkMode = useCallback(() => {
    setDarkMode(prev => {
      const newMode = !prev;
      document.documentElement.classList.toggle('dark', newMode);
      return newMode;
    });
  }, []);

  const handleEmojiSelect = useCallback((emoji: string) => {
    setMessageInput(prev => prev + emoji);
    setEmojiPickerOpen(false);
    
    setTimeout(() => {
      document.querySelector<HTMLInputElement>('. message-input-field')?.focus();
    }, 100);
  }, []);

  const toggleMobileSidebar = useCallback(() => {
    setMobileSidebarOpen(prev => !prev);
  }, []);

  // ==================== KEYBOARD SHORTCUTS ====================
  useKeyboardShortcuts({
    'Ctrl+k': () => {
      document.querySelector<HTMLInputElement>('.search-input-field')?.focus();
    },
    'Ctrl+Enter':  handleSendMessage,
    'Escape': () => {
      if (settingsOpen) {
        setSettingsOpen(false);
      } else if (keyboardShortcutsOpen) {
        setKeyboardShortcutsOpen(false);
      }
    },
    'Ctrl+/': () => setKeyboardShortcutsOpen(true),
    'Alt+1': () => setActiveView('chats'),
    'Alt+2': () => setActiveView('contacts'),
  });

  // ==================== TRANSLATIONS ====================
  const translations = {
    es: {
      online: 'En lÃ­nea',
      offline: 'Desconectado',
      available: 'Disponible',
      searchChats: 'Buscar chats...  (Ctrl+K)',
      searchContacts: 'Buscar contactos... (Ctrl+K)',
      all: 'Todos',
      unread: 'No leÃ­dos',
      welcome: 'Bienvenido a Messages',
      welcomeDesc: 'Selecciona un chat o inicia uno nuevo',
      writeMessage: 'Escribe un mensaje...  (Shift+Enter para nueva lÃ­nea)',
      suggestedContacts: 'Contactos sugeridos',
      friends: 'Amigos',
      settings: 'ConfiguraciÃ³n',
      darkMode: 'Modo oscuro',
      language: 'Idioma',
      encryption: 'Cifrado',
      logout: 'Cerrar sesiÃ³n',
      noChats: 'No hay chats',
      noContacts: 'No hay contactos',
      startChat: 'Iniciar chat',
      loadingContacts: 'Cargando.. .',
      noResults: 'Sin resultados',
      typing: 'escribiendo...',
      keyboardShortcuts: 'Atajos de teclado',
      soundEnabled: 'Sonido',
      notifications: 'Notificaciones',
      paidMessage: 'Mensaje pagado',
      selectPrice: 'Seleccionar precio',
      setPriceFirst: 'Establece un precio primero',
      sendPaidMessage: 'Enviar mensaje pagado',
      unlock: 'Desbloquear',
      pay: 'Pagar'
    },
    en: {
      online: 'Online',
      offline: 'Offline',
      available: 'Available',
      searchChats: 'Search chats... (Ctrl+K)',
      searchContacts: 'Search contacts... (Ctrl+K)',
      all: 'All',
      unread: 'Unread',
      welcome: 'Welcome to Messages',
      welcomeDesc: 'Select a chat or start a new one',
      writeMessage: 'Write a message... (Shift+Enter for new line)',
      suggestedContacts: 'Suggested Contacts',
      friends: 'Friends',
      settings: 'Settings',
      darkMode: 'Dark mode',
      language: 'Language',
      encryption: 'Encryption',
      logout: 'Log out',
      noChats:  'No chats',
      noContacts: 'No contacts',
      startChat: 'Start chat',
      loadingContacts: 'Loading...',
      noResults: 'No results',
      typing: 'typing...',
      keyboardShortcuts: 'Keyboard shortcuts',
      soundEnabled: 'Sound',
      notifications: 'Notifications',
      paidMessage:  'Paid message',
      selectPrice:  'Select price',
      setPriceFirst: 'Set a price first',
      sendPaidMessage: 'Send paid message',
      unlock: 'Unlock',
      pay: 'Pay'
    }
  };

  const t = translations[language as keyof typeof translations];

  // ==================== UTILITY FUNCTIONS ====================
  const formatTimestamp = useCallback((timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffInHours = (now.getTime() - date.getTime()) / (1000 * 60 * 60);
    
    if (diffInHours < 24) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } else if (diffInHours < 48) {
      return language === 'es' ? 'Ayer' : 'Yesterday';
    } else {
      return date.toLocaleDateString();
    }
  }, [language]);

  const getMessageStatusIcon = useCallback((isRead: boolean) => {
    return isRead ? <CheckCheck size={12} className="text-blue-500" /> : <Check size={12} className="text-gray-400" />;
  }, []);

  const getTypingIndicator = useCallback(() => {
    if (typingUsers.size === 0) return null;
    
    const userNames = Array.from(typingUsers.keys())
      .map(userId => enterpriseUsers?. find(u => u.id === userId)?.username || 'Usuario')
      .join(', ');
    
    return `${userNames} ${t.typing}`;
  }, [typingUsers, enterpriseUsers, t.typing]);

  // ==================== MEMOIZED CONTACT LIST ====================
  const ContactListItem = memo(({ user }: { user: Profile }) => {
    const isOnline = user.is_online;
    
    return (
      <div 
        className="flex items-center gap-3 p-3 hover:bg-gradient-to-r hover:from-pink-50 hover:to-cyan-50 dark:hover:from-pink-950/20 dark:hover:to-cyan-950/20 rounded-lg transition-all cursor-pointer group"
        role="listitem"
        aria-label={`${user.username} ${isOnline ? 'en lÃ­nea' : 'desconectado'}`}
      >
        <div className="relative" onClick={() => handleAvatarClick(user.id)}>
          {user.avatar_url ?  (
            <img 
              src={user.avatar_url} 
              alt={`Avatar de ${user.username}`}
              className="w-12 h-12 rounded-full object-cover ring-2 ring-pink-200 dark:ring-pink-800"
              loading="lazy"
            />
          ) : (
            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-pink-400 to-cyan-400 flex items-center justify-center text-white font-semibold text-lg">
              {user.username?. charAt(0).toUpperCase() || 'U'}
            </div>
          )}
          <div 
            className={cn(
              "absolute bottom-0 right-0 w-3. 5 h-3.5 rounded-full border-2 border-white dark: border-gray-900",
              isOnline ? "bg-green-500" : "bg-gray-400"
            )}
            aria-label={isOnline ? 'En lÃ­nea' : 'Desconectado'}
          />
        </div>
        <div className="flex-1 min-w-0">
          <div className="font-medium text-foreground truncate">
            {user.username}
          </div>
          <div className="text-sm text-muted-foreground truncate">
            {user.email}
          </div>
        </div>
        <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
          <Button 
            size="sm"
            variant="ghost"
            className="h-8 w-8 p-0 hover: bg-pink-100 dark:hover:bg-pink-900"
            onClick={() => startChat(user.id)}
            aria-label={`Chatear con ${user.username}`}
          >
            <MessageCircle size={16} className="text-pink-600 dark:text-pink-400" />
          </Button>
          <Button 
            size="sm"
            variant="ghost"
            className="h-8 w-8 p-0 hover:bg-cyan-100 dark:hover:bg-cyan-900"
            onClick={() => startVoiceCall(user.id)}
            aria-label={`Llamar a ${user.username}`}
          >
            <Phone size={16} className="text-cyan-600 dark:text-cyan-400" />
          </Button>
          <Button 
            size="sm"
            variant="ghost"
            className="h-8 w-8 p-0 hover:bg-purple-100 dark:hover:bg-purple-900"
            onClick={() => startVideoCall(user.id)}
            aria-label={`Videollamar a ${user.username}`}
          >
            <Video size={16} className="text-purple-600 dark:text-purple-400" />
          </Button>
        </div>
      </div>
    );
  });

  ContactListItem.displayName = 'ContactListItem';
  // ==================== RENDER CONTACTS LIST ====================
  const renderContactsList = useCallback(() => {
    if (usersLoading) {
      return (
        <div className="flex flex-col items-center justify-center h-full gap-3" role="status" aria-live="polite">
          <div className="w-8 h-8 border-4 border-pink-200 border-t-pink-600 rounded-full animate-spin"></div>
          <p className="text-muted-foreground">{t.loadingContacts}</p>
        </div>
      );
    }

    const { filteredOtherUsers } = getFilteredContacts;

    if (debouncedSearchQuery.trim() && filteredOtherUsers.length === 0) {
      return (
        <div className="flex flex-col items-center justify-center h-full gap-3" role="status">
          <Search size={48} className="text-muted-foreground opacity-50" />
          <p className="text-muted-foreground">{t.noResults}</p>
        </div>
      );
    }

    return (
      <div className="space-y-1" role="list">
        {filteredOtherUsers.length > 0 && (
          <>
            <div className="flex items-center gap-2 px-3 py-2 text-sm font-semibold text-muted-foreground">
              <User size={16} />
              <span>{t.suggestedContacts} ({filteredOtherUsers.length})</span>
            </div>
            {filteredOtherUsers.map(user => (
              <ContactListItem 
                key={user.id} 
                user={user}
              />
            ))}
          </>
        )}
      </div>
    );
  }, [usersLoading, getFilteredContacts, debouncedSearchQuery, t]);

  // ==================== MAIN RENDER ====================
  return (
    <ErrorBoundary>
      <div className={cn("flex flex-col h-full bg-background", darkMode && 'dark')} role="main">
        {/* ==================== HEADER ==================== */}
        <header 
          className="flex items-center justify-between px-4 py-3 border-b bg-gradient-to-r from-pink-50 to-cyan-50 dark:from-pink-950/20 dark:to-cyan-950/20"
          role="banner"
        >
          <div className="flex items-center gap-3">
            {isMobile && ! mobileChatOpen ?  (
              <Button
                variant="ghost"
                size="icon"
                onClick={toggleMobileSidebar}
                aria-label="Abrir menÃº"
                className="hover:bg-pink-100 dark:hover:bg-pink-900"
              >
                <Menu size={24} />
              </Button>
            ) : isMobile && mobileChatOpen ?  (
              <Button
                variant="ghost"
                size="icon"
                onClick={handleBackToChats}
                aria-label="Volver a chats"
                className="hover: bg-pink-100 dark:hover:bg-pink-900"
              >
                <ArrowLeft size={20} />
              </Button>
            ) : null}
            <div className="flex items-center gap-2">
              <MessageCircle size={24} className="text-pink-600 dark:text-pink-400" />
              <span className="font-semibold text-lg bg-gradient-to-r from-pink-600 to-cyan-600 bg-clip-text text-transparent">Messages</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="hidden sm:flex items-center gap-2 px-3 py-1. 5 rounded-full bg-green-100 dark:bg-green-900/30">
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
              <span className="text-sm font-medium text-green-700 dark:text-green-400">{t.online}</span>
            </div>
            
            <div className="hidden sm:flex gap-1 p-1 rounded-lg bg-white dark:bg-gray-800 border">
              <Button
                variant={language === 'es' ? 'default' : 'ghost'}
                size="sm"
                className={cn(
                  "h-7 px-3 text-xs",
                  language === 'es' && "bg-gradient-to-r from-pink-500 to-cyan-500 text-white"
                )}
                onClick={() => setLanguage('es')}
              >
                ES
              </Button>
              <Button
                variant={language === 'en' ? 'default' : 'ghost'}
                size="sm"
                className={cn(
                  "h-7 px-3 text-xs",
                  language === 'en' && "bg-gradient-to-r from-pink-500 to-cyan-500 text-white"
                )}
                onClick={() => setLanguage('en')}
              >
                EN
              </Button>
            </div>

            <Button
              variant="ghost"
              size="icon"
              onClick={toggleDarkMode}
              className="hidden sm:flex hover:bg-pink-100 dark:hover:bg-pink-900"
              aria-label={darkMode ? 'Modo claro' : 'Modo oscuro'}
            >
              {darkMode ? <Sun size={20} className="text-yellow-500" /> : <Moon size={20} className="text-purple-600" />}
            </Button>
            
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setKeyboardShortcutsOpen(true)}
              className="hover:bg-cyan-100 dark:hover:bg-cyan-900"
              aria-label="Atajos de teclado"
            >
              <Keyboard size={20} className="text-cyan-600 dark:text-cyan-400" />
            </Button>
            
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setSettingsOpen(true)}
              className="hover:bg-purple-100 dark:hover:bg-purple-900"
              aria-label="ConfiguraciÃ³n"
            >
              <Settings size={20} className="text-purple-600 dark:text-purple-400" />
            </Button>
          </div>
        </header>

        <div className="flex flex-1 overflow-hidden">
          {/* ==================== MOBILE SIDEBAR OVERLAY ==================== */}
          {isMobile && mobileSidebarOpen && (
            <div 
              className="fixed inset-0 bg-black/50 z-40"
              onClick={() => setMobileSidebarOpen(false)}
              aria-hidden="true"
            />
          )}

          {/* ==================== SIDEBAR ==================== */}
          <aside 
            className={cn(
              "w-full sm:w-80 border-r flex flex-col bg-background transition-transform duration-300",
              isMobile && (mobileSidebarOpen ? "fixed inset-y-0 left-0 z-50 translate-x-0" : "hidden"),
              ! isMobile && "block"
            )}
            role="complementary"
            aria-label="Barra lateral"
          >
            {/* User Profile Section */}
            <div className="p-4 border-b bg-gradient-to-r from-pink-50 to-cyan-50 dark:from-pink-950/20 dark:to-cyan-950/20">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-pink-400 to-cyan-400 flex items-center justify-center text-white font-semibold text-lg ring-2 ring-white dark:ring-gray-800">
                    {authUser?. email?.charAt(0).toUpperCase() || 'U'}
                  </div>
                  <div className="absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full bg-green-500 border-2 border-white dark:border-gray-900"></div>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-foreground truncate">{authUser?.email || 'Usuario'}</div>
                  <div className="text-sm text-muted-foreground">{t.available}</div>
                </div>
                {isMobile && (
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setMobileSidebarOpen(false)}
                    aria-label="Cerrar menÃº"
                  >
                    <X size={20} />
                  </Button>
                )}
              </div>
            </div>

            {/* View Tabs */}
            <div className="flex gap-2 p-4 border-b">
              <Button
                variant={activeView === 'chats' ? 'default' :  'ghost'}
                size="sm"
                className={cn(
                  "flex-1",
                  activeView === 'chats' && "bg-gradient-to-r from-pink-500 to-cyan-500 text-white"
                )}
                onClick={() => setActiveView('chats')}
              >
                <MessageCircle size={16} className="mr-2" />
                {t.all}
              </Button>
              <Button
                variant={activeView === 'contacts' ? 'default' : 'ghost'}
                size="sm"
                className={cn(
                  "flex-1",
                  activeView === 'contacts' && "bg-gradient-to-r from-pink-500 to-cyan-500 text-white"
                )}
                onClick={() => setActiveView('contacts')}
              >
                <User size={16} className="mr-2" />
                {t.suggestedContacts}
              </Button>
            </div>

            {/* Search */}
            <div className="p-4">
              <div className="relative">
                <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input
                  type="text"
                  placeholder={activeView === 'chats' ?  t.searchChats : t.searchContacts}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 search-input-field bg-white dark:bg-gray-800 border-pink-200 dark:border-pink-800 focus:ring-pink-500"
                  aria-label="Buscar"
                />
                {searchQuery && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7"
                    onClick={() => setSearchQuery('')}
                    aria-label="Limpiar bÃºsqueda"
                  >
                    <X size={16} />
                  </Button>
                )}
              </div>
            </div>

            {/* Chats/Contacts List */}
            <div className="flex-1 overflow-y-auto">
              {activeView === 'chats' ? (
                filteredChats.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full gap-4 p-4">
                    <MessageCircle size={48} className="text-muted-foreground opacity-50" />
                    <p className="text-muted-foreground text-center">{t.noChats}</p>
                    <Button
                      className="bg-gradient-to-r from-pink-500 to-cyan-500 text-white hover:from-pink-600 hover:to-cyan-600"
                      onClick={() => setActiveView('contacts')}
                    >
                      {t.startChat}
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-1 p-2">
                    {filteredChats.map(chat => {
                      const otherUserId = chat.user_1 === authUser?.id ? chat.user_2 : chat.user_1;
                      const otherUser = enterpriseUsers?. find(u => u.id === otherUserId);
                      const displayName = otherUser?.username || otherUser?.full_name || 'Usuario';
                      const isOnline = otherUser?.is_online;
                      
                      return (
                        <div
                          key={chat.id}
                          className={cn(
                            "flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-all",
                            activeChatId === chat.id 
                              ? "bg-gradient-to-r from-pink-100 to-cyan-100 dark:from-pink-950/40 dark:to-cyan-950/40 ring-2 ring-pink-300 dark:ring-pink-700" 
                              : "hover:bg-gradient-to-r hover:from-pink-50 hover:to-cyan-50 dark:hover:from-pink-950/20 dark:hover:to-cyan-950/20"
                          )}
                          onClick={() => handleChatSelect(chat.id)}
                          role="button"
                          aria-label={`Chat con ${displayName}`}
                        >
                          <div className="relative">
                            {otherUser?.avatar_url ?  (
                              <img 
                                src={otherUser.avatar_url} 
                                alt={`Avatar de ${displayName}`}
                                className="w-12 h-12 rounded-full object-cover ring-2 ring-pink-200 dark:ring-pink-800"
                                loading="lazy"
                              />
                            ) : (
                              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-pink-400 to-cyan-400 flex items-center justify-center text-white font-semibold text-lg">
                                {displayName.charAt(0).toUpperCase()}
                              </div>
                            )}
                            <div className={cn(
                              "absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full border-2 border-white dark: border-gray-900",
                              isOnline ?  "bg-green-500" :  "bg-gray-400"
                            )}></div>
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2 mb-1">
                              <span className="font-medium text-foreground truncate">{displayName}</span>
                              <span className="text-xs text-muted-foreground shrink-0">{formatTimestamp(chat.last_message_at)}</span>
                            </div>
                            <div className="text-sm text-muted-foreground truncate">
                              {chat.last_message || 'Chat iniciado'}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )
              ) : (
                renderContactsList()
              )}
            </div>
          </aside>

          {/* ==================== MAIN CHAT AREA ==================== */}
          <main className={cn(
            "flex-1 flex flex-col bg-background",
            isMobile && ! mobileChatOpen && "hidden"
          )}>
            {! activeChatId ? (
              <div className="flex-1 flex flex-col items-center justify-center p-8 bg-gradient-to-br from-pink-50 via-white to-cyan-50 dark: from-gray-900 dark:via-gray-900 dark:to-gray-900">
                <div className="text-center space-y-4 max-w-md">
                  <div className="w-24 h-24 mx-auto rounded-full bg-gradient-to-br from-pink-400 to-cyan-400 flex items-center justify-center mb-4">
                    <Shield size={48} className="text-white" />
                  </div>
                  <h2 className="text-2xl font-bold bg-gradient-to-r from-pink-600 to-cyan-600 bg-clip-text text-transparent">
                    {t.welcome}
                  </h2>
                  <p className="text-muted-foreground">{t.welcomeDesc}</p>
                  {isMobile && (
                    <Button
                      className="bg-gradient-to-r from-pink-500 to-cyan-500 text-white hover:from-pink-600 hover:to-cyan-600 mt-4"
                      onClick={() => setMobileSidebarOpen(true)}
                    >
                      <MessageCircle size={20} className="mr-2" />
                      Ver Chats
                    </Button>
                  )}
                </div>
              </div>
            ) : (
              <>
                {/* ==================== CHAT HEADER ==================== */}
                <div className="flex items-center justify-between px-4 py-3 border-b bg-gradient-to-r from-pink-50 to-cyan-50 dark:from-pink-950/20 dark:to-cyan-950/20">
                  {isMobile && (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={handleBackToChats}
                      className="hover:bg-pink-100 dark:hover:bg-pink-900"
                      aria-label="Cerrar chat"
                    >
                      <X size={20} />
                    </Button>
                  )}
                  
                  <div className="flex items-center gap-3 flex-1">
                    <div className="relative cursor-pointer" onClick={() => activeUser && handleAvatarClick(activeUser.id)}>
                      {activeUser?.avatar_url ? (
                        <img 
                          src={activeUser.avatar_url} 
                          alt={`Avatar de ${activeUser.username}`}
                          className="w-10 h-10 rounded-full object-cover ring-2 ring-pink-200 dark:ring-pink-800"
                          loading="lazy"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-pink-400 to-cyan-400 flex items-center justify-center text-white font-semibold">
                          {activeUser?. username?. charAt(0).toUpperCase() || 'U'}
                        </div>
                      )}
                      <div className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-green-500 border-2 border-white dark:border-gray-900"></div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold text-foreground truncate">{activeUser?.username || 'Usuario'}</div>
                      <div className="text-xs text-muted-foreground">
                        {getTypingIndicator() || t.online}
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="hover:bg-pink-100 dark:hover:bg-pink-900"
                      onClick={() => activeUser && startVoiceCall(activeUser.id)}
                      aria-label="Llamada de voz"
                    >
                      <Phone size={20} className="text-pink-600 dark:text-pink-400" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="hover:bg-cyan-100 dark:hover:bg-cyan-900"
                      onClick={() => activeUser && startVideoCall(activeUser.id)}
                      aria-label="Videollamada"
                    >
                      <Video size={20} className="text-cyan-600 dark: text-cyan-400" />
                    </Button>
                  </div>
                </div>

                {/* ==================== MESSAGES CONTAINER ==================== */}
                <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gradient-to-br from-pink-50/30 via-white to-cyan-50/30 dark:from-gray-900 dark:via-gray-900 dark:to-gray-900">
                  {messagesLoading ? (
                    <div className="flex items-center justify-center h-full">
                      <div className="w-8 h-8 border-4 border-pink-200 border-t-pink-600 rounded-full animate-spin"></div>
                    </div>
                  ) : enterpriseMessages?. length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full gap-3">
                      <MessageCircle size={48} className="text-muted-foreground opacity-50" />
                      <p className="text-muted-foreground">No hay mensajes aÃºn</p>
                    </div>
                  ) : (
                    enterpriseMessages?. map(message => {
                      const isSent = message.sender_id === authUser?.id;
                      const hasAttachment = !!message.attachment_url;
                      const isImage = hasAttachment && message.content.includes('ðŸ“·');
                      const isVideo = hasAttachment && message.content.includes('ðŸŽ¥');
                      const messageReactions = reactions.filter(r => r.messageId === message.id);
                      
                      return (
                        <div 
                          key={message.id} 
                          className={cn(
                            "flex gap-2 max-w-[80%]",
                            isSent ?  "ml-auto flex-row-reverse" : "mr-auto"
                          )}
                        >
                          <div className={cn(
                            "rounded-2xl px-4 py-2 break-words shadow-sm",
                            isSent 
                              ? "bg-gradient-to-r from-pink-500 to-cyan-500 text-white rounded-br-sm" 
                              : "bg-white dark:bg-gray-800 text-foreground border rounded-bl-sm"
                          )}>
                            {isImage && hasAttachment && (
                              <img 
                                src={message.attachment_url} 
                                alt="Imagen adjunta"
                                className="max-w-full max-h-64 rounded-lg mb-2 cursor-pointer"
                                loading="lazy"
                                onClick={() => window.open(message.attachment_url, '_blank')}
                              />
                            )}
                            {isVideo && hasAttachment && (
                              <video 
                                src={message.attachment_url}
                                controls
                                preload="metadata"
                                className="max-w-full max-h-64 rounded-lg mb-2"
                              />
                            )}
                            {hasAttachment && ! isImage && !isVideo && (
                              <a 
                                href={message.attachment_url} 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="flex items-center gap-2 px-3 py-2 bg-white/20 rounded-lg hover:bg-white/30 transition-colors mb-2"
                              >
                                <Paperclip size={14} />
                                <span className="text-sm">Ver archivo</span>
                              </a>
                            )}
                            <div className="text-sm">{message.content}</div>
                            {messageReactions.length > 0 && (
                              <div className="flex gap-1 mt-1">
                                {messageReactions.map((r, i) => (
                                  <span key={i} className="text-xs">{r.emoji}</span>
                                ))}
                              </div>
                            )}
                            <div className="flex items-center gap-2 mt-1">
                              <span className="text-xs opacity-70">{formatTimestamp(message.created_at)}</span>
                              {isSent && getMessageStatusIcon(message.is_read)}
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-5 w-5 p-0 opacity-50 hover:opacity-100"
                                onClick={() => addReaction(message.id, 'ðŸ‘')}
                              >
                                +
                              </Button>
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* ==================== MESSAGE INPUT ==================== */}
                <div className="border-t p-4 bg-white dark:bg-gray-900">
                  <div className="flex items-end gap-2">
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setEmojiPickerOpen(! emojiPickerOpen)}
                        className="hover:bg-pink-100 dark:hover: bg-pink-900"
                        aria-label="Seleccionar emoji"
                      >
                        <Smile size={20} className="text-pink-600 dark:text-pink-400" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => fileInputRef.current?.click()}
                        className="hover:bg-cyan-100 dark:hover: bg-cyan-900"
                        aria-label="Adjuntar archivo"
                      >
                        <Paperclip size={20} className="text-cyan-600 dark:text-cyan-400" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={startVoiceMessage}
                        className="hover: bg-purple-100 dark:hover:bg-purple-900"
                        aria-label="Mensaje de voz"
                      >
                        <Mic size={20} className="text-purple-600 dark:text-purple-400" />
                      </Button>
                      
                      {/* ==================== PAID MESSAGE BUTTON ==================== */}
                      <div className="relative">
                        {/* GIFT SHOP BUTTON */}
<Button
  variant="ghost"
  size="icon"
  onClick={() => setGiftShopOpen(true)}
  className="hover:bg-pink-100 dark:hover:bg-pink-900"
  aria-label="Send gift"
>
  <Gift size={20} className="text-pink-600 dark:text-pink-400" />
</Button>
                        
                        {paidMessageMenuOpen && (
                          <>
                            <div 
                              className="fixed inset-0 z-10" 
                              onClick={() => setPaidMessageMenuOpen(false)}
                            />
                            <div className="absolute bottom-full mb-2 left-0 w-[320px] z-20 animate-in slide-in-from-bottom-2 duration-200">
                              <div className="bg-white dark:bg-gray-900 rounded-xl shadow-2xl border border-gray-200 dark: border-gray-700 overflow-hidden">
                                {/* Header */}
                                <div className="bg-gradient-to-r from-green-500 via-emerald-500 to-teal-500 px-4 py-3.5">
                                  <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                      <div className="w-9 h-9 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm">
                                        <DollarSign size={18} className="text-white" />
                                      </div>
                                      <div>
                                        <h4 className="text-white font-bold text-sm tracking-wide">Mensaje Premium</h4>
                                        <p className="text-white/90 text-xs font-medium">Desbloquea con pago Ãºnico</p>
                                      </div>
                                    </div>
                                    <button
                                      onClick={() => setPaidMessageMenuOpen(false)}
                                      className="text-white/80 hover:text-white hover:bg-white/10 rounded-lg p-1.5 transition-all"
                                      aria-label="Cerrar"
                                    >
                                      <X size={16} />
                                    </button>
                                  </div>
                                </div>

                                {/* Price Options */}
                                <div className="p-3 space-y-2 max-h-[400px] overflow-y-auto">
                                  {[
                                    { price: 5, label: 'BÃ¡sico', description: 'Mensaje corto', icon: 'ðŸ’¬', color: 'from-blue-500 to-cyan-500' },
                                    { price: 10, label:  'EstÃ¡ndar', description: 'Respuesta rÃ¡pida', icon: 'âš¡', popular: true, color: 'from-green-500 to-emerald-500' },
                                    { price: 20, label: 'Premium', description: 'AtenciÃ³n prioritaria', icon: 'â­', color: 'from-purple-500 to-pink-500' },
                                    { price: 50, label: 'VIP', description: 'Respuesta inmediata', icon: 'ðŸ‘‘', color: 'from-amber-500 to-orange-500' },
                                    { price: 100, label: 'Exclusivo', description: 'Consulta privada', icon: 'ðŸ’Ž', color: 'from-rose-500 to-red-500' }
                                  ].map(({ price, label, description, icon, popular, color }) => {
                                    const isSelected = paidMessagePrice === price;
                                    
                                    return (
                                      <button
                                        key={price}
                                        onClick={() => {
                                          setPaidMessagePrice(price);
                                          setPaidMessageMenuOpen(false);
                                          toast.success(`ðŸ’° Precio establecido:  $${price} - ${label}`, {
                                            description: 'El destinatario deberÃ¡ pagar para ver tu mensaje',
                                            duration:  3000
                                          });
                                        }}
                                        className={cn(
                                          "w-full group relative overflow-hidden rounded-xl transition-all duration-300 transform hover:scale-[1.02]",
                                          isSelected
                                            ? `bg-gradient-to-r ${color} shadow-lg`
                                            : "bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-800 dark:to-gray-850 hover:shadow-md border border-gray-200 dark:border-gray-700"
                                        )}
                                      >
                                        {popular && ! isSelected && (
                                          <div className="absolute top-2 right-2 z-10">
                                            <div className="bg-gradient-to-r from-amber-400 to-orange-500 text-white text-[10px] font-black px-2.5 py-1 rounded-full shadow-lg animate-pulse">
                                              ðŸ”¥ POPULAR
                                            </div>
                                          </div>
                                        )}
                                        
                                        <div className="p-3.5 flex items-center justify-between relative z-10">
                                          <div className="flex items-center gap-3">
                                            <div className={cn(
                                              "w-12 h-12 rounded-xl flex flex-col items-center justify-center font-bold transition-all shadow-sm",
                                              isSelected
                                                ? "bg-white/20 backdrop-blur-sm text-white"
                                                :  "bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-900/30 dark:to-emerald-900/30 text-green-600 dark:text-green-400 border border-green-200 dark:border-green-800"
                                            )}>
                                              <span className="text-lg">{icon}</span>
                                              <span className="text-[10px] mt-0.5">${price}</span>
                                            </div>
                                            <div className="text-left">
                                              <div className={cn(
                                                "font-bold text-sm flex items-center gap-1.5",
                                                isSelected
                                                  ? "text-white"
                                                  : "text-gray-900 dark:text-gray-100"
                                              )}>
                                                {label}
                                                {isSelected && (
                                                  <div className="w-1.5 h-1.5 bg-white rounded-full animate-pulse" />
                                                )}
                                              </div>
                                              <div className={cn(
                                                "text-xs font-medium mt-0.5",
                                                isSelected
                                                  ? "text-white/90"
                                                  : "text-gray-600 dark: text-gray-400"
                                              )}>
                                                {description}
                                              </div>
                                            </div>
                                          </div>
                                          
                                          <div className={cn(
                                            "w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all shadow-sm",
                                            isSelected
                                              ? "border-white bg-white scale-110"
                                              :  "border-gray-300 dark:border-gray-600 group-hover:border-green-400"
                                          )}>
                                            {isSelected && (
                                              <Check size={14} className="text-green-600 font-bold" />
                                            )}
                                          </div>
                                        </div>
                                        
                                        {isSelected && (
                                          <div className="absolute inset-0 bg-gradient-to-r from-white/10 via-transparent to-white/10 pointer-events-none" />
                                        )}
                                        
                                        {! isSelected && (
                                          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-green-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
                                        )}
                                      </button>
                                    );
                                  })}
                                </div>

                                {/* Footer */}
                                <div className="px-4 py-3 bg-gradient-to-r from-gray-50 to-gray-100 dark:from-gray-800/50 dark:to-gray-850/50 border-t border-gray-200 dark:border-gray-700">
                                  <div className="flex items-center justify-between text-xs">
                                    <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
                                      <Shield size={13} className="text-green-500" />
                                      <span className="font-medium">Pago seguro vÃ­a Stripe</span>
                                    </div>
                                    <div className="text-green-600 dark:text-green-400 font-semibold">
                                      {paidMessagePrice ?  `$${paidMessagePrice}` : 'No seleccionado'}
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </>
                        )}
                      </div>

                      <input 
                        type="file" 
                        ref={fileInputRef} 
                        onChange={handleFileUpload}
                        className="hidden"
                        accept="image/*,video/*,. pdf,.doc,.docx"
                      />
                    </div>

                    <div className="flex-1 relative">
                      <Input
                        type="text"
                        placeholder={paidMessagePrice ? `${t.writeMessage} ($${paidMessagePrice} para desbloquear)` : t.writeMessage}
                        value={messageInput}
                        onChange={(e) => {
                          setMessageInput(e.target.value);
                          sendTypingIndicator();
                        }}
                        onKeyDown={handleKeyPress}
                        className={cn(
                          "w-full pr-10 message-input-field bg-white dark:bg-gray-800 border-pink-200 dark:border-pink-800 focus:ring-pink-500 transition-all",
                          paidMessagePrice && "pr-32 border-green-300 dark:border-green-700 focus:ring-green-500"
                        )}
                        maxLength={1000}
                      />

                      {/* Price Badge */}
                      {paidMessagePrice !== null && (
                        <div className="absolute right-12 top-1/2 -translate-y-1/2 animate-in slide-in-from-right duration-300">
                          <div className="bg-gradient-to-r from-green-500 via-emerald-500 to-teal-500 text-white pl-3 pr-2 py-1.5 rounded-full shadow-lg shadow-green-500/40 flex items-center gap-2 border-2 border-white dark:border-gray-900">
                            <DollarSign size={14} className="animate-pulse" />
                            <span className="font-bold text-sm tracking-wide">${paidMessagePrice}</span>
                            <div className="w-px h-4 bg-white/30" />
                            <button
                              onClick={() => {
                                setPaidMessagePrice(null);
                                toast.info('ðŸ’¸ Precio eliminado', {
                                  description: 'El mensaje ya no serÃ¡ de pago'
                                });
                              }}
                              className="hover:bg-white/20 rounded-full p-1 transition-colors group"
                              aria-label="Eliminar precio"
                            >
                              <X size={12} className="group-hover:rotate-90 transition-transform" />
                            </button>
                          </div>
                        </div>
                      )}

                      {emojiPickerOpen && (
                        <div className="absolute bottom-full mb-2 left-0 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-2xl p-3 grid grid-cols-8 gap-1 max-h-48 overflow-y-auto z-10 animate-in slide-in-from-bottom-2">
                          {['ðŸ˜€', 'ðŸ˜ƒ', 'ðŸ˜„', 'ðŸ˜', 'ðŸ˜†', 'ðŸ˜…', 'ðŸ¤£', 'ðŸ˜‚', 'ðŸ™‚', 'ðŸ™ƒ', 'ðŸ˜‰', 'ðŸ˜Š', 'ðŸ˜‡', 'ðŸ¥°', 'ðŸ˜', 'ðŸ¤©', 'ðŸ˜˜', 'ðŸ˜—', 'ðŸ˜š', 'ðŸ˜™', 'ðŸ˜‹', 'ðŸ˜›', 'ðŸ˜œ', 'ðŸ¤ª', 'â¤ï¸', 'ðŸ§¡', 'ðŸ’›', 'ðŸ’š', 'ðŸ’™', 'ðŸ’œ', 'ðŸ–¤', 'ðŸ¤', 'ðŸ‘', 'ðŸ‘Ž', 'ðŸ‘Œ', 'âœŒï¸', 'ðŸ¤ž', 'ðŸ¤Ÿ', 'ðŸ¤˜', 'ðŸ¤™', 'ðŸŽ‰', 'ðŸŽŠ', 'ðŸŽˆ', 'ðŸŽ', 'ðŸ†', 'ðŸ¥‡', 'â­', 'ðŸŒŸ', 'ðŸ’«', 'âœ¨', 'ðŸ”¥', 'ðŸ’¥', 'ðŸ’¯', 'âœ…', 'âŒ', 'âš ï¸']. map(emoji => (
                            <button
                              key={emoji}
                              className="text-xl hover:bg-gradient-to-br hover:from-pink-50 hover:to-cyan-50 dark:hover:from-pink-900/20 dark:hover:to-cyan-900/20 rounded-lg p-1. 5 transition-all hover:scale-110"
                              onClick={() => handleEmojiSelect(emoji)}
                            >
                              {emoji}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    <Button
                      onClick={handleSendMessage}
                      disabled={!messageInput.trim() || sendMessageMutation.isPending}
                      className={cn(
                        "bg-gradient-to-r text-white hover:shadow-lg disabled:opacity-50 transition-all duration-300",
                        paidMessagePrice 
                          ? "from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 shadow-green-500/30" 
                          : "from-pink-500 to-cyan-500 hover:from-pink-600 hover:to-cyan-600"
                      )}
                      aria-label="Enviar mensaje"
                    >
                      {sendMessageMutation.isPending ? (
                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      ) : (
                        <div className="flex items-center gap-1. 5">
                          {paidMessagePrice && (
                            <DollarSign size={16} className="animate-pulse" />
                          )}
                          <Send size={20} />
                        </div>
                      )}
                    </Button>
                  </div>
                </div>
              </>
            )}
          </main>
        </div>

        {/* ==================== SETTINGS MODAL ==================== */}
        {settingsOpen && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200" onClick={() => setSettingsOpen(false)}>
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl w-full max-w-md animate-in zoom-in-95 duration-200" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
                <h3 className="text-lg font-bold bg-gradient-to-r from-pink-600 to-cyan-600 bg-clip-text text-transparent">{t.settings}</h3>
                <Button variant="ghost" size="icon" onClick={() => setSettingsOpen(false)} className="hover:bg-gray-100 dark:hover:bg-gray-700">
                  <X size={20} />
                </Button>
              </div>
              
              <div className="p-4 space-y-4">
                <div className="flex items-center justify-between p-3 rounded-lg bg-gradient-to-r from-pink-50 to-cyan-50 dark:from-pink-950/20 dark:to-cyan-950/20">
                  <span className="font-medium">{t.darkMode}</span>
                  <Button
                    variant={darkMode ? 'default' : 'outline'}
                    size="sm"
                    onClick={toggleDarkMode}
                    className={cn(
                      "transition-all",
                      darkMode && "bg-gradient-to-r from-pink-500 to-cyan-500 text-white shadow-lg"
                    )}
                  >
                    {darkMode ? 'ðŸŒ™ On' : 'â˜€ï¸ Off'}
                  </Button>
                </div>
                
                <div className="flex items-center justify-between p-3 rounded-lg bg-gradient-to-r from-pink-50 to-cyan-50 dark:from-pink-950/20 dark:to-cyan-950/20">
                  <span className="font-medium">{t.soundEnabled}</span>
                  <Button
                    variant={preferences.soundEnabled ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setPreferences(prev => ({ ...prev, soundEnabled: !prev.soundEnabled }))}
                    className={cn(
                      "transition-all",
                      preferences.soundEnabled && "bg-gradient-to-r from-pink-500 to-cyan-500 text-white shadow-lg"
                    )}
                  >
                    {preferences.soundEnabled ? 'ðŸ”Š On' : 'ðŸ”‡ Off'}
                  </Button>
                </div>
                
                <div className="flex items-center justify-between p-3 rounded-lg bg-gradient-to-r from-pink-50 to-cyan-50 dark: from-pink-950/20 dark:to-cyan-950/20">
                  <span className="font-medium">{t.notifications}</span>
                  <Button
                    variant={preferences.notifications ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setPreferences(prev => ({ ...prev, notifications: !prev.notifications }))}
                    className={cn(
                      "transition-all",
                      preferences.notifications && "bg-gradient-to-r from-pink-500 to-cyan-500 text-white shadow-lg"
                    )}
                  >
                    {preferences.notifications ? 'ðŸ”” On' : 'ðŸ”• Off'}
                  </Button>
                </div>
                
                <div className="flex items-center justify-between pt-4 border-t border-gray-200 dark:border-gray-700 p-3 rounded-lg bg-green-50 dark:bg-green-900/20">
                  <div className="flex items-center gap-2">
                    <Shield size={20} className="text-green-500" />
                    <span className="font-medium">{t.encryption}</span>
                  </div>
                  <span className="text-xs font-bold text-green-600 dark: text-green-400 bg-green-100 dark:bg-green-900/40 px-3 py-1 rounded-full">âœ“ ACTIVE</span>
                </div>
                
                <Button
                  variant="destructive"
                  className="w-full bg-gradient-to-r from-red-500 to-rose-500 hover:from-red-600 hover:to-rose-600 shadow-lg hover: shadow-xl transition-all"
                  onClick={() => supabase.auth.signOut()}
                >
                  <LogOut size={18} className="mr-2" />
                  {t.logout}
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* ==================== KEYBOARD SHORTCUTS MODAL ==================== */}
        {keyboardShortcutsOpen && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={() => setKeyboardShortcutsOpen(false)}>
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-2xl max-h-[80vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between p-4 border-b sticky top-0 bg-white dark:bg-gray-800">
                <h3 className="text-lg font-semibold">{t.keyboardShortcuts}</h3>
                <Button variant="ghost" size="icon" onClick={() => setKeyboardShortcutsOpen(false)}>
                  <X size={20} />
                </Button>
              </div>
              
              <div className="p-4 space-y-3">
                {[
                  { keys: ['Ctrl', 'K'], action: 'Buscar' },
                  { keys: ['Ctrl', 'Enter'], action: 'Enviar mensaje' },
                  { keys:  ['Shift', 'Enter'], action: 'Nueva lÃ­nea' },
                  { keys: ['Esc'], action: 'Cerrar modal' },
                  { keys:  ['Alt', '1'], action: 'Ver chats' },
                  { keys:  ['Alt', '2'], action:  'Ver contactos' },
                  { keys: ['Ctrl', '/'], action: 'Mostrar atajos' },
                ].map((shortcut, i) => (
                  <div key={i} className="flex items-center justify-between p-3 bg-gradient-to-r from-pink-50 to-cyan-50 dark:from-pink-950/20 dark:to-cyan-950/20 rounded-lg">
                    <div className="flex gap-1">
                      {shortcut.keys.map((key, j) => (
                        <React.Fragment key={j}>
                          <kbd className="px-2 py-1 bg-white dark:bg-gray-700 border rounded text-sm font-mono">{key}</kbd>
                          {j < shortcut.keys.length - 1 && <span className="mx-1">+</span>}
                        </React.Fragment>
                      ))}
                    </div>
                    <span className="text-sm text-muted-foreground">{shortcut.action}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

                {/* ==================== CALL MODAL ==================== */}
        <CustomCallModal
          open={callModalOpen && callState.callStatus !== 'idle'}
          onOpenChange={setCallModalOpen}
          otherUser={{
            id: activeUser?.id || callState.targetUserId || '',
            full_name: activeUser?.username || activeUser?.full_name || 'Usuario',
            avatar_url: activeUser?. avatar_url || ''
          }}
          callType={callState.callType === 'voice' ?  'audio' : 'video'}
          isInitiator={true}
          localStream={localStream}
          remoteStream={remoteStream}
          callStatus={callState.callStatus as 'calling' | 'ringing' | 'active' | 'ended'}
          onEndCall={handleCallEnd}
          onToggleMic={toggleMic}
          onToggleVideo={toggleVideo}
          isMicMuted={isMicMuted}
          isVideoOff={isVideoOff}
        />

        {/* ==================== GIFT SHOP MODAL ==================== */}
        <GiftShopModal
          isOpen={giftShopOpen}
          onClose={() => setGiftShopOpen(false)}
          onSendGift={(giftId, giftName, giftIcon, price) => {
            const giftMessage = `${giftIcon} Te enviÃ© un ${giftName}!  ($${price.toFixed(2)})`;
            sendMessageMutation.mutate(giftMessage);
          }}
          receiverId={activeUser?. id}
          chatId={activeChatId || undefined}
        />
      </div>
    </ErrorBoundary>
  );
};

export default Messages;

