import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.REACT_APP_SUPABASE_URL || '',
  process.env.REACT_APP_SUPABASE_ANON_KEY || ''
);

export interface CallParticipant {
  id: string;
  callId: string;
  userId: string;
  joinedAt: Date;
  leftAt?: Date;
  status: 'connecting' | 'connected' | 'disconnected';
}

export interface VoiceCall {
  id: string;
  initiatorId: string;
  recipientId: string;
  startedAt: Date;
  endedAt?: Date;
  duration?: number;
  status: 'ringing' | 'active' | 'ended';
  recordingUrl?: string;
}

export class WebRTCService {
  private peerConnections: Map<string, RTCPeerConnection> = new Map();
  private dataChannels: Map<string, RTCDataChannel> = new Map();
  private localStream: MediaStream | null = null;

  async initializeLocalStream(constraints?: MediaStreamConstraints): Promise<MediaStream> {
    try {
      this.localStream = await navigator.mediaDevices.getUserMedia(
        constraints || {
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
          video: {
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
        }
      );
      return this.localStream;
    } catch (error) {
      console.error('Failed to get local stream:', error);
      throw error;
    }
  }

  async createPeerConnection(peerId: string): Promise<RTCPeerConnection> {
    const peerConnection = new RTCPeerConnection({
      iceServers: [
        { urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] },
      ],
    });

    if (this.localStream) {
      this.localStream.getTracks().forEach((track) => {
        peerConnection.addTrack(track, this.localStream! );
      });
    }

    peerConnection.ondatachannel = (event) => {
      this.dataChannels.set(peerId, event.channel);
    };

    this.peerConnections.set(peerId, peerConnection);
    return peerConnection;
  }

  async createOffer(peerId: string): Promise<RTCSessionDescriptionInit> {
    const peerConnection = this.peerConnections.get(peerId);
    if (!peerConnection) {
      throw new Error(`Peer connection not found for ${peerId}`);
    }

    const offer = await peerConnection.createOffer();
    await peerConnection.setLocalDescription(offer);
    return offer;
  }

  async createAnswer(peerId: string, offer: RTCSessionDescriptionInit): Promise<RTCSessionDescriptionInit> {
    const peerConnection = this.peerConnections. get(peerId);
    if (!peerConnection) {
      throw new Error(`Peer connection not found for ${peerId}`);
    }

    await peerConnection.setRemoteDescription(new RTCSessionDescription(offer));
    const answer = await peerConnection.createAnswer();
    await peerConnection.setLocalDescription(answer);
    return answer;
  }

  async addIceCandidate(peerId: string, candidate: RTCIceCandidate): Promise<void> {
    const peerConnection = this.peerConnections. get(peerId);
    if (!peerConnection) {
      throw new Error(`Peer connection not found for ${peerId}`);
    }

    try {
      await peerConnection. addIceCandidate(candidate);
    } catch (error) {
      console.error('Error adding ICE candidate:', error);
    }
  }

  closeConnection(peerId: string): void {
    const peerConnection = this.peerConnections.get(peerId);
    const dataChannel = this.dataChannels. get(peerId);

    if (dataChannel) {
      dataChannel. close();
      this.dataChannels.delete(peerId);
    }

    if (peerConnection) {
      peerConnection.close();
      this.peerConnections.delete(peerId);
    }
  }

  closeAllConnections(): void {
    this.peerConnections.forEach((pc) => pc.close());
    this.dataChannels.forEach((dc) => dc.close());
    this.peerConnections.clear();
    this.dataChannels.clear();

    if (this.localStream) {
      this.localStream.getTracks().forEach((track) => track. stop());
      this.localStream = null;
    }
  }

  sendMessage(peerId: string, message: string): void {
    const dataChannel = this.dataChannels. get(peerId);
    if (dataChannel && dataChannel.readyState === 'open') {
      dataChannel.send(message);
    } else {
      console.error(`Data channel not ready for peer ${peerId}`);
    }
  }

  getPeerConnection(peerId: string): RTCPeerConnection | undefined {
    return this.peerConnections.get(peerId);
  }

  getLocalStream(): MediaStream | null {
    return this.localStream;
  }
}

export const webrtcService = new WebRTCService();
