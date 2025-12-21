import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Sparkles, AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

interface CandyGiftModalProps {
  open: boolean;
  onClose:   () => void;
  recipientId: string;
  postId? :  string;
  commentId?:  string;
  onSuccess:   () => void;
}

export const CandyGiftModal = ({
  open,
  onClose,
  recipientId,
  postId,
  commentId,
  onSuccess
}: CandyGiftModalProps) => {
  const { user } = useAuth();
  const [amount, setAmount] = useState<number>(10);
  const [message, setMessage] = useState('');
  const [userBalance, setUserBalance] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const [fetchingBalance, setFetchingBalance] = useState(true);
  const [recipientUsername, setRecipientUsername] = useState<string>('');

  const PRESET_AMOUNTS = [10, 25, 50, 100, 250, 500];

  useEffect(() => {
    if (open && user) {
      fetchUserBalance();
      fetchRecipientInfo();
    }
  }, [open, user]);

  const fetchUserBalance = async () => {
    if (!user) return;

    try {
      setFetchingBalance(true);
      const { data, error } = await supabase.from('user_candy_balance')
        .select('candy_balance')
        .eq('user_id', user.id)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          const { error: insertError } = await supabase.from('user_candy_balance')
            .insert({
              user_id: user.id,
              candy_balance:   0,
              total_purchased: 0,
              total_gifted: 0,
              total_received: 0,
              total_withdrawn: 0
            });

          if (insertError) throw insertError;
          setUserBalance(0);
        } else {
          throw error;
        }
      } else {
        setUserBalance(data?.candy_balance || 0);
      }
    } catch (error:   any) {
      console.error('Error fetching balance:', error);
      toast.error('Failed to load candy balance');
    } finally {
      setFetchingBalance(false);
    }
  };

  const fetchRecipientInfo = async () => {
    try {
      const { data, error } = await supabase.from('profiles')
        .select('username')
        .eq('id', recipientId)
        .single();

      if (error) throw error;
      setRecipientUsername(data?.username || 'User');
    } catch (error) {
      console.error('Error fetching recipient:', error);
      setRecipientUsername('User');
    }
  };

  const handleGift = async () => {
    if (!user) {
      toast.error('You must be logged in to gift candy');
      return;
    }

    if (user.id === recipientId) {
      toast.error('You cannot gift candy to yourself');
      return;
    }

    if (amount <= 0) {
      toast.error('Amount must be greater than 0');
      return;
    }

    if (amount > userBalance) {
      toast.error('Insufficient candy balance');
      return;
    }

    if (message.length > 500) {
      toast.error('Message is too long (max 500 characters)');
      return;
    }

    setLoading(true);

    try {
      // Deduct from sender
      const { data: senderBalance, error: senderFetchError } = await supabase.from('user_candy_balance')
        .select('candy_balance, total_gifted')
        .eq('user_id', user.id)
        .single();

      if (senderFetchError) throw senderFetchError;

      if (!  senderBalance || senderBalance.candy_balance < amount) {
        throw new Error('Insufficient balance');
      }

      const { error: senderUpdateError } = await supabase.from('user_candy_balance')
        .update({
          candy_balance: senderBalance.candy_balance - amount,
          total_gifted: (senderBalance.total_gifted || 0) + amount
        })
        .eq('user_id', user.id);

      if (senderUpdateError) throw senderUpdateError;

      // Add to recipient
      const { data:  recipientBalance, error:   recipientFetchError } = await supabase.from('user_candy_balance')
        .select('candy_balance, total_received')
        .eq('user_id', recipientId)
        .single();

      if (recipientFetchError && recipientFetchError.code !== 'PGRST116') {
        throw recipientFetchError;
      }

      if (recipientBalance) {
        const { error: recipientUpdateError } = await supabase.from('user_candy_balance')
          .update({
            candy_balance: recipientBalance.candy_balance + amount,
            total_received: (recipientBalance.total_received || 0) + amount
          })
          .eq('user_id', recipientId);

        if (recipientUpdateError) throw recipientUpdateError;
      } else {
        const { error:  recipientInsertError } = await supabase.from('user_candy_balance')
          .insert({
            user_id: recipientId,
            candy_balance: amount,
            total_purchased: 0,
            total_gifted: 0,
            total_received:  amount,
            total_withdrawn: 0
          });

        if (recipientInsertError) throw recipientInsertError;
      }

      // Create transaction record
      const { error: transactionError } = await supabase.from('candy_transactions')
        .insert({
          from_user_id: user.id,
          to_user_id: recipientId,
          amount: amount,
          transaction_type: 'gift',
          post_id: postId || null,
          comment_id: commentId || null,
          status:   'completed'
        });

      if (transactionError) throw transactionError;

      // Create gift record
      const { error: giftError } = await supabase.from('candy_gifts')
        .insert({
          from_user_id: user.id,
          to_user_id: recipientId,
          post_id: postId || null,
          comment_id: commentId || null,
          amount: amount,
          message: message.trim() || null
        });

      if (giftError) throw giftError;

      // Update post/comment candy count
      if (postId) {
        const { data: currentPost } = await supabase.from('community_posts')
          .select('candy_count')
          .eq('id', postId)
          .single();

        if (currentPost) {
          await supabase.from('community_posts')
            .update({ candy_count: (currentPost.candy_count || 0) + amount })
            .eq('id', postId);
        }
      }

      if (commentId) {
        const { data: currentComment } = await supabase.from('community_comments')
          .select('candy_count')
          .eq('id', commentId)
          .single();

        if (currentComment) {
          await supabase.from('community_comments')
            .update({ candy_count: (currentComment.candy_count || 0) + amount })
            .eq('id', commentId);
        }
      }

      toast.success(`Successfully gifted ${amount} ðŸ¬ to ${recipientUsername}!`);
      onSuccess();
      onClose();
      
      setAmount(10);
      setMessage('');
    } catch (error:  any) {
      console.error('Error gifting candy:', error);
      toast.error(error.message || 'Failed to gift candy.Please try again.');
      fetchUserBalance();
    } finally {
      setLoading(false);
    }
  };

  const canGift = amount > 0 && amount <= userBalance && !  loading && ! fetchingBalance;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm: max-w-[500px] bg-white">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-[hsl(350,80%,60%)]" />
            Gift Candy
          </DialogTitle>
          <DialogDescription>
            Send candy to <span className="font-semibold text-gray-900">{recipientUsername}</span> to show your support
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Balance Display */}
          <div className="bg-gradient-to-r from-[hsl(350,100%,95%)] to-[hsl(186,100%,95%)] rounded-xl p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-gray-700">Your Balance:  </span>
              {fetchingBalance ? (
                <Loader2 className="w-5 h-5 animate-spin text-gray-400" />
              ) : (
                <span className="text-2xl font-bold text-gray-900">{userBalance.toLocaleString()} ðŸ¬</span>
              )}
            </div>
          </div>

          {/* Insufficient Balance Warning */}
          {!  fetchingBalance && userBalance === 0 && (
            <div className="bg-red-50 border-2 border-red-200 rounded-xl p-4 flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-red-900">No candy balance</p>
                <p className="text-xs text-red-700 mt-1">
                  You need to purchase candy before you can gift it.</p>
                <Button
                  size="sm"
                  className="mt-3 bg-red-600 hover:bg-red-700 text-white"
                  onClick={() => {
                    onClose();
                    window.location.href = '/candy/shop';
                  }}
                >
                  Buy Candy
                </Button>
              </div>
            </div>
          )}

          {/* Preset Amounts */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-3">
              Select Amount:  
            </label>
            <div className="grid grid-cols-3 gap-2">
              {PRESET_AMOUNTS.map((preset) => (
                <Button
                  key={preset}
                  type="button"
                  variant={amount === preset ? 'default' : 'outline'}
                  onClick={() => setAmount(preset)}
                  disabled={preset > userBalance || fetchingBalance}
                  className={`${
                    amount === preset
                      ? 'bg-gradient-to-r from-[hsl(350,100%,80%)] to-[hsl(350,80%,70%)] text-gray-900 border-0'
                      : preset > userBalance
                      ? 'opacity-50 cursor-not-allowed'
                      : ''
                  }`}
                >
                  {preset} ðŸ¬
                </Button>
              ))}
            </div>
          </div>

          {/* Custom Amount */}
          <div>
            <label htmlFor="customAmount" className="block text-sm font-semibold text-gray-700 mb-2">
              Or enter custom amount:
            </label>
            <Input
              id="customAmount"
              type="number"
              min="1"
              max={userBalance}
              value={amount}
              onChange={(e) => setAmount(Math.max(1, Math.min(userBalance, parseInt(e.target.value) || 0)))}
              placeholder="Enter amount..."
              disabled={fetchingBalance || userBalance === 0}
              className="text-lg"
            />
            {amount > userBalance && (
              <p className="text-xs text-red-600 mt-1">
                Amount exceeds your balance
              </p>
            )}
          </div>

          {/* Optional Message */}
          <div>
            <label htmlFor="message" className="block text-sm font-semibold text-gray-700 mb-2">
              Add a message (optional):
            </label>
            <Textarea
              id="message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Say something nice..."
              rows={3}
              maxLength={500}
              disabled={fetchingBalance || userBalance === 0}
              className="resize-none"
            />
            <p className="text-xs text-gray-500 mt-1">
              {message.length}/500 characters
            </p>
          </div>

          {/* Gift Summary */}
          {amount > 0 && amount <= userBalance && (
            <div className="bg-blue-50 border-2 border-blue-200 rounded-xl p-4">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                <div className="text-sm">
                  <p className="font-semibold text-blue-900 mb-1">Gift Summary</p>
                  <p className="text-blue-700">
                    You're about to gift <strong>{amount} ðŸ¬</strong> to{' '}
                    <strong>{recipientUsername}</strong>.  
                  </p>
                  <p className="text-blue-600 text-xs mt-2">
                    Your new balance will be:   <strong>{(userBalance - amount).toLocaleString()} ðŸ¬</strong>
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3 pt-4 border-t">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={loading}
            className="flex-1"
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleGift}
            disabled={!  canGift}
            className="flex-1 bg-gradient-to-r from-[hsl(350,100%,80%)] to-[hsl(350,80%,70%)] text-gray-900 font-semibold hover:shadow-lg transition-all border-0"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Sending...  
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 mr-2" />
                Gift {amount} ðŸ¬
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

