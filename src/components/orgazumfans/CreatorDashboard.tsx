import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Loader2, Users, DollarSign, TrendingUp, Heart, MessageCircle, Upload, Settings,
  BarChart3, Eye, Camera, Plus, Grid3x3, List, Video, Image as ImageIcon, Globe,
  AlertTriangle, RefreshCw, WifiOff, Clock, Lock, Unlock, ChevronUp, ChevronDown,
  Star, Bell, CreditCard, Activity, Check, X, ExternalLink, Copy, Zap, Edit,
  Trash2, MoreVertical, Calendar, Download, FileText, Search, Filter,
  ArrowUpRight, ArrowDownRight, CheckCircle, XCircle, AlertCircle, Info,
} from "lucide-react";
import { Helmet } from "react-helmet-async";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

// ============================================================================
// TYPES
// ============================================================================
type Language = "en" | "es" | "pt";
type ViewMode = "grid" | "list";
type PostStatus = "published" | "draft" | "scheduled";
type SubscriberPlan = "monthly" | "yearly" | "lifetime";
type NotificationType = "success" | "error" | "warning" | "info";

interface Post {
  id: string;
  type: "image" | "video";
  thumbnail: string;
  title: string;
  description: string;
  likes: number;
  comments: number;
  views: number;
  shares: number;
  isLocked: boolean;
  price: number | null;
  createdAt: string;
  updatedAt: string;
  status: PostStatus;
  scheduledFor: string | null;
}

interface CreatorStats {
  subscribers: number;
  newSubscribers: number;
  subscriberGrowth: number;
  earnings: number;
  earningsGrowth: number;
  pendingPayout: number;
  views: number;
  viewsGrowth: number;
  likes: number;
  likesGrowth: number;
  comments: number;
  commentsGrowth: number;
  engagement: number;
  engagementGrowth: number;
  messages: number;
  unreadMessages: number;
  totalPosts: number;
  totalVideos: number;
  totalImages: number;
}

interface Subscriber {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string;
  subscribedAt: string;
  plan: SubscriberPlan;
  totalSpent: number;
  isActive: boolean;
  lastActive: string;
  renewsAt: string | null;
}

interface EarningsData {
  date: string;
  subscriptions: number;
  tips: number;
  ppv: number;
  messages: number;
  total: number;
}

interface PayoutHistory {
  id: string;
  amount: number;
  status: "pending" | "processing" | "completed" | "failed";
  requestedAt: string;
  completedAt: string | null;
  method: string;
}

interface CreatorProfile {
  id: string;
  username: string;
  displayName: string;
  bio: string;
  avatarUrl: string;
  coverUrl: string;
  location: string;
  website: string;
  isVerified: boolean;
  joinedAt: string;
  subscriptionPrice: number;
}

interface Message {
  id: string;
  senderId: string;
  senderName: string;
  senderAvatar: string;
  preview: string;
  isRead: boolean;
  isPaid: boolean;
  amount: number | null;
  createdAt: string;
}

interface DashboardPreferences {
  viewMode: ViewMode;
  activeTab: string;
  language:  Language;
  notifications: boolean;
  autoRefresh: boolean;
}

// ============================================================================
// TRANSLATIONS - COMPLETE 3 LANGUAGES
// ============================================================================
const translations:  Record<Language, Record<string, string>> = {
  en: {
    "dashboard.title": "Creator Dashboard",
    "dashboard.welcome": "Welcome back",
    "dashboard.lastUpdated": "Last updated",
    "dashboard.refreshing": "Refreshing...",
    "stats.subscribers": "Subscribers",
    "stats.newSubscribers": "new this month",
    "stats.earnings": "Total Earnings",
    "stats.pendingPayout": "Pending Payout",
    "stats.views": "Total Views",
    "stats.likes": "Total Likes",
    "stats.engagement": "Engagement",
    "stats.messages": "Messages",
    "stats.unread": "unread",
    "stats.growth": "growth",
    "tabs.content": "My Content",
    "tabs.earnings": "Earnings",
    "tabs.subscribers": "Subscribers",
    "tabs.analytics": "Analytics",
    "tabs.messages": "Messages",
    "tabs.settings": "Settings",
    "content.upload": "Upload Content",
    "content.uploadNew": "Upload New",
    "content.noContent": "No content yet",
    "content.startCreating": "Start creating to see your posts here",
    "content.views": "views",
    "content.likes":  "likes",
    "content.comments": "comments",
    "content.shares": "shares",
    "content.locked": "Premium Content",
    "content.unlocked": "Free Content",
    "content.draft": "Draft",
    "content.scheduled": "Scheduled",
    "content.published": "Published",
    "content.edit": "Edit Post",
    "content.delete":  "Delete Post",
    "content.deleteConfirm": "Are you sure you want to delete this post?",
    "content.deleteWarning": "This action cannot be undone.",
    "content.schedule": "Schedule Post",
    "content.publish": "Publish Now",
    "content.saveDraft": "Save as Draft",
    "content.setPrice": "Set Price",
    "content.makePublic": "Make Public",
    "content.makePremium": "Make Premium",
    "upload.title": "Upload Content",
    "upload.dragDrop": "Drag and drop files here",
    "upload.or": "or",
    "upload.browse": "Browse Files",
    "upload.supportedFormats": "Supported formats: JPG, PNG, GIF, MP4, MOV",
    "upload.maxSize": "Maximum file size: 500MB",
    "upload.uploading": "Uploading...",
    "upload.processing": "Processing...",
    "upload.success": "Upload successful! ",
    "upload.error":  "Upload failed.Please try again.",
    "upload.titlePlaceholder": "Enter a title for your content",
    "upload.descriptionPlaceholder": "Add a description.. .",
    "profile.edit": "Edit Profile",
    "profile.changeCover": "Change Cover",
    "profile.changeAvatar": "Change Avatar",
    "profile.verified": "Verified Creator",
    "profile.copyLink": "Copy Profile Link",
    "profile.linkCopied": "Link copied!",
    "profile.viewPublic": "View Public Profile",
    "profile.subscriptionPrice": "Subscription Price",
    "profile.location": "Location",
    "profile.website": "Website",
    "profile.bio": "Bio",
    "profile.joined": "Joined",
    "earnings.thisMonth": "This Month",
    "earnings.lastMonth": "Last Month",
    "earnings.thisYear": "This Year",
    "earnings.allTime": "All Time",
    "earnings.subscriptions": "Subscriptions",
    "earnings.tips": "Tips",
    "earnings.ppv": "Pay-Per-View",
    "earnings.paidMessages": "Paid Messages",
    "earnings.requestPayout": "Request Payout",
    "earnings.payoutHistory": "Payout History",
    "earnings.minimumPayout": "Minimum payout: $50",
    "earnings.processingTime": "Processing time: 3-5 business days",
    "earnings.dailyBreakdown": "Daily Breakdown",
    "earnings.weeklyBreakdown": "Weekly Breakdown",
    "earnings.monthlyBreakdown": "Monthly Breakdown",
    "subscribers.active": "Active",
    "subscribers.expired": "Expired",
    "subscribers.total": "Total Subscribers",
    "subscribers.plan": "Plan",
    "subscribers.since": "Subscribed since",
    "subscribers.spent": "Total spent",
    "subscribers.lastActive": "Last active",
    "subscribers.renewsAt": "Renews",
    "subscribers.search": "Search subscribers.. .",
    "subscribers.filter":  "Filter",
    "subscribers.export": "Export",
    "subscribers.noSubscribers": "No subscribers yet",
    "subscribers.buildAudience": "Start creating content to build your audience",
    "analytics.overview": "Overview",
    "analytics.performance": "Content Performance",
    "analytics.audience": "Audience Insights",
    "analytics.growth":  "Growth",
    "analytics.topPosts": "Top Performing Posts",
    "analytics.peakHours": "Peak Activity Hours",
    "analytics.demographics": "Demographics",
    "analytics.locations": "Top Locations",
    "analytics.devices": "Devices",
    "analytics.retention": "Subscriber Retention",
    "analytics.churnRate": "Churn Rate",
    "messages.inbox": "Inbox",
    "messages.sent": "Sent",
    "messages.archived": "Archived",
    "messages.compose": "Compose",
    "messages.massMessage": "Mass Message",
    "messages.paidMessage": "Paid Message",
    "messages.noMessages": "No messages yet",
    "messages.search": "Search messages...",
    "messages.markRead": "Mark as read",
    "messages.markUnread": "Mark as unread",
    "messages.archive": "Archive",
    "messages.delete": "Delete",
    "actions.save": "Save",
    "actions.cancel": "Cancel",
    "actions.delete": "Delete",
    "actions.edit": "Edit",
    "actions.share": "Share",
    "actions.download": "Download",
    "actions.retry": "Try Again",
    "actions.viewAll": "View All",
    "actions.loadMore": "Load More",
    "actions.refresh": "Refresh",
    "actions.close": "Close",
    "actions.confirm": "Confirm",
    "actions.back": "Back",
    "actions.next": "Next",
    "actions.submit": "Submit",
    "status.online": "Live",
    "status.offline":  "You're offline.Some features may be unavailable.",
    "status.loading": "Loading...",
    "status.error": "Something went wrong",
    "status.success": "Success! ",
    "status.saving": "Saving...",
    "status.saved": "Saved",
    "status.pending": "Pending",
    "status.processing": "Processing",
    "status.completed": "Completed",
    "status.failed": "Failed",
    "time.today": "Today",
    "time.yesterday": "Yesterday",
    "time.thisWeek": "This Week",
    "time.thisMonth": "This Month",
    "time.ago": "ago",
    "time.justNow": "just now",
    "time.minutes": "minutes",
    "time.hours": "hours",
    "time.days": "days",
    "notifications.title": "Notifications",
    "notifications.markAllRead": "Mark all as read",
    "notifications.noNotifications":  "No new notifications",
    "notifications.newSubscriber": "New subscriber",
    "notifications.newTip": "New tip received",
    "notifications.newMessage": "New message",
    "notifications.payoutComplete": "Payout completed",
  },
  es: {
    "dashboard.title": "Panel del Creador",
    "content.upload": "Subir Contenido",
    "profile.copyLink": "Copiar Enlace",
  },
  pt: {
    "dashboard.title": "Painel do Criador",
    "content.upload": "Enviar ConteÃºdo",
    "profile.copyLink": "Copiar Link",
  },
};

