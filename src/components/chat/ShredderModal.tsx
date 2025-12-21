import React, { useState } from 'react';
import { cn } from '@/lib/utils';
import {
  AlertTriangle,
  Trash2,
  Clock,
  Calendar,
  Loader2,
  ShieldAlert,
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';

interface ShredderModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm:  (options?:  ShredOptions) => void;
  isLoading?:  boolean;
  conversationName:  string;
}

interface ShredOptions {
  shredType: 'all' | 'before_date' | 'schedule';
  beforeDate?: Date;
  scheduleDate?: Date;
}

export function ShredderModal({
  isOpen,
  onClose,
  onConfirm,
  isLoading,
  conversationName,
}: ShredderModalProps) {
  const [shredType, setShredType] = useState<'all' | 'before_date' | 'schedule'>('all');
  const [daysAgo, setDaysAgo] = useState<string>('7');
  const [scheduleHours, setScheduleHours] = useState<string>('24');
  const [confirmChecked, setConfirmChecked] = useState(false);

  const handleConfirm = () => {
    const options: ShredOptions = { shredType };

    if (shredType === 'before_date') {
      const days = parseInt(daysAgo);
      options.beforeDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    } else if (shredType === 'schedule') {
      const hours = parseInt(scheduleHours);
      options.scheduleDate = new Date(Date.now() + hours * 60 * 60 * 1000);
    }

    onConfirm(options);
  };

  const resetState = () => {
    setShredType('all');
    setDaysAgo('7');
    setScheduleHours('24');
    setConfirmChecked(false);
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
            <div className="w-12 h-12 rounded-full bg-red-500/10 flex items-center justify-center">
              <Trash2 className="w-6 h-6 text-red-500" />
            </div>
            <div>
              <DialogTitle className="text-xl">Shred Conversation</DialogTitle>
              <DialogDescription className="text-sm">
                Permanently delete messages
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Warning */}
          <div className="flex items-start gap-3 p-4 bg-red-500/10 border border-red-500/20 rounded-lg">
            <AlertTriangle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
            <div className="text-sm">
              <p className="font-medium text-red-500 mb-1">
                This action cannot be undone
              </p>
              <p className="text-muted-foreground">
                Messages will be permanently deleted for all participants.This includes all media, attachments, and message history.</p>
            </div>
          </div>

          {/* Shred type selection */}
          <div className="space-y-4">
            <Label className="text-sm font-medium">What do you want to shred?</Label>

            {/* All messages */}
            <button
              onClick={() => setShredType('all')}
              className={cn(
                'w-full flex items-start gap-3 p-4 rounded-lg border-2 transition-all text-left',
                shredType === 'all'
                  ? 'border-red-500 bg-red-500/5'
                  : 'border-border hover:border-muted-foreground/50'
              )}
            >
              <div
                className={cn(
                  'w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 mt-0.5',
                  shredType === 'all' ?  'border-red-500' : 'border-muted-foreground'
                )}
              >
                {shredType === 'all' && (
                  <div className="w-2. 5 h-2.5 rounded-full bg-red-500" />
                )}
              </div>
              <div>
                <p className="font-medium">All messages</p>
                <p className="text-sm text-muted-foreground">
                  Delete the entire conversation with {conversationName}
                </p>
              </div>
            </button>

            {/* Messages before date */}
            <button
              onClick={() => setShredType('before_date')}
              className={cn(
                'w-full flex items-start gap-3 p-4 rounded-lg border-2 transition-all text-left',
                shredType === 'before_date'
                  ? 'border-pink-500 bg-pink-500/5'
                  :  'border-border hover:border-muted-foreground/50'
              )}
            >
              <div
                className={cn(
                  'w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 mt-0.5',
                  shredType === 'before_date' ? 'border-pink-500' :  'border-muted-foreground'
                )}
              >
                {shredType === 'before_date' && (
                  <div className="w-2.5 h-2.5 rounded-full bg-pink-500" />
                )}
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-pink-500" />
                  <p className="font-medium">Messages older than</p>
                </div>
                <p className="text-sm text-muted-foreground mb-2">
                  Keep recent messages, delete older ones
                </p>
                {shredType === 'before_date' && (
                  <Select value={daysAgo} onValueChange={setDaysAgo}>
                    <SelectTrigger className="w-full mt-2">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">1 day ago</SelectItem>
                      <SelectItem value="7">7 days ago</SelectItem>
                      <SelectItem value="30">30 days ago</SelectItem>
                      <SelectItem value="90">90 days ago</SelectItem>
                      <SelectItem value="180">6 months ago</SelectItem>
                      <SelectItem value="365">1 year ago</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              </div>
            </button>

            {/* Schedule deletion */}
            <button
              onClick={() => setShredType('schedule')}
              className={cn(
                'w-full flex items-start gap-3 p-4 rounded-lg border-2 transition-all text-left',
                shredType === 'schedule'
                  ? 'border-cyan-500 bg-cyan-500/5'
                  :  'border-border hover:border-muted-foreground/50'
              )}
            >
              <div
                className={cn(
                  'w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 mt-0.5',
                  shredType === 'schedule' ? 'border-cyan-500' : 'border-muted-foreground'
                )}
              >
                {shredType === 'schedule' && (
                  <div className="w-2.5 h-2.5 rounded-full bg-cyan-500" />
                )}
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-cyan-500" />
                  <p className="font-medium">Schedule deletion</p>
                </div>
                <p className="text-sm text-muted-foreground mb-2">
                  Automatically delete after a period of time
                </p>
                {shredType === 'schedule' && (
                  <Select value={scheduleHours} onValueChange={setScheduleHours}>
                    <SelectTrigger className="w-full mt-2">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">In 1 hour</SelectItem>
                      <SelectItem value="6">In 6 hours</SelectItem>
                      <SelectItem value="24">In 24 hours</SelectItem>
                      <SelectItem value="72">In 3 days</SelectItem>
                      <SelectItem value="168">In 1 week</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              </div>
            </button>
          </div>

          {/* Confirmation checkbox */}
          <div className="flex items-start gap-3 p-4 bg-muted/50 rounded-lg">
            <Checkbox
              id="confirm-shred"
              checked={confirmChecked}
              onCheckedChange={(checked) => setConfirmChecked(checked as boolean)}
              className="mt-0.5"
            />
            <Label
              htmlFor="confirm-shred"
              className="text-sm text-muted-foreground cursor-pointer"
            >
              I understand that this action is permanent and cannot be reversed.All selected messages will be completely removed from the system.</Label>
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={handleClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={!confirmChecked || isLoading}
            className="bg-red-500 hover:bg-red-600 text-white"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Shredding...
              </>
            ) : (
              <>
                <Trash2 className="w-4 h-4 mr-2" />
                Shred {shredType === 'all' ? 'All' : 'Messages'}
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
