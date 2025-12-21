import React from 'react';
import { cn } from '@/lib/utils';
import { formatDistanceToNow } from 'date-fns';
import { Pin, VolumeX } from 'lucide-react';
import { Conversation } from '@/hooks/chat';

interface ConversationItemProps {
  conversation: Conversation;
  isActive: boolean;
  onClick: () => void;
}

export function ConversationItem({ conversation, isActive, onClick }: ConversationItemProps) {
  const otherParticipant = conversation.other_participant?.profile;
  const displayName =
    conversation.type === 'group'
      ? conversation.title
      : otherParticipant?.display_name || otherParticipant?.username || 'Unknown User';

  const avatarUrl = conversation.type === 'group' ? conversation.avatar_url : otherParticipant?.avatar_url;

  const last = conversation.last_message as any;
  const lastType = last?.type ?? last?.message_type;
  const lastPreview =
    last?.content ??
    last?.plain_preview ??
    last?.text ??
    conversation.last_message?.content ??
    conversation.last_message?.plain_preview ??
    'No messages yet';

  const lastTimestamp = last?.created_at ?? conversation.last_message?.created_at;
  const lastMessageTime = lastTimestamp
    ? formatDistanceToNow(new Date(lastTimestamp), { addSuffix: true })
    : '';

  const unread = conversation.unread_count ?? 0;

  const renderPreview = () => {
    switch (lastType) {
      case 'image':
        return '📷 Photo';
      case 'video':
        return '🎥 Video';
      case 'audio':
        return '🎵 Audio';
      case 'voice_note':
        return '🎤 Voice message';
      case 'tip':
        return '💰 Tip received';
      case 'paid':
        return '🔒 Paid content';
      default:
        return lastPreview;
    }
  };

  return (
    <button
      onClick={onClick}
      className={cn(
        'w-full flex items-center gap-3 p-3 rounded-xl transition-all duration-200',
        'hover:bg-gradient-to-r hover:from-pink-500/10 hover:to-cyan-500/10',
        'focus:outline-none focus:ring-2 focus:ring-pink-500/50',
        isActive && 'bg-gradient-to-r from-pink-500/20 to-cyan-500/20 border border-pink-500/30'
      )}
    >
      {/* Avatar */}
      <div className="relative flex-shrink-0">
        <div className="w-12 h-12 rounded-full bg-gradient-to-r from-pink-500 to-cyan-500 p-0.5">
          <div className="w-full h-full rounded-full bg-background flex items-center justify-center overflow-hidden">
            {avatarUrl ? (
              <img src={avatarUrl} alt={displayName} className="w-full h-full object-cover" />
            ) : (
              <span className="text-lg font-bold bg-gradient-to-r from-pink-500 to-cyan-500 bg-clip-text text-transparent">
                {displayName[0]?.toUpperCase()}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0 text-left">
        <div className="flex items-center justify-between gap-2">
          <span className="font-semibold text-foreground truncate">{displayName}</span>
          <div className="flex items-center gap-1 flex-shrink-0">
            {(conversation as any).is_pinned && <Pin className="w-3 h-3 text-pink-500" />}
            {(conversation as any).is_muted && <VolumeX className="w-3 h-3 text-muted-foreground" />}
            <span className="text-xs text-muted-foreground">{lastMessageTime}</span>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 mt-0.5">
          <p className="text-sm text-muted-foreground truncate">{renderPreview()}</p>

          {unread > 0 && (
            <span className="flex-shrink-0 min-w-[20px] h-5 px-1.5 rounded-full bg-gradient-to-r from-pink-500 to-cyan-500 text-white text-xs font-bold flex items-center justify-center">
              {unread > 99 ? '99+' : unread}
            </span>
          )}
        </div>
      </div>
    </button>
  );
}