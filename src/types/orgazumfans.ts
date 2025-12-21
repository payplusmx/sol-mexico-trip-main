// Core types for OrgazumFans module
export type UserRole = 'fan' | 'creator' | 'admin';
export type VerificationStatus = 'pending' | 'verified' | 'rejected' | 'suspended';
export type SubscriptionTier = 'free' | 'basic' | 'premium' | 'vip';
export type ContentType = 'photo' | 'video' | 'message' | 'live' | 'exclusive';
export type PaymentMethod = 'stripe' | 'paypal';
export type TransactionStatus = 'pending' | 'completed' | 'failed' | 'refunded';

export interface CreatorProfile {
  id: string;
  userId: string;
  username: string;
  displayName: string;
  bio: string;
  profileImage: string;
  coverImage: string;
  verificationStatus: VerificationStatus;
  verificationDocuments: string[];
  age: number;
  location: string;
  joinDate: Date;
  isActive: boolean;
  rating: number;
  totalSubscribers: number;
  totalEarnings: number;
  bankDetails?: {
    accountHolderName: string;
    accountNumber: string;
    routingNumber?: string;
    iban?: string;
  };
  payoutMethod: 'bank_transfer' | 'stripe' | 'paypal';
  metadata?: Record<string, any>;
}

export interface SubscriptionPlan {
  id: string;
  creatorId: string;
  name: string;
  description: string;
  price: number;
  currency: string;
  billingCycle: 'monthly' | 'quarterly' | 'yearly';
  tier: SubscriptionTier;
  benefits: string[];
  maxSubscribers?: number;
  includedContentTypes: ContentType[];
  customContent: boolean;
  messagingAccess: boolean;
  exclusiveAccess: boolean;
  createdAt: Date;
  updatedAt: Date;
  isActive: boolean;
}

export interface UserSubscription {
  id: string;
  subscriberId: string;
  creatorId: string;
  planId: string;
  tier: SubscriptionTier;
  startDate: Date;
  renewalDate: Date;
  endDate?: Date;
  isActive: boolean;
  autoRenew: boolean;
  paymentMethodId: string;
  totalPaid: number;
}

export interface Content {
  id: string;
  creatorId: string;
  title: string;
  description: string;
  type: ContentType;
  contentUrl: string;
  thumbnail?: string;
  accessLevel: 'public' | 'subscribers_only' | 'tier_specific' | 'exclusive_ppv';
  requiredTier?: SubscriptionTier;
  price?: number;
  duration?: number;
  fileSize: number;
  views: number;
  likes: number;
  createdAt: Date;
  updatedAt: Date;
  publishedAt: Date;
  isPublished: boolean;
  tags: string[];
  metadata?: Record<string, any>;
}

export interface DirectMessage {
  id: string;
  senderId: string;
  recipientId: string;
  message: string;
  tip?: number;
  tipCurrency?: string;
  contentAttachment?: string;
  isRead: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface Transaction {
  id: string;
  payerId: string;
  recipientId: string;
  amount: number;
  currency: string;
  type: 'subscription' | 'tip' | 'ppv_purchase' | 'gift';
  status: TransactionStatus;
  paymentMethod: PaymentMethod;
  paymentIntentId?: string;
  subscriptionId?: string;
  contentId?: string;
  description: string;
  platformFee: number;
  creatorEarnings: number;
  createdAt: Date;
  completedAt?: Date;
  metadata?: Record<string, any>;
}

export interface CreatorAnalytics {
  id: string;
  creatorId: string;
  period: 'daily' | 'weekly' | 'monthly';
  date: Date;
  totalEarnings: number;
  totalSubscribers: number;
  newSubscribers: number;
  subscriberChurn: number;
  totalViews: number;
  totalTips: number;
  totalPPVSales: number;
  topContentId?: string;
  conversionRate: number;
  averageSubscriptionValue: number;
  metadata?: Record<string, any>;
}

export interface VerificationDocument {
  id: string;
  creatorId: string;
  documentType: 'passport' | 'drivers_license' | 'national_id' | 'age_verification';
  documentUrl: string;
  submittedAt: Date;
  verifiedAt?: Date;
  verifiedBy?: string;
  status: VerificationStatus;
  notes?: string;
}
