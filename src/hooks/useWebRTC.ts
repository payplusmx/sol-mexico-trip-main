import { useState, useRef, useCallback, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { RealtimeChannel } from '@supabase/supabase-js';

export interface Call {
  id: string;
  conversation_id: string;
  type: 'audio' | 'video';
  status: 'ringing' | 'active' | 'ended';
  caller_id: string;
  created_at: string;
  started_at?:  string;
  ended_at?: string;
  end_reason?: 'completed' | 'rejected' | 'missed' | 'failed' | 'cancelled' | 'timeout';
  metadata?: Record<string, any>;
}

interface WebRTCSignal {
  id: string;
  call_id: string;
  sender_id: string;
  receiver_id: string;
  signal_type: 'offer' | 'answer' | 'ice-candidate' | 'renegotiate';
  signal_data: any;
  created_at: string;
  processed_at?: string;
}

interface UseWebRTCOptions {
  conversationId?:  string;
  enabled?: boolean;
  onIncomingCall?: (call: Call) => void;
  onCallEnded?: (call: Call, reason?: string) => void;
  onConnectionQualityChange?: (quality: 'excellent' | 'good' | 'poor' | 'failed') => void;
  onError?: (error: Error) => void;
}

const ICE_SERVERS = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l. google.com:19302' },
  { urls: 'stun:stun2.l. google.com:19302' },
];

const RTC_CONFIGURATION:  RTCConfiguration = {
  iceServers: ICE_SERVERS,
  iceCandidatePoolSize: 10,
  bundlePolicy:  'max-bundle',
  rtcpMuxPolicy: 'require',
};

const QUALITY_THRESHOLDS = {
  excellent:  { rtt: 100, packetLoss: 0.01 },
  good: { rtt: 300, packetLoss: 0.05 },
  poor: { rtt: 500, packetLoss: 0.1 },
};

// Helper:  Request media permissions
const requestMediaPermissions = async (type: 'audio' | 'video'): Promise<boolean> => {
  try {
    const constraints:  MediaStreamConstraints = {
      audio: true,
      video: type === 'video',
    };
    
    const stream = await navigator.mediaDevices.getUserMedia(constraints);
    stream.getTracks().forEach(track => track.stop());
    return true;
  } catch (err) {
    console.error('Permission denied:', err);
    if (err instanceof Error && err.name === 'NotAllowedError') {
      alert('Please allow camera and microphone access in your browser settings');
    }
    return false;
  }
};

// Helper: Ringtone playback
const playRingtone = () => {
  const audio = new Audio('/sounds/ringtone.mp3');
  audio.loop = true;
  audio.play().catch(err => console.error('Failed to play ringtone:', err));
  return audio;
};

const stopRingtone = (audio: HTMLAudioElement | null) => {
  if (audio) {
    audio.pause();
    audio.currentTime = 0;
  }
};

// ✅ FIXED: Helper to normalize database call to Call interface
const normalizeCall = (dbCall: any): Call => {
  return {
    id: dbCall.id,
    conversation_id: dbCall.conversation_id,
    type: (dbCall.type === 'audio' || dbCall.type === 'video') ? dbCall.type : 'video', // ✅ Type guard
    status: dbCall.status || 'ringing',
    caller_id: dbCall.caller_id,
    created_at: dbCall.created_at,
    started_at: dbCall.started_at,
    ended_at: dbCall.ended_at,
    end_reason:  dbCall.end_reason,
    metadata: dbCall.metadata,
  };
};

