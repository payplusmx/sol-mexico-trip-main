import React, { useEffect } from 'react';
import { cn } from '@/lib/utils';
import { Mic, MicOff, PhoneOff, Volume2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
} from '@/components/ui/dialog';
import { CallStatus } from '@/hooks/chat';

interface AudioCallModalProps {
  isOpen:  boolean;
  onClose: () => void;
  callStatus: CallStatus;
  isMuted: boolean;
  onToggleMute: () => void;
  onEndCall: () => void;
  participantName: string;
  participantAvatar?: string;
}

export function AudioCallModal({
  isOpen,
  onClose,
  callStatus,
  isMuted,
  onToggleMute,
  onEndCall,
  participantName,
  participantAvatar,
}: AudioCallModalProps) {
  const [callDuration, setCallDuration] = React.useState(0);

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

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-sm w-full p-0 bg-gradient-to-b from-gray-900 to-gray-950 border-none overflow-hidden">
        <div className="relative flex flex-col items-center py-12 px-6">
          {/* Background animation */}
          <div className="absolute inset-0 overflow-hidden">
            <div
              className={cn(
                'absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2',
                'w-64 h-64 rounded-full',
                'bg-gradient-to-r from-pink-500/20 to-cyan-500/20',
                callStatus === 'connected' && 'animate-pulse'
              )}
            />
            <div
              className={cn(
                'absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2',
                'w-48 h-48 rounded-full',
                'bg-gradient-to-r from-pink-500/30 to-cyan-500/30',
                callStatus === 'ringing' && 'animate-ping'
              )}
            />
          </div>

          {/* Avatar */}
          <div className="relative z-10 mb-6">
            <div
              className={cn(
                'w-32 h-32 rounded-full p-1',
                'bg-gradient-to-r from-pink-500 to-cyan-500',
                callStatus === 'ringing' && 'animate-pulse'
              )}
            >
              <div className="w-full h-full rounded-full bg-gray-800 flex items-center justify-center overflow-hidden">
                {participantAvatar ? (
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

            {/* Sound waves animation */}
            {callStatus === 'connected' && ! isMuted && (
              <div className="absolute -right-2 top-1/2 -translate-y-1/2 flex items-center gap-0.5">
                <div className="w-1 h-3 bg-cyan-500 rounded-full animate-pulse" />
                <div className="w-1 h-5 bg-cyan-500 rounded-full animate-pulse" style={{ animationDelay: '150ms' }} />
                <div className="w-1 h-4 bg-cyan-500 rounded-full animate-pulse" style={{ animationDelay: '300ms' }} />
              </div>
            )}
          </div>

          {/* Name */}
          <h3 className="relative z-10 text-2xl font-bold text-white mb-2">
            {participantName}
          </h3>

          {/* Status */}
          <div className="relative z-10 flex items-center gap-2 mb-8">
            {callStatus === 'connected' && (
              <Volume2 className="w-4 h-4 text-cyan-400" />
            )}
            <p className="text-gray-400">{getStatusText()}</p>
          </div>

          {/* Ringing animation */}
          {callStatus === 'ringing' && (
            <div className="relative z-10 flex items-center justify-center gap-1 mb-8">
              <span className="w-2 h-2 bg-pink-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
              <span className="w-2 h-2 bg-pink-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
              <span className="w-2 h-2 bg-pink-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
            </div>
          )}

          {/* Controls */}
          <div className="relative z-10 flex items-center justify-center gap-6 mt-4">
            {/* Mute */}
            <Button
              variant="ghost"
              size="lg"
              onClick={onToggleMute}
              className={cn(
                'w-16 h-16 rounded-full',
                isMuted
                  ? 'bg-red-500 hover:bg-red-600 text-white'
                  : 'bg-gray-700 hover:bg-gray-600 text-white'
              )}
            >
              {isMuted ?  (
                <MicOff className="w-7 h-7" />
              ) : (
                <Mic className="w-7 h-7" />
              )}
            </Button>

            {/* End Call */}
            <Button
              variant="ghost"
              size="lg"
              onClick={onEndCall}
              className="w-16 h-16 rounded-full bg-red-500 hover: bg-red-600 text-white"
            >
              <PhoneOff className="w-7 h-7" />
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
