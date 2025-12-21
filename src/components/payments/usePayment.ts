import { useState } from 'react';
import { supabase } from '../lib/supabase';

interface InitiatePaymentParams {
  messageId: string;
  paymentType: 'video_call' | 'voice_call' | 'unlock_content';
  callType?: string;
}

export function usePayment() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const initiatePayment = async ({ messageId, paymentType, callType }: InitiatePaymentParams) => {
    setLoading(true);
    setError(null);

    try {
      const { data, error:  functionError } = await supabase. functions.invoke('paid-message-payment', {
        body: { messageId, paymentType, callType },
      });

      if (functionError) throw functionError;
      if (! data?. clientSecret) throw new Error('Failed to create payment intent');

      return {
        clientSecret: data.clientSecret,
        amount: data.amount,
        currency: data.currency,
      };
    } catch (err:  any) {
      const errorMsg = err.message || 'Failed to initiate payment';
      setError(errorMsg);
      throw new Error(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return { initiatePayment, loading, error };
}
