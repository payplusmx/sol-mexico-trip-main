import { createClient } from '@supabase/supabase-js';
import { CreatorAnalytics } from '@/types/orgazumfans';

const supabase = createClient(process.env. REACT_APP_SUPABASE_URL!, process.env. REACT_APP_SUPABASE_ANON_KEY! );

export const analyticsService = {
  async recordAnalytics(data: Partial<CreatorAnalytics>): Promise<CreatorAnalytics> {
    const { data: analytics, error } = await supabase. from('creator_analytics').insert([{ creator_id: data.creatorId, period: data.period || 'daily', analytics_date: data.date, total_earnings: data.totalEarnings || 0, total_subscribers: data.totalSubscribers || 0, new_subscribers: data.newSubscribers || 0, subscriber_churn: data.subscriberChurn || 0, total_views: data.totalViews || 0, total_tips: data.totalTips || 0, total_ppv_sales: data.totalPPVSales || 0, conversion_rate: data.conversionRate || 0, average_subscription_value: data.averageSubscriptionValue || 0 }]).select().single();
    if (error) throw error;
    return analytics as CreatorAnalytics;
  },
  async getDailyAnalytics(creatorId: string, date: Date): Promise<CreatorAnalytics | null> {
    const { data, error } = await supabase.from('creator_analytics').select('*').eq('creator_id', creatorId).eq('period', 'daily').eq('analytics_date', date.toISOString().split('T')[0]). single();
    if (error) return null;
    return data as CreatorAnalytics;
  },
  async getMonthlyAnalytics(creatorId: string, month: number, year: number): Promise<CreatorAnalytics[]> {
    const startDate = new Date(year, month, 1);
    const endDate = new Date(year, month + 1, 0);
    const { data, error } = await supabase.from('creator_analytics').select('*').eq('creator_id', creatorId). eq('period', 'monthly'). gte('analytics_date', startDate.toISOString().split('T')[0]).lte('analytics_date', endDate.toISOString().split('T')[0]);
    if (error) throw error;
    return data as CreatorAnalytics[];
  },
  async getTopPerformingContent(creatorId: string, limit = 10): Promise<any[]> {
    const { data, error } = await supabase.from('content').select('id, title, views, likes'). eq('creator_id', creatorId).eq('is_published', true).order('views', { ascending: false }). limit(limit);
    if (error) throw error;
    return data;
  }
};
