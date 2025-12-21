import React, { useState } from 'react';
import { cn } from '@/lib/utils';
import { format, formatDistanceToNow } from 'date-fns';
import {
  Check,
  CheckCheck,
  MoreVertical,
  Reply,
  Copy,
  Trash2,
  Edit,
  Lock,
  DollarSign,
  Play,
  Pause,
  Download,
  Heart,
  ThumbsUp,
  Laugh,
  Frown,
  Flame,
  Shield,
  AlertTriangle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { Message } from '@/hooks/chat';

export interface MessageBubbleProps {
  message: Message & {
    decrypted_content?:  string;
    verified?: boolean;
    status?: 'sending' | 'sent' | 'delivered' | 'read';
    reply_to?:  { content?: string };
    media_thumbnail_url?: string;
    media_duration?: number;
    media_size?: number;
    media_type?: string;
    is_locked?: boolean;
    is_deleted?: boolean;
    is_unlocked?: boolean;
    message_type?: string;
    is_edited?: boolean;
    sender?: any;
  };
  isOwn:  boolean;
  showAvatar?: boolean;
  onReply?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  onDeleteForMe?:  () => void;
  onReact?: (emoji: string) => void;
  onRemoveReaction?: (emoji: string) => void;
  onUnlockPaid?: () => void;
  currentUserId?: string;
  showVerification?: boolean;
}

const REACTION_EMOJIS = [
  { emoji: 'â¤ï¸', icon: Heart, color: 'text-red-500' },
  { emoji: 'ðŸ‘', icon: ThumbsUp, color: 'text-blue-500' },
  { emoji: 'ðŸ˜‚', icon:  Laugh, color: 'text-yellow-500' },
  { emoji: 'ðŸ˜¢', icon:  Frown, color: 'text-blue-400' },
  { emoji: 'ðŸ”¥', icon: Flame, color: 'text-orange-500' },
];

export function MessageBubble({
  message,
  isOwn,
  showAvatar = true,
  onReply,
  onEdit,
  onDelete,
  onDeleteForMe,
  onReact,
  onRemoveReaction,
  onUnlockPaid,
  currentUserId,
  showVerification = true,
}:  MessageBubbleProps) {
  const [showReactions, setShowReactions] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);

  const sender = message.sender;
  const reactions:  any = message.reactions || {};
  const hasReactions = reactions && typeof reactions === 'object' && Object.keys(reactions).length > 0;
  const locked = message.is_locked && !message.decrypted_content && !message.is_deleted;
  const verified = message.verified !== false;
  
  const contentText = (() => {
    const raw = message.decrypted_content ??  message.content ??  (message as any).plain_preview ??  '';
    
    if (typeof raw === 'string') return raw;
    
    if (typeof raw === 'object' && raw !== null) {
      console.error('MessageBubble received object as content:', raw);
      return '[Message content unavailable]';
    }
    
    return String(raw);
  })();

  const messageTime = format(new Date(message.created_at), 'HH:mm');
  const fullTime = format(new Date(message.created_at), 'PPpp');

  const hasUserReacted = (emoji: string) => {
    if (!currentUserId || !reactions || typeof reactions !== 'object') return false;
    const users = reactions[emoji];
    return Array.isArray(users) && users.includes(currentUserId);
  };

  const renderStatus = () => {
    if (!isOwn) return null;
    if (message.status === 'read') return <CheckCheck className="w-3. 5 h-3.5 text-cyan-300" />;
    if (message.status === 'delivered') return <CheckCheck className="w-3.5 h-3.5 opacity-70" />;
    if (message.status === 'sent') return <Check className="w-3.5 h-3.5 opacity-70" />;
    if (message.status === 'sending') return <span className="text-[10px] opacity-60">...</span>;
    return null;
  };

  const renderContent = () => {
    if (message.is_deleted) {
      return (
        <p className="text-muted-foreground italic text-sm flex items-center gap-2">
          <Trash2 className="w-3. 5 h-3.5" /> This message was deleted
        </p>
      );
    }

    if (locked) {
      return (
        <div className="space-y-2 text-sm">
          <div className="flex items-center gap-2 text-amber-600">
            <Lock className="w-4 h-4" />
            <span>Encrypted message locked</span>
          </div>
          <p className="text-xs text-muted-foreground">
            Decryption unavailable.Ask the sender to resend or try again later.</p>
        </div>
      );
    }

    if (message.is_paid && !message.is_unlocked && !isOwn) {
      return (
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Lock className="w-4 h-4" />
            <span className="text-sm">Paid content</span>
          </div>
          <Button
            onClick={onUnlockPaid}
            size="sm"
            className="w-full bg-gradient-to-r from-pink-500 to-cyan-500 hover:opacity-90"
          >
            <DollarSign className="w-4 h-4 mr-1" />
            Unlock {message.price ?  `$${message.price}` : ''}
          </Button>
        </div>
      );
    }

    const type = message.message_type || (message as any).type || 'text';

    switch (type) {
      case 'image':
        return (
          <div className="space-y-2">
            <div className="relative rounded-lg overflow-hidden max-w-xs">
              {message.media_url ?  (
                <img src={message.media_url} alt="Image" className="w-full h-auto" loading="lazy" />
              ) : (
                <div className="w-full h-40 bg-muted" />
              )}
              {message.is_paid && (
                <div className="absolute top-2 right-2 bg-black/50 rounded-full px-2 py-1 text-xs text-white flex items-center gap-1">
                  <DollarSign className="w-3 h-3" />
                  {message.price}
                </div>
              )}
            </div>
            {contentText && <p className="text-sm">{contentText}</p>}
          </div>
        );

      case 'video':
        return (
          <div className="space-y-2">
            <div className="relative rounded-lg overflow-hidden max-w-xs bg-black">
              {message.media_thumbnail_url ? (
                <img src={message.media_thumbnail_url} alt="Video thumbnail" className="w-full h-auto" />
              ) : (
                <div className="w-full aspect-video bg-muted" />
              )}
              <button
                className="absolute inset-0 flex items-center justify-center bg-black/30 hover:bg-black/40 transition-colors"
                aria-label="Play video"
              >
                <div className="w-12 h-12 rounded-full bg-white/90 flex items-center justify-center">
                  <Play className="w-6 h-6 text-black ml-1" />
                </div>
              </button>
              {message.media_duration !== undefined && (
                <span className="absolute bottom-2 right-2 bg-black/70 rounded px-1. 5 py-0.5 text-xs text-white">
                  {Math.floor(message.media_duration / 60)}:
                  {(message.media_duration % 60).toString().padStart(2, '0')}
                </span>
              )}
            </div>
            {contentText && <p className="text-sm">{contentText}</p>}
          </div>
        );

      case 'voice_note':
      case 'audio':
        return (
          <div className="flex items-center gap-3 min-w-[200px]">
            <button
              onClick={() => setIsPlaying(!isPlaying)}
              className={cn(
                'w-10 h-10 rounded-full flex items-center justify-center transition-colors',
                isOwn ?  'bg-white/20 hover:bg-white/30' : 'bg-pink-500/20 hover:bg-pink-500/30'
              )}
              aria-label={isPlaying ?  'Pause audio' : 'Play audio'}
            >
              {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
            </button>
            <div className="flex-1">
              <div className="h-1 bg-current/20 rounded-full overflow-hidden">
                <div
                  className={cn('h-full rounded-full transition-all', isOwn ? 'bg-white' : 'bg-pink-500')}
                  style={{ width: isPlaying ? '45%' : '0%' }}
                />
              </div>
              <span className="text-xs opacity-70 mt-1">
                {message.media_duration
                  ? `${Math.floor(message.media_duration / 60)}:${(message.media_duration % 60)
                      .toString()
                      .padStart(2, '0')}`
                  : '0:00'}
              </span>
            </div>
          </div>
        );

      case 'file':
        return (
          <div className="flex items-center gap-3 p-2 rounded-lg bg-current/5">
            <div className="w-10 h-10 rounded-lg bg-current/10 flex items-center justify-center">
              <Download className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{contentText || 'File'}</p>
              <p className="text-xs opacity-70">
                {message.media_size
                  ? `${(message.media_size / 1024 / 1024).toFixed(2)} MB`
                  : message.media_type || 'file'}
              </p>
            </div>
          </div>
        );

      case 'system':
        return <p className="text-muted-foreground text-sm italic text-center">{contentText}</p>;

      default:
        return (
          <>
            {message.reply_to && (
              <div
                className={cn(
                  'mb-2 p-2 rounded-lg border-l-2 text-sm',
                  isOwn ? 'bg-white/10 border-white/50' : 'bg-muted border-pink-500'
                )}
              >
                <p className="text-xs font-medium opacity-70">Replying to message</p>
                <p className="truncate opacity-80">{message.reply_to.content || '.. .'}</p>
              </div>
            )}
            <p className="text-sm whitespace-pre-wrap break-words">{contentText}</p>
          </>
        );
    }
  };

  if ((message.message_type || (message as any).type) === 'system') {
    return (
      <div className="flex justify-center py-2">
        <div className="bg-muted/50 rounded-full px-4 py-1">{renderContent()}</div>
      </div>
    );
  }

  return (
    <div
      className={cn('group flex gap-2 px-4 py-1', isOwn ? 'flex-row-reverse' : 'flex-row')}
      onMouseEnter={() => setShowReactions(true)}
      onMouseLeave={() => setShowReactions(false)}
    >
      {showAvatar && ! isOwn && (
        <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gradient-to-r from-pink-500 to-cyan-500 p-0.5">
          <div className="w-full h-full rounded-full bg-background flex items-center justify-center overflow-hidden">
            {sender?.avatar_url ? (
              <img
                src={sender.avatar_url}
                alt={sender?. display_name || sender?.username || 'User'}
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-xs font-bold">
                {(sender?.display_name || sender?. username || '? ')[0]. toUpperCase()}
              </span>
            )}
          </div>
        </div>
      )}

      <div className={cn('flex flex-col max-w-[70%]', isOwn && 'items-end')}>
        {! isOwn && showAvatar && sender && (
          <span className="text-xs text-muted-foreground mb-1 ml-1">
            {sender.display_name || sender.username}
          </span>
        )}

        <div className="relative">
          <div
            className={cn(
              'relative rounded-2xl px-4 py-2',
              isOwn
                ? 'bg-gradient-to-r from-pink-500 to-cyan-500 text-white rounded-br-md'
                : 'bg-muted text-foreground rounded-bl-md'
            )}
          >
            {showVerification && ! locked && (
              <div className="absolute -top-2 right-2 flex items-center gap-1 text-[10px] text-emerald-600">
                {verified ? (
                  <>
                    <Shield className="w-3 h-3" />
                    <span>Verified</span>
                  </>
                ) : (
                  <>
                    <AlertTriangle className="w-3 h-3 text-amber-500" />
                    <span className="text-amber-500">Unverified</span>
                  </>
                )}
              </div>
            )}

            {renderContent()}

            <div className={cn('flex items-center gap-1 mt-1', isOwn ? 'justify-end' : 'justify-start')}>
              {message.is_edited && <span className="text-[10px] opacity-60">edited</span>}
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span className="text-[10px] opacity-60">{messageTime}</span>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>{fullTime}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatDistanceToNow(new Date(message.created_at), { addSuffix: true })}
                    </p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
              {isOwn && <span className="opacity-60">{renderStatus()}</span>}
            </div>
          </div>

          {hasReactions && typeof reactions === 'object' && (
            <div
              className={cn(
                'absolute -bottom-3 flex items-center gap-0.5 bg-background rounded-full px-1.5 py-0.5 shadow-md border border-border',
                isOwn ? 'right-2' : 'left-2'
              )}
            >
              {Object.entries(reactions).map(([emoji, users]) => {
                const list = Array.isArray(users) ? users : [];
                return (
                  <button
                    key={emoji}
                    onClick={() =>
                      hasUserReacted(emoji) ? onRemoveReaction?.(emoji) : onReact?.(emoji)
                    }
                    className={cn(
                      'flex items-center gap-0.5 text-xs hover:scale-110 transition-transform',
                      hasUserReacted(emoji) && 'font-bold'
                    )}
                  >
                    <span>{emoji}</span>
                    {list.length > 1 && <span className="text-muted-foreground">{list.length}</span>}
                  </button>
                );
              })}
            </div>
          )}

          {showReactions && (
            <div
              className={cn(
                'absolute -top-8 flex items-center gap-1 bg-background rounded-full px-2 py-1 shadow-lg border border-border',
                isOwn ? 'right-0' : 'left-0'
              )}
            >
              {REACTION_EMOJIS.map(({ emoji }) => (
                <button
                  key={emoji}
                  onClick={() =>
                    hasUserReacted(emoji) ? onRemoveReaction?.(emoji) : onReact?.(emoji)
                  }
                  className="text-sm hover:scale-125 transition-transform"
                  aria-label={`React with ${emoji}`}
                >
                  {emoji}
                </button>
              ))}

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="p-1 hover:bg-muted rounded-full" aria-label="More actions">
                    <MoreVertical className="w-4 h-4" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align={isOwn ? 'end' : 'start'}>
                  <DropdownMenuItem onClick={onReply}>
                    <Reply className="w-4 h-4 mr-2" />
                    Reply
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigator.clipboard.writeText(contentText)}>
                    <Copy className="w-4 h-4 mr-2" />
                    Copy
                  </DropdownMenuItem>
                  {isOwn && (
                    <DropdownMenuItem onClick={onEdit}>
                      <Edit className="w-4 h-4 mr-2" />
                      Edit
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem onClick={onDeleteForMe} className="text-orange-500">
                    <Trash2 className="w-4 h-4 mr-2" />
                    Delete for me
                  </DropdownMenuItem>
                  {isOwn && (
                    <DropdownMenuItem onClick={onDelete} className="text-red-500">
                      <Trash2 className="w-4 h-4 mr-2" />
                      Delete for everyone
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
