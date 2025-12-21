import React, { useState } from 'react';
import { cn } from '@/lib/utils';
import {
  Phone,
  Video,
  MoreVertical,
  ArrowLeft,
  Pin,
  VolumeX,
  Volume2,
  Trash2,
  Ban,
  Flag,
  Clock,
  Settings,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Conversation } from '@/hooks/chat';
import { OnlineIndicator } from './OnlineIndicator';

interface ChatHeaderProps {
  conversation:  Conversation;
  onBack?:  () => void;
  onAudioCall?: () => void;
  onVideoCall?: () => void;
  onMute?: () => void;
  onUnmute?: () => void;
  onPin?: () => void;
  onUnpin?: () => void;
  onBlock?: () => void;
  onReport?: () => void;
  onShred?: () => void;
  onSettings?: () => void;
  className?: string;
}

export function ChatHeader({
  conversation,
  onBack,
  onAudioCall,
  onVideoCall,
  onMute,
  onUnmute,
  onPin,
  onUnpin,
  onBlock,
  onReport,
  onShred,
  onSettings,
  className,
}: ChatHeaderProps) {
  const otherParticipant = conversation.other_participant?. profile;
  const displayName =
    conversation.type === 'group'
      ? conversation.title
      : otherParticipant?. display_name || otherParticipant?.username || 'Unknown User';

  const avatarUrl =
    conversation.type === 'group'
      ? conversation.avatar_url
      : otherParticipant?.avatar_url;

  const isMuted = (conversation as any).is_muted;
  const isPinned = (conversation as any).is_pinned;

  const getStatusText = () => {
    if (conversation.type === 'group') {
      return `${conversation.participants?. length || 0} members`;
    }
    if (conversation.is_online) {
      return 'Online';
    }
    return 'Offline';
  };

  return (
    <div
      className={cn(
        'flex items-center justify-between px-4 py-3 border-b border-border bg-background/95 backdrop-blur-sm',
        className
      )}
    >
      {/* Left section */}
      <div className="flex items-center gap-3">
        {/* Back button (mobile) */}
        {onBack && (
          <Button
            variant="ghost"
            size="icon"
            onClick={onBack}
            className="md:hidden hover:bg-pink-500/10"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
        )}

        {/* Avatar */}
        <div className="relative">
          <div className="w-10 h-10 rounded-full bg-gradient-to-r from-pink-500 to-cyan-500 p-0.5">
            <div className="w-full h-full rounded-full bg-background flex items-center justify-center overflow-hidden">
              {avatarUrl ?  (
                <img
                  src={avatarUrl}
                  alt={displayName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-sm font-bold bg-gradient-to-r from-pink-500 to-cyan-500 bg-clip-text text-transparent">
                  {displayName[0]?. toUpperCase()}
                </span>
              )}
            </div>
          </div>

          {/* Online indicator */}
          {conversation.type === 'direct' && (
            <div className="absolute -bottom-0. 5 -right-0.5">
              <OnlineIndicator
                status={conversation.is_online ? 'online' : 'offline'}
                size="sm"
              />
            </div>
          )}
        </div>

        {/* Name and status */}
        <div className="flex flex-col">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-foreground">{displayName}</span>
            {isPinned && <Pin className="w-3 h-3 text-pink-500" />}
            {isMuted && <VolumeX className="w-3 h-3 text-muted-foreground" />}
          </div>
          <span className="text-xs text-muted-foreground flex items-center gap-1">
            {conversation.type === 'direct' && conversation.is_online && (
              <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
            )}
            {getStatusText()}
          </span>
        </div>
      </div>

      {/* Right section - Actions */}
      <div className="flex items-center gap-1">
        {/* Audio call */}
        <Button
          variant="ghost"
          size="icon"
          onClick={onAudioCall}
          className="hover:bg-pink-500/10 hover:text-pink-500 transition-colors"
        >
          <Phone className="w-5 h-5" />
        </Button>

        {/* Video call */}
        <Button
          variant="ghost"
          size="icon"
          onClick={onVideoCall}
          className="hover:bg-cyan-500/10 hover:text-cyan-500 transition-colors"
        >
          <Video className="w-5 h-5" />
        </Button>

        {/* More options */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="hover:bg-muted">
              <MoreVertical className="w-5 h-5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            {/* Pin/Unpin */}
            <DropdownMenuItem onClick={isPinned ? onUnpin : onPin}>
              <Pin className="w-4 h-4 mr-2" />
              {isPinned ? 'Unpin conversation' : 'Pin conversation'}
            </DropdownMenuItem>

            {/* Mute/Unmute */}
            <DropdownMenuItem onClick={isMuted ? onUnmute : onMute}>
              {isMuted ? (
                <>
                  <Volume2 className="w-4 h-4 mr-2" />
                  Unmute notifications
                </>
              ) : (
                <>
                  <VolumeX className="w-4 h-4 mr-2" />
                  Mute notifications
                </>
              )}
            </DropdownMenuItem>

            {/* Auto-delete */}
            <DropdownMenuItem onClick={onSettings}>
              <Clock className="w-4 h-4 mr-2" />
              Auto-delete settings
            </DropdownMenuItem>

            <DropdownMenuSeparator />

            {/* Block (only for direct chats) */}
            {conversation.type === 'direct' && (
              <DropdownMenuItem
                onClick={onBlock}
                className="text-orange-500 focus:text-orange-500"
              >
                <Ban className="w-4 h-4 mr-2" />
                Block user
              </DropdownMenuItem>
            )}

            {/* Report */}
            <DropdownMenuItem
              onClick={onReport}
              className="text-orange-500 focus: text-orange-500"
            >
              <Flag className="w-4 h-4 mr-2" />
              Report
            </DropdownMenuItem>

            <DropdownMenuSeparator />

            {/* Shred/Delete */}
            <DropdownMenuItem
              onClick={onShred}
              className="text-red-500 focus: text-red-500"
            >
              <Trash2 className="w-4 h-4 mr-2" />
              Shred conversation
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}

