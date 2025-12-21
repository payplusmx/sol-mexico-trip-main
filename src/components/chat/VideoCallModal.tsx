import React, { useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  PhoneOff,
  Monitor,
  MonitorOff,
  Maximize2,
  Minimize2,
  MoreVertical,
  Users,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
} from '@/components/ui/dialog';
import { CallStatus } from '@/hooks/chat';

interface VideoCallModalProps {
  isOpen: boolean;
  onClose: () => void;
  callStatus: CallStatus;
  localStream:  MediaStream | null;
  remoteStreams: Map<string, MediaStream>;
  isMuted: boolean;
  isVideoOff: boolean;
  isScreenSharing:  boolean;
  onToggleMute:  () => void;
  onToggleVideo: () => void;
  onStartScreenShare: () => void;
  onStopScreenShare: () => void;
  onEndCall: () => void;
  participantName: string;
  participantAvatar?:  string;
}

export function VideoCallModal({
  isOpen,
  onClose,
  callStatus,
  localStream,
  remoteStreams,
  isMuted,
  isVideoOff,
  isScreenSharing,
  onToggleMute,
  onToggleVideo,
  onStartScreenShare,
  onStopScreenShare,
  onEndCall,
  participantName,
  participantAvatar,
}: VideoCallModalProps) {
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRefs = useRef<Map<string, HTMLVideoElement>>(new Map());
  const [isFullscreen, setIsFullscreen] = React.useState(false);
  const [callDuration, setCallDuration] = React.useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  // Set local video stream
  useEffect(() => {
    if (localVideoRef.current && localStream) {
      localVideoRef.current.srcObject = localStream;
    }
  }, [localStream]);

  // Set remote video streams
  useEffect(() => {
    remoteStreams.forEach((stream, odÅ‚Ä…czenieid) => {
      const videoEl = remoteVideoRefs.current.get(userId);
      if (videoEl) {
        videoEl.srcObject = stream;
      }
    });
  }, [remoteStreams]);

  // Call duration timer
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (callStatus === 'connected') {
      interval = setInterval(() => {
        setCallDuration((prev) => prev + 1);
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [callStatus]);

  // Format duration
  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Toggle fullscreen
  const toggleFullscreen = () => {
    if (! containerRef.current) return;

    if (! document.fullscreenElement) {
      containerRef.current.requestFullscreen();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  };

  // Get status text
  const getStatusText = () => {
    switch (callStatus) {
      case 'ringing':
        return 'Calling...';
      case 'connecting': 
        return 'Connecting...';
      case 'connected': 
        return formatDuration(callDuration);
      case 'ended':
        return 'Call ended';
      case 'failed': 
        return 'Call failed';
      default:
        return '';
    }
  };

  const remoteStreamArray = Array.from(remoteStreams.entries());

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-6xl w-full h-[90vh] p-0 bg-gray-900 border-none overflow-hidden">
        <div ref={containerRef} className="relative w-full h-full flex flex-col">
          {/* Main video area */}
          <div className="flex-1 relative bg-black">
            {/* Remote videos */}
            {remoteStreamArray.length > 0 ?  (
              <div
                className={cn(
                  'w-full h-full grid gap-2 p-2',
                  remoteStreamArray.length === 1 && 'grid-cols-1',
                  remoteStreamArray.length === 2 && 'grid-cols-2',
                  remoteStreamArray.length >= 3 && 'grid-cols-2 grid-rows-2'
                )}
              >
                {remoteStreamArray.map(([odÅ‚Ä…czenieid, stream]) => (
                  <div
                    key={userId}
                    className="relative bg-gray-800 rounded-lg overflow-hidden"
                  >
                    <video
                      ref={(el) => {
                        if (el) {
                          remoteVideoRefs.current.set(userId, el);
                          el.srcObject = stream;
                        }
                      }}
                      autoPlay
                      playsInline
                      className="w-full h-full object-cover"
                    />
                  </div>
                ))}
              </div>
            ) : (
              // Waiting for connection
              <div className="w-full h-full flex items-center justify-center">
                <div className="text-center">
                  {/* Avatar */}
                  <div className="w-32 h-32 mx-auto mb-6 rounded-full bg-gradient-to-r from-pink-500 to-cyan-500 p-1">
                    <div className="w-full h-full rounded-full bg-gray-800 flex items-center justify-center overflow-hidden">
                      {participantAvatar ?  (
                        <img
                          src={participantAvatar}
                          alt={participantName}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-4xl font-bold text-white">
                          {participantName[0]?.toUpperCase()}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Name */}
                  <h3 className="text-2xl font-bold text-white mb-2">
                    {participantName}
                  </h3>

                  {/* Status */}
                  <p className="text-gray-400">{getStatusText()}</p>

                  {/* Ringing animation */}
                  {callStatus === 'ringing' && (
                    <div className="flex items-center justify-center gap-1 mt-4">
                      <span className="w-2 h-2 bg-pink-500 rounded-full animate-bounce" style={{ animationDelay:  '0ms' }} />
                      <span className="w-2 h-2 bg-pink-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                      <span className="w-2 h-2 bg-pink-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Local video (PiP) */}
            <div
              className={cn(
                'absolute bottom-4 right-4 w-48 h-36 rounded-lg overflow-hidden shadow-2xl',
                'bg-gray-800 border-2 border-gray-700'
              )}
            >
              {! isVideoOff && localStream ?  (
                <video
                  ref={localVideoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover mirror"
                  style={{ transform: 'scaleX(-1)' }}
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-gray-800">
                  <VideoOff className="w-8 h-8 text-gray-500" />
                </div>
              )}

              {/* Mute indicator */}
              {isMuted && (
                <div className="absolute top-2 right-2 p-1 bg-red-500 rounded-full">
                  <MicOff className="w-3 h-3 text-white" />
                </div>
              )}
            </div>

            {/* Top bar */}
            <div className="absolute top-0 left-0 right-0 p-4 flex items-center justify-between bg-gradient-to-b from-black/50 to-transparent">
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2 px-3 py-1.5 bg-black/50 rounded-full">
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                  <span className="text-white text-sm font-medium">
                    {getStatusText()}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={toggleFullscreen}
                  className="text-white hover:bg-white/20"
                >
                  {isFullscreen ? (
                    <Minimize2 className="w-5 h-5" />
                  ) : (
                    <Maximize2 className="w-5 h-5" />
                  )}
                </Button>
              </div>
            </div>
          </div>

          {/* Controls */}
          <div className="p-6 bg-gray-900">
            <div className="flex items-center justify-center gap-4">
              {/* Mute */}
              <Button
                variant="ghost"
                size="lg"
                onClick={onToggleMute}
                className={cn(
                  'w-14 h-14 rounded-full',
                  isMuted
                    ? 'bg-red-500 hover:bg-red-600 text-white'
                    : 'bg-gray-700 hover: bg-gray-600 text-white'
                )}
              >
                {isMuted ? (
                  <MicOff className="w-6 h-6" />
                ) : (
                  <Mic className="w-6 h-6" />
                )}
              </Button>

              {/* Video */}
              <Button
                variant="ghost"
                size="lg"
                onClick={onToggleVideo}
                className={cn(
                  'w-14 h-14 rounded-full',
                  isVideoOff
                    ? 'bg-red-500 hover: bg-red-600 text-white'
                    : 'bg-gray-700 hover:bg-gray-600 text-white'
                )}
              >
                {isVideoOff ? (
                  <VideoOff className="w-6 h-6" />
                ) : (
                  <Video className="w-6 h-6" />
                )}
              </Button>

              {/* Screen Share */}
              <Button
                variant="ghost"
                size="lg"
                onClick={isScreenSharing ? onStopScreenShare :  onStartScreenShare}
                className={cn(
                  'w-14 h-14 rounded-full',
                  isScreenSharing
                    ? 'bg-cyan-500 hover: bg-cyan-600 text-white'
                    : 'bg-gray-700 hover:bg-gray-600 text-white'
                )}
              >
                {isScreenSharing ? (
                  <MonitorOff className="w-6 h-6" />
                ) : (
                  <Monitor className="w-6 h-6" />
                )}
              </Button>

              {/* End Call */}
              <Button
                variant="ghost"
                size="lg"
                onClick={onEndCall}
                className="w-14 h-14 rounded-full bg-red-500 hover:bg-red-600 text-white"
              >
                <PhoneOff className="w-6 h-6" />
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
