import { createClient } from '@supabase/supabase-js';
import { DirectMessage } from '@/types/orgazumfans';

const supabase = createClient(process.env. REACT_APP_SUPABASE_URL!, process.env. REACT_APP_SUPABASE_ANON_KEY! );

export const messageService = {
  async sendMessage(data: Partial<DirectMessage>): Promise<DirectMessage> {
    const { data: message, error } = await supabase. from('direct_messages').insert([{ sender_id: data.senderId, recipient_id: data. recipientId, message: data.message, tip: data.tip, tip_currency: data.tipCurrency, content_attachment_url: data.contentAttachment, is_read: false }]).select().single();
    if (error) throw error;
    return message as DirectMessage;
  },
  async getConversation(senderId: string, recipientId: string, limit = 50): Promise<DirectMessage[]> {
    const { data, error } = await supabase.from('direct_messages').select('*'). or(`and(sender_id.eq.${senderId},recipient_id.eq. ${recipientId}),and(sender_id.eq.${recipientId},recipient_id. eq.${senderId})`). order('created_at', { ascending: false }).limit(limit);
    if (error) throw error;
    return data as DirectMessage[];
  },
  async markAsRead(messageId: string): Promise<void> {
    const { error } = await supabase.from('direct_messages').update({ is_read: true }).eq('id', messageId);
    if (error) throw error;
  },
  async getUnreadCount(recipientId: string): Promise<number> {
    const { count, error } = await supabase. from('direct_messages').select('*', { count: 'exact', head: true }).eq('recipient_id', recipientId).eq('is_read', false);
    if (error) throw error;
    return count || 0;
  },
  async getTotalTipsFromMessages(recipientId: string): Promise<number> {
    const { data, error } = await supabase.from('direct_messages').select('tip', { head: false }).eq('recipient_id', recipientId).not('tip', 'is', null);
    if (error) throw error;
    return data. reduce((sum: number, msg: any) => sum + (msg.tip || 0), 0);
  }
};
