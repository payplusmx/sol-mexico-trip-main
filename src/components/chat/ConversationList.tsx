import React, { useState } from 'react';
import { cn } from '@/lib/utils';
import { Search, Plus, Settings, MessageSquarePlus } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Conversation, useConversations } from '@/hooks/chat';
import { ConversationItem } from './ConversationItem';

interface ConversationListProps {
  activeConversationId?: string;
  onSelectConversation: (conversation: Conversation) => void;
  onNewConversation?:  () => void;
  className?: string;
}

export function ConversationList({
  activeConversationId,
  onSelectConversation,
  onNewConversation,
  className,
}: ConversationListProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'unread' | 'groups'>('all');
  
  const { conversations, isLoading } = useConversations();

  // Filter conversations
  const filteredConversations = conversations.filter((conv) => {
    // Search filter
    if (searchQuery) {
      const searchLower = searchQuery.toLowerCase();
      const name =
        conv.type === 'group'
          ? conv.title
          : conv.other_participant?. profile?.display_name ||
            conv.other_participant?.profile?.username;
      if (! name?. toLowerCase().includes(searchLower)) {
        return false;
      }
    }

    // Tab filter
    if (filter === 'unread' && conv.unread_count === 0) return false;
    if (filter === 'groups' && conv.type !== 'group') return false;

    return true;
  });

  return (
    <div className={cn('flex flex-col h-full bg-background', className)}>
      {/* Header */}
      <div className="p-4 border-b border-border">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold bg-gradient-to-r from-pink-500 to-cyan-500 bg-clip-text text-transparent">
            Messages
          </h2>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={onNewConversation}
              className="hover:bg-pink-500/10"
            >
              <MessageSquarePlus className="w-5 h-5 text-pink-500" />
            </Button>
            <Button variant="ghost" size="icon" className="hover:bg-cyan-500/10">
              <Settings className="w-5 h-5 text-cyan-500" />
            </Button>
          </div>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search conversations..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 bg-muted/50 border-none focus-visible:ring-pink-500"
          />
        </div>

        {/* Filter tabs */}
        <div className="flex items-center gap-1 mt-3">
          {(['all', 'unread', 'groups'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setFilter(tab)}
              className={cn(
                'px-3 py-1.5 rounded-full text-sm font-medium transition-all',
                filter === tab
                  ? 'bg-gradient-to-r from-pink-500 to-cyan-500 text-white'
                  :  'text-muted-foreground hover:text-foreground hover:bg-muted'
              )}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Conversations list */}
      <ScrollArea className="flex-1">
        <div className="p-2 space-y-1">
          {isLoading ? (
            // Loading skeletons
            Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className="flex items-center gap-3 p-3 animate-pulse"
              >
                <div className="w-12 h-12 rounded-full bg-muted" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-muted rounded w-3/4" />
                  <div className="h-3 bg-muted rounded w-1/2" />
                </div>
              </div>
            ))
          ) : filteredConversations.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="w-16 h-16 rounded-full bg-gradient-to-r from-pink-500/20 to-cyan-500/20 flex items-center justify-center mb-4">
                <MessageSquarePlus className="w-8 h-8 text-pink-500" />
              </div>
              <p className="text-muted-foreground">
                {searchQuery ? 'No conversations found' :  'No messages yet'}
              </p>
              {! searchQuery && (
                <Button
                  onClick={onNewConversation}
                  className="mt-4 bg-gradient-to-r from-pink-500 to-cyan-500 hover:opacity-90"
                >
                  Start a conversation
                </Button>
              )}
            </div>
          ) : (
            filteredConversations.map((conversation) => (
              <ConversationItem
                key={conversation.id}
                conversation={conversation}
                isActive={conversation.id === activeConversationId}
                onClick={() => onSelectConversation(conversation)}
              />
            ))
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