export function useWebRTC(options:  UseWebRTCOptions = {}) {
  const [activeCall, setActiveCall] = useState<Call | null>(null);
  const [incomingCall, setIncomingCall] = useState<Call | null>(null);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStreams, setRemoteStreams] = useState<Map<string, MediaStream>>(new Map());
  const [callStatus, setCallStatus] = useState<string>('idle');
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [connectionQuality, setConnectionQuality] = useState<'excellent' | 'good' | 'poor' | 'failed'>('good');
  const [error, setError] = useState<Error | null>(null);

  const peerConnectionRef = useRef<RTCPeerConnection | null>(null);
  const signalChannelRef = useRef<RealtimeChannel | null>(null);
  const callChannelRef = useRef<RealtimeChannel | null>(null);
  const iceCandidateQueueRef = useRef<RTCIceCandidate[]>([]);
  const statsIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const currentUserIdRef = useRef<string | null>(null);
  const ringtoneRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const initUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) currentUserIdRef.current = user. id;
    };
    initUser();
  }, []);

  const handleError = useCallback((err: Error, context:  string) => {
    console.error(`[WebRTC Error - ${context}]: `, err);
    setError(err);
    options.onError?.(err);
    setCallStatus('error');
  }, [options]);

  const startQualityMonitoring = useCallback(() => {
    if (!peerConnectionRef.current) return;

    statsIntervalRef.current = setInterval(async () => {
      if (! peerConnectionRef.current) return;

      try {
        const stats = await peerConnectionRef.current.getStats();
        let rtt = 0;
        let packetLoss = 0;

        stats.forEach((report) => {
          if (report.type === 'candidate-pair' && report.state === 'succeeded') {
            rtt = report.currentRoundTripTime * 1000 || 0;
          }
          if (report.type === 'inbound-rtp') {
            packetLoss = report.packetsLost / (report.packetsReceived + report.packetsLost) || 0;
          }
        });

        let quality:  'excellent' | 'good' | 'poor' | 'failed' = 'failed';

        if (rtt < QUALITY_THRESHOLDS. excellent.rtt && packetLoss < QUALITY_THRESHOLDS.excellent.packetLoss) {
          quality = 'excellent';
        } else if (rtt < QUALITY_THRESHOLDS. good.rtt && packetLoss < QUALITY_THRESHOLDS.good.packetLoss) {
          quality = 'good';
        } else if (rtt < QUALITY_THRESHOLDS.poor.rtt && packetLoss < QUALITY_THRESHOLDS.poor.packetLoss) {
          quality = 'poor';
        }

        if (quality !== connectionQuality) {
          setConnectionQuality(quality);
          options.onConnectionQualityChange?.(quality);
        }
      } catch (err) {
        console.error('Error monitoring connection quality:', err);
      }
    }, 3000);
  }, [connectionQuality, options]);

  const stopQualityMonitoring = useCallback(() => {
    if (statsIntervalRef.current) {
      clearInterval(statsIntervalRef.current);
      statsIntervalRef.current = null;
    }
  }, []);

  const sendSignal = useCallback(async (
    callId: string,
    receiverId: string,
    signalType: 'offer' | 'answer' | 'ice-candidate' | 'renegotiate',
    signalData: any
  ) => {
    try {
      const { error } = await supabase
        .from('webrtc_signals')
        .insert({
          call_id:  callId,
          sender_id: currentUserIdRef.current,
          receiver_id: receiverId,
          signal_type: signalType,
          signal_data: signalData,
        });

      if (error) throw error;
    } catch (err) {
      handleError(err as Error, 'sendSignal');
    }
  }, [handleError]);

  const createPeerConnection = useCallback((callId: string, remoteUserId: string) => {
    try {
      const pc = new RTCPeerConnection(RTC_CONFIGURATION);
      peerConnectionRef.current = pc;

      pc.onicecandidate = (event) => {
        if (event.candidate) {
          sendSignal(callId, remoteUserId, 'ice-candidate', {
            candidate: event.candidate. toJSON(),
          });
        }
      };

      pc.ontrack = (event) => {
        console.log('[WebRTC] Received remote track:', event.track.kind);
        const stream = event.streams[0];
        if (stream) {
          setRemoteStreams(prev => {
            const newMap = new Map(prev);
            newMap. set(remoteUserId, stream);
            return newMap;
          });
        }
      };

      pc.onconnectionstatechange = () => {
        console.log('[WebRTC] Connection state:', pc.connectionState);

        switch (pc.connectionState) {
          case 'connected':
            setCallStatus('connected');
            startQualityMonitoring();
            stopRingtone(ringtoneRef.current);
            ringtoneRef.current = null;
            break;
          case 'disconnected':
            setCallStatus('disconnected');
            break;
          case 'failed':
            handleError(new Error('Connection failed'), 'connectionState');
            endCall('failed');
            break;
          case 'closed':
            setCallStatus('ended');
            stopQualityMonitoring();
            break;
        }
      };

      pc.oniceconnectionstatechange = () => {
        console.log('[WebRTC] ICE connection state:', pc.iceConnectionState);

        if (pc.iceConnectionState === 'failed') {
          pc.restartIce();
        }
      };

      return pc;
    } catch (err) {
      handleError(err as Error, 'createPeerConnection');
      return null;
    }
  }, [sendSignal, handleError, startQualityMonitoring, stopQualityMonitoring]);

  const processSignal = useCallback(async (signal: WebRTCSignal) => {
    try {
      const pc = peerConnectionRef.current;
      if (!pc) {
        console.warn('[WebRTC] No peer connection to process signal');
        return;
      }

      console.log('[WebRTC] Processing signal:', signal.signal_type);

      switch (signal.signal_type) {
        case 'offer': 
          await pc.setRemoteDescription(new RTCSessionDescription(signal.signal_data));

          while (iceCandidateQueueRef. current.length > 0) {
            const candidate = iceCandidateQueueRef.current. shift();
            if (candidate) await pc.addIceCandidate(candidate);
          }

          const answer = await pc.createAnswer();
          await pc. setLocalDescription(answer);

          await sendSignal(signal. call_id, signal.sender_id, 'answer', answer);
          break;

        case 'answer':
          await pc.setRemoteDescription(new RTCSessionDescription(signal. signal_data));

          while (iceCandidateQueueRef.current.length > 0) {
            const candidate = iceCandidateQueueRef.current.shift();
            if (candidate) await pc.addIceCandidate(candidate);
          }
          break;

        case 'ice-candidate':
          const candidate = new RTCIceCandidate(signal.signal_data. candidate);

          if (pc.remoteDescription) {
            await pc.addIceCandidate(candidate);
          } else {
            iceCandidateQueueRef. current.push(candidate);
          }
          break;

        case 'renegotiate': 
          break;
      }

      await supabase
        .from('webrtc_signals')
        .update({ processed_at: new Date().toISOString() })
        .eq('id', signal.id);

    } catch (err) {
      handleError(err as Error, 'processSignal');
    }
  }, [sendSignal, handleError]);

  const subscribeToSignals = useCallback((callId: string) => {
    const channel = supabase
      .channel(`webrtc-signals-${callId}`)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'webrtc_signals',
        filter: `call_id=eq.${callId}`,
      }, (payload) => {
        const signal = payload.new as WebRTCSignal;
        if (signal.receiver_id === currentUserIdRef. current) {
          processSignal(signal);
        }
      })
      .subscribe();

    signalChannelRef.current = channel;
  }, [processSignal]);

  const subscribeToCallUpdates = useCallback(() => {
    if (!options.conversationId) return;

    const channel = supabase
      . channel(`calls-${options.conversationId}`)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'calls',
        filter: `conversation_id=eq.${options.conversationId}`,
      }, async (payload) => {
        const dbCall = payload.new;

        if (dbCall.caller_id === currentUserIdRef. current) return;

        console.log('[WebRTC] Incoming call:', dbCall);
        const call = normalizeCall(dbCall); // ✅ FIXED: Normalize before setting state
        setIncomingCall(call);
        ringtoneRef.current = playRingtone();
        options.onIncomingCall?.(call);
      })
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'calls',
        filter: `conversation_id=eq.${options.conversationId}`,
      }, (payload) => {
        const dbCall = payload.new;

        if (dbCall.id === activeCall?.id) {
          const call = normalizeCall(dbCall); // ✅ FIXED:  Normalize before setting state
          setActiveCall(call);

          if (call.status === 'ended') {
            endCall(call.end_reason);
          }
        }
      })
      .subscribe();

    callChannelRef. current = channel;
  }, [options, activeCall]);

  const startCall = useCallback(async (
    type: 'audio' | 'video',
    participantIds: string[]
  ) => {
    if (!options.conversationId || !currentUserIdRef.current) {
      handleError(new Error('Missing conversation ID or user ID'), 'startCall');
      return null;
    }

    try {
      setCallStatus('connecting');
      setError(null);

      const hasPermission = await requestMediaPermissions(type);
      if (!hasPermission) {
        setCallStatus('idle');
        return null;
      }

      const constraints:  MediaStreamConstraints = {
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video: type === 'video' ? {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          frameRate: { ideal: 30 },
        } : false,
      };

      const stream = await navigator.mediaDevices. getUserMedia(constraints);
      setLocalStream(stream);

      const { data: dbCall, error: callError } = await supabase
        .from('calls')
        .insert({
          conversation_id: options.conversationId,
          type,
          status: 'ringing',
          caller_id: currentUserIdRef.current,
          metadata: { participantIds },
        })
        .select()
        .single();

      if (callError) throw callError;
      if (! dbCall) throw new Error('Failed to create call');

      const call = normalizeCall(dbCall); // ✅ FIXED:  Normalize before setting state
      setActiveCall(call);

      await supabase
        .from('call_participants')
        .insert([
          { call_id: call.id, user_id: currentUserIdRef. current },
          ... participantIds.map(id => ({ call_id: call.id, user_id: id })),
        ]);

      if (participantIds.length === 1) {
        const remoteUserId = participantIds[0];
        const pc = createPeerConnection(call.id, remoteUserId);

        if (pc) {
          stream.getTracks().forEach(track => {
            pc.addTrack(track, stream);
          });

          const offer = await pc.createOffer();
          await pc. setLocalDescription(offer);

          await sendSignal(call.id, remoteUserId, 'offer', offer);
          subscribeToSignals(call.id);
        }
      }

      setCallStatus('ringing');
      ringtoneRef.current = playRingtone();
      return call;

    } catch (err) {
      handleError(err as Error, 'startCall');
      localStream?.getTracks().forEach(track => track.stop());
      setLocalStream(null);
      setCallStatus('idle');
      return null;
    }
  }, [options, localStream, createPeerConnection, sendSignal, subscribeToSignals, handleError]);

  const answerCall = useCallback(async (callId: string) => {
    try {
      setCallStatus('connecting');
      setError(null);
      stopRingtone(ringtoneRef.current);
      ringtoneRef.current = null;

      const { data: dbCall, error: callError } = await supabase
        .from('calls')
        .select('*')
        .eq('id', callId)
        .single();

      if (callError) throw callError;
      if (!dbCall) throw new Error('Call not found');

      const call = normalizeCall(dbCall); // ✅ FIXED:  Normalize before setting state
      setActiveCall(call);

      const constraints: MediaStreamConstraints = {
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video: call.type === 'video' ?  {
          width: { ideal:  1280 },
          height: { ideal: 720 },
          frameRate: { ideal:  30 },
        } :  false,
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      setLocalStream(stream);

      const pc = createPeerConnection(call. id, call.caller_id);

      if (pc) {
        stream.getTracks().forEach(track => {
          pc.addTrack(track, stream);
        });

        subscribeToSignals(call.id);

        const { data: signals } = await supabase
          .from('webrtc_signals')
          .select('*')
          .eq('call_id', call.id)
          .eq('receiver_id', currentUserIdRef.current)
          .is('processed_at', null)
          .order('created_at', { ascending: true });

        if (signals) {
          for (const signal of signals) {
            await processSignal(signal as WebRTCSignal);
          }
        }
      }

      await supabase
        .from('calls')
        .update({
          status: 'active',
          started_at: new Date().toISOString(),
        })
        .eq('id', callId);

      await supabase
        .from('call_participants')
        .update({ joined_at: new Date().toISOString() })
        .eq('call_id', callId)
        .eq('user_id', currentUserIdRef.current);

      setIncomingCall(null);
      setCallStatus('active');

    } catch (err) {
      handleError(err as Error, 'answerCall');
      localStream?.getTracks().forEach(track => track.stop());
      setLocalStream(null);
      setCallStatus('idle');
    }
  }, [localStream, createPeerConnection, subscribeToSignals, processSignal, handleError]);

  const rejectCall = useCallback(async (callId: string) => {
    try {
      stopRingtone(ringtoneRef.current);
      ringtoneRef.current = null;

      await supabase
        .from('calls')
        .update({
          status: 'ended',
          ended_at: new Date().toISOString(),
          end_reason: 'rejected',
        })
        .eq('id', callId);

      setIncomingCall(null);
      setCallStatus('idle');

    } catch (err) {
      handleError(err as Error, 'rejectCall');
    }
  }, [handleError]);

  const endCall = useCallback(async (reason?: string) => {
    try {
      stopQualityMonitoring();
      stopRingtone(ringtoneRef.current);
      ringtoneRef.current = null;

      localStream?.getTracks().forEach(track => track.stop());
      setLocalStream(null);
      setRemoteStreams(new Map());

      peerConnectionRef.current?.close();
      peerConnectionRef.current = null;

      if (signalChannelRef.current) {
        await supabase. removeChannel(signalChannelRef.current);
        signalChannelRef.current = null;
      }

      if (activeCall) {
        await supabase
          .from('calls')
          .update({
            status: 'ended',
            ended_at: new Date().toISOString(),
            end_reason: reason || 'completed',
          })
          .eq('id', activeCall.id);

        await supabase
          .from('call_participants')
          .update({ left_at: new Date().toISOString() })
          .eq('call_id', activeCall. id)
          .eq('user_id', currentUserIdRef. current);

        options.onCallEnded?.(activeCall, reason);
      }

      setActiveCall(null);
      setCallStatus('idle');
      setIsMuted(false);
      setIsVideoOff(false);
      setIsScreenSharing(false);

    } catch (err) {
      handleError(err as Error, 'endCall');
    }
  }, [localStream, activeCall, options, stopQualityMonitoring, handleError]);

  const toggleMute = useCallback(() => {
    if (localStream) {
      const audioTrack = localStream.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        setIsMuted(! audioTrack.enabled);
      }
    }
  }, [localStream]);

  const toggleVideo = useCallback(() => {
    if (localStream) {
      const videoTrack = localStream.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
        setIsVideoOff(!videoTrack. enabled);
      }
    }
  }, [localStream]);

  const startScreenShare = useCallback(async () => {
    try {
      const screenStream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: false,
      });

      const screenTrack = screenStream.getVideoTracks()[0];
      const pc = peerConnectionRef.current;

      if (pc && localStream) {
        const videoSender = pc.getSenders().find(s => s.track?.kind === 'video');

        if (videoSender) {
          await videoSender.replaceTrack(screenTrack);
          setIsScreenSharing(true);

          screenTrack.onended = async () => {
            const cameraTrack = localStream.getVideoTracks()[0];
            if (videoSender && cameraTrack) {
              await videoSender.replaceTrack(cameraTrack);
              setIsScreenSharing(false);
            }
          };
        }
      }

    } catch (err) {
      handleError(err as Error, 'startScreenShare');
    }
  }, [localStream, handleError]);

  const stopScreenShare = useCallback(async () => {
    try {
      const pc = peerConnectionRef.current;

      if (pc && localStream) {
        const cameraTrack = localStream.getVideoTracks()[0];
        const videoSender = pc.getSenders().find(s => s.track?.kind === 'video');

        if (videoSender && cameraTrack) {
          await videoSender.replaceTrack(cameraTrack);
          setIsScreenSharing(false);
        }
      }
    } catch (err) {
      handleError(err as Error, 'stopScreenShare');
    }
  }, [localStream, handleError]);

  useEffect(() => {
    if (options.enabled !== false) {
      subscribeToCallUpdates();
    }

    return () => {
      if (callChannelRef.current) {
        supabase.removeChannel(callChannelRef.current);
      }
    };
  }, [options. enabled, subscribeToCallUpdates]);

  useEffect(() => {
    return () => {
      localStream?.getTracks().forEach(track => track.stop());
      peerConnectionRef.current?.close();
      if (signalChannelRef.current) {
        supabase. removeChannel(signalChannelRef.current);
      }
      if (callChannelRef.current) {
        supabase.removeChannel(callChannelRef.current);
      }
      stopRingtone(ringtoneRef.current);
      stopQualityMonitoring();
    };
  }, [localStream, stopQualityMonitoring]);

  return {
    activeCall,
    incomingCall,
    localStream,
    remoteStreams,
    callStatus,
    isMuted,
    isVideoOff,
    isScreenSharing,
    connectionQuality,
    error,
    startCall,
    answerCall,
    rejectCall,
    endCall,
    toggleMute,
    toggleVideo,
    startScreenShare,
    stopScreenShare,
  };
}