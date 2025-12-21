import React, { useState, useEffect, useCallback } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Search, Users, X, Loader2, User, Shield } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useMessageStore } from '@/stores/messageStore';
import { toast } from '@/hooks/use-toast';

interface NewConversationModalProps {
  open: boolean;
  onClose: () => void;
  onConversationCreated?: (conversationId: string) => void;
}

interface UserProfile {
  id: string;
  user_id: string;
  full_name: string | null;
  phone: string | null;
  avatar_url:  string | null;
  is_admin: boolean;
}

const SEARCH_DEBOUNCE_MS = 300;
const MAX_GROUP_SIZE = 50;
const MAX_GROUP_NAME_LENGTH = 100;

export function NewConversationModal({ open, onClose, onConversationCreated }: NewConversationModalProps) {
  const { createConversation, fetchConversations } = useMessageStore();
  
  const [searchQuery, setSearchQuery] = useState('');
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [groupName, setGroupName] = useState('');
  const [loading, setLoading] = useState(false);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isGroup = selectedUsers.length > 1;
  const canCreate = selectedUsers.length > 0 && 
                    selectedUsers.length <= MAX_GROUP_SIZE &&
                    (! isGroup || (groupName.trim().length > 0 && groupName.trim().length <= MAX_GROUP_NAME_LENGTH));

  const selectedUserObjects = users.filter(u => selectedUsers.includes(u.user_id));

  // Reset state when modal closes
  useEffect(() => {
    if (! open) {
      setSearchQuery('');
      setUsers([]);
      setSelectedUsers([]);
      setGroupName('');
      setError(null);
      setSearching(false);
      setLoading(false);
    } else {
      void fetchUsers('');
    }
  }, [open]);

  // Debounced search
  useEffect(() => {
    if (!open) return;

    const timer = setTimeout(() => {
      void fetchUsers(searchQuery.trim());
    }, SEARCH_DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [searchQuery, open]);

  const fetchUsers = async (query: string) => {
    setSearching(true);
    setError(null);

    try {
      const { data:  { user: currentUser } } = await supabase.auth.getUser();
      if (!currentUser) throw new Error('Not authenticated');

      let userQuery = supabase
        .from('profiles')
        .select('id, user_id, full_name, phone, avatar_url, is_admin')
        .neq('user_id', currentUser.id)
        .limit(50)
        .order('full_name', { ascending: true, nullsFirst: false });

      if (query) {
        userQuery = userQuery.or(`full_name.ilike.%${query}%,phone.ilike.%${query}%`);
      }

      const { data, error: fetchError } = await userQuery;

      if (fetchError) throw fetchError;

      setUsers((data || []) as UserProfile[]);
    } catch (err: any) {
      console.error('[NewConversationModal] Error fetching users:', err);
      setError(err.message || 'Failed to load users');
      toast({
        title: 'Error loading users',
        description: err.message || 'Failed to load users',
        variant: 'destructive',
      });
    } finally {
      setSearching(false);
    }
  };

  const toggleUser = useCallback((userId: string) => {
    setSelectedUsers(prev => {
      if (prev.includes(userId)) {
        return prev.filter(id => id !== userId);
      } else {
        if (prev.length >= MAX_GROUP_SIZE) {
          toast({
            title: 'Group size limit',
            description: `Maximum ${MAX_GROUP_SIZE} users allowed`,
            variant: 'destructive',
          });
          return prev;
        }
        return [...prev, userId];
      }
    });
  }, []);

  const removeUser = useCallback((userId: string) => {
    setSelectedUsers(prev => prev.filter(id => id !== userId));
  }, []);

  const handleCreate = async () => {
    if (!canCreate) return;

    setLoading(true);
    setError(null);

    try {
      const sanitizedGroupName = isGroup ? groupName.trim().slice(0, MAX_GROUP_NAME_LENGTH) : undefined;

      const conversationId = await createConversation(
        selectedUsers,
        isGroup,
        sanitizedGroupName
      );

      if (!conversationId) {
        throw new Error('Failed to create conversation');
      }

      await fetchConversations();

      toast({
        title: 'Success',
        description: isGroup 
          ? `Group "${sanitizedGroupName}" created`
          : 'Conversation started',
      });

      onConversationCreated?.(conversationId);
      onClose();
    } catch (err: any) {
      console.error('[NewConversationModal] Error creating conversation:', err);
      setError(err.message || 'Failed to create conversation');
      toast({
        title: 'Error',
        description: err.message || 'Failed to create conversation',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const getDisplayName = (user: UserProfile): string => {
    return user.full_name?. trim() || user.phone?.trim() || 'Unknown User';
  };

  const getInitials = (user: UserProfile): string => {
    if (user.full_name?. trim()) {
      const words = user.full_name.trim().split(' ').filter(w => w.length > 0);
      if (words.length >= 2) {
        return (words[0][0] + words[words.length - 1][0]).toUpperCase();
      }
      return user.full_name.trim().charAt(0).toUpperCase();
    }
    return user.phone?.charAt(0).toUpperCase() || '?';
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px] max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {isGroup ? <Users className="w-5 h-5" /> : <User className="w-5 h-5" />}
            {isGroup ? 'New Group Conversation' : 'New Conversation'}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 flex-1 overflow-hidden flex flex-col">
          {/* Search Input */}
          <div className="relative">
            <Search className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search by name or phone..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
              disabled={loading}
              autoFocus
            />
            {searching && (
              <Loader2 className="absolute right-3 top-3 w-4 h-4 animate-spin text-muted-foreground" />
            )}
          </div>

          {/* Selected Users */}
          {selectedUsers.length > 0 && (
            <>
              <ScrollArea className="max-h-24">
                <div className="flex flex-wrap gap-2">
                  {selectedUserObjects.map(user => (
                    <Badge
                      key={user.user_id}
                      variant="secondary"
                      className="pl-1 pr-2 py-1"
                    >
                      <Avatar className="w-5 h-5 mr-1">
                        <AvatarImage src={user.avatar_url || undefined} />
                        <AvatarFallback className="text-xs">
                          {getInitials(user)}
                        </AvatarFallback>
                      </Avatar>
                      <span className="max-w-[100px] truncate">
                        {getDisplayName(user)}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeUser(user.user_id)}
                        className="ml-1 hover:bg-background/20 rounded-full p-0.5"
                        disabled={loading}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
              </ScrollArea>
              <Separator />
            </>
          )}

          {/* Group Name Input */}
          {isGroup && (
            <div>
              <Input
                placeholder="Group name (required)"
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                disabled={loading}
                maxLength={MAX_GROUP_NAME_LENGTH}
              />
              <p className="text-xs text-muted-foreground mt-1">
                {groupName.length}/{MAX_GROUP_NAME_LENGTH}
              </p>
            </div>
          )}

          {/* User List */}
          <ScrollArea className="flex-1">
            <div className="space-y-1">
              {searching && users.length === 0 && (
                <div className="flex items-center justify-center py-8 text-muted-foreground">
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  Loading users...
                </div>
              )}

              {! searching && users.length === 0 && ! error && (
                <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
                  <User className="w-8 h-8 opacity-50 mb-2" />
                  <p>No users found</p>
                  {searchQuery && <p className="text-xs">Try a different search</p>}
                </div>
              )}

              {error && (
                <div className="flex flex-col items-center justify-center py-8 text-destructive">
                  <p className="text-sm">{error}</p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => fetchUsers(searchQuery.trim())}
                    className="mt-2"
                  >
                    Retry
                  </Button>
                </div>
              )}

              {users.map(user => {
                const isSelected = selectedUsers.includes(user.user_id);
                const displayName = getDisplayName(user);

                return (
                  <div
                    key={user.user_id}
                    className="flex items-center gap-3 p-2 hover:bg-muted rounded-lg cursor-pointer"
                    onClick={() => toggleUser(user.user_id)}
                  >
                    <Checkbox checked={isSelected} className="pointer-events-none" />
                    <Avatar className="w-10 h-10">
                      <AvatarImage src={user.avatar_url || undefined} alt={displayName} />
                      <AvatarFallback>{getInitials(user)}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-medium truncate">{displayName}</p>
                        {user.is_admin && (
                          <Shield className="w-3 h-3 text-orange-500" />
                        )}
                      </div>
                      {user.phone && (
                        <p className="text-sm text-muted-foreground truncate">
                          {user.phone}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </ScrollArea>

          {/* Actions */}
          <div className="space-y-2 pt-2 border-t">
            {selectedUsers.length > 0 && (
              <p className="text-xs text-muted-foreground text-center">
                {selectedUsers.length} user{selectedUsers.length !== 1 ? 's' :  ''} selected
                {isGroup && ` â€¢ Max ${MAX_GROUP_SIZE}`}
              </p>
            )}
            <Button
              onClick={handleCreate}
              disabled={!canCreate || loading}
              className="w-full"
              size="lg"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Creating... 
                </>
              ) : (
                <>{isGroup ? 'Create Group' : 'Start Conversation'}</>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default NewConversationModal;
