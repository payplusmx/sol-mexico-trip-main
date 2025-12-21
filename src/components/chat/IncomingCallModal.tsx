import React, { useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';
import { Phone, PhoneOff, Video } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
} from '@/components/ui/dialog';
import { CallType } from '@/hooks/chat';

interface IncomingCallModalProps {
  isOpen: boolean;
  callType: CallType;
  callerName: string;
  callerAvatar?:  string;
  onAnswer: () => void;
  onReject: () => void;
}

export function IncomingCallModal({
  isOpen,
  callType,
  callerName,
  callerAvatar,
  onAnswer,
  onReject,
}: IncomingCallModalProps) {
  return (
    <Dialog open={isOpen} onOpenChange={() => {}}>
      <DialogContent className="max-w-sm w-full p-0 bg-gradient-to-b from-gray-900 to-gray-950 border-none overflow-hidden">
        <div className="relative flex flex-col items-center py-12 px-6">
          <div className="absolute inset-0 overflow-hidden">
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-72 h-72 rounded-full bg-gradient-to-r from-pink-500/10 to-cyan-500/10 animate-ping" />
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-56 h-56 rounded-full bg-gradient-to-r from-pink-500/20 to-cyan-500/20 animate-pulse" />
          </div>

          <div className="relative z-10 mb-4">
            <div className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-pink-500/20 to-cyan-500/20 rounded-full">
              {callType === 'video' ? (
                <Video className="w-5 h-5 text-cyan-400" />
              ) : (
                <Phone className="w-5 h-5 text-pink-400" />
              )}
              <span className="text-white font-medium">
                Incoming {callType === 'video' ? 'Video' : 'Audio'} Call
              </span>
            </div>
          </div>

          <div className="relative z-10 mb-6">
            <div className="absolute inset-0 rounded-full bg-gradient-to-r from-pink-500 to-cyan-500 animate-ping opacity-25" />
            <div className="relative w-32 h-32 rounded-full p-1 bg-gradient-to-r from-pink-500 to-cyan-500 animate-pulse">
              <div className="w-full h-full rounded-full bg-gray-800 flex items-center justify-center overflow-hidden">
                {callerAvatar ?  (
                  <img
                    src={callerAvatar}
                    alt={callerName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-4xl font-bold text-white">
                    {callerName[0]?.toUpperCase()}
                  </span>
                )}
              </div>
            </div>
          </div>

          <h3 className="relative z-10 text-2xl font-bold text-white mb-2">
            {callerName}
          </h3>

          <p className="relative z-10 text-gray-400 mb-8">is calling you... </p>

          <div className="relative z-10 flex items-center justify-center gap-8">
            <div className="flex flex-col items-center gap-2">
              <Button
                variant="ghost"
                size="lg"
                onClick={onReject}
                className="w-16 h-16 rounded-full bg-red-500 hover: bg-red-600 text-white shadow-lg shadow-red-500/25"
              >
                <PhoneOff className="w-7 h-7" />
              </Button>
              <span className="text-sm text-gray-400">Decline</span>
            </div>

            <div className="flex flex-col items-center gap-2">
              <Button
                variant="ghost"
                size="lg"
                onClick={onAnswer}
                className={cn(
                  'w-16 h-16 rounded-full text-white shadow-lg',
                  'bg-gradient-to-r from-green-500 to-emerald-500',
                  'hover:from-green-600 hover:to-emerald-600',
                  'shadow-green-500/25',
                  'animate-bounce'
                )}
              >
                {callType === 'video' ? (
                  <Video className="w-7 h-7" />
                ) : (
                  <Phone className="w-7 h-7" />
                )}
              </Button>
              <span className="text-sm text-gray-400">Accept</span>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}