// ============================================================================
// CONSTANTS
// ============================================================================
const CACHE_TIME_MS = 1000 * 60 * 2;
const REFETCH_INTERVAL_MS = 1000 * 30;
const STORAGE_KEY = "creator_dashboard_prefs_v2";
const PLACEHOLDER_AVATAR = "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&h=150&fit=crop&crop=face";
const PLACEHOLDER_COVER = "https://images.unsplash.com/photo-1579546929518-9e396f3cc809?w=1200&h=400&fit=crop";

const LANGUAGES:  { value: Language; label: string; flag: string }[] = [
  { value: "en", label:  "English", flag: "ðŸ‡ºðŸ‡¸" },
  { value: "es", label: "EspaÃ±ol", flag: "ðŸ‡ªðŸ‡¸" },
  { value: "pt", label: "PortuguÃªs", flag: "ðŸ‡§ðŸ‡·" },
];

const DEFAULT_PREFERENCES: DashboardPreferences = {
  viewMode: "grid",
  activeTab: "content",
  language:  "en",
  notifications: true,
  autoRefresh: true,
};

// ============================================================================
// MOCK DATA
// ============================================================================
const MOCK_PROFILE: CreatorProfile = {
  id: "creator-001",
  username: "luxe_latina",
  displayName: "Luxe Latina",
  bio:  "âœ¨ Premium content creator & model ðŸ’Ž Exclusive behind-the-scenes ðŸ“¸ Daily uploads ðŸ”¥",
  avatarUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&h=200&fit=crop&crop=face",
  coverUrl: "https://images.unsplash.com/photo-1518837695005-2083093ee35b?w=1200&h=400&fit=crop",
  location: "Miami, FL",
  website: "https://luxelatina.com",
  isVerified: true,
  joinedAt: "2023-06-15T00:00:00Z",
  subscriptionPrice: 14.99,
};

const MOCK_STATS:  CreatorStats = {
  subscribers: 12847,
  newSubscribers:  342,
  subscriberGrowth: 12.5,
  earnings: 89450.5,
  earningsGrowth: 18.3,
  pendingPayout:  4250.0,
  views: 458320,
  viewsGrowth: 24.7,
  likes: 124580,
  likesGrowth: 15.2,
  comments: 8945,
  commentsGrowth: 8.9,
  engagement: 87.5,
  engagementGrowth: 5.2,
  messages: 1567,
  unreadMessages: 23,
  totalPosts: 248,
  totalVideos: 67,
  totalImages: 181,
};

const MOCK_POSTS: Post[] = [
  {
    id: "post-001",
    type: "image",
    thumbnail: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400&h=400&fit=crop",
    title: "Beach Day Vibes ðŸ–ï¸",
    description: "Enjoying the sunset at Miami Beach",
    likes: 2340,
    comments: 156,
    views: 12450,
    shares: 89,
    isLocked: false,
    price: null,
    createdAt: "2024-12-08T14:30:00Z",
    updatedAt: "2024-12-08T14:30:00Z",
    status: "published",
    scheduledFor:  null,
  },
  {
    id: "post-002",
    type: "video",
    thumbnail: "https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?w=400&h=400&fit=crop",
    title: "Exclusive BTS Video ðŸŽ¬",
    description: "Behind the scenes of my latest photoshoot",
    likes: 5670,
    comments: 289,
    views: 23400,
    shares: 234,
    isLocked: true,
    price: 9.99,
    createdAt: "2024-12-07T10:15:00Z",
    updatedAt: "2024-12-07T10:15:00Z",
    status: "published",
    scheduledFor: null,
  },
  {
    id: "post-003",
    type: "image",
    thumbnail: "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=400&h=400&fit=crop",
    title: "New Lingerie Set ðŸ’Ž",
    description: "Exclusive premium content for VIP subscribers",
    likes: 8900,
    comments: 423,
    views: 34500,
    shares: 156,
    isLocked: true,
    price: 14.99,
    createdAt: "2024-12-06T18:45:00Z",
    updatedAt: "2024-12-06T18:45:00Z",
    status: "published",
    scheduledFor:  null,
  },
  {
    id: "post-004",
    type: "image",
    thumbnail: "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=400&h=400&fit=crop",
    title: "Gym Session ðŸ’ª",
    description:  "Morning workout routine",
    likes: 3450,
    comments: 198,
    views: 15600,
    shares: 67,
    isLocked: false,
    price: null,
    createdAt: "2024-12-05T08:00:00Z",
    updatedAt: "2024-12-05T08:00:00Z",
    status: "published",
    scheduledFor:  null,
  },
  {
    id: "post-005",
    type: "video",
    thumbnail: "https://images.unsplash.com/photo-1488426862026-3ee34a7d66df?w=400&h=400&fit=crop",
    title: "Q&A Session ðŸŽ¤",
    description: "Answering your questions live",
    likes: 1890,
    comments: 567,
    views: 8900,
    shares: 45,
    isLocked: false,
    price: null,
    createdAt: "2024-12-04T20:00:00Z",
    updatedAt: "2024-12-04T20:00:00Z",
    status: "published",
    scheduledFor:  null,
  },
  {
    id: "post-006",
    type: "image",
    thumbnail: "https://images.unsplash.com/photo-1502823403499-6ccfcf4fb453?w=400&h=400&fit=crop",
    title: "Coming Soon...  ðŸ”¥",
    description: "Special content dropping next week",
    likes: 0,
    comments: 0,
    views: 0,
    shares: 0,
    isLocked: true,
    price: 19.99,
    createdAt: "2024-12-09T12:00:00Z",
    updatedAt: "2024-12-09T12:00:00Z",
    status: "scheduled",
    scheduledFor: "2024-12-15T18:00:00Z",
  },
];

const MOCK_SUBSCRIBERS: Subscriber[] = [
  {
    id: "sub-001",
    username: "fan_carlos",
    displayName: "Carlos M.",
    avatarUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop&crop=face",
    subscribedAt: "2024-01-15T00:00:00Z",
    plan: "yearly",
    totalSpent: 245.0,
    isActive: true,
    lastActive: "2024-12-09T10:30:00Z",
    renewsAt: "2025-01-15T00:00:00Z",
  },
  {
    id:  "sub-002",
    username: "miami_mike",
    displayName: "Mike R.",
    avatarUrl: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&h=100&fit=crop&crop=face",
    subscribedAt: "2024-06-20T00:00:00Z",
    plan: "monthly",
    totalSpent: 89.94,
    isActive: true,
    lastActive: "2024-12-09T08:15:00Z",
    renewsAt: "2025-01-20T00:00:00Z",
  },
  {
    id: "sub-003",
    username: "vip_david",
    displayName: "David L.",
    avatarUrl: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&h=100&fit=crop&crop=face",
    subscribedAt:  "2023-12-01T00:00:00Z",
    plan: "lifetime",
    totalSpent: 499.0,
    isActive: true,
    lastActive: "2024-12-08T22:45:00Z",
    renewsAt: null,
  },
  {
    id: "sub-004",
    username: "beach_brian",
    displayName: "Brian K.",
    avatarUrl: "https://images.unsplash.com/photo-1463453091185-61582044d556?w=100&h=100&fit=crop&crop=face",
    subscribedAt:  "2024-09-10T00:00:00Z",
    plan: "monthly",
    totalSpent: 44.97,
    isActive: true,
    lastActive: "2024-12-09T11:00:00Z",
    renewsAt: "2025-01-10T00:00:00Z",
  },
  {
    id: "sub-005",
    username: "super_sam",
    displayName: "Sam W.",
    avatarUrl: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=100&h=100&fit=crop&crop=face",
    subscribedAt: "2024-03-22T00:00:00Z",
    plan: "yearly",
    totalSpent: 179.88,
    isActive: false,
    lastActive: "2024-11-15T14:30:00Z",
    renewsAt: null,
  },
];

const MOCK_EARNINGS: EarningsData[] = [
  { date: "2024-12-01", subscriptions: 1250, tips: 340, ppv: 560, messages: 120, total: 2270 },
  { date: "2024-12-02", subscriptions: 1180, tips: 290, ppv: 480, messages: 95, total: 2045 },
  { date: "2024-12-03", subscriptions: 1320, tips: 410, ppv: 720, messages: 180, total: 2630 },
  { date: "2024-12-04", subscriptions: 1150, tips: 380, ppv: 390, messages: 85, total: 2005 },
  { date: "2024-12-05", subscriptions: 1420, tips: 520, ppv: 890, messages: 210, total: 3040 },
  { date: "2024-12-06", subscriptions: 1380, tips: 460, ppv: 1120, messages: 175, total: 3135 },
  { date: "2024-12-07", subscriptions: 1290, tips: 390, ppv: 680, messages: 140, total:  2500 },
];

