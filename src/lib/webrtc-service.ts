// src/lib/webrtc-service.ts
import { supabase } from "@/integrations/supabase/client";

interface LocalCallSignal {
  type: "offer" | "answer" | "ice-candidate" | "call-request" | "call-accept" | "call-reject" | "call-end";
  from: string;
  to: string;
  callId?:  string;
  data?: any;
  timestamp:  number;
}

type CallType = "audio" | "video";

class WebRTCService {
  private pcs = new Map<string, RTCPeerConnection>();
  private localStreams = new Map<string, MediaStream>();
  private remoteStreams = new Map<string, MediaStream>();
  private candidateBuffer = new Map<string, RTCIceCandidateInit[]>();
  private channel: ReturnType<typeof supabase. channel> | null = null;
  private currentUserId: string | null = null;
  private initialized = false;
  private initializingPromise: Promise<void> | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 3;
  
  private callIdToOtherUser = new Map<string, string>();
  private localStream: MediaStream | null = null;
  private pendingOffers = new Map<string, RTCSessionDescriptionInit>();
  
  // Ringtone audio element
  private ringtoneAudio: HTMLAudioElement | null = null;
  private ringtoneIntervalId: number | null = null;

  // Rate limiting
  private lastCallRequestTime = new Map<string, number>();
  private callRequestCooldown = 3000; // 3 seconds between requests to same user
  private activeCallIds = new Set<string>();
  private processingSignals = new Set<string>(); // Prevent duplicate signal processing

  public onRemoteStream:  ((stream: MediaStream, callId?: string) => void) | null = null;
  public onCallRequest: ((from: string, callId: string, callType: CallType) => void) | null = null;
  public onCallAccept:  ((callId: string) => void) | null = null;
  public onCallReject: ((callId: string) => void) | null = null;
  public onCallEnd: ((callId: string) => void) | null = null;
  public onError: ((err: any) => void) | null = null;
  public onCallStateChange: ((state: string, callId?:  string) => void) | null = null;

  private rtcConfig: RTCConfiguration = {
    iceServers: [
      { urls: "stun:stun.l.google.com:19302" },
      { urls: "stun:stun1.l.google.com:19302" },
      { urls: "stun:stun2.l.google.com:19302" },
      { urls: "stun:stun3.l.google.com:19302" },
      { urls: "stun:global.stun.twilio.com:3478" }
    ],
    iceCandidatePoolSize: 10
  };

  constructor() {
    console.log('[webrtc] 🚀 WebRTC Service instantiated');
    this.initializeRingtone();
  }

  private initializeRingtone() {
    this.ringtoneAudio = new Audio();
    
    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    const duration = 1;
    const frequency = 800;
    const sampleRate = audioContext.sampleRate;
    const numChannels = 1;
    const numSamples = duration * sampleRate;
    const buffer = audioContext.createBuffer(numChannels, numSamples, sampleRate);
    const channelData = buffer.getChannelData(0);
    
    for (let i = 0; i < numSamples; i++) {
      channelData[i] = Math.sin(2 * Math. PI * frequency * i / sampleRate) * 0.3;
    }
    
    const wavBlob = this.bufferToWave(buffer, numSamples);
    this.ringtoneAudio.src = URL.createObjectURL(wavBlob);
    this.ringtoneAudio.loop = false;
    
    console.log('[webrtc] 🔔 Ringtone initialized');
  }

