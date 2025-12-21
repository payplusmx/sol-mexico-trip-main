import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { 
  Heart, 
  MessageCircle, 
  Lock, 
  DollarSign, 
  Check,
  Star,
  Video,
  Image as ImageIcon,
  Share2,
  Bell,
  BellOff,
  ArrowLeft,
  Loader2,
  AlertTriangle,
  MapPin,
  Users
} from "lucide-react";

// Import your mock creators data
const MOCK_CREATORS = [
  {
    id: "1",
    username:  "sofia_beach",
    display_name: "Sofia Beach",
    bio: "Bikini model & beach lover.   Swimwear content & tropical vibes.   Miami based.",
    profile_image_url: "https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?w=150&h=150&fit=crop&crop=face",
    cover_image_url: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=800&h=400&fit=crop",
    verification_status: "verified",
    location: "Miami, FL",
    total_subscribers: 24500,
    category: "Bikini",
    price: "$9.99/mo",
    rating: 4.8,
    total_posts: 156,
    is_online: true,
  },
  {
    id:  "2",
    username: "tropical_tanya",
    display_name: "Tropical Tanya",
    bio: "Swimsuit model.   Beach photoshoots & resort wear.  Living the island life.",
    profile_image_url: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&h=150&fit=crop&crop=face",
    cover_image_url: "https://images.unsplash.com/photo-1526510747491-27d6d1b9e586?w=800&h=400&fit=crop",
    verification_status: "verified",
    location: "Malibu, CA",
    total_subscribers: 31200,
    category: "Bikini",
    price: "$12.99/mo",
    rating: 4.9,
    total_posts: 203,
    is_online: false,
  },
  // Add all 36 creators here... 
];

interface SubscriptionTier {
  id: string;
  name:  string;
  price: number;
  interval: "month" | "year";
  features: string[];
  isPopular?: boolean;
}

interface Post {
  id: string;
  type: "image" | "video";
  thumbnail: string;
  preview?: string;
  likes: number;
  comments:  number;
  isLocked:  boolean;
  isFree:  boolean;
  price?: number;
  createdAt: string;
}

