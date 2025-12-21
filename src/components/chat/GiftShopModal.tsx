import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Gift, Wallet, CreditCard, Loader2, Shield, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

// ==================== INTERFACES ====================
interface GiftItem {
  id:  string;
  name: string;
  description: string;
  icon: string;
  price: number;
  category: string;
  is_active: boolean;
  created_at: string;
}

interface GiftShopModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSendGift: (giftId: string, giftName: string, giftIcon: string, price: number) => void;
  receiverId?:  string;
  chatId?: string;
}

// ==================== CONSTANTS ====================
const MAX_DEPOSIT = 10000;
const MIN_DEPOSIT = 1;
const BALANCE_REFRESH_DELAY = 1000;

// ==================== COMPONENT ====================
export function GiftShopModal({ 
  isOpen, 
  onClose, 
  onSendGift, 
  receiverId, 
  chatId 
}: GiftShopModalProps) {
  // ==================== STATE ====================
  const [activeTab, setActiveTab] = useState<'shop' | 'wallet'>('shop');
  const [gifts, setGifts] = useState<GiftItem[]>([]);
  const [balance, setBalance] = useState<number>(0);
  const [depositAmount, setDepositAmount] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [processingPayment, setProcessingPayment] = useState<boolean>(false);

  // ==================== EFFECTS ====================
  useEffect(() => {
    if (isOpen) {
      initializeModal();
    }
  }, [isOpen]);

  // Set up realtime subscription for balance updates
  useEffect(() => {
    if (!isOpen) return;

    const channel = supabase
      .channel('wallet-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'user_wallets'
        },
        (payload) => {
          console.log('ðŸ’° [REALTIME] Wallet updated:', payload);
          loadBalance();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [isOpen]);

  // ==================== INITIALIZATION ====================
  const initializeModal = async () => {
    setError(null);
    await Promise.all([loadGifts(), loadBalance()]);
  };

  // ==================== LOAD GIFTS ====================
  const loadGifts = async (): Promise<void> => {
    try {
      const { data, error } = await supabase
        .from('gift_catalog')
        .select('*')
        .eq('is_active', true)
        .order('price', { ascending: true });
      
      if (error) {
        console.error('âŒ [GIFTS] Load error:', error);
        throw new Error('Failed to load gift catalog');
      }

      if (data && Array.isArray(data)) {
        setGifts(data as GiftItem[]);
        console.log('âœ… [GIFTS] Loaded', data.length, 'gifts');
      } else {
        setGifts([]);
      }
    } catch (error:  any) {
      console.error('âŒ [GIFTS] Exception:', error);
      setError('Could not load gifts.Please refresh.');
      toast.error('Failed to load gift catalog');
    }
  };

  // ==================== LOAD BALANCE ====================
  const loadBalance = async (): Promise<void> => {
    try {
      const { data:  { user }, error: authError } = await supabase.auth.getUser();
      
      if (authError || !user) {
        console.error('âŒ [WALLET] Auth error:', authError);
        setBalance(0);
        return;
      }

      const { data, error } = await supabase
        .from('user_wallets')
        .select('balance, balance_cents, id, user_id, created_at, updated_at')
        .eq('user_id', user.id)
        .maybeSingle() as { data: any; error: any };
      
      if (error && error.code !== 'PGRST116') {
        console.error('âŒ [WALLET] Query error:', error);
        throw error;
      }
      
      if (data) {
        const balanceValue = Number(data.balance ??  0);
        
        if (isNaN(balanceValue)) {
          console.warn('âš ï¸ [WALLET] Invalid balance value:', data.balance);
          setBalance(0);
        } else {
          setBalance(balanceValue);
          console.log('âœ… [WALLET] Balance loaded:', balanceValue);
        }
      } else {
        // Wallet doesn't exist, create it
        console.log('ðŸ“ [WALLET] Creating new wallet for user:', user.id);
        const { error: insertError } = await supabase
          .from('user_wallets')
          .insert({ 
            user_id: user.id, 
            balance: 0,
            balance_cents: 0 
          });
        
        if (insertError) {
          console.error('âŒ [WALLET] Insert error:', insertError);
          throw insertError;
        }
        
        setBalance(0);
        console.log('âœ… [WALLET] New wallet created');
      }
    } catch (error: any) {
      console.error('âŒ [WALLET] Exception:', error);
      setBalance(0);
      setError('Could not load wallet balance');
    }
  };

  // ==================== HANDLE DEPOSIT WITH REAL STRIPE ====================
  const handleDeposit = async (): Promise<void> => {
    const amount = parseFloat(depositAmount);
    
    // Validation
    if (! depositAmount || isNaN(amount)) {
      toast.error('Please enter a valid amount');
      return;
    }

    if (amount < MIN_DEPOSIT) {
      toast.error(`Minimum deposit is $${MIN_DEPOSIT}`);
      return;
    }

    if (amount > MAX_DEPOSIT) {
      toast.error(`Maximum deposit is $${MAX_DEPOSIT.toLocaleString()}`);
      return;
    }

    setLoading(true);
    setProcessingPayment(true);
    setError(null);
    
    try {
      const { data: { user }, error:  authError } = await supabase.auth.getUser();
      
      if (authError || ! user) {
        throw new Error('Authentication required');
      }

      const amountCents = Math.round(amount * 100);

      console.log('ðŸ’³ [STRIPE] Creating checkout session:', { amount, amountCents, userId: user.id });

      // Call Supabase Edge Function to create Stripe Checkout Session
      const { data:  sessionData, error: functionError } = await supabase.functions.invoke('create-checkout-session', {
        body: {
          amount: amountCents,
          userId: user.id,
          userEmail: user.email,
          successUrl: `${window.location.origin}? payment=success`,
          cancelUrl: `${window.location.origin}?payment=cancelled`
        }
      });

      if (functionError) {
        console.error('âŒ [STRIPE] Function error:', functionError);
        console.error('âŒ [STRIPE] Full error:', JSON.stringify(functionError, null, 2));
        throw new Error(functionError.message || 'Failed to create checkout session');
      }

      if (! sessionData?. sessionId) {
        console.error('âŒ [STRIPE] Response data:', sessionData);
        throw new Error('No session ID returned from payment processor');
      }

      console.log('âœ… [STRIPE] Session created:', sessionData.sessionId);

      // Redirect to Stripe Checkout URL
      window.location.href = `https://checkout.stripe.com/c/pay/${sessionData.sessionId}`;

    } catch (error: any) {
      console.error('âŒ [DEPOSIT] Exception:', error);
      const errorMessage = error.message || 'Failed to process payment';
      setError(errorMessage);
      toast.error(errorMessage, {
        description: 'Please try again or contact support'
      });
      setLoading(false);
      setProcessingPayment(false);
    }
    // Note: loading states persist during redirect
  };

  // ==================== HANDLE SEND GIFT ====================
  const handleSendGift = async (gift: GiftItem): Promise<void> => {
    // Validation
    if (!receiverId || !chatId) {
      toast.error('No active chat', {
        description: 'Please select a chat first'
      });
      return;
    }

    if (balance < gift.price) {
      toast.error('ðŸ’¸ Insufficient balance! ', {
        description: `You need $${gift.price.toFixed(2)} but have $${balance.toFixed(2)}`
      });
      setActiveTab('wallet');
      return;
    }

    setLoading(true);
    setError(null);
    
    try {
      const { data: { user }, error:  authError } = await supabase.auth.getUser();
      
      if (authError || ! user) {
        throw new Error('Authentication required');
      }

      const giftPriceCents = Math.round(gift.price * 100);

      console.log('ðŸŽ [SEND GIFT] Processing:', {
        gift: gift.name,
        price: gift.price,
        from: user.id,
        to: receiverId,
        chatId
      });

      // Use RPC function for atomic gift sending
      const { data: result, error: rpcError } = await (supabase.rpc as any)('send_gift_transaction', {
        p_sender_id: user.id,
        p_receiver_id: receiverId,
        p_gift_id: gift.id,
        p_chat_id: chatId,
        p_amount: gift.price,
        p_amount_cents: giftPriceCents,
        p_gift_name: gift.name
      });

      if (rpcError) {
        console.error('âŒ [SEND GIFT] RPC error:', rpcError);
        throw new Error(rpcError.message || 'Failed to send gift');
      }

      console.log('âœ… [SEND GIFT] Transaction complete:', result);

      // Success!  
      toast.success(`${gift.icon} ${gift.name} sent!`, {
        description: `Sent to recipient for $${gift.price.toFixed(2)}`,
        duration: 4000
      });
      
      // Reload balance
      await loadBalance();
      
      // Close modal and notify parent
      onClose();
      onSendGift(gift.id, gift.name, gift.icon, gift.price);
      
    } catch (error:  any) {
      console.error('âŒ [SEND GIFT] Exception:', error);
      const errorMessage = error.message || 'Failed to send gift';
      setError(errorMessage);
      toast.error(errorMessage, {
        description:  'Please try again or contact support'
      });
    } finally {
      setLoading(false);
    }
  };

  // ==================== RENDER ====================
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Gift className="w-6 h-6 text-pink-500" />
            <span className="bg-gradient-to-r from-pink-600 to-purple-600 bg-clip-text text-transparent font-bold">
              Gift Shop
            </span>
            <div className="ml-auto flex items-center gap-2 text-sm bg-green-100 dark:bg-green-900/30 px-3 py-1.5 rounded-full border border-green-200 dark: border-green-800">
              <Wallet className="w-4 h-4 text-green-600" />
              <span className="font-bold text-green-700 dark:text-green-400">
                ${balance.toFixed(2)}
              </span>
            </div>
          </DialogTitle>
        </DialogHeader>

        {/* Error Banner */}
        {error && (
          <div className="mx-4 mt-2 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400 mt-0.5 flex-shrink-0" />
            <div className="flex-1">
              <p className="text-sm text-red-700 dark:text-red-300 font-medium">{error}</p>
            </div>
            <button 
              onClick={() => setError(null)}
              className="text-red-500 hover:text-red-700 dark:text-red-400 dark:hover:text-red-200 text-xl leading-none"
            >
              Ã—
            </button>
          </div>
        )}

        {/* Processing Payment Overlay */}
        {processingPayment && (
          <div className="mx-4 mt-2 p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg flex items-center gap-3">
            <Loader2 className="w-5 h-5 text-blue-600 animate-spin flex-shrink-0" />
            <div className="flex-1">
              <p className="text-sm text-blue-700 dark:text-blue-300 font-medium">
                Redirecting to secure payment...
              </p>
            </div>
          </div>
        )}

        <Tabs 
          value={activeTab} 
          onValueChange={(v) => setActiveTab(v as 'shop' | 'wallet')} 
          className="flex-1 flex flex-col overflow-hidden"
        >
          <TabsList className="grid w-full grid-cols-2 mx-4">
            <TabsTrigger value="shop" className="data-[state=active]:bg-pink-100 dark: data-[state=active]:bg-pink-900/30">
              <Gift className="w-4 h-4 mr-2" />
              Gift Shop
            </TabsTrigger>
            <TabsTrigger value="wallet" className="data-[state=active]:bg-green-100 dark:data-[state=active]:bg-green-900/30">
              <Wallet className="w-4 h-4 mr-2" />
              Add Funds
            </TabsTrigger>
          </TabsList>

          {/* SHOP TAB */}
          <TabsContent value="shop" className="flex-1 overflow-y-auto mt-4 px-2">
            {gifts.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full gap-4 p-8">
                <Gift className="w-16 h-16 text-gray-400" />
                <p className="text-gray-500 dark:text-gray-400">No gifts available</p>
                <Button onClick={loadGifts} variant="outline" size="sm">
                  Refresh
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-2 pb-4">
                {gifts.map((gift) => (
                  <button
                    key={gift.id}
                    onClick={() => handleSendGift(gift)}
                    disabled={loading || balance < gift.price}
                    className={cn(
                      "p-4 rounded-xl border-2 transition-all duration-200",
                      "hover:scale-105 active:scale-95 focus:outline-none focus:ring-2 focus:ring-pink-400",
                      balance >= gift.price
                        ? "border-pink-300 hover:border-pink-500 bg-gradient-to-br from-pink-50 to-purple-50 dark:from-pink-950/20 dark:to-purple-950/20 hover:shadow-lg cursor-pointer"
                        : "border-gray-300 dark:border-gray-700 opacity-50 cursor-not-allowed bg-gray-50 dark:bg-gray-900"
                    )}
                    aria-label={`Send ${gift.name} for $${gift.price}`}
                  >
                    <div className="text-4xl mb-2">{gift.icon}</div>
                    <div className="font-semibold text-sm truncate text-gray-900 dark:text-gray-100">
                      {gift.name}
                    </div>
                    <div className="text-green-600 dark:text-green-400 font-bold mt-1 text-sm">
                      ${gift.price.toFixed(2)}
                    </div>
                    {balance < gift.price && (
                      <div className="text-xs text-red-500 mt-1 font-medium">
                        Need ${(gift.price - balance).toFixed(2)} more
                      </div>
                    )}
                  </button>
                ))}
              </div>
            )}
          </TabsContent>

          {/* WALLET TAB */}
          <TabsContent value="wallet" className="space-y-4 p-4 overflow-y-auto">
            {/* Balance Display */}
            <div className="text-center p-6 bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-950/20 dark:to-emerald-950/20 rounded-xl border-2 border-green-200 dark:border-green-800 shadow-sm">
              <Wallet className="w-16 h-16 mx-auto mb-3 text-green-600" />
              <div className="text-4xl font-bold text-green-700 dark:text-green-400 mb-1">
                ${balance.toFixed(2)}
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400">Current Balance</div>
            </div>

            {/* Add Funds Form */}
            <div className="space-y-3">
              <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                Add Funds via Stripe
              </label>
              <div className="flex gap-2">
                <Input
                  type="number"
                  placeholder="Enter amount"
                  value={depositAmount}
                  onChange={(e) => setDepositAmount(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && ! loading && depositAmount) {
                      handleDeposit();
                    }
                  }}
                  min={MIN_DEPOSIT}
                  max={MAX_DEPOSIT}
                  step="0.01"
                  className="flex-1"
                  disabled={loading || processingPayment}
                  aria-label="Deposit amount"
                />
                <Button 
                  onClick={handleDeposit} 
                  disabled={loading || ! depositAmount || processingPayment} 
                  className="bg-green-600 hover:bg-green-700 min-w-[100px] shadow-md"
                >
                  {loading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <CreditCard className="w-4 h-4 mr-2" />
                      Pay
                    </>
                  )}
                </Button>
              </div>

              {/* Quick Amount Buttons */}
              <div className="grid grid-cols-4 gap-2">
                {[10, 25, 50, 100].map((amount) => (
                  <Button
                    key={amount}
                    variant="outline"
                    onClick={() => setDepositAmount(amount.toString())}
                    disabled={loading || processingPayment}
                    className="font-bold hover:bg-green-50 dark:hover:bg-green-900/20 hover:border-green-400 transition-colors"
                  >
                    ${amount}
                  </Button>
                ))}
              </div>

              {/* Info Banner */}
              <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark: border-blue-800">
                <p className="text-xs text-blue-700 dark: text-blue-300 flex items-start gap-2">
                  <Shield className="w-3 h-3 mt-0.5 flex-shrink-0" />
                  <span>
                    <strong>Secure Stripe Payment:</strong> All payments processed through Stripe secure checkout.Your card details are never stored on our servers.</span>
                </p>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