  private bufferToWave(abuffer: AudioBuffer, len: number): Blob {
    const numOfChan = abuffer.numberOfChannels;
    const length = len * numOfChan * 2 + 44;
    const buffer = new ArrayBuffer(length);
    const view = new DataView(buffer);
    const channels = [];
    let sample;
    let offset = 0;
    let pos = 0;

    const setUint16 = (data: number) => {
      view.setUint16(pos, data, true);
      pos += 2;
    };
    const setUint32 = (data: number) => {
      view.setUint32(pos, data, true);
      pos += 4;
    };

    setUint32(0x46464952);
    setUint32(length - 8);
    setUint32(0x45564157);
    setUint32(0x20746d66);
    setUint32(16);
    setUint16(1);
    setUint16(numOfChan);
    setUint32(abuffer.sampleRate);
    setUint32(abuffer.sampleRate * 2 * numOfChan);
    setUint16(numOfChan * 2);
    setUint16(16);
    setUint32(0x61746164);
    setUint32(length - pos - 4);

    for (let i = 0; i < abuffer.numberOfChannels; i++) {
      channels.push(abuffer.getChannelData(i));
    }

    while (pos < length) {
      for (let i = 0; i < numOfChan; i++) {
        sample = Math.max(-1, Math.min(1, channels[i][offset]));
        sample = sample < 0 ? sample * 0x8000 : sample * 0x7fff;
        view.setInt16(pos, sample, true);
        pos += 2;
      }
      offset++;
    }

    return new Blob([buffer], { type: "audio/wav" });
  }

  public playRingtone() {
    if (!this.ringtoneAudio) {
      console.warn('[webrtc] 🔕 Ringtone not initialized');
      return;
    }

    console.log('[webrtc] 🔔 Playing ringtone.. .');
    
    const playRing = () => {
      if (this.ringtoneAudio) {
        this.ringtoneAudio.currentTime = 0;
        this.ringtoneAudio.play().catch(err => {
          console.error('[webrtc] Failed to play ringtone:', err);
        });
      }
    };

    playRing();
    this.ringtoneIntervalId = window.setInterval(playRing, 2000);
  }

  public stopRingtone() {
    console.log('[webrtc] 🔕 Stopping ringtone');
    
    if (this.ringtoneIntervalId !== null) {
      clearInterval(this.ringtoneIntervalId);
      this.ringtoneIntervalId = null;
    }

    if (this.ringtoneAudio) {
      this.ringtoneAudio.pause();
      this.ringtoneAudio.currentTime = 0;
    }
  }

  private isRateLimited(userId: string): boolean {
    const lastTime = this.lastCallRequestTime. get(userId);
    if (!lastTime) return false;
    
    const now = Date.now();
    const timeSinceLastCall = now - lastTime;
    
    if (timeSinceLastCall < this.callRequestCooldown) {
      console.warn(`[webrtc] 🚫 Rate limited: ${timeSinceLastCall}ms since last call to ${userId}`);
      return true;
    }
    
    return false;
  }

  public async ensureInitialized(): Promise<void> {
    if (this.initialized) return;
    if (this.initializingPromise) return this.initializingPromise;
    this.initializingPromise = this.initialize();
    await this.initializingPromise;
  }

