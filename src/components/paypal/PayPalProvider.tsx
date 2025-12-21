import { ReactNode } from 'react';
import { PayPalScriptProvider } from '@paypal/react-paypal-js';

interface PayPalProviderProps {
  children: ReactNode;
  clientId: string;
  currency?: string;
  locale?: string;
}

export const PayPalProvider = ({ 
  children, 
  clientId,
  currency = 'USD',
  locale = 'en_US'
}: PayPalProviderProps) => {
  const initialOptions = {
    clientId,
    currency,
    locale,
    intent: 'capture',
  };

  return (
    <PayPalScriptProvider options={initialOptions}>
      {children}
    </PayPalScriptProvider>
  );
};
