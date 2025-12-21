import { createClient } from '@supabase/supabase-js';
import { Transaction, TransactionStatus } from '@/types/orgazumfans';

const supabase = createClient(process.env.REACT_APP_SUPABASE_URL!, process.env.REACT_APP_SUPABASE_ANON_KEY!);
const PLATFORM_FEE_PERCENTAGE = 0.20;

export const paymentService = {
  async createTransaction(data: Partial<Transaction>): Promise<Transaction> {
    const platformFee = data.amount!  * PLATFORM_FEE_PERCENTAGE;
    const creatorEarnings = data.amount! - platformFee;
    const { data: transaction, error } = await supabase.from('transactions').insert([{ payer_id: data.payerId, recipient_id: data.recipientId, amount: data.amount, currency: data.currency || 'USD', transaction_type: data.type, status: 'pending', payment_method: data.paymentMethod, payment_intent_id: data.paymentIntentId, subscription_id: data.subscriptionId, content_id: data.contentId, description: data.description, platform_fee: platformFee, creator_earnings: creatorEarnings }]).select().single();
    if (error) throw error;
    return transaction as Transaction;
  },
  async getTransactionHistory(userId: string, limit = 50): Promise<Transaction[]> {
    const { data, error } = await supabase.from('transactions'). select('*').or(`payer_id. eq.${userId},recipient_id.eq.${userId}`).order('created_at', { ascending: false }). limit(limit);
    if (error) throw error;
    return data as Transaction[];
  },
  async getCreatorEarnings(creatorId: string, startDate?: Date, endDate?: Date): Promise<number> {
    let query = supabase.from('transactions').select('creator_earnings', { head: false }). eq('recipient_id', creatorId). eq('status', 'completed');
    if (startDate) query = query. gte('created_at', startDate. toISOString());
    if (endDate) query = query. lte('created_at', endDate.toISOString());
    const { data, error } = await query;
    if (error) throw error;
    return data. reduce((sum: number, transaction: any) => sum + transaction.creator_earnings, 0);
  },
  async updateTransactionStatus(transactionId: string, status: TransactionStatus): Promise<Transaction> {
    const updateData: any = { status, updated_at: new Date().toISOString() };
    if (status === 'completed') updateData.completed_at = new Date().toISOString();
    const { data, error } = await supabase. from('transactions').update(updateData).eq('id', transactionId).select().single();
    if (error) throw error;
    return data as Transaction;
  },
  calculateCreatorEarnings(amount: number): number {
    return amount * (1 - PLATFORM_FEE_PERCENTAGE);
  },
  calculatePlatformFee(amount: number): number {
    return amount * PLATFORM_FEE_PERCENTAGE;
  }
};