  private async initialize(): Promise<void> {
    try {
      const { data: { user }, error } = await supabase. auth.getUser();
      if (error || !user) throw new Error("Not authenticated");
      this.currentUserId = user.id;

      if (this.channel) {
        try {
          await this.channel.unsubscribe();
        } catch (e) {
          console.warn("[webrtc] previous channel unsubscribe failed", e);
        }
        this.channel = null;
      }

      console.log('[webrtc] 🔌 Setting up broadcast signal channel for user:', this.currentUserId);

      const signalChannel = supabase
        .channel('webrtc-broadcast')
        .on('broadcast', { event: 'webrtc-signal' }, (payload) => {
          console.log('[webrtc] 📥 Received broadcast signal:', payload);
          
          const signal = payload.payload as LocalCallSignal;
          
          if (signal.to !== this.currentUserId) {
            console.log('[webrtc] ⏭️ Signal not for us, ignoring');
            return;
          }

          this._handleIncomingSignal(signal).catch(err => {
            console.error("[webrtc] handleIncomingSignal error", err);
          });
        })
        .subscribe((status:  string) => {
          console.log(`[webrtc] Broadcast channel status: ${status}`);
          
          if (status === 'SUBSCRIBED') {
            this.initialized = true;
            this.initializingPromise = null;
            this.reconnectAttempts = 0;
            console.log('[webrtc] ✅ Broadcast channel subscribed successfully');
          } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
            console.warn('[webrtc] Channel error, attempting reconnect...');
            this.initialized = false;
            this.initializingPromise = null;
            
            if (this.reconnectAttempts < this.maxReconnectAttempts) {
              this.reconnectAttempts++;
              console.log(`[webrtc] Reconnection attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts}`);
              
              setTimeout(() => {
                this.ensureInitialized().catch(() => {});
              }, 1000 * this.reconnectAttempts);
            } else {
              console.error('[webrtc] Max reconnection attempts reached');
              this.onError?. ('Failed to establish signaling connection');
            }
          }
        });

      this.channel = signalChannel;
      console.log(`[webrtc] ✅ Initialized for user: `, this.currentUserId);
    } catch (err) {
      this.initialized = false;
      this.initializingPromise = null;
      console.error("[webrtc] initialize failed", err);
      throw err;
    }
  }

  private async sendSignal(signal: LocalCallSignal) {
    if (!this.currentUserId || !this.channel) return;

    try {
      console.log(`[webrtc] 📤 Broadcasting signal: `, signal.type, 'to:', signal.to, 'callId:', signal.callId);
      
      await this.channel.send({
        type: 'broadcast',
        event: 'webrtc-signal',
        payload: signal
      });
      
      console.log('[webrtc] ✅ Signal broadcast successfully');
    } catch (err) {
      console.error("[webrtc] sendSignal failed", err);
    }
  }

  private _createPC(callId: string, remoteUserId: string, isInitiator: boolean = false): RTCPeerConnection {
    if (this.pcs.has(callId)) {
      const existingPc = this.pcs.get(callId)!;
      console.log(`[webrtc] 🔄 Closing existing PC for callId: ${callId}`);
      existingPc.close();
      this.pcs.delete(callId);
    }

    this.callIdToOtherUser.set(callId, remoteUserId);

    console.log(`[webrtc] 🔧 Creating PC for callId: ${callId}, remoteUser: ${remoteUserId}`);
    console.log('[webrtc] 🔍 ICE Config:', JSON.stringify(this.rtcConfig, null, 2));
    
    let pc:  RTCPeerConnection;
    
    try {
      pc = new RTCPeerConnection(this.rtcConfig);
      console.log('[webrtc] ✅ RTCPeerConnection created successfully');
    } catch (error) {
      console.error('[webrtc] ❌ Failed to create RTCPeerConnection:', error);
      throw error;
    }

    const remoteStream = new MediaStream();
    this.remoteStreams. set(callId, remoteStream);

    pc.ontrack = (evt) => {
      console.log(`[webrtc] 📺 ontrack - ${evt.track.kind}`);
      try {
        if (evt.track) {
          remoteStream.addTrack(evt.track);
        }
        evt.streams?. forEach(s => {
          s.getTracks().forEach(t => {
            if (! remoteStream.getTracks().includes(t)) {
              remoteStream.addTrack(t);
            }
          });
        });
      } catch (e) {
        console.warn("[webrtc] ontrack error", e);
      }
      this.onRemoteStream?.(remoteStream, callId);
    };

    pc.onicecandidate = (evt) => {
      if (evt.candidate) {
        console.log(`[webrtc] 🧊 ICE candidate generated`);
        this.sendSignal({
          type:  "ice-candidate",
          from: this.currentUserId! ,
          to: remoteUserId,
          callId,
          data: evt.candidate. toJSON(),
          timestamp: Date.now()
        }).catch(() => {});
      }
    };

    pc.onconnectionstatechange = () => {
      console.log(`[webrtc] 🔌 Connection state:  ${pc.connectionState}`);
      this.onCallStateChange?.(pc.connectionState, callId);
    };

    pc.oniceconnectionstatechange = () => {
      console. log(`[webrtc] 🧊 ICE state: ${pc.iceConnectionState}`);
    };

    const buffered = this.candidateBuffer.get(callId);
    if (buffered && buffered.length > 0) {
      console.log(`[webrtc] 📦 ${buffered.length} ICE candidates buffered (will add after remote desc)`);
    }

    this.pcs. set(callId, pc);
    return pc;
  }

  private _addLocalTracksToPC(callId: string) {
    const pc = this. pcs.get(callId);
    const local = this.localStreams.get(callId);
    if (!pc || !local) {
      console.warn(`[webrtc] Cannot add tracks - PC:  ${!! pc}, Stream: ${!!local}`);
      return;
    }
    
    console.log(`[webrtc] 🎥 Adding local tracks to PC`);
    local.getTracks().forEach(track => {
      try {
        pc.addTrack(track, local);
        console.log(`[webrtc] Added ${track.kind} track`);
      } catch (err) {
        console.warn(`[webrtc] Failed to add ${track.kind} track`, err);
      }
    });
  }

  private _getOtherUserFromCallId(callId: string): string | null {
    const stored = this.callIdToOtherUser.get(callId);
    if (stored) return stored;

    if (! callId || !this.currentUserId) return null;
    
    const parts = callId.split('-');
    if (parts.length < 11) return null;
    
    const uuid1 = parts. slice(0, 5).join('-');
    const uuid2 = parts.slice(5, 10).join('-');
    
    if (uuid1 === this.currentUserId) {
      this.callIdToOtherUser.set(callId, uuid2);
      return uuid2;
    } else if (uuid2 === this.currentUserId) {
      this.callIdToOtherUser.set(callId, uuid1);
      return uuid1;
    }
    
    return null;
  }

  private async _handleIncomingSignal(signal: LocalCallSignal) {
    if (!this.currentUserId) {
      const { data: { user } } = await supabase.auth.getUser();
      this.currentUserId = user?. id ??  null;
      if (!this.currentUserId) return;
    }

    if (signal.to !== this.currentUserId) return;

    // Prevent duplicate signal processing
    const signalKey = `${signal.type}-${signal.callId || signal.from}-${signal.timestamp}`;
    if (this.processingSignals.has(signalKey)) {
      console.log(`[webrtc] ⏭️ Duplicate signal ignored:  ${signalKey}`);
      return;
    }
    this.processingSignals. add(signalKey);
    
    // Clean up old signal keys after 5 seconds
    setTimeout(() => {
      this.processingSignals.delete(signalKey);
    }, 5000);

    switch (signal.type) {
      case "call-request":
        // Check if already in a call with this user
        if (signal.callId && this.activeCallIds.has(signal.callId)) {
          console.log(`[webrtc] ⏭️ Already have active call:  ${signal.callId}`);
          return;
        }

        console.log(`[webrtc] 📞 Incoming call from ${signal.from}, type: ${signal.data?. callType || 'video'}`);
        
        this.playRingtone();
        
        if (this.onCallRequest && signal.callId) {
          this.callIdToOtherUser.set(signal.callId, signal. from);
          this.activeCallIds.add(signal.callId);
          this.onCallRequest(signal.from, signal. callId, signal.data?.callType || "video");
        }
        break;

      case "call-accept":
        if (! signal.callId) break;
        
        // Prevent duplicate accept handling
        if (this.pcs.has(signal.callId)) {
          console.log(`[webrtc] ⏭️ Call already accepted: ${signal.callId}`);
          return;
        }
        
        console.log(`[webrtc] ✅ Call accepted, creating offer`);
        
        this. stopRingtone();
        
        this.callIdToOtherUser.set(signal.callId, signal. from);
        this.activeCallIds.add(signal.callId);
        this._createPC(signal.callId, signal.from, true);
        this._addLocalTracksToPC(signal.callId);
        await this._createAndSendOffer(signal.callId, signal.from);
        this.onCallAccept?.(signal.callId);
        break;

      case "call-reject":
        if (signal.callId) {
          console.log(`[webrtc] ❌ Call rejected`);
          
          this.stopRingtone();
          this.activeCallIds.delete(signal.callId);
          
          this.onCallReject?.(signal.callId);
          this._cleanupCall(signal.callId);
        }
        break;

      case "call-end":
        if (signal.callId) {
          console.log(`[webrtc] 📞 Call ended`);
          
          this.stopRingtone();
          this.activeCallIds.delete(signal.callId);
          
          this.onCallEnd?.(signal.callId);
          this._cleanupCall(signal.callId);
        }
        break;

      case "offer":
        if (!signal.callId) break;
        console.log(`[webrtc] 📥 Received offer`);
        {
          this.callIdToOtherUser.set(signal.callId, signal. from);
          const offer = signal.data as RTCSessionDescriptionInit;
          
          this.pendingOffers.set(signal. callId, offer);
          
          const pc = this. pcs.get(signal.callId);
          if (pc) {
            await this._handleOffer(signal.callId, offer, signal.from);
          }
        }
        break;

      case "answer":
        if (!signal.callId) break;
        console. log(`[webrtc] 📥 Received answer`);
        {
          const pc = this.pcs.get(signal.callId);
          if (! pc) {
            console.warn("[webrtc] ⚠️ Answer received but no PC");
            return;
          }
          
          if (pc.signalingState === 'have-local-offer') {
            try {
              await pc.setRemoteDescription(new RTCSessionDescription(signal.data));
              console.log(`[webrtc] ✅ Set remote description (answer)`);
              
              await this._addBufferedCandidates(signal. callId);
            } catch (err) {
              console.error("[webrtc] ❌ Failed to set answer", err);
            }
          } else {
            console.warn(`[webrtc] ⚠️ Cannot set answer in state: ${pc.signalingState}`);
          }
        }
        break;

      case "ice-candidate":
        if (!signal.callId) break;
        {
          const pc = this.pcs.get(signal.callId);
          const candidate = signal.data as RTCIceCandidateInit;
          
          if (pc && pc.remoteDescription) {
            try {
              await pc.addIceCandidate(new RTCIceCandidate(candidate));
              console. log(`[webrtc] ✅ Added ICE candidate`);
            } catch (err) {
              console.warn("[webrtc] ⚠️ Failed to add ICE", err);
            }
          } else {
            console.log(`[webrtc] 🔖 Buffering ICE candidate`);
            const buf = this.candidateBuffer.get(signal.callId) || [];
            buf.push(candidate);
            this.candidateBuffer.set(signal.callId, buf);
          }
        }
        break;
    }
  }

  private async _handleOffer(callId: string, offer: RTCSessionDescriptionInit, from: string) {
    let pc = this.pcs.get(callId);
    
    if (!pc) {
      pc = this._createPC(callId, from, false);
    }
    
    if (pc.signalingState !== 'stable') {
      console.warn(`[webrtc] ⚠️ Cannot handle offer in state: ${pc. signalingState}`);
      return;
    }
    
    try {
      await pc.setRemoteDescription(new RTCSessionDescription(offer));
      console.log(`[webrtc] ✅ Set remote description (offer)`);
      
      await this._addBufferedCandidates(callId);
      
      this._addLocalTracksToPC(callId);
      
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      console.log(`[webrtc] ✅ Created answer`);
      
      await this. sendSignal({
        type:  "answer",
        from: this.currentUserId!,
        to: from,
        callId:  callId,
        data: answer,
        timestamp: Date.now()
      });
      
      this.pendingOffers.delete(callId);
    } catch (err) {
      console.error("[webrtc] ❌ Failed to handle offer", err);
    }
  }

  private async _addBufferedCandidates(callId: string) {
    const buffered = this.candidateBuffer.get(callId);
    if (buffered && buffered.length > 0) {
      console.log(`[webrtc] 📦 Adding ${buffered.length} buffered ICE candidates`);
      const pc = this.pcs.get(callId);
      if (pc) {
        for (const candidate of buffered) {
          try {
            await pc.addIceCandidate(new RTCIceCandidate(candidate));
          } catch (e) {
            console.warn("[webrtc] ⚠️ Failed to add buffered candidate", e);
          }
        }
      }
      this.candidateBuffer.delete(callId);
    }
  }

  private async _createAndSendOffer(callId: string, remoteUserId: string) {
    const pc = this.pcs.get(callId);
    if (!pc) {
      console.error(`[webrtc] ❌ No PC for offer`);
      return;
    }
    
    try {
      const offer = await pc.createOffer({
        offerToReceiveAudio: true,
        offerToReceiveVideo: true
      });
      
      await pc. setLocalDescription(offer);
      console.log(`[webrtc] ✅ Created offer`);
      
      await this.sendSignal({
        type: "offer",
        from: this. currentUserId!,
        to: remoteUserId,
        callId,
        data: offer,
        timestamp: Date.now()
      });
    } catch (err) {
      console.error("[webrtc] ❌ createAndSendOffer failed", err);
      throw err;
    }
  }

  public async initiateCall(targetUserId: string, callType: CallType = "video"): Promise<{ localStream: MediaStream; callId: string }> {
    await this.ensureInitialized();
    if (!this.currentUserId) throw new Error("Not authenticated");
    
    // Rate limiting check
    if (this.isRateLimited(targetUserId)) {
      throw new Error("Please wait before calling again");
    }
    
    const callId = `${this.currentUserId}-${targetUserId}-${Date.now()}`;
    console.log(`[webrtc] 📞 Initiating ${callType} call`);
    
    this.callIdToOtherUser.set(callId, targetUserId);
    this.activeCallIds.add(callId);
    this. lastCallRequestTime. set(targetUserId, Date.now());
    
    const constraints:  MediaStreamConstraints = {
      audio: true,
      video: callType === "video" ? { width: 1280, height: 720 } : false
    };
    
    console.log('[webrtc] 🎥 Requesting camera access.. .');
    const localStream = await navigator.mediaDevices.getUserMedia(constraints);
    console.log(`[webrtc] ✅ Got local stream with tracks: `, localStream.getTracks().map(t => t.kind));
    
    this.localStreams.set(callId, localStream);
    this.localStream = localStream;
    
    await this. sendSignal({
      type: "call-request",
      from:  this.currentUserId,
      to: targetUserId,
      callId,
      data: { callType },
      timestamp: Date.now()
    });
    
    return { localStream, callId };
  }

  public async acceptCall(callId: string, callType: CallType = "video"): Promise<MediaStream> {
    await this. ensureInitialized();
    if (!this.currentUserId) throw new Error("Not authenticated");
    if (!callId) throw new Error("callId required");
    
    // Prevent duplicate accepts
    if (this.pcs.has(callId)) {
      console.warn(`[webrtc] ⚠️ Call already accepted: ${callId}`);
      throw new Error("Call already accepted");
    }
    
    console.log(`[webrtc] 📞 Accepting call:  ${callId}`);
    
    this.stopRingtone();
    
    const constraints: MediaStreamConstraints = {
      audio: true,
      video: callType === "video" ?  { width: 1280, height: 720 } : false
    };
    
    const localStream = await navigator.mediaDevices.getUserMedia(constraints);
    console.log(`[webrtc] ✅ Got local stream`);
    
    this.localStreams.set(callId, localStream);
    this.localStream = localStream;
    
    const callerUserId = this._getOtherUserFromCallId(callId);
    if (!callerUserId) {
      throw new Error("Invalid callId");
    }
    
    this._createPC(callId, callerUserId, false);
    this._addLocalTracksToPC(callId);
    
    const pendingOffer = this.pendingOffers.get(callId);
    if (pendingOffer) {
      console.log(`[webrtc] 📦 Handling pending offer`);
      await this._handleOffer(callId, pendingOffer, callerUserId);
    }
    
    console.log(`[webrtc] 📤 Sending call-accept`);
    await this.sendSignal({
      type: "call-accept",
      from: this.currentUserId,
      to: callerUserId,
      callId,
      timestamp: Date.now()
    });
    
    return localStream;
  }

  public rejectCall(callId: string) {
    const callerUserId = this._getOtherUserFromCallId(callId);
    if (!callerUserId || !this.currentUserId) return;
    
    console.log(`[webrtc] ❌ Rejecting call`);
    
    this.stopRingtone();
    this.activeCallIds.delete(callId);
    
    this.sendSignal({
      type: "call-reject",
      from:  this.currentUserId,
      to: callerUserId,
      callId,
      timestamp:  Date.now()
    }).catch(() => {});
    
    this._cleanupCall(callId);
  }

  public async endCall(callId?:  string) {
    if (!this.currentUserId) return;
    
    this.stopRingtone();
    
    if (callId) {
      console.log(`[webrtc] 🔚 Ending call`);
      this.activeCallIds.delete(callId);
      const other = this._getOtherUserFromCallId(callId);
      if (other) {
        await this. sendSignal({
          type:  "call-end",
          from: this.currentUserId,
          to: other,
          callId,
          timestamp: Date. now()
        });
      }
      this._cleanupCall(callId);
    } else {
      for (const cid of Array.from(this.pcs.keys())) {
        await this.endCall(cid);
      }
    }
  }

  public toggleAudio(enabled: boolean, callId?: string) {
    if (callId) {
      const s = this.localStreams.get(callId);
      s?.getAudioTracks().forEach(t => {
        t.enabled = enabled;
      });
      return;
    }
    for (const s of this.localStreams.values()) {
      s.getAudioTracks().forEach(t => (t.enabled = enabled));
    }
  }

  public toggleVideo(enabled: boolean, callId?: string) {
    if (callId) {
      const s = this.localStreams.get(callId);
      s?.getVideoTracks().forEach(t => {
        t.enabled = enabled;
      });
      return;
    }
    for (const s of this.localStreams.values()) {
      s.getVideoTracks().forEach(t => (t.enabled = enabled));
    }
  }

  private _cleanupCall(callId:  string) {
    console.log(`[webrtc] 🧹 Cleaning up call`);
    
    this.stopRingtone();
    this.activeCallIds.delete(callId);
    
    const pc = this.pcs.get(callId);
    if (pc) {
      try {
        pc.ontrack = null;
        pc.onicecandidate = null;
        pc.onconnectionstatechange = null;
        pc.oniceconnectionstatechange = null;
        pc.close();
      } catch {}
      this.pcs.delete(callId);
    }
    
    const rs = this.remoteStreams.get(callId);
    if (rs) {
      rs.getTracks().forEach(t => t.stop());
      this.remoteStreams.delete(callId);
    }
    
    const ls = this.localStreams.get(callId);
    if (ls) {
      ls.getTracks().forEach(t => t.stop());
      this.localStreams.delete(callId);
    }
    
    if (this.localStreams.size === 0) {
      this.localStream = null;
    }
    
    this.candidateBuffer.delete(callId);
    this.callIdToOtherUser.delete(callId);
    this.pendingOffers.delete(callId);
  }

  public async shutdown() {
    console.log(`[webrtc] 🛑 Shutting down`);
    
    this.stopRingtone();
    
    for (const cid of Array.from(this. pcs.keys())) {
      this._cleanupCall(cid);
    }
    if (this.channel) {
      try {
        await this.channel. unsubscribe();
      } catch (e) {}
      this.channel = null;
    }
    this.currentUserId = null;
    this.initialized = false;
    this.initializingPromise = null;
    this.callIdToOtherUser.clear();
    this.localStream = null;
    this.pendingOffers.clear();
    this.activeCallIds.clear();
    this.lastCallRequestTime.clear();
    this.processingSignals.clear();
  }

  public getPeerConnection(callId: string): RTCPeerConnection | undefined {
    return this.pcs.get(callId);
  }

  public getLocalStream(): MediaStream | null {
    return this.localStream;
  }

  public getRemoteStream(callId?:  string): MediaStream | null {
    if (callId) return this.remoteStreams.get(callId) ??  null;
    return this.remoteStreams.values().next().value ??  null;
  }
}

export const webRTCService = new WebRTCService();
export default webRTCService;