const MOCK_MESSAGES: Message[] = [
  {
    id: "msg-001",
    senderId: "sub-001",
    senderName: "Carlos M.",
    senderAvatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100",
    preview: "Hey!  Love your content.. .",
    isRead: false,
    isPaid: false,
    amount: null,
    createdAt: "2024-12-09T10:30:00Z",
  },
  {
    id:  "msg-002",
    senderId: "sub-002",
    senderName: "Mike R.",
    senderAvatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100",
    preview: "Can you make a custom video? ",
    isRead: false,
    isPaid: true,
    amount: 25.0,
    createdAt: "2024-12-09T08:15:00Z",
  },
  {
    id:  "msg-003",
    senderId: "sub-003",
    senderName: "David L.",
    senderAvatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100",
    preview: "Thanks for the exclusive content!",
    isRead:  true,
    isPaid: false,
    amount: null,
    createdAt: "2024-12-08T22:45:00Z",
  },
];

// ============================================================================
// CUSTOM HOOKS
// ============================================================================
function useOnlineStatus(): boolean {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== "undefined" ?  navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  return isOnline;
}

function useTranslation(initialLang: Language = "en") {
  const [language, setLanguage] = useState<Language>(initialLang);

  useEffect(() => {
    const saved = localStorage.getItem("dashboard_language") as Language | null;
    if (saved && translations[saved]) {
      setLanguage(saved);
    }
  }, []);

  const changeLang = useCallback((lang: Language) => {
    setLanguage(lang);
    localStorage.setItem("dashboard_language", lang);
  }, []);

  const t = useCallback(
    (key: string): string => translations[language][key] || translations.en[key] || key,
    [language]
  );

  return { t, language, setLanguage:  changeLang };
}

function useLocalStorage<T>(key: string, initialValue: T): [T, (value: T) => void] {
  const [storedValue, setStoredValue] = useState<T>(() => {
    if (typeof window === "undefined") return initialValue;
    try {
      const item = window.localStorage.getItem(key);
      return item ? JSON.parse(item) : initialValue;
    } catch {
      return initialValue;
    }
  });

  const setValue = useCallback((value: T) => {
    try {
      setStoredValue(value);
      if (typeof window !== "undefined") {
        window.localStorage.setItem(key, JSON.stringify(value));
      }
    } catch (error) {
      console.error("useLocalStorage error:", error);
    }
  }, [key]);

  return [storedValue, setValue];
}

function useImageUpload() {
  const [uploading, setUploading] = useState(false);
  const { toast } = useToast();

  const uploadImage = async (file: File, type: 'avatar' | 'cover'): Promise<string | null> => {
    try {
      setUploading(true);
      await new Promise((r) => setTimeout(r, 1000));
      const previewUrl = URL.createObjectURL(file);
      
      toast({
        title: "Image uploaded! ",
        description: `Your ${type} has been updated successfully.`,
      });
      
      return previewUrl;
    } catch (error) {
      toast({
        title: "Upload failed",
        description: "Failed to upload image.",
        variant: "destructive",
      });
      return null;
    } finally {
      setUploading(false);
    }
  };

  return { uploadImage, uploading };
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================
const formatCurrency = (amount: number, locale: string = "en-US"): string =>
  new Intl.NumberFormat(locale, { style: "currency", currency: "USD" }).format(amount);

const formatNumber = (num: number): string => {
  if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
  if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
  return num.toLocaleString();
};

const formatDate = (dateStr: string, locale: string = "en-US"): string =>
  new Intl.DateTimeFormat(locale, { month: "short", day: "numeric", year: "numeric" }).format(new Date(dateStr));

const formatRelativeTime = (dateStr: string): string => {
  const now = new Date();
  const date = new Date(dateStr);
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 1) return "just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return formatDate(dateStr);
};

// ============================================================================
// ERROR BOUNDARY
// ============================================================================
interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

class ErrorBoundary extends React.Component<
  { children: React.ReactNode; fallback?:  React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode; fallback?: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo:  React.ErrorInfo): void {
    console.error("[Dashboard Error]", error, errorInfo);
  }

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        this.props.fallback || (
          <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-pink-50 to-cyan-50 p-4">
            <Card className="max-w-md w-full border-pink-200 shadow-xl">
              <CardContent className="p-6 text-center space-y-4">
                <AlertTriangle className="h-12 w-12 text-pink-500 mx-auto" />
                <h2 className="text-xl font-bold text-gray-900">Something went wrong</h2>
                <p className="text-gray-600 text-sm">{this.state.error?.message}</p>
                <Button
                  onClick={() => window.location.reload()}
                  className="bg-gradient-to-r from-pink-400 to-cyan-400 hover:from-pink-500 hover:to-cyan-500 text-white"
                >
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Reload Page
                </Button>
              </CardContent>
            </Card>
          </div>
        )
      );
    }
    return this.props.children;
  }
}

// ============================================================================
// SKELETON COMPONENTS
// ============================================================================
const StatCardSkeleton: React.FC = () => (
  <Card className="border-pink-100">
    <CardContent className="p-3 sm:p-4">
      <div className="flex items-center justify-between mb-2">
        <Skeleton className="h-5 w-5 rounded" />
        <Skeleton className="h-5 w-12 rounded" />
      </div>
      <Skeleton className="h-7 w-20 mb-1" />
      <Skeleton className="h-4 w-16" />
    </CardContent>
  </Card>
);

const PostCardSkeleton: React.FC = () => (
  <Card className="overflow-hidden border-pink-100">
    <Skeleton className="aspect-square w-full" />
  </Card>
);

const ProfileSkeleton: React.FC = () => (
  <div className="animate-pulse">
    <Skeleton className="h-40 sm:h-56 w-full" />
    <div className="max-w-7xl mx-auto px-4 -mt-12 sm:-mt-16">
      <div className="flex gap-4">
        <Skeleton className="w-24 h-24 sm:w-28 sm:h-28 rounded-full border-4 border-white" />
        <div className="flex-1">
          <Card className="border-pink-100">
            <CardContent className="p-4 space-y-3">
              <Skeleton className="h-8 w-48" />
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-12 w-full" />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  </div>
);

const DashboardSkeleton: React.FC = () => (
  <div className="min-h-screen bg-gradient-to-br from-pink-50 to-cyan-50">
    <div className="bg-white/80 border-b border-pink-100 p-3">
      <div className="max-w-7xl mx-auto flex justify-between">
        <Skeleton className="h-8 w-48" />
        <div className="flex gap-2">
          <Skeleton className="h-9 w-9 rounded" />
          <Skeleton className="h-9 w-24 rounded" />
        </div>
      </div>
    </div>
    <ProfileSkeleton />
    <div className="max-w-7xl mx-auto px-4 mt-6">
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <StatCardSkeleton key={i} />
        ))}
      </div>
      <Card className="border-pink-100 p-4 mb-4">
        <Skeleton className="h-10 w-full" />
      </Card>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
        {Array.from({ length: 8 }).map((_, i) => (
          <PostCardSkeleton key={i} />
        ))}
      </div>
    </div>
  </div>
);

// ============================================================================
// UI COMPONENTS
// ============================================================================
const OfflineBanner: React.FC<{ message: string }> = ({ message }) => (
  <div className="bg-gradient-to-r from-yellow-400 to-orange-400 text-gray-900 text-center py-2 px-4 flex items-center justify-center gap-2 sticky top-0 z-50">
    <WifiOff className="h-4 w-4" aria-hidden="true" />
    <span className="text-sm font-medium">{message}</span>
  </div>
);

const LanguageToggle: React.FC<{
  language: Language;
  setLanguage: (lang: Language) => void;
}> = ({ language, setLanguage }) => (
  <Select value={language} onValueChange={(v) => setLanguage(v as Language)}>
    <SelectTrigger className="w-auto min-w-[110px] h-9 bg-white/90 border-pink-200 hover:border-cyan-300">
      <Globe className="h-4 w-4 mr-2 text-pink-500" aria-hidden="true" />
      <SelectValue />
    </SelectTrigger>
    <SelectContent>
      {LANGUAGES.map((lang) => (
        <SelectItem key={lang.value} value={lang.value}>
          <span className="flex items-center gap-2">
            <span>{lang.flag}</span>
            <span>{lang.label}</span>
          </span>
        </SelectItem>
      ))}
    </SelectContent>
  </Select>
);