export default function CreatorProfile() {
  const { username } = useParams<{ username:  string }>();
  const navigate = useNavigate();
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [notifications, setNotifications] = useState(false);
  const [loading, setLoading] = useState(true);
  const [creator, setCreator] = useState<any>(null);

  // Load creator data
  useEffect(() => {
    setTimeout(() => {
      const found = MOCK_CREATORS.find((c) => c.username === username);
      setCreator(found);
      setLoading(false);
    }, 300);
  }, [username]);

  const subscriptionTiers: SubscriptionTier[] = creator ?  [
    {
      id: "1",
      name: "Monthly VIP",
      price: parseFloat(creator.price. replace('$', '').replace('/mo', '')),
      interval: "month",
      features: [
        "Access to all exclusive content",
        "Daily photo & video updates",
        "Direct messaging",
        "Behind-the-scenes content",
        "Cancel anytime"
      ],
      isPopular: true,
    },
    {
      id: "2",
      name: "Annual VIP",
      price: parseFloat(creator.price.replace('$', '').replace('/mo', '')) * 10,
      interval: "year",
      features: [
        "Everything in Monthly VIP",
        "Save 17% (2 months free)",
        "Priority responses",
        "Exclusive yearly content",
        "Special subscriber badge"
      ],
    },
  ] : [];

  const posts: Post[] = [
    {
      id: "1",
      type: "image",
      thumbnail: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400",
      preview: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400&blur=50",
      likes: 234,
      comments: 45,
      isLocked: false,
      isFree: true,
      createdAt: "2024-01-15",
    },
    {
      id: "2",
      type: "video",
      thumbnail: creator?. cover_image_url || "https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?w=400",
      likes: 567,
      comments:  89,
      isLocked: true,
      isFree: false,
      createdAt: "2024-01-14",
    },
    {
      id: "3",
      type: "image",
      thumbnail: creator?.profile_image_url || "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=400",
      preview: "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=400&blur=50",
      likes: 890,
      comments: 123,
      isLocked: true,
      isFree: false,
      price: 9.99,
      createdAt: "2024-01-13",
    },
  ];

  const handleSubscribe = (tierId: string) => {
    console.log("Subscribe to tier:", tierId);
    // navigate(`/orgazumfans/payment/checkout?tier=${tierId}`);
    setIsSubscribed(true);
  };

  const handleUnlock = (postId: string) => {
    console.log("Unlock post:", postId);
  };

  const formatSubscribers = (count: number): string => {
    if (count >= 1000000) return `${(count / 1000000).toFixed(1)}M`;
    if (count >= 1000) return `${(count / 1000).toFixed(1)}K`;
    return count.toLocaleString();
  };

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Loader2 className="w-12 h-12 animate-spin text-pink-500" />
      </div>
    );
  }

  // Not found state
  if (!creator) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
        <Card className="max-w-md w-full text-center p-8">
          <AlertTriangle className="w-16 h-16 text-pink-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold mb-2">Creator Not Found</h2>
          <p className="text-gray-600 mb-4">
            The creator @{username} doesn't exist. 
          </p>
          <Button onClick={() => navigate('/orgazumfans/browse')}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Browse
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Back Button */}
      <div className="sticky top-0 z-50 bg-white/90 backdrop-blur border-b">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg: px-8 py-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('/orgazumfans/browse')}
            className="gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Browse
          </Button>
        </div>
      </div>

      {/* Cover Photo */}
      <div className="relative h-72 bg-gradient-to-r from-pink-500 via-purple-500 to-indigo-500">
        <img 
          src={creator.cover_image_url} 
          alt="Cover" 
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent"></div>
        
        {/* Online Indicator */}
        {creator. is_online && (
          <div className="absolute top-4 right-4">
            <Badge className="bg-green-500 text-white">
              <span className="w-2 h-2 bg-white rounded-full animate-pulse mr-2" />
              Online
            </Badge>
          </div>
        )}
      </div>

      {/* Profile Header */}
      <div className="max-w-6xl mx-auto px-4 sm: px-6 lg:px-8">
        <div className="relative -mt-24 mb-8">
          <div className="flex flex-col sm:flex-row items-center sm:items-end gap-6">
            {/* Avatar */}
            <Avatar className="w-40 h-40 border-4 border-white shadow-2xl">
              <AvatarImage src={creator.profile_image_url} />
              <AvatarFallback>{creator.username[0]. toUpperCase()}</AvatarFallback>
            </Avatar>

            {/* Creator Info */}
            <div className="flex-1 text-center sm:text-left">
              <div className="bg-white rounded-lg shadow-lg p-6">
                <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
                  <div className="flex-1">
                    <div className="flex items-center justify-center sm:justify-start gap-2 mb-2">
                      <h1 className="text-3xl font-bold text-gray-900">@{creator.username}</h1>
                      {creator.verification_status === "verified" && (
                        <Badge className="bg-blue-500">
                          <Check className="w-3 h-3 mr-1" />
                          Verified
                        </Badge>
                      )}
                      <Badge className="bg-gradient-to-r from-pink-400 to-cyan-400 text-white">
                        {creator.category}
                      </Badge>
                    </div>
                    <p className="text-gray-600 mb-3">{creator.display_name}</p>
                    <p className="text-sm text-gray-700 max-w-2xl mb-3">{creator.bio}</p>
                    
                    {/* Location */}
                    <div className="flex items-center justify-center sm:justify-start gap-2 text-sm text-gray-600 mb-3">
                      <MapPin className="w-4 h-4 text-pink-500" />
                      {creator.location}
                    </div>
                    
                    {/* Stats */}
                    <div className="flex items-center justify-center sm:justify-start gap-6 text-sm">
                      <div>
                        <span className="font-bold text-gray-900">{formatSubscribers(creator.total_subscribers)}</span>
                        <span className="text-gray-600 ml-1">Subscribers</span>
                      </div>
                      <div>
                        <span className="font-bold text-gray-900">{creator. total_posts}</span>
                        <span className="text-gray-600 ml-1">Posts</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />
                        <span className="font-bold text-gray-900">{creator.rating. toFixed(1)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex gap-2">
                    <Button 
                      variant="outline" 
                      size="icon"
                      onClick={() => setNotifications(!notifications)}
                    >
                      {notifications ? <Bell className="w-4 h-4" /> : <BellOff className="w-4 h-4" />}
                    </Button>
                    <Button variant="outline" size="icon">
                      <Share2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Subscription Tiers */}
        {! isSubscribed && (
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Subscribe for Exclusive Content</h2>
            <div className="grid md:grid-cols-2 gap-6">
              {subscriptionTiers.map((tier) => (
                <Card 
                  key={tier.id} 
                  className={`relative overflow-hidden ${tier.isPopular ?  "border-2 border-pink-500 shadow-xl" : ""}`}
                >
                  {tier.isPopular && (
                    <div className="absolute top-0 right-0 bg-pink-500 text-white px-4 py-1 text-sm font-semibold rounded-bl-lg flex items-center gap-1">
                      <Star className="w-4 h-4 fill-current" />
                      Most Popular
                    </div>
                  )}
                  <CardContent className="p-6">
                    <h3 className="text-2xl font-bold text-gray-900 mb-2">{tier.name}</h3>
                    <div className="mb-4">
                      <span className="text-4xl font-bold text-pink-600">${tier.price. toFixed(2)}</span>
                      <span className="text-gray-600">/{tier.interval}</span>
                    </div>
                    <ul className="space-y-3 mb-6">
                      {tier.features.map((feature, index) => (
                        <li key={index} className="flex items-start gap-2 text-sm text-gray-700">
                          <Check className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
                          <span>{feature}</span>
                        </li>
                      ))}
                    </ul>
                    <Button 
                      onClick={() => handleSubscribe(tier. id)}
                      className={`w-full ${tier.isPopular ? "bg-gradient-to-r from-pink-500 to-purple-600" : ""}`}
                      size="lg"
                    >
                      Subscribe Now
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {isSubscribed && (
          <div className="mb-8">
            <Card className="bg-gradient-to-r from-green-50 to-emerald-50 border-green-200">
              <CardContent className="p-6 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Check className="w-8 h-8 text-green-600" />
                  <div>
                    <h3 className="font-bold text-gray-900">You're subscribed!  </h3>
                    <p className="text-sm text-gray-600">Enjoying full access to all content</p>
                  </div>
                </div>
                <Button variant="outline">Manage Subscription</Button>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Content Tabs */}
        <Tabs defaultValue="posts" className="mb-8">
          <TabsList className="bg-white shadow-sm">
            <TabsTrigger value="posts">Posts ({posts.length})</TabsTrigger>
            <TabsTrigger value="about">About</TabsTrigger>
          </TabsList>

          <TabsContent value="posts" className="mt-6">
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {posts.map((post) => (
                <Card 
                  key={post.id} 
                  className="group overflow-hidden hover:shadow-xl transition-all cursor-pointer"
                  onClick={() => post.isLocked && ! isSubscribed ?  null : handleUnlock(post.id)}
                >
                  <div className="relative aspect-square overflow-hidden bg-gray-200">
                    <img 
                      src={post.isLocked && !isSubscribed ? post.preview || post.thumbnail : post.thumbnail}
                      alt="Post" 
                      className={`w-full h-full object-cover ${post.isLocked && !isSubscribed ? "blur-lg scale-110" : "group-hover:scale-110"} transition-transform duration-300`}
                    />
                    
                    {/* Type Badge */}
                    {post.type === "video" && (
                      <div className="absolute top-2 right-2 bg-black/70 text-white px-2 py-1 rounded text-xs flex items-center gap-1">
                        <Video className="w-3 h-3" />
                        Video
                      </div>
                    )}

                    {/* Lock Overlay */}
                    {post. isLocked && !isSubscribed && (
                      <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center text-white">
                        <Lock className="w-12 h-12 mb-2" />
                        {post.price ? (
                          <div className="text-center">
                            <div className="text-lg font-bold">${post.price}</div>
                            <div className="text-xs">Unlock this post</div>
                          </div>
                        ) : (
                          <div className="text-sm font-semibold">Subscribe to view</div>
                        )}
                      </div>
                    )}

                    {/* Stats Overlay */}
                    {(! post.isLocked || isSubscribed) && (
                      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-3 opacity-0 group-hover:opacity-100 transition-opacity">
                        <div className="flex items-center gap-3 text-white text-xs">
                          <span className="flex items-center gap-1">
                            <Heart className="w-4 h-4" />
                            {post.likes}
                          </span>
                          <span className="flex items-center gap-1">
                            <MessageCircle className="w-4 h-4" />
                            {post.comments}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="about" className="mt-6">
            <Card>
              <CardContent className="p-8">
                <h3 className="text-xl font-bold text-gray-900 mb-4">About {creator.username}</h3>
                <p className="text-gray-700 leading-relaxed mb-4">{creator.bio}</p>
                <div className="space-y-2 text-sm">
                  <p><strong>Category:</strong> {creator.category}</p>
                  <p><strong>Location:</strong> {creator.location}</p>
                  <p><strong>Joined:</strong> January 2024</p>
                  <p><strong>Total Posts:</strong> {creator.total_posts}</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      <div className="h-16" />
    </div>
  );
}