import React, { useEffect, useRef, useCallback } from 'react';
import { cn } from '@/lib/utils';
import { format, isToday, isYesterday, isSameDay } from 'date-fns';
import { Loader2, ArrowDown, Shield, ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Message } from '@/hooks/chat';
import { MessageBubble } from './MessageBubble';
import { TypingIndicator } from './TypingIndicator';
import { TypingUser } from '@/hooks/chat';

interface MessageListProps {
  messages: Message[];
  currentUserId: string;
  typingUsers?:  TypingUser[];
  isLoading?: boolean;
  hasMore?:  boolean;
  onLoadMore?: () => void;
  isLoadingMore?: boolean;
  onReply?:  (message: Message) => void;
  onEdit?: (message: Message) => void;
  onDelete?: (messageId: string, forEveryone?: boolean) => void;
  onReact?: (messageId:  string, emoji: string) => void;
  onRemoveReaction?: (messageId:  string, emoji: string) => void;
  onUnlockPaid?: (message: Message) => void;
  className?: string;
  encryptionReady?: boolean;
}

export function MessageList({
  messages,
  currentUserId,
  typingUsers = [],
  isLoading,
  hasMore,
  onLoadMore,
  isLoadingMore,
  onReply,
  onEdit,
  onDelete,
  onReact,
  onRemoveReaction,
  onUnlockPaid,
  className,
  encryptionReady = false,
}: MessageListProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const [showScrollButton, setShowScrollButton] = React.useState(false);
  const [autoScroll, setAutoScroll] = React.useState(true);

  const formatDateSeparator = (date: Date) => {
    if (isToday(date)) return 'Today';
    if (isYesterday(date)) return 'Yesterday';
    return format(date, 'MMMM d, yyyy');
  };

  const shouldShowDateSeparator = (message: Message, index: number) => {
    if (index === 0) return true;
    const prevMessage = messages[index - 1];
    return ! isSameDay(
      new Date(message.created_at),
      new Date(prevMessage.created_at)
    );
  };

  const shouldShowAvatar = (message:  Message, index: number) => {
    if (index === 0) return true;
    const prevMessage = messages[index - 1];
    if (prevMessage.sender_id !== message.sender_id) return true;
    const timeDiff =
      new Date(message.created_at).getTime() -
      new Date(prevMessage.created_at).getTime();
    return timeDiff > 5 * 60 * 1000;
  };

  const scrollToBottom = useCallback((smooth = true) => {
    bottomRef.current?.scrollIntoView({
      behavior: smooth ? 'smooth' : 'auto',
    });
  }, []);

  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    const target = e.target as HTMLDivElement;
    const { scrollTop, scrollHeight, clientHeight } = target;

    const isNearBottom = scrollHeight - scrollTop - clientHeight < 100;
    setAutoScroll(isNearBottom);
    setShowScrollButton(! isNearBottom);

    if (scrollTop < 100 && hasMore && !isLoadingMore) {
      onLoadMore?. ();
    }
  }, [hasMore, isLoadingMore, onLoadMore]);

  useEffect(() => {
    if (autoScroll) {
      scrollToBottom(false);
    }
  }, [messages, autoScroll, scrollToBottom]);

  useEffect(() => {
    if (! isLoading && messages.length > 0) {
      scrollToBottom(false);
    }
  }, [isLoading, messages.length, scrollToBottom]);

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-pink-500" />
          <p className="text-muted-foreground">Loading messages...</p>
        </div>
      </div>
    );
  }

  if (messages.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center">
          <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-gradient-to-r from-pink-500/20 to-cyan-500/20 flex items-center justify-center">
            <span className="text-4xl"></span>
          </div>
          <h3 className="text-lg font-semibold mb-1">No messages yet</h3>
          <p className="text-muted-foreground">
            Start the conversation by sending a message! 
          </p>
          {encryptionReady && (
            <div className="mt-4 flex items-center justify-center gap-2 text-sm text-green-500">
              <Shield className="w-4 h-4" />
              <span>End-to-end encrypted</span>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={cn('flex-1 relative overflow-hidden', className)}>
      {/* Encryption status banner */}
      <div className={cn(
        'absolute top-0 left-0 right-0 z-10 px-4 py-2 text-xs text-center',
        encryptionReady 
          ? 'bg-green-500/10 text-green-500' 
          : 'bg-yellow-500/10 text-yellow-500'
      )}>
        <div className="flex items-center justify-center gap-2">
          {encryptionReady ? (
            <>
              <Shield className="w-3 h-3" />
              <span>Messages are end-to-end encrypted</span>
            </>
          ) : (
            <>
              <ShieldAlert className="w-3 h-3" />
              <span>Encryption not available</span>
            </>
          )}
        </div>
      </div>

      <ScrollArea
        ref={scrollRef}
        className="h-full pt-8"
        onScroll={handleScroll as any}
      >
        <div className="py-4">
          {isLoadingMore && (
            <div className="flex justify-center py-4">
              <Loader2 className="w-6 h-6 animate-spin text-pink-500" />
            </div>
          )}

          {hasMore && ! isLoadingMore && (
            <div className="flex justify-center py-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={onLoadMore}
                className="text-muted-foreground hover:text-foreground"
              >
                Load older messages
              </Button>
            </div>
          )}

          {messages.map((message, index) => (
            <React.Fragment key={message.id}>
              {shouldShowDateSeparator(message, index) && (
                <div className="flex items-center justify-center my-4">
                  <div className="bg-muted/50 rounded-full px-4 py-1">
                    <span className="text-xs text-muted-foreground font-medium">
                      {formatDateSeparator(new Date(message.created_at))}
                    </span>
                  </div>
                </div>
              )}

              <MessageBubble
                message={message}
                isOwn={message.sender_id === currentUserId}
                showAvatar={shouldShowAvatar(message, index)}
                currentUserId={currentUserId}
                onReply={onReply ?  () => onReply(message) : undefined}
                onEdit={onEdit ? () => onEdit(message) : undefined}
                onDelete={() => onDelete?.(message.id, true)}
                onDeleteForMe={onDelete ? () => onDelete(message.id, false) : undefined}
                onReact={(emoji) => onReact?.(message.id, emoji)}
                onRemoveReaction={(emoji) => onRemoveReaction?.(message.id, emoji)}
                onUnlockPaid={() => onUnlockPaid?.(message)}
              />
            </React.Fragment>
          ))}

          {typingUsers.length > 0 && (
            <TypingIndicator typingUsers={typingUsers} />
          )}

          <div ref={bottomRef} />
        </div>
      </ScrollArea>

      {showScrollButton && (
        <Button
          onClick={() => scrollToBottom()}
          size="icon"
          className="absolute bottom-4 right-4 rounded-full bg-gradient-to-r from-pink-500 to-cyan-500 shadow-lg hover:opacity-90"
        >
          <ArrowDown className="w-5 h-5" />
        </Button>
      )}
    </div>
  );
}

