import { createClient } from '@supabase/supabase-js';
import { SubscriptionPlan, UserSubscription } from '@/types/orgazumfans';

const supabase = createClient(
  process. env.REACT_APP_SUPABASE_URL!,
  process.env.REACT_APP_SUPABASE_ANON_KEY!
);

export const subscriptionService = {
  async createPlan(data: Partial<SubscriptionPlan>): Promise<SubscriptionPlan> {
    const { data: plan, error } = await supabase
      .from('subscription_plans')
      .insert([{
        creator_id: data.creatorId,
        name: data.name,
        description: data.description,
        price: data.price,
        currency: data.currency || 'USD',
        billing_cycle: data.billingCycle,
        tier: data.tier,
        benefits: data.benefits || [],
        max_subscribers: data.maxSubscribers,
        included_content_types: data.includedContentTypes,
        custom_content: data.customContent,
        messaging_access: data.messagingAccess,
        exclusive_access: data.exclusiveAccess,
        is_active: true,
      }])
      .select()
      .single();

    if (error) throw error;
    return this.mapPlanFromDb(plan);
  },

  async getCreatorPlans(creatorId: string): Promise<SubscriptionPlan[]> {
    const { data, error } = await supabase
      .from('subscription_plans')
      .select('*')
      .eq('creator_id', creatorId)
      .eq('is_active', true)
      .order('price', { ascending: true });

    if (error) throw error;
    return data. map(plan => this.mapPlanFromDb(plan));
  },

  async subscribeToPlan(
    subscriberId: string,
    planId: string,
    paymentMethodId: string
  ): Promise<UserSubscription> {
    const { data: plan, error: planError } = await supabase
      .from('subscription_plans')
      .select('*')
      .eq('id', planId)
      .single();

    if (planError) throw planError;

    const renewalDate = new Date();
    switch (plan.billing_cycle) {
      case 'monthly':
        renewalDate.setMonth(renewalDate.getMonth() + 1);
        break;
      case 'quarterly':
        renewalDate.setMonth(renewalDate.getMonth() + 3);
        break;
      case 'yearly':
        renewalDate.setFullYear(renewalDate.getFullYear() + 1);
        break;
    }

    const { data: subscription, error } = await supabase
      . from('user_subscriptions')
      .insert([{
        subscriber_id: subscriberId,
        creator_id: plan.creator_id,
        plan_id: planId,
        tier: plan.tier,
        renewal_date: renewalDate. toISOString(),
        payment_method_id: paymentMethodId,
        is_active: true,
        auto_renew: true,
      }])
      . select()
      .single();

    if (error) throw error;
    return this.mapSubscriptionFromDb(subscription);
  },

  async getUserSubscription(userId: string, creatorId: string): Promise<UserSubscription | null> {
    const { data, error } = await supabase
      .from('user_subscriptions')
      .select('*')
      .eq('subscriber_id', userId)
      .eq('creator_id', creatorId)
      .eq('is_active', true)
      .single();

    if (error) return null;
    return this.mapSubscriptionFromDb(data);
  },

  async getActiveSubscribersCount(creatorId: string): Promise<number> {
    const { count, error } = await supabase
      .from('user_subscriptions')
      .select('*', { count: 'exact', head: true })
      .eq('creator_id', creatorId)
      .eq('is_active', true);

    if (error) throw error;
    return count || 0;
  },

  async cancelSubscription(subscriptionId: string): Promise<void> {
    const { error } = await supabase
      . from('user_subscriptions')
      .update({
        is_active: false,
        auto_renew: false,
        end_date: new Date().toISOString(),
      })
      .eq('id', subscriptionId);

    if (error) throw error;
  },

  private mapPlanFromDb(plan: any): SubscriptionPlan {
    return {
      id: plan.id,
      creatorId: plan.creator_id,
      name: plan.name,
      description: plan.description,
      price: plan.price,
      currency: plan.currency,
      billingCycle: plan.billing_cycle,
      tier: plan.tier,
      benefits: plan.benefits,
      maxSubscribers: plan.max_subscribers,
      includedContentTypes: plan.included_content_types,
      customContent: plan.custom_content,
      messagingAccess: plan.messaging_access,
      exclusiveAccess: plan.exclusive_access,
      createdAt: new Date(plan.created_at),
      updatedAt: new Date(plan.updated_at),
      isActive: plan.is_active,
    };
  },

  private mapSubscriptionFromDb(sub: any): UserSubscription {
    return {
      id: sub.id,
      subscriberId: sub.subscriber_id,
      creatorId: sub. creator_id,
      planId: sub.plan_id,
      tier: sub.tier,
      startDate: new Date(sub.start_date),
      renewalDate: new Date(sub. renewal_date),
      endDate: sub.end_date ?  new Date(sub.end_date) : undefined,
      isActive: sub.is_active,
      autoRenew: sub.auto_renew,
      paymentMethodId: sub.payment_method_id,
      totalPaid: sub.total_paid,
    };
  },
};
