import React, { useState } from 'react';
import { PaymentModal } from './payments/PaymentModal';
import { usePayment } from './payments/usePayment';

interface PaidMessageProps {
  message: any; // Your message type
}

export function PaidMessage({ message }:  PaidMessageProps) {
  const [showPayment, setShowPayment] = useState(false);
  const [paymentData, setPaymentData] = useState<any>(null);
  const { initiatePayment, loading } = usePayment();

  const handleUnlock = async (paymentType: 'video_call' | 'voice_call' | 'unlock_content') => {
    try {
      const data = await initiatePayment({
        messageId: message.id,
        paymentType,
        callType: paymentType !== 'unlock_content' ? paymentType : undefined,
      });

      setPaymentData({ ...data, paymentType });
      setShowPayment(true);
    } catch (error) {
      console.error('Failed to initiate payment:', error);
      alert('Failed to start payment.Please try again.');
    }
  };

  const isLocked = message.paid_messages && message.paid_messages.payment_status !== 'paid';

  if (! isLocked) {
    return (
      <div className="p-4 bg-white rounded-lg shadow">
        <p className="text-gray-900">{message.content}</p>
        {message.media_url && (
          <img src={message.media_url} alt="Message content" className="mt-2 rounded" />
        )}
      </div>
    );
  }

  return (
    <>
      <div className="p-6 bg-gradient-to-br from-purple-50 to-pink-50 rounded-lg shadow-lg border-2 border-purple-200">
        <div className="flex items-center gap-2 mb-4">
          <span className="text-2xl"></span>
          <h3 className="text-lg font-bold text-gray-900">Locked Content</h3>
        </div>

        <p className="text-gray-700 mb-4 blur-sm select-none">
          This message contains exclusive content... 
        </p>

        <div className="space-y-3">
          <button
            onClick={() => handleUnlock('unlock_content')}
            disabled={loading}
            className="w-full px-4 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-lg font-semibold hover:from-purple-700 hover:to-pink-700 disabled:opacity-50 flex items-center justify-center gap-2"
          >
            <span></span>
            <span>Unlock for ${(message.paid_messages.amount_cents / 100).toFixed(2)}</span>
          </button>

          {message.paid_messages.call_options_enabled && (
            <>
              <button
                onClick={() => handleUnlock('video_call')}
                disabled={loading}
                className="w-full px-4 py-3 bg-blue-600 text-white rounded-lg font-semibold hover: bg-blue-700 disabled:opacity-50 flex items-center justify-center gap-2"
              >
                <span></span>
                <span>Video Call - ${(message.paid_messages.video_call_price_cents / 100).toFixed(2)}</span>
              </button>

              <button
                onClick={() => handleUnlock('voice_call')}
                disabled={loading}
                className="w-full px-4 py-3 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 disabled:opacity-50 flex items-center justify-center gap-2"
              >
                <span></span>
                <span>Voice Call - ${(message.paid_messages.voice_call_price_cents / 100).toFixed(2)}</span>
              </button>
            </>
          )}
        </div>

        <p className="text-xs text-gray-500 mt-4 text-center">
           Sender receives 90%  Platform fee:  10%
        </p>
      </div>

      {showPayment && paymentData && (
        <PaymentModal
          clientSecret={paymentData.clientSecret}
          messageId={message.id}
          amount={paymentData.amount}
          paymentType={paymentData.paymentType}
          onSuccess={() => {
            setShowPayment(false);
            alert('Payment successful! Content unlocked.');
            window.location.reload();
          }}
          onCancel={() => setShowPayment(false)}
        />
      )}
    </>
  );
}

