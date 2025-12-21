import { PayPalButtons, usePayPalScriptReducer } from '@paypal/react-paypal-js';
import { toast } from '@/hooks/use-toast';
import { Language } from '@/lib/i18n';
import { supabase } from '@/integrations/supabase/client';

interface PayPalButtonProps {
  amount: string;
  currency: string;
  description: string;
  moduleType: 'model_vip_upgrade' | 'model_verification' | 'booking_deposit' | 'event_ticket';
  moduleItemId?: string;
  language: Language;
  onSuccess: (transactionId: string) => void;
  onError?: (error: any) => void;
}

export const PayPalButton = ({
  amount,
  currency,
  description,
  moduleType,
  moduleItemId,
  language,
  onSuccess,
  onError
}: PayPalButtonProps) => {
  const [{ isPending }] = usePayPalScriptReducer();
  const isSpanish = language === 'es';

  const createOrder = async (data: any, actions: any) => {
    return actions.order.create({
      purchase_units: [
        {
          description,
          amount: {
            currency_code: currency,
            value: amount,
          },
        },
      ],
    });
  };

  const onApprove = async (data: any, actions: any) => {
    try {
      const order = await actions.order.capture();
      
      const { data: { user } } = await supabase.auth.getUser();
      
      const transactionData = {
        transaction_id: order.id,
        order_id: data.orderID,
        payer_email: order.payer.email_address,
        payer_id: order.payer.payer_id,
        user_id: user?.id || null,
        amount: parseFloat(amount),
        currency,
        status: order.status,
        module_type: moduleType,
        module_item_id: moduleItemId || null,
        item_description: description,
        metadata: order,
      };

      const { error } = await supabase
        .from('paypal_transactions')
        .insert(transactionData);

      if (error) throw error;

      toast({
        title: isSpanish ? '¡Pago exitoso!' : 'Payment successful!',
        description: isSpanish 
          ? `Transacción: ${order.id}` 
          : `Transaction: ${order.id}`,
      });

      onSuccess(order.id);
    } catch (error: any) {
      toast({
        title: isSpanish ? 'Error' : 'Error',
        description: error.message,
        variant: 'destructive',
      });
      onError?.(error);
    }
  };

  const onErrorHandler = (err: any) => {
    toast({
      title: isSpanish ? 'Error de pago' : 'Payment error',
      description: err.message,
      variant: 'destructive',
    });
    onError?.(err);
  };

  if (isPending) {
    return (
      <div className="flex items-center justify-center p-4 border border-border rounded-lg bg-muted/20">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <PayPalButtons
      createOrder={createOrder}
      onApprove={onApprove}
      onError={onErrorHandler}
      style={{
        layout: 'vertical',
        color: 'gold',
        shape: 'rect',
        label: 'paypal',
      }}
    />
  );
};
