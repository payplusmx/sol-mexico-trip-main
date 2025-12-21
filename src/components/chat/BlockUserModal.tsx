import React, { useState } from 'react';
import { cn } from '@/lib/utils';
import {
  Ban,
  AlertTriangle,
  Flag,
  MessageSquareOff,
  UserX,
  Loader2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface BlockUserModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (options?:  BlockOptions) => void;
  isLoading?:  boolean;
  userName: string;
  userAvatar?: string;
}

interface BlockOptions {
  reason?: string;
  description?: string;
  alsoReport?: boolean;
}

const BLOCK_REASONS = [
  { value: 'spam', label: 'Spam or scam' },
  { value: 'harassment', label: 'Harassment or bullying' },
  { value: 'inappropriate', label: 'Inappropriate content' },
  { value: 'fake', label: 'Fake profile' },
  { value: 'threatening', label: 'Threatening behavior' },
  { value:  'other', label: 'Other reason' },
];

export function BlockUserModal({
  isOpen,
  onClose,
  onConfirm,
  isLoading,
  userName,
  userAvatar,
}: BlockUserModalProps) {
  const [reason, setReason] = useState<string>('');
  const [description, setDescription] = useState('');
  const [alsoReport, setAlsoReport] = useState(false);

  const handleConfirm = () => {
    onConfirm({
      reason,
      description:  description.trim() || undefined,
      alsoReport,
    });
  };

  const resetState = () => {
    setReason('');
    setDescription('');
    setAlsoReport(false);
  };

  const handleClose = () => {
    resetState();
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-3 mb-2">
            <div className="w-12 h-12 rounded-full bg-orange-500/10 flex items-center justify-center">
              <Ban className="w-6 h-6 text-orange-500" />
            </div>
            <div>
              <DialogTitle className="text-xl">Block User</DialogTitle>
              <DialogDescription className="text-sm">
                Block {userName}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* User preview */}
          <div className="flex items-center gap-3 p-4 bg-muted/50 rounded-lg">
            <div className="w-12 h-12 rounded-full bg-gradient-to-r from-pink-500 to-cyan-500 p-0.5">
              <div className="w-full h-full rounded-full bg-background flex items-center justify-center overflow-hidden">
                {userAvatar ? (
                  <img
                    src={userAvatar}
                    alt={userName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-lg font-bold bg-gradient-to-r from-pink-500 to-cyan-500 bg-clip-text text-transparent">
                    {userName[0]?.toUpperCase()}
                  </span>
                )}
              </div>
            </div>
            <div>
              <p className="font-semibold">{userName}</p>
              <p className="text-sm text-muted-foreground">Will be blocked</p>
            </div>
          </div>

          {/* What happens when you block */}
          <div className="space-y-3">
            <Label className="text-sm font-medium">What happens when you block? </Label>
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <MessageSquareOff className="w-4 h-4 text-orange-500" />
                <span>They won't be able to send you messages</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <UserX className="w-4 h-4 text-orange-500" />
                <span>They won't see when you're online</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Ban className="w-4 h-4 text-orange-500" />
                <span>They can't call you</span>
              </div>
            </div>
          </div>

          {/* Reason selector */}
          <div className="space-y-3">
            <Label className="text-sm font-medium">
              Why are you blocking this user?  (optional)
            </Label>
            <Select value={reason} onValueChange={setReason}>
              <SelectTrigger>
                <SelectValue placeholder="Select a reason..." />
              </SelectTrigger>
              <SelectContent>
                {BLOCK_REASONS.map((r) => (
                  <SelectItem key={r.value} value={r.value}>
                    {r.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Additional details */}
          {reason && (
            <div className="space-y-3">
              <Label className="text-sm font-medium">
                Additional details (optional)
              </Label>
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Provide more context about why you're blocking this user..."
                rows={3}
                className="resize-none"
              />
            </div>
          )}

          {/* Also report option */}
          <div className="flex items-start gap-3 p-4 bg-red-500/10 border border-red-500/20 rounded-lg">
            <Checkbox
              id="also-report"
              checked={alsoReport}
              onCheckedChange={(checked) => setAlsoReport(checked as boolean)}
              className="mt-0.5"
            />
            <div>
              <Label
                htmlFor="also-report"
                className="text-sm font-medium cursor-pointer flex items-center gap-2"
              >
                <Flag className="w-4 h-4 text-red-500" />
                Also report this user
              </Label>
              <p className="text-xs text-muted-foreground mt-1">
                Report this user to our moderation team for review.This helps keep our community safe.</p>
            </div>
          </div>

          {/* Warning */}
          <div className="flex items-start gap-2 text-sm text-muted-foreground">
            <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <p>
              You can unblock this user anytime from your settings.Blocking won't delete your existing conversation.</p>
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={handleClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={isLoading}
            className="bg-orange-500 hover: bg-orange-600 text-white"
          >
            {isLoading ?  (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Blocking...
              </>
            ) : (
              <>
                <Ban className="w-4 h-4 mr-2" />
                Block User
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
