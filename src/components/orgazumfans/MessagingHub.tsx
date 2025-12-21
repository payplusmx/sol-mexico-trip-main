import React, { useCallback, useMemo, useState } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Loader2, Send, DollarSign, AlertTriangle } from 'lucide-react';

type Message = {
  id: string;
  text: string;
  tipCents?: number;
  timestamp: Date;
};

const MAX_MESSAGE_LENGTH = 1000;

const toCents = (value: string): number | undefined => {
  if (!value.trim()) return undefined;
  const num = Number(value);
  if (Number.isNaN(num) || num < 0) return undefined;
  return Math.round(num * 100);
};

const formatCurrency = (cents?: number) =>
  typeof cents === 'number' ? `$${(cents / 100).toFixed(2)}` : '';

export const MessagingHub: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [messageText, setMessageText] = useState('');
  const [tipAmount, setTipAmount] = useState('');
  const [error, setError] = useState<string | null>(null);

  const isSendDisabled = useMemo(
    () => loading || !messageText.trim() || messageText.length > MAX_MESSAGE_LENGTH,
    [loading, messageText]
  );

  const handleSendMessage = useCallback(async () => {
    if (isSendDisabled) return;
    setLoading(true);
    setError(null);

    const tipCents = toCents(tipAmount);

    try {
      // Simulate async send; swap with real API call.await new Promise((resolve) => setTimeout(resolve, 200));

      const newMessage: Message = {
        id: crypto.randomUUID(),
        text: messageText.trim(),
        tipCents,
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, newMessage]);
      setMessageText('');
      setTipAmount('');
    } catch (err) {
      console.error('Failed to send message', err);
      setError('Failed to send message.Please try again.');
    } finally {
      setLoading(false);
    }
  }, [isSendDisabled, messageText, tipAmount]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
        e.preventDefault();
        handleSendMessage();
      }
    },
    [handleSendMessage]
  );

  return (
    <Card className="w-full max-w-2xl h-screen flex flex-col">
      <CardHeader>
        <CardTitle>Direct Messages</CardTitle>
        <CardDescription>Connect with your fans — with optional tips.</CardDescription>
      </CardHeader>

      <CardContent className="flex-1 flex flex-col gap-4">
        <div className="flex-1 overflow-y-auto space-y-4 border rounded-lg p-4 bg-gray-50">
          {messages.length === 0 ? (
            <p className="text-center text-gray-500 mt-8" aria-live="polite">
              No messages yet
            </p>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className="p-3 bg-white rounded-lg shadow-sm border"
                aria-label="Message"
              >
                <p className="text-sm break-words whitespace-pre-wrap">{msg.text}</p>
                {typeof msg.tipCents === 'number' && (
                  <div className="mt-2 text-xs font-semibold text-green-600 flex items-center gap-1">
                    <DollarSign className="w-3 h-3" />
                    Tip: {formatCurrency(msg.tipCents)}
                  </div>
                )}
                <span className="text-xs text-gray-400 mt-1 block">
                  {msg.timestamp.toLocaleTimeString()}
                </span>
              </div>
            ))
          )}
        </div>

        {error && (
          <div className="flex items-center gap-2 text-sm text-orange-600" role="alert">
            <AlertTriangle className="w-4 h-4" />
            {error}
          </div>
        )}

        <div className="space-y-3 border-t pt-4">
          <div className="space-y-2">
            <label className="text-xs font-medium" htmlFor="message-textarea">
              Message
            </label>
            <Textarea
              id="message-textarea"
              placeholder="Type your message..."
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={loading}
              rows={3}
              maxLength={MAX_MESSAGE_LENGTH}
            />
            <div className="text-[11px] text-muted-foreground">
              {messageText.length}/{MAX_MESSAGE_LENGTH}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-medium" htmlFor="tip-amount">
              Optional Tip (USD)
            </label>
            <div className="flex gap-2">
              <Input
                id="tip-amount"
                type="number"
                placeholder="0.00"
                value={tipAmount}
                onChange={(e) => setTipAmount(e.target.value)}
                disabled={loading}
                step="0.01"
                min="0"
                inputMode="decimal"
              />
              <Button onClick={handleSendMessage} disabled={isSendDisabled}>
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