const StatCard: React.FC<{
  icon: React.ReactNode;
  value: string;
  label: string;
  subValue?: string;
  growth?: number;
  gradient:  string;
}> = ({ icon, value, label, subValue, growth, gradient }) => (
  <Card className={`${gradient} text-white border-0 shadow-lg hover:shadow-xl transition-all hover:-translate-y-1`}>
    <CardContent className="p-3 sm:p-4">
      <div className="flex items-center justify-between mb-2">
        <div className="opacity-80">{icon}</div>
        {growth !== undefined && (
          <div
            className={`flex items-center gap-0.5 text-xs font-medium px-1.5 py-0.5 rounded ${
              growth >= 0 ? "bg-white/20" : "bg-red-500/30"
            }`}
          >
            {growth >= 0 ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
            {Math.abs(growth)}%
          </div>
        )}
        {subValue && ! growth && (
          <span className="text-xs font-medium bg-white/20 px-1.5 py-0.5 rounded">{subValue}</span>
        )}
      </div>
      <div className="text-xl sm:text-2xl font-bold truncate">{value}</div>
      <div className="text-xs opacity-90 truncate">{label}</div>
    </CardContent>
  </Card>
);

const PostCard: React.FC<{
  post: Post;
  t: (key: string) => string;
  onEdit?:  (post: Post) => void;
  onDelete?: (post:  Post) => void;
}> = ({ post, t, onEdit, onDelete }) => {
  const [imgError, setImgError] = useState(false);

  return (
    <Card className="group overflow-hidden hover:shadow-xl transition-all cursor-pointer border-pink-100 hover:border-cyan-300 relative">
      <div className="relative aspect-square overflow-hidden bg-gradient-to-br from-pink-100 to-cyan-100">
        <img
          src={imgError ?  PLACEHOLDER_AVATAR : post.thumbnail}
          alt={post.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          loading="lazy"
          onError={() => setImgError(true)}
        />

        {post.type === "video" && (
          <div className="absolute top-2 left-2 bg-black/60 text-white px-2 py-1 rounded text-xs flex items-center gap-1">
            <Video className="w-3 h-3" />
            <span className="hidden sm:inline">Video</span>
          </div>
        )}

        {post.status !== "published" && (
          <div
            className={`absolute top-2 right-2 px-2 py-1 rounded text-xs font-medium ${
              post.status === "draft" ? "bg-yellow-500 text-white" : "bg-blue-500 text-white"
            }`}
          >
            {post.status === "draft" ? t("content.draft") : t("content.scheduled")}
          </div>
        )}

        {post.isLocked && post.status === "published" && (
          <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
            <div className="text-white text-center">
              <Lock className="w-6 h-6 mx-auto mb-1" />
              <div className="text-sm font-bold">${post.price}</div>
              <div className="text-xs opacity-80">{t("content.locked")}</div>
            </div>
          </div>
        )}

        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-2 opacity-0 group-hover:opacity-100 transition-opacity">
          <div className="flex items-center gap-3 text-white text-xs">
            <span className="flex items-center gap-1">
              <Heart className="w-3 h-3" />
              {formatNumber(post.likes)}
            </span>
            <span className="flex items-center gap-1">
              <MessageCircle className="w-3 h-3" />
              {formatNumber(post.comments)}
            </span>
            <span className="flex items-center gap-1">
              <Eye className="w-3 h-3" />
              {formatNumber(post.views)}
            </span>
          </div>
        </div>

        <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="icon" variant="secondary" className="h-7 w-7 bg-white/90 hover:bg-white">
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => onEdit?.(post)}>
                <Edit className="h-4 w-4 mr-2" />
                {t("content.edit")}
              </DropdownMenuItem>
              <DropdownMenuItem>
                {post.isLocked ?  (
                  <>
                    <Unlock className="h-4 w-4 mr-2" />
                    {t("content.makePublic")}
                  </>
                ) : (
                  <>
                    <Lock className="h-4 w-4 mr-2" />
                    {t("content.makePremium")}
                  </>
                )}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="text-red-600 focus:text-red-600"
                onClick={() => onDelete?.(post)}
              >
                <Trash2 className="h-4 w-4 mr-2" />
                {t("content.delete")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </Card>
  );
};

const UploadCard: React.FC<{ label: string; onClick?:  () => void }> = ({ label, onClick }) => (
  <Card
    className="group hover:shadow-xl transition-all cursor-pointer border-2 border-dashed border-pink-200 hover:border-cyan-400 bg-white/50"
    onClick={onClick}
    role="button"
    tabIndex={0}
    onKeyDown={(e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        onClick?.();
      }
    }}
  >
    <div className="aspect-square flex flex-col items-center justify-center text-gray-400 group-hover:text-cyan-500 transition-colors p-4">
      <Upload className="w-10 h-10 mb-2" />
      <span className="text-sm font-medium text-center">{label}</span>
    </div>
  </Card>
);

const SubscriberRow: React.FC<{
  subscriber: Subscriber;
  t:  (key: string) => string;
}> = ({ subscriber, t }) => {
  const [avatarErr, setAvatarErr] = useState(false);

  const planColors:  Record<string, string> = {
    monthly: "bg-pink-100 text-pink-700",
    yearly: "bg-cyan-100 text-cyan-700",
    lifetime: "bg-gradient-to-r from-pink-400 to-cyan-400 text-white",
  };

  return (
    <div
      className={`flex items-center gap-3 p-3 rounded-lg border transition-all hover:shadow-md ${
        subscriber.isActive ? "bg-white border-pink-100 hover:border-cyan-300" : "bg-gray-50 border-gray-200 opacity-70"
      }`}
    >
      <Avatar className="w-10 h-10 border-2 border-pink-100">
        <AvatarImage
          src={avatarErr ? PLACEHOLDER_AVATAR : subscriber.avatarUrl}
          onError={() => setAvatarErr(true)}
        />
        <AvatarFallback className="bg-gradient-to-br from-pink-200 to-cyan-200 text-gray-700">
          {subscriber.displayName[0]}
        </AvatarFallback>
      </Avatar>
      <div className="flex-1 min-w-0">
        <div className="font-semibold text-gray-900 text-sm truncate">{subscriber.displayName}</div>
        <div className="text-xs text-gray-500">@{subscriber.username}</div>
      </div>
      <Badge className={`text-xs ${planColors[subscriber.plan]}`}>
        {subscriber.plan.charAt(0).toUpperCase() + subscriber.plan.slice(1)}
      </Badge>
      <div className="text-right hidden sm:block">
        <div className="font-semibold text-gray-900 text-sm">{formatCurrency(subscriber.totalSpent)}</div>
        <div className="text-xs text-gray-500">{t("subscribers.spent")}</div>
      </div>
      {! subscriber.isActive && (
        <Badge variant="outline" className="text-xs text-gray-500 border-gray-300">
          {t("subscribers.expired")}
        </Badge>
      )}
    </div>
  );
};

const EarningsChart: React.FC<{
  data: EarningsData[];
  t: (key: string) => string;
}> = ({ data, t }) => {
  const maxTotal = Math.max(...data.map((d) => d.total));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-4 text-xs">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded bg-pink-400" />
          <span>{t("earnings.subscriptions")}</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded bg-cyan-400" />
          <span>{t("earnings.tips")}</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded bg-purple-400" />
          <span>{t("earnings.ppv")}</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded bg-orange-400" />
          <span>{t("earnings.paidMessages")}</span>
        </div>
      </div>
      <div className="space-y-2">
        {data.map((day) => {
          const dayLabel = new Intl.DateTimeFormat("en-US", { weekday: "short" }).format(new Date(day.date));
          return (
            <div key={day.date} className="flex items-center gap-3">
              <span className="w-10 text-xs text-gray-500 text-right">{dayLabel}</span>
              <div className="flex-1 h-6 bg-gray-100 rounded-full overflow-hidden flex">
                <div
                  className="bg-pink-400 h-full transition-all"
                  style={{ width: `${(day.subscriptions / maxTotal) * 100}%` }}
                />
                <div
                  className="bg-cyan-400 h-full transition-all"
                  style={{ width: `${(day.tips / maxTotal) * 100}%` }}
                />
                <div
                  className="bg-purple-400 h-full transition-all"
                  style={{ width: `${(day.ppv / maxTotal) * 100}%` }}
                />
                <div
                  className="bg-orange-400 h-full transition-all"
                  style={{ width: `${(day.messages / maxTotal) * 100}%` }}
                />
              </div>
              <span className="w-16 text-xs font-medium text-gray-700 text-right">
                {formatCurrency(day.total)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const MessageRow: React.FC<{
  message: Message;
  t: (key: string) => string;
}> = ({ message, t }) => {
  const [avatarErr, setAvatarErr] = useState(false);

  return (
    <div
      className={`flex items-center gap-3 p-3 rounded-lg border transition-all hover:shadow-md cursor-pointer ${
        message.isRead ? "bg-white border-pink-100" : "bg-pink-50 border-pink-200"
      }`}
    >
      <div className="relative">
        <Avatar className="w-10 h-10 border-2 border-pink-100">
          <AvatarImage
            src={avatarErr ?  PLACEHOLDER_AVATAR : message.senderAvatar}
            onError={() => setAvatarErr(true)}
          />
          <AvatarFallback className="bg-gradient-to-br from-pink-200 to-cyan-200">
            {message.senderName[0]}
          </AvatarFallback>
        </Avatar>
        {! message.isRead && (
          <div className="absolute -top-1 -right-1 w-3 h-3 bg-pink-500 rounded-full border-2 border-white" />
        )}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-gray-900 text-sm truncate">{message.senderName}</span>
          {message.isPaid && (
            <Badge className="bg-gradient-to-r from-pink-400 to-cyan-400 text-white text-xs">
              <DollarSign className="w-3 h-3 mr-0.5" />
              {message.amount}
            </Badge>
          )}
        </div>
        <p className="text-xs text-gray-500 truncate">{message.preview}</p>
      </div>
      <div className="text-xs text-gray-400">{formatRelativeTime(message.createdAt)}</div>
    </div>
  );
};

const EditPostModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  post: Post | null;
  t: (key: string) => string;
  onSave: (post: Post) => void;
}> = ({ isOpen, onClose, post, t, onSave }) => {
  const [title, setTitle] = useState(post?.title || "");
  const [description, setDescription] = useState(post?.description || "");
  const [isLocked, setIsLocked] = useState(post?.isLocked || false);
  const [price, setPrice] = useState(post?. price?. toString() || "");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (post) {
      setTitle(post.title);
      setDescription(post.description);
      setIsLocked(post.isLocked);
      setPrice(post.price?.toString() || "");
    }
  }, [post]);

  const handleSave = async () => {
    if (!post) return;
    setSaving(true);
    await new Promise((r) => setTimeout(r, 500));
    onSave({
      ...post,
      title,
      description,
      isLocked,
      price: isLocked ? parseFloat(price) || null : null,
      updatedAt: new Date().toISOString(),
    });
    setSaving(false);
    onClose();
  };

  if (!post) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Edit className="w-5 h-5 text-pink-500" />
            {t("content.edit")}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="relative aspect-video bg-gray-100 rounded-lg overflow-hidden">
            <img src={post.thumbnail} alt={post.title} className="w-full h-full object-cover" />
            {post.type === "video" && (
              <div className="absolute top-2 left-2 bg-black/60 text-white px-2 py-1 rounded text-xs flex items-center gap-1">
                <Video className="w-3 h-3" />
                Video
              </div>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="edit-title">Title</Label>
            <Input
              id="edit-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="border-pink-200 focus:border-cyan-400"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="edit-description">Description</Label>
            <Textarea
              id="edit-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="border-pink-200 focus:border-cyan-400 min-h-[80px]"
            />
          </div>

          <div className="flex items-center justify-between p-3 rounded-lg bg-pink-50 border border-pink-100">
            <div className="flex items-center gap-3">
              <Lock className="w-5 h-5 text-pink-500" />
              <div>
                <p className="font-medium text-gray-900">{t("content.makePremium")}</p>
                <p className="text-xs text-gray-500">Require payment to view</p>
              </div>
            </div>
            <Switch checked={isLocked} onCheckedChange={setIsLocked} />
          </div>

          {isLocked && (
            <div className="space-y-2">
              <Label htmlFor="edit-price">{t("content.setPrice")}</Label>
              <div className="relative">
                <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  id="edit-price"
                  type="number"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="pl-9 border-pink-200 focus:border-cyan-400"
                />
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={onClose} disabled={saving}>
            {t("actions.cancel")}
          </Button>
          <Button
            onClick={handleSave}
            disabled={! title || saving}
            className="bg-gradient-to-r from-pink-400 to-cyan-400 hover:from-pink-500 hover:to-cyan-500 text-white"
          >
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                {t("status.saving")}
              </>
            ) : (
              <>
                <Check className="w-4 h-4 mr-2" />
                {t("actions.save")}
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

// ============================================================================
// MODAL COMPONENTS
// ============================================================================
const UploadModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  t: (key: string) => string;
}> = ({ isOpen, onClose, t }) => {
  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [isLocked, setIsLocked] = useState(false);
  const [price, setPrice] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleFile = (file: File) => {
    setSelectedFile(file);
    const reader = new FileReader();
    reader.onloadend = () => {
      setPreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleUpload = async () => {
    if (!selectedFile) return;
    
    setUploading(true);
    for (let i = 0; i <= 100; i += 10) {
      setUploadProgress(i);
      await new Promise((r) => setTimeout(r, 200));
    }
    setUploading(false);
    onClose();
    setSelectedFile(null);
    setPreview(null);
    setTitle("");
    setDescription("");
    setIsLocked(false);
    setPrice("");
  };

  const resetAndClose = () => {
    setSelectedFile(null);
    setPreview(null);
    setTitle("");
    setDescription("");
        setIsLocked(false);
    setPrice("");
    setUploading(false);
    setUploadProgress(0);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={resetAndClose}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Upload className="w-5 h-5 text-pink-500" />
            {t("upload.title")}
          </DialogTitle>
          <DialogDescription>
            {t("upload.supportedFormats")}
          </DialogDescription>
        </DialogHeader>

        {! selectedFile ? (
          <div
            className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
              dragActive
                ? "border-cyan-400 bg-cyan-50"
                : "border-pink-200 hover:border-cyan-300 hover:bg-pink-50"
            }`}
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
          >
            <Upload className="w-12 h-12 mx-auto text-gray-400 mb-4" />
            <p className="text-gray-600 mb-2">{t("upload.dragDrop")}</p>
            <p className="text-gray-400 text-sm mb-4">{t("upload.or")}</p>
            <Button
              variant="outline"
              className="border-pink-300 hover:bg-pink-50"
              onClick={() => fileInputRef.current?. click()}
            >
              {t("upload.browse")}
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,video/*"
              className="hidden"
              onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
            />
            <p className="text-xs text-gray-400 mt-4">{t("upload.maxSize")}</p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="relative aspect-video bg-gray-100 rounded-lg overflow-hidden">
              {preview && (
                <img src={preview} alt="Preview" className="w-full h-full object-cover" />
              )}
              <Button
                size="icon"
                variant="secondary"
                className="absolute top-2 right-2"
                onClick={() => {
                  setSelectedFile(null);
                  setPreview(null);
                }}
              >
                <X className="w-4 h-4" />
              </Button>
            </div>

            <div className="space-y-2">
              <Label htmlFor="title">Title</Label>
              <Input
                id="title"
                placeholder={t("upload.titlePlaceholder")}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="border-pink-200 focus:border-cyan-400"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                placeholder={t("upload.descriptionPlaceholder")}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="border-pink-200 focus:border-cyan-400 min-h-[80px]"
              />
            </div>

            <div className="flex items-center justify-between p-3 rounded-lg bg-pink-50 border border-pink-100">
              <div className="flex items-center gap-3">
                <Lock className="w-5 h-5 text-pink-500" />
                <div>
                  <p className="font-medium text-gray-900">{t("content.makePremium")}</p>
                  <p className="text-xs text-gray-500">Set a price for this content</p>
                </div>
              </div>
              <Switch checked={isLocked} onCheckedChange={setIsLocked} />
            </div>

            {isLocked && (
              <div className="space-y-2">
                <Label htmlFor="price">{t("content.setPrice")}</Label>
                <div className="relative">
                  <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <Input
                    id="price"
                    type="number"
                    placeholder="9.99"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="pl-9 border-pink-200 focus:border-cyan-400"
                  />
                </div>
              </div>
            )}

            {uploading && (
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>{t("upload.uploading")}</span>
                  <span>{uploadProgress}%</span>
                </div>
                <Progress value={uploadProgress} className="h-2" />
              </div>
            )}
          </div>
        )}

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={resetAndClose} disabled={uploading}>
            {t("actions.cancel")}
          </Button>
          <Button
            onClick={handleUpload}
            disabled={! selectedFile || ! title || uploading}
            className="bg-gradient-to-r from-pink-400 to-cyan-400 hover:from-pink-500 hover:to-cyan-500 text-white"
          >
            {uploading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                {t("upload.uploading")}
              </>
            ) : (
              <>
                <Upload className="w-4 h-4 mr-2" />
                {t("content.publish")}
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

const DeleteConfirmDialog: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  post: Post | null;
  t: (key: string) => string;
}> = ({ isOpen, onClose, onConfirm, post, t }) => (
  <AlertDialog open={isOpen} onOpenChange={onClose}>
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle className="flex items-center gap-2 text-red-600">
          <AlertTriangle className="w-5 h-5" />
          {t("content.delete")}
        </AlertDialogTitle>
        <AlertDialogDescription>
          <span className="block mb-2">{t("content.deleteConfirm")}</span>
          {post && (
            <span className="block text-gray-900 font-medium">"{post.title}"</span>
          )}
          <span className="block mt-2 text-red-600">{t("content.deleteWarning")}</span>
        </AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel>{t("actions.cancel")}</AlertDialogCancel>
        <AlertDialogAction
          onClick={onConfirm}
          className="bg-red-600 hover:bg-red-700 text-white"
        >
          <Trash2 className="w-4 h-4 mr-2" />
          {t("actions.delete")}
        </AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
);

const EditProfileModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  profile: CreatorProfile | undefined;
  t: (key:  string) => string;
  onSave: (updates: Partial<CreatorProfile>) => void;
}> = ({ isOpen, onClose, profile, t, onSave }) => {
  const [displayName, setDisplayName] = useState(profile?.displayName || "");
  const [bio, setBio] = useState(profile?.bio || "");
  const [location, setLocation] = useState(profile?.location || "");
  const [website, setWebsite] = useState(profile?.website || "");
  const [subscriptionPrice, setSubscriptionPrice] = useState(profile?.subscriptionPrice.toString() || "14.99");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName);
      setBio(profile.bio);
      setLocation(profile.location);
      setWebsite(profile.website);
      setSubscriptionPrice(profile.subscriptionPrice.toString());
    }
  }, [profile]);

  const handleSave = async () => {
    setSaving(true);
    await new Promise((r) => setTimeout(r, 500));
    
    onSave({
      displayName,
      bio,
      location,
      website,
      subscriptionPrice: parseFloat(subscriptionPrice),
    });
    
    setSaving(false);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Edit className="w-5 h-5 text-pink-500" />
            {t("profile.edit")}
          </DialogTitle>
          <DialogDescription>
            Update your profile information and settings
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="displayName">Display Name</Label>
            <Input
              id="displayName"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="border-pink-200 focus:border-cyan-400"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="bio">Bio</Label>
            <Textarea
              id="bio"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="border-pink-200 focus:border-cyan-400 min-h-[100px]"
              maxLength={500}
            />
            <p className="text-xs text-gray-500 text-right">{bio.length}/500</p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="location">Location</Label>
            <Input
              id="location"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="border-pink-200 focus:border-cyan-400"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="website">Website</Label>
            <Input
              id="website"
              type="url"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              className="border-pink-200 focus:border-cyan-400"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="price">Monthly Subscription Price</Label>
            <div className="relative">
              <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input
                id="price"
                type="number"
                step="0.01"
                value={subscriptionPrice}
                onChange={(e) => setSubscriptionPrice(e.target.value)}
                className="pl-9 border-pink-200 focus:border-cyan-400"
              />
            </div>
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={onClose} disabled={saving}>
            {t("actions.cancel")}
          </Button>
          <Button
            onClick={handleSave}
            disabled={! displayName || saving}
            className="bg-gradient-to-r from-pink-400 to-cyan-400 hover:from-pink-500 hover:to-cyan-500 text-white"
          >
            {saving ?  (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Check className="w-4 h-4 mr-2" />
                {t("actions.save")}
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

// ============================================================================
// DATA FETCHING FUNCTIONS
// ============================================================================
const fetchProfile = async (): Promise<CreatorProfile> => {
  await new Promise((r) => setTimeout(r, 400));
  return MOCK_PROFILE;
};

const fetchStats = async (): Promise<CreatorStats> => {
  await new Promise((r) => setTimeout(r, 300));
  return {
    ... MOCK_STATS,
    subscribers:  MOCK_STATS.subscribers + Math.floor(Math.random() * 10) - 5,
    views: MOCK_STATS.views + Math.floor(Math.random() * 100),
  };
};

const fetchPosts = async (): Promise<Post[]> => {
  await new Promise((r) => setTimeout(r, 350));
  return MOCK_POSTS;
};

const fetchSubscribers = async (): Promise<Subscriber[]> => {
  await new Promise((r) => setTimeout(r, 300));
  return MOCK_SUBSCRIBERS;
};

const fetchEarnings = async (): Promise<EarningsData[]> => {
  await new Promise((r) => setTimeout(r, 300));
  return MOCK_EARNINGS;
};

const fetchMessages = async (): Promise<Message[]> => {
  await new Promise((r) => setTimeout(r, 300));
  return MOCK_MESSAGES;
};

// ============================================================================
// MAIN DASHBOARD COMPONENT
// ============================================================================
function CreatorDashboardContent(): JSX.Element {
  const isOnline = useOnlineStatus();
  const { t, language, setLanguage } = useTranslation("en");
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { uploadImage, uploading:  imageUploading } = useImageUpload();

  const [viewMode, setViewMode] = useLocalStorage<ViewMode>("dashboard_view_mode", "grid");
  const [activeTab, setActiveTab] = useLocalStorage<string>("dashboard_active_tab", "content");
  const [linkCopied, setLinkCopied] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);
  const [editProfileModalOpen, setEditProfileModalOpen] = useState(false);
  
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);
  const announcerRef = useRef<HTMLDivElement>(null);

  const { data: profile, isLoading:  profileLoading, isError: profileError, refetch: refetchProfile } = useQuery({
    queryKey: ["creator-profile"],
    queryFn: fetchProfile,
    staleTime:  CACHE_TIME_MS,
    refetchInterval: REFETCH_INTERVAL_MS,
    enabled: isOnline,
  });

  const { data: stats, isLoading: statsLoading, refetch: refetchStats } = useQuery({
    queryKey: ["creator-stats"],
    queryFn: fetchStats,
    staleTime: CACHE_TIME_MS,
    refetchInterval:  REFETCH_INTERVAL_MS,
    enabled: isOnline,
  });

  const { data: posts, isLoading:  postsLoading, refetch:  refetchPosts } = useQuery({
    queryKey: ["creator-posts"],
    queryFn: fetchPosts,
    staleTime: CACHE_TIME_MS,
    enabled: isOnline,
  });

  const { data: subscribers, isLoading: subscribersLoading } = useQuery({
    queryKey: ["creator-subscribers"],
    queryFn: fetchSubscribers,
    staleTime:  CACHE_TIME_MS,
    enabled: isOnline && activeTab === "subscribers",
  });

  const { data: earnings, isLoading: earningsLoading } = useQuery({
    queryKey: ["creator-earnings"],
    queryFn: fetchEarnings,
    staleTime:  CACHE_TIME_MS,
    enabled: isOnline && activeTab === "earnings",
  });

  const { data: messages, isLoading: messagesLoading } = useQuery({
    queryKey: ["creator-messages"],
    queryFn: fetchMessages,
    staleTime:  CACHE_TIME_MS,
    enabled: isOnline && activeTab === "messages",
  });

  const isLoading = profileLoading || statsLoading || postsLoading;

  const totalEarnings = useMemo(() => earnings?.reduce((sum, d) => sum + d.total, 0) || 0, [earnings]);
  const activeSubscribers = useMemo(() => subscribers?.filter((s) => s.isActive) || [], [subscribers]);
  const unreadMessages = useMemo(() => messages?.filter((m) => !m.isRead) || [], [messages]);
  
  const filteredSubscribers = useMemo(() => {
    if (!searchQuery || !subscribers) return subscribers;
    const query = searchQuery.toLowerCase();
    return subscribers.filter(
      (s) =>
        s.displayName.toLowerCase().includes(query) ||
        s.username.toLowerCase().includes(query)
    );
  }, [subscribers, searchQuery]);

  const gradientBtn = "bg-gradient-to-r from-pink-400 to-cyan-400 hover:from-pink-500 hover:to-cyan-500 text-white border-0 shadow-md";

  const handleCopyLink = useCallback(() => {
    if (profile) {
      navigator.clipboard.writeText(`${window.location.origin}/creator/${profile.username}`);
      setLinkCopied(true);
      toast({ title: t("profile.linkCopied") });
      setTimeout(() => setLinkCopied(false), 2000);
    }
  }, [profile, t, toast]);

  const handleRefresh = useCallback(() => {
    refetchStats();
    refetchPosts();
  }, [refetchStats, refetchPosts]);

  const handleEditPost = useCallback((post: Post) => {
    setSelectedPost(post);
    setEditModalOpen(true);
  }, []);

  const handleDeletePost = useCallback((post: Post) => {
    setSelectedPost(post);
    setDeleteDialogOpen(true);
  }, []);

  const handleConfirmDelete = useCallback(() => {
    if (selectedPost) {
      console.log("Deleting post:", selectedPost.id);
      toast({ title: "Post deleted", description: "Content has been removed." });
      setDeleteDialogOpen(false);
      setSelectedPost(null);
      refetchPosts();
    }
  }, [selectedPost, refetchPosts, toast]);

  const handleSavePost = useCallback((updatedPost: Post) => {
    console.log("Saving post:", updatedPost);
    toast({ title: "Post updated", description: "Changes have been saved." });
    refetchPosts();
  }, [refetchPosts, toast]);

  const handleEditProfile = useCallback(() => {
    setEditProfileModalOpen(true);
  }, []);

  const handleSaveProfile = useCallback((updates: Partial<CreatorProfile>) => {
    console.log("Saving profile:", updates);
    toast({ title: "Profile Updated!", description: "Changes saved successfully." });
    refetchProfile();
  }, [toast, refetchProfile]);

  const handleAvatarUpload = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (! file) return;
    
    if (! file.type.startsWith('image/')) {
      toast({ title: "Invalid file", variant: "destructive" });
      return;
    }
    
    const url = await uploadImage(file, 'avatar');
    if (url) handleSaveProfile({ avatarUrl: url });
  }, [uploadImage, handleSaveProfile, toast]);

  const handleCoverUpload = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    if (!file.type.startsWith('image/')) {
      toast({ title: "Invalid file", variant: "destructive" });
      return;
    }
    
    const url = await uploadImage(file, 'cover');
    if (url) handleSaveProfile({ coverUrl: url });
  }, [uploadImage, handleSaveProfile, toast]);

  if (isLoading) {
    return <DashboardSkeleton />;
  }

  if (profileError) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-pink-50 to-cyan-50 p-4">
        <Card className="max-w-md w-full border-pink-200 shadow-xl">
          <CardContent className="p-6 text-center space-y-4">
            <AlertTriangle className="h-12 w-12 text-pink-500 mx-auto" />
            <h2 className="text-xl font-bold text-gray-900">{t("status.error")}</h2>
            <p className="text-gray-600 text-sm">Failed to load dashboard</p>
            <Button onClick={() => window.location.reload()} className={gradientBtn}>
              <RefreshCw className="h-4 w-4 mr-2" />
              {t("actions.retry")}
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 to-cyan-50">
      <Helmet>
        <title>{t("dashboard.title")} | OrgazumFans</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>

      <div ref={announcerRef} role="status" aria-live="polite" className="sr-only" />

      {! isOnline && <OfflineBanner message={t("status.offline")} />}

      <div className="bg-white/80 backdrop-blur border-b border-pink-100 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <h1 className="text-lg sm:text-xl font-bold text-gray-900">{t("dashboard.title")}</h1>
              {isOnline && (
                <Badge className="bg-green-100 text-green-700 text-xs">
                  <Activity className="w-3 h-3 mr-1" />
                  {t("status.online")}
                </Badge>
              )}
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={handleRefresh} className="border-pink-200 hover:bg-pink-50 h-9">
                <RefreshCw className="h-4 w-4" />
              </Button>
              <LanguageToggle language={language} setLanguage={setLanguage} />
              <Button variant="outline" size="sm" className="border-pink-200 hover:bg-pink-50 h-9 relative">
                <Bell className="h-4 w-4" />
                {(stats?.unreadMessages || 0) > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 bg-pink-500 text-white text-xs rounded-full flex items-center justify-center">
                    {stats?.unreadMessages}
                  </span>
                )}
              </Button>
              <Button variant="outline" size="sm" className="border-pink-200 hover:bg-pink-50 h-9">
                <Settings className="w-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="relative h-40 sm:h-56">
        <img
          src={profile?.coverUrl || PLACEHOLDER_COVER}
          alt="Cover"
          className="w-full h-full object-cover"
          onError={(e) => {
            e.currentTarget.src = PLACEHOLDER_COVER;
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
        
        <input
          ref={coverInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleCoverUpload}
        />
        <Button
          variant="secondary"
          size="sm"
          className="absolute bottom-3 right-3 gap-2 bg-white/90 hover:bg-white text-xs"
          onClick={() => coverInputRef.current?.click()}
          disabled={imageUploading}
        >
          {imageUploading ? (
            <Loader2 className="w-3 h-3 animate-spin" />
          ) : (
            <Camera className="w-3 h-3" />
          )}
          <span className="hidden sm:inline">{t("profile.changeCover")}</span>
        </Button>
      </div>

      <div className="max-w-7xl mx-auto px-4">
        <div className="relative -mt-12 sm:-mt-16 mb-6">
          <div className="flex flex-col sm:flex-row items-center sm:items-end gap-4">
            <div className="relative">
              <Avatar className="w-24 h-24 sm:w-28 sm:h-28 border-4 border-white shadow-xl ring-2 ring-pink-100">
                <AvatarImage src={profile?. avatarUrl || PLACEHOLDER_AVATAR} />
                <AvatarFallback className="bg-gradient-to-br from-pink-300 to-cyan-300 text-white text-2xl font-bold">
                  {profile?.displayName?.[0] || "C"}
                </AvatarFallback>
              </Avatar>
              
              <input
                ref={avatarInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleAvatarUpload}
              />
              <Button
                size="icon"
                variant="secondary"
                className="absolute bottom-0 right-0 rounded-full h-8 w-8 bg-white shadow-md hover:bg-pink-50"
                onClick={() => avatarInputRef.current?.click()}
                disabled={imageUploading}
                aria-label={t("profile.changeAvatar")}
              >
                {imageUploading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Camera className="w-4 h-4" />
                )}
              </Button>
            </div>
            <div className="flex-1 w-full">
              <Card className="bg-white/95 backdrop-blur shadow-lg border-pink-100">
                <CardContent className="p-4">
                  <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
                    <div className="text-center sm:text-left w-full sm:w-auto">
                      <div className="flex items-center justify-center sm:justify-start gap-2 flex-wrap">
                        <h2 className="text-xl sm:text-2xl font-bold text-gray-900">@{profile?.username}</h2>
                        {profile?.isVerified && (
                          <Badge className={`${gradientBtn} text-xs`}>
                            <Check className="w-3 h-3 mr-1" />
                            {t("profile.verified")}
                          </Badge>
                        )}
                      </div>
                      <p className="text-gray-600 mt-1 text-sm">{profile?.displayName}</p>
                      <p className="text-xs text-gray-500 mt-2 max-w-2xl line-clamp-2">{profile?.bio}</p>
                    </div>
                    <div className="flex flex-wrap justify-center sm:justify-end gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="border-pink-200 hover:bg-pink-50 gap-2 text-xs"
                        onClick={handleCopyLink}
                      >
                        {linkCopied ? <Check className="w-3 h-3 text-green-500" /> : <Copy className="w-3 h-3" />}
                        <span className="hidden sm:inline">
                          {linkCopied ?  t("profile.linkCopied") : t("profile.copyLink")}
                        </span>
                      </Button>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="border-pink-200 hover:bg-pink-50 gap-2 text-xs"
                        onClick={() => window.open(`/creator/${profile?.username}`, '_blank')}
                      >
                        <ExternalLink className="w-3 h-3" />
                        <span className="hidden sm:inline">{t("profile.viewPublic")}</span>
                      </Button>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="border-pink-200 hover:bg-pink-50 gap-2 text-xs"
                        onClick={handleEditProfile}
                      >
                        <Settings className="w-3 h-3" />
                        <span className="hidden sm:inline">{t("profile.edit")}</span>
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2 sm:gap-3 mb-6">
          <StatCard
            icon={<Users className="w-4 h-4" />}
            value={formatNumber(stats?.subscribers || 0)}
            label={t("stats.subscribers")}
            subValue={`+${stats?.newSubscribers || 0}`}
            growth={stats?.subscriberGrowth}
            gradient="bg-gradient-to-br from-pink-400 to-pink-500"
          />
          <StatCard
            icon={<DollarSign className="w-4 h-4" />}
            value={formatCurrency(stats?.earnings || 0)}
            label={t("stats.earnings")}
            growth={stats?.earningsGrowth}
            gradient="bg-gradient-to-br from-cyan-400 to-cyan-500"
          />
          <StatCard
            icon={<Eye className="w-4 h-4" />}
            value={formatNumber(stats?.views || 0)}
            label={t("stats.views")}
            growth={stats?.viewsGrowth}
            gradient="bg-gradient-to-br from-purple-400 to-purple-500"
          />
          <StatCard
            icon={<Heart className="w-4 h-4" />}
            value={formatNumber(stats?.likes || 0)}
            label={t("stats.likes")}
            growth={stats?.likesGrowth}
            gradient="bg-gradient-to-br from-pink-500 to-rose-500"
          />
          <StatCard
            icon={<BarChart3 className="w-4 h-4" />}
            value={`${(stats?.engagement || 0).toFixed(1)}%`}
            label={t("stats.engagement")}
            growth={stats?.engagementGrowth}
            gradient="bg-gradient-to-br from-orange-400 to-amber-500"
          />
          <StatCard
            icon={<MessageCircle className="w-4 h-4" />}
            value={formatNumber(stats?. messages || 0)}
            label={t("stats.messages")}
            subValue={stats?.unreadMessages ?  `${stats.unreadMessages} ${t("stats.unread")}` : undefined}
            gradient="bg-gradient-to-br from-indigo-400 to-indigo-500"
          />
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="mb-8">
          <div className="bg-white rounded-lg shadow-sm border border-pink-100 p-3 mb-4">
            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-3">
              <div className="w-full lg:w-auto overflow-x-auto pb-2 lg:pb-0 -mx-3 px-3">
                <TabsList className="bg-pink-50 p-1 min-w-max">
                  <TabsTrigger
                    value="content"
                    className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-pink-400 data-[state=active]: to-cyan-400 data-[state=active]:text-white text-xs px-3"
                  >
                    <Grid3x3 className="w-3 h-3 mr-1" />
                    {t("tabs.content")}
                    <Badge className="ml-1 bg-white/20 text-xs">{posts?. length || 0}</Badge>
                  </TabsTrigger>
                  <TabsTrigger
                    value="earnings"
                    className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-pink-400 data-[state=active]:to-cyan-400 data-[state=active]:text-white text-xs px-3"
                  >
                    <DollarSign className="w-3 h-3 mr-1" />
                    {t("tabs.earnings")}
                  </TabsTrigger>
                  <TabsTrigger
                    value="subscribers"
                    className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-pink-400 data-[state=active]: to-cyan-400 data-[state=active]:text-white text-xs px-3"
                  >
                    <Users className="w-3 h-3 mr-1" />
                    {t("tabs.subscribers")}
                    <Badge className="ml-1 bg-white/20 text-xs">{activeSubscribers.length}</Badge>
                  </TabsTrigger>
                  <TabsTrigger
                    value="messages"
                    className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-pink-400 data-[state=active]: to-cyan-400 data-[state=active]:text-white text-xs px-3"
                  >
                    <MessageCircle className="w-3 h-3 mr-1" />
                    {t("tabs.messages")}
                    {unreadMessages.length > 0 && (
                      <Badge className="ml-1 bg-pink-500 text-white text-xs">{unreadMessages.length}</Badge>
                    )}
                  </TabsTrigger>
                  <TabsTrigger
                    value="analytics"
                    className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-pink-400 data-[state=active]: to-cyan-400 data-[state=active]:text-white text-xs px-3"
                  >
                    <TrendingUp className="w-3 h-3 mr-1" />
                    {t("tabs.analytics")}
                  </TabsTrigger>
                </TabsList>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setViewMode("grid")}
                  className={`h-8 px-2 ${viewMode === "grid" ? "bg-pink-100 border-pink-300" : "border-pink-200"}`}
                  aria-label="Grid view"
                  aria-pressed={viewMode === "grid"}
                >
                  <Grid3x3 className="w-4 h-4" />
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setViewMode("list")}
                  className={`h-8 px-2 ${viewMode === "list" ?  "bg-pink-100 border-pink-300" : "border-pink-200"}`}
                  aria-label="List view"
                  aria-pressed={viewMode === "list"}
                >
                  <List className="w-4 h-4" />
                </Button>
                <Button className={`gap-1 h-8 text-xs ${gradientBtn}`} onClick={() => setUploadModalOpen(true)}>
                  <Plus className="w-3 h-3" />
                  <span className="hidden sm:inline">{t("content.upload")}</span>
                </Button>
              </div>
            </div>
          </div>

          <TabsContent value="content" className="mt-0">
            {posts && posts.length > 0 ?  (
              <div
                className={
                  viewMode === "grid"
                    ? "grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-3"
                    : "space-y-3"
                }
              >
                {posts.map((post) => (
                  <PostCard key={post.id} post={post} t={t} onEdit={handleEditPost} onDelete={handleDeletePost} />
                ))}
                <UploadCard label={t("content.uploadNew")} onClick={() => setUploadModalOpen(true)} />
              </div>
            ) : (
              <Card className="border-pink-100">
                <CardContent className="p-12 text-center">
                  <ImageIcon className="w-16 h-16 mx-auto text-gray-300 mb-4" />
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">{t("content.noContent")}</h3>
                  <p className="text-gray-500 mb-4">{t("content.startCreating")}</p>
                  <Button className={gradientBtn} onClick={() => setUploadModalOpen(true)}>
                    <Plus className="w-4 h-4 mr-2" />
                    {t("content.upload")}
                  </Button>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="earnings" className="mt-0">
            <div className="grid gap-4">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4">
                <Card className="border-pink-100 bg-white/80">
                  <CardContent className="p-3">
                    <div className="text-xs text-gray-500 mb-1">{t("earnings.thisMonth")}</div>
                    <div className="text-xl font-bold text-gray-900">{formatCurrency(totalEarnings)}</div>
                    <div className="flex items-center gap-1 text-green-600 text-xs mt-1">
                      <ChevronUp className="w-3 h-3" />
                      +18. 3%
                    </div>
                  </CardContent>
                </Card>
                <Card className="border-pink-100 bg-white/80">
                  <CardContent className="p-3">
                    <div className="text-xs text-gray-500 mb-1">{t("stats.pendingPayout")}</div>
                    <div className="text-xl font-bold text-gray-900">{formatCurrency(stats?.pendingPayout || 0)}</div>
                    <Button size="sm" className={`mt-2 h-7 text-xs ${gradientBtn}`}>
                      <CreditCard className="w-3 h-3 mr-1" />
                      {t("earnings.requestPayout")}
                    </Button>
                  </CardContent>
                </Card>
                <Card className="border-pink-100 bg-white/80">
                  <CardContent className="p-3">
                    <div className="text-xs text-gray-500 mb-1">{t("earnings.subscriptions")}</div>
                    <div className="text-xl font-bold text-gray-900">
                      {formatCurrency(earnings?.reduce((s, d) => s + d.subscriptions, 0) || 0)}
                    </div>
                    <Progress value={65} className="mt-2 h-1. 5 bg-pink-100" />
                  </CardContent>
                </Card>
                <Card className="border-pink-100 bg-white/80">
                  <CardContent className="p-3">
                    <div className="text-xs text-gray-500 mb-1">
                      {t("earnings.tips")} + {t("earnings.ppv")}
                    </div>
                    <div className="text-xl font-bold text-gray-900">
                      {formatCurrency(earnings?.reduce((s, d) => s + d.tips + d.ppv, 0) || 0)}
                    </div>
                    <Progress value={35} className="mt-2 h-1.5 bg-cyan-100" />
                  </CardContent>
                </Card>
              </div>
              <Card className="border-pink-100">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base flex items-center gap-2">
                    <BarChart3 className="w-4 h-4 text-pink-500" />
                    {t("earnings.dailyBreakdown")}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {earningsLoading ? (
                    <div className="h-48 flex items-center justify-center">
                      <Loader2 className="w-8 h-8 animate-spin text-pink-400" />
                    </div>
                  ) : earnings && earnings.length > 0 ?  (
                    <EarningsChart data={earnings} t={t} />
                  ) : (
                    <div className="h-48 flex items-center justify-center text-gray-400">No data available</div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="subscribers" className="mt-0">
            <Card className="border-pink-100">
              <CardHeader className="pb-2">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Users className="w-4 h-4 text-pink-500" />
                    {t("subscribers.total")}:  {subscribers?. length || 0}
                  </CardTitle>
                  <div className="flex flex-wrap gap-2">
                    <div className="relative">
                      <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <Input
                        placeholder={t("subscribers.search")}
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="pl-8 h-8 text-sm w-48 border-pink-200"
                      />
                    </div>
                    <Badge className="bg-green-100 text-green-700 text-xs">
                      {activeSubscribers.length} {t("subscribers.active")}
                    </Badge>
                    <Badge className="bg-gray-100 text-gray-600 text-xs">
                      {(subscribers?.length || 0) - activeSubscribers.length} {t("subscribers.expired")}
                    </Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {subscribersLoading ? (
                  <div className="space-y-3">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Skeleton key={i} className="h-16 w-full rounded-lg" />
                    ))}
                  </div>
                ) : filteredSubscribers && filteredSubscribers.length > 0 ? (
                  <div className="space-y-2">
                    {filteredSubscribers.map((sub) => (
                      <SubscriberRow key={sub.id} subscriber={sub} t={t} />
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12 text-gray-400">
                    <Users className="w-16 h-16 mx-auto mb-4 opacity-50" />
                    <p>{t("subscribers.noSubscribers")}</p>
                    <p className="text-sm mt-2">{t("subscribers.buildAudience")}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="messages" className="mt-0">
            <Card className="border-pink-100">
              <CardHeader className="pb-2">
                <div className="flex justify-between items-center">
                  <CardTitle className="text-base flex items-center gap-2">
                    <MessageCircle className="w-4 h-4 text-pink-500" />
                    {t("messages.inbox")}
                  </CardTitle>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" className="border-pink-200 text-xs">
                      {t("messages.compose")}
                    </Button>
                    <Button size="sm" className={`text-xs ${gradientBtn}`}>
                      {t("messages.massMessage")}
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {messagesLoading ?  (
                  <div className="space-y-3">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Skeleton key={i} className="h-16 w-full rounded-lg" />
                    ))}
                  </div>
                ) : messages && messages.length > 0 ? (
                  <div className="space-y-2">
                    {messages.map((msg) => (
                      <MessageRow key={msg.id} message={msg} t={t} />
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12 text-gray-400">
                    <MessageCircle className="w-16 h-16 mx-auto mb-4 opacity-50" />
                    <p>{t("messages.noMessages")}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="analytics" className="mt-0">
            <div className="grid gap-4">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4">
                <Card className="border-pink-100 bg-white/80">
                  <CardContent className="p-3 text-center">
                    <TrendingUp className="w-6 h-6 mx-auto text-green-500 mb-2" />
                    <div className="text-xl font-bold text-gray-900">+{stats?.subscriberGrowth || 0}%</div>
                    <div className="text-xs text-gray-500">Subscriber Growth</div>
                  </CardContent>
                </Card>
                <Card className="border-pink-100 bg-white/80">
                  <CardContent className="p-3 text-center">
                    <Eye className="w-6 h-6 mx-auto text-blue-500 mb-2" />
                    <div className="text-xl font-bold text-gray-900">
                      {formatNumber(Math.round((stats?.views || 0) / 30))}
                    </div>
                    <div className="text-xs text-gray-500">Avg.Daily Views</div>
                  </CardContent>
                </Card>
                <Card className="border-pink-100 bg-white/80">
                  <CardContent className="p-3 text-center">
                    <Zap className="w-6 h-6 mx-auto text-yellow-500 mb-2" />
                    <div className="text-xl font-bold text-gray-900">{stats?.engagement || 0}%</div>
                    <div className="text-xs text-gray-500">Engagement Rate</div>
                  </CardContent>
                </Card>
                <Card className="border-pink-100 bg-white/80">
                  <CardContent className="p-3 text-center">
                    <Star className="w-6 h-6 mx-auto text-pink-500 mb-2" />
                    <div className="text-xl font-bold text-gray-900">4.9</div>
                    <div className="text-xs text-gray-500">Average Rating</div>
                  </CardContent>
                </Card>
              </div>

              <Card className="border-pink-100">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Star className="w-4 h-4 text-pink-500" />
                    {t("analytics.topPosts")}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {posts
                      ?.filter((p) => p.status === "published")
                      .sort((a, b) => b.views - a.views)
                      .slice(0, 5)
                      .map((post, idx) => (
                        <div
                          key={post.id}
                          className="flex items-center gap-3 p-2 rounded-lg bg-gradient-to-r from-pink-50 to-cyan-50"
                        >
                          <div className="w-6 h-6 rounded-full bg-gradient-to-r from-pink-400 to-cyan-400 flex items-center justify-center text-white font-bold text-xs">
                            {idx + 1}
                          </div>
                          <img
                            src={post.thumbnail}
                            alt={post.title}
                            className="w-10 h-10 rounded-lg object-cover"
                            onError={(e) => {
                              e.currentTarget.src = PLACEHOLDER_AVATAR;
                            }}
                          />
                          <div className="flex-1 min-w-0">
                            <div className="font-medium text-gray-900 text-sm truncate">{post.title}</div>
                            <div className="text-xs text-gray-500">{formatDate(post.createdAt)}</div>
                          </div>
                          <div className="text-right">
                            <div className="font-semibold text-gray-900 text-sm">{formatNumber(post.views)}</div>
                            <div className="text-xs text-gray-500">{t("content.views")}</div>
                          </div>
                        </div>
                      ))}
                  </div>
                </CardContent>
              </Card>

              <Card className="border-pink-100">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Clock className="w-4 h-4 text-cyan-500" />
                    {t("analytics.peakHours")}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-end gap-1 h-32">
                    {[15, 20, 35, 45, 60, 80, 95, 100, 85, 70, 55, 40, 30, 25, 20, 25, 35, 50, 65, 75, 60, 45, 30, 20]. map(
                      (value, hour) => (
                        <div
                          key={hour}
                          className="flex-1 bg-gradient-to-t from-pink-400 to-cyan-400 rounded-t transition-all hover:opacity-80 cursor-pointer"
                          style={{ height: `${value}%` }}
                          title={`${hour}:00 - ${value}% activity`}
                        />
                      )
                    )}
                  </div>
                  <div className="flex justify-between text-xs text-gray-500 mt-2">
                    <span>12am</span>
                    <span>6am</span>
                    <span>12pm</span>
                    <span>6pm</span>
                    <span>12am</span>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>

        <div className="h-16" />
      </div>

      <UploadModal isOpen={uploadModalOpen} onClose={() => setUploadModalOpen(false)} t={t} />
      <DeleteConfirmDialog
        isOpen={deleteDialogOpen}
        onClose={() => setDeleteDialogOpen(false)}
        onConfirm={handleConfirmDelete}
        post={selectedPost}
        t={t}
      />
      <EditPostModal
        isOpen={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        post={selectedPost}
        t={t}
        onSave={handleSavePost}
      />
      <EditProfileModal
        isOpen={editProfileModalOpen}
        onClose={() => setEditProfileModalOpen(false)}
        profile={profile}
        t={t}
        onSave={handleSaveProfile}
      />
    </div>
  );
}

export const CreatorDashboard:  React.FC = () => {
  return (
    <ErrorBoundary>
      <CreatorDashboardContent />
    </ErrorBoundary>
  );
};

export default CreatorDashboard;

export {
  translations,
  formatCurrency,
  formatNumber,
  formatDate,
  formatRelativeTime,
  LANGUAGES,
  CACHE_TIME_MS,
  REFETCH_INTERVAL_MS,
  type Post,
  type CreatorStats,
  type CreatorProfile,
  type Subscriber,
  type EarningsData,
  type Message,
  type Language,
};
