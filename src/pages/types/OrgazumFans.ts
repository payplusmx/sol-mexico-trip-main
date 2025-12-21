// Core types for OrgazumFans module

export type UserRole = 'fan' | 'creator' | 'admin';

export type VerificationStatus = 'pending' | 'verified' | 'rejected' | 'suspended';

export type SubscriptionTier = 'free' | 'basic' | 'premium' | 'vip';

export type ContentType = 'photo' | 'video' | 'message' | 'live' | 'exclusive';

export type PaymentMethod = 'stripe' | 'paypal';

export type TransactionStatus = 'pending' | 'completed' | 'failed' | 'refunded';

// User/Creator Profile
export interface CreatorProfile {
  id: string;
  userId: string;
  username: string;
  displayName: string;
  bio: string;
  profileImage: string;
  coverImage: string;
  verificationStatus: VerificationStatus;
  verificationDocuments: string[]; // URLs to ID verification
  age: number;
  location: string;
  joinDate: Date;
  isActive: boolean;
  rating: number; // 1-5 stars
  totalSubscribers: number;
  totalEarnings: number;
  bankDetails?: {
    accountHolderName: string;
    accountNumber: string; // encrypted
    routingNumber?: string;
    iban?: string;
  };
  payoutMethod: 'bank_transfer' | 'stripe' | 'paypal';
  metadata?: Record<string, any>;
}

// Subscription Plan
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

// User Subscription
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

// Content
export interface Content {
  id: string;
  creatorId: string;
  title: string;
  description: string;
  type: ContentType;
  contentUrl: string; // URL to stored content
  thumbnail?: string;
  accessLevel: 'public' | 'subscribers_only' | 'tier_specific' | 'exclusive_ppv';
  requiredTier?: SubscriptionTier;
  price?: number; // For PPV content
  duration?: number; // Video duration in seconds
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

// Message/Tip
export interface DirectMessage {
  id: string;
  senderId: string;
  recipientId: string; // creator
  message: string;
  tip?: number;
  tipCurrency?: string;
  contentAttachment?: string; // URL to attached content
  isRead: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// Payment/Transaction
export interface Transaction {
  id: string;
  payerId: string;
  recipientId: string; // creator
  amount: number;
  currency: string;
  type: 'subscription' | 'tip' | 'ppv_purchase' | 'gift';
  status: TransactionStatus;
  paymentMethod: PaymentMethod;
  paymentIntentId?: string; // Stripe or PayPal ID
  subscriptionId?: string;
  contentId?: string;
  description: string;
  platformFee: number;
  creatorEarnings: number;
  createdAt: Date;
  completedAt?: Date;
  metadata?: Record<string, any>;
}

// Creator Analytics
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

// Verification Document
export interface VerificationDocument {
  id: string;
  creatorId: string;
  documentType: 'passport' | 'drivers_license' | 'national_id' | 'age_verification';
  documentUrl: string;
  submittedAt: Date;
  verifiedAt?: Date;
  verifiedBy?: string; // admin user ID
  status: VerificationStatus;
  notes?: string;
}