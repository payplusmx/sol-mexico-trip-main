import React, { useEffect, useState, useMemo } from "react";
import { useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Loader2,
  Lock,
  Eye,
  Heart,
  MapPin,
  Check,
  Instagram,
  Twitter,
  Gift,
  Coins,
  MessageSquare,
  UserPlus,
  UserCheck,
} from "lucide-react";

const PLACEHOLDER_AVATAR =
  "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=300&h=300&fit=crop&crop=face";
const PLACEHOLDER_COVER =
  "https://images.unsplash.com/photo-1579546929518-9e396f3cc809?w=1600&h=600&fit=crop&crop=face";

type Profile = {
  id: string;
  username?: string;
  full_name?: string;
  bio?: string;
  avatar_url?: string;
  cover_url?: string;
  nationality?: string;
  is_verified?: boolean;
  monthly_price?: number | null;
  yearly_price?: number | null;
  instagram?: string | null;
  twitter?: string | null;
  role?: string | null;
  created_at?: string | null;
};

type Post = {
  id: string;
  title: string;
  file_url: string;
  thumbnail_url?: string | null;
  is_locked?: boolean | null;
  views_count?: number | null;
  likes_count?: number | null;
  created_at?: string;
};

type CandyPack = {
  id: string;
  name: string;
  candy_amount: number;
  price_usd: number;
  bonus_percentage?: number | null;
  is_active?: boolean | null;
};

export default function PublicProfile() {
  const { id } = useParams<{ id: string }>();
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [packs, setPacks] = useState<CandyPack[]>([]);
  const [giftStats, setGiftStats] = useState<number>(0);
  const [giftOpen, setGiftOpen] = useState(false);
  const [selectedPackId, setSelectedPackId] = useState<string | null>(null);
  const [giftQty, setGiftQty] = useState(1);
  const [giftMessage, setGiftMessage] = useState("");
  const [giftPostId, setGiftPostId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Follow state (best-effort; if table missing, we won't break)
  const [followCount, setFollowCount] = useState<number | null>(null);
  const [isFollowing, setIsFollowing] = useState<boolean>(false);
  const [followLoading, setFollowLoading] = useState<boolean>(false);
  const [followAvailable, setFollowAvailable] = useState<boolean>(true);

  const priceLabel = useMemo(() => {
    if (profile?.monthly_price != null) return `$${Number(profile.monthly_price).toFixed(2)}/mo`;
    return undefined;
  }, [profile]);

  const selectedPack = useMemo(
    () => packs.find((p) => p.id === selectedPackId) || packs[0],
    [packs, selectedPackId]
  );

  const totalCandy = useMemo(() => {
    if (!selectedPack) return 0;
    const base = selectedPack.candy_amount;
    const bonusPct = selectedPack.bonus_percentage ?? 0;
    const bonus = Math.round(base * (bonusPct / 100));
    return (base + bonus) * Math.max(1, giftQty);
  }, [selectedPack, giftQty]);

  useEffect(() => {
    const run = async () => {
      try {
        const { data: p } = await supabase.from("profiles").select("*").eq("id", id).single();
        setProfile(p as Profile);

        const { data: c } = await supabase
          .from("content_posts")
          .select("*")
          .eq("creator_id", id)
          .order("created_at", { ascending: false });
        setPosts((c || []) as Post[]);

        const { data: pk } = await supabase
          .from("candy_packages")
          .select("*")
          .eq("is_active", true)
          .order("price_usd", { ascending: true });
        setPacks((pk || []) as CandyPack[]);
        setSelectedPackId((pk && pk[0]?.id) || null);

        const { data: tx } = await supabase
          .from("candy_transactions")
          .select("amount")
          .eq("to_user_id", id)
          .eq("transaction_type", "gift");
        const totalGifts = (tx || []).reduce((sum, t: any) => sum + (t.amount || 0), 0);
        setGiftStats(totalGifts);

        // Follow info (if table exists)
        try {
          const { count: fCount } = await (supabase.from as any)("creator_follows")
            .select("*", { count: "exact", head: true })
            .eq("creator_id", id);
          setFollowCount(fCount ?? 0);

          const { data: me } = await supabase.auth.getUser();
          if (me?.user) {
            const { data: row } = await (supabase.from as any)("creator_follows")
              .select("id")
              .eq("creator_id", id)
              .eq("follower_id", me.user.id)
              .limit(1);
            if (row && row.length > 0) setIsFollowing(true);
          }
        } catch (e) {
          setFollowAvailable(false); // table missing; keep UI but no-op
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    if (id) run();
  }, [id]);

  const handleGift = async () => {
    if (!profile) return;
    if (!selectedPack) {
      window.alert("Please select a candy pack.");
      return;
    }
    setSubmitting(true);
    try {
      const {
        data: { user },
        error: authErr,
      } = await supabase.auth.getUser();
      if (authErr || !user) {
        window.alert("Please sign in to send gifts.");
        setSubmitting(false);
        return;
      }

      const pack = selectedPack;
      const base = pack.candy_amount * Math.max(1, giftQty);
      const bonus = Math.round(
        pack.candy_amount * ((pack.bonus_percentage ?? 0) / 100) * Math.max(1, giftQty)
      );
      const amount = base + bonus;

      const { error } = await (supabase as any).rpc("gift_candy", {
        p_amount: amount,
        p_to_user_id: profile.id,
        p_post_id: giftPostId,
        p_message: giftMessage || null,
      });

      if (error) {
        if (error.message?.includes("INSUFFICIENT_FUNDS")) {
          window.alert("Not enough candy. Please purchase a pack first.");
          window.location.href = "/candy/shop";
        } else {
          window.alert(error.message || "Failed to send gift.");
        }
        return;
      }

      setGiftStats((prev) => prev + amount);
      setGiftOpen(false);
      setGiftMessage("");
      setGiftPostId(null);
      setGiftQty(1);
      window.alert("Gift sent successfully!");
    } catch (e: any) {
      console.error(e);
      window.alert(e.message || "Failed to send gift.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleFollowToggle = async () => {
    if (!followAvailable) {
      window.alert("Follow feature not available (table missing).");
      return;
    }
    if (!profile) return;
    setFollowLoading(true);
    try {
      const {
        data: { user },
        error: authErr,
      } = await supabase.auth.getUser();
      if (authErr || !user) {
        window.alert("Please sign in to follow.");
        setFollowLoading(false);
        return;
      }

      if (isFollowing) {
        const { error: delErr } = await (supabase.from as any)("creator_follows")
          .delete()
          .eq("creator_id", profile.id)
          .eq("follower_id", user.id);
        if (delErr) throw delErr;
        setIsFollowing(false);
        setFollowCount((prev) => (prev ?? 1) - 1);
      } else {
        const { error: insErr } = await (supabase.from as any)("creator_follows").insert(
          { creator_id: profile.id, follower_id: user.id } as any
        );
        if (insErr) throw insErr;
        setIsFollowing(true);
        setFollowCount((prev) => (prev ?? 0) + 1);
      }
    } catch (e: any) {
      console.error(e);
      window.alert(e.message || "Failed to update follow status.");
    } finally {
      setFollowLoading(false);
    }
  };

  const openGiftModal = (postId?: string) => {
    setGiftPostId(postId || null);
    setGiftOpen(true);
  };

  const goToMessages = () => {
    window.location.href = `/messages?to=${profile?.id}`;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen flex items-center justify-center text-muted-foreground">
        Profile not found
      </div>
    );
  }

  // Show creator CTAs regardless of role to avoid accidental hiding
  const isCreator = true;

  const joinedLabel = profile.created_at
    ? new Intl.DateTimeFormat("en", { year: "numeric", month: "short" }).format(
        new Date(profile.created_at)
      )
    : "—";

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#fdf2f8] via-white to-[#ecfeff]">
      {/* Hero / Cover */}
      <div className="relative h-72 sm:h-80 bg-gradient-to-r from-pink-500 via-fuchsia-500 to-cyan-400 overflow-hidden">
        <img
          src={profile.cover_url || PLACEHOLDER_COVER}
          alt="Cover"
          className="w-full h-full object-cover opacity-80"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-black/10 to-transparent" />
      </div>

      {/* Profile Card */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 -mt-20 relative z-10">
        <Card className="border-0 shadow-2xl">
          <CardContent className="p-6 sm:p-8 flex flex-col sm:flex-row gap-6 sm:gap-8">
            <div className="relative w-28 h-28 sm:w-32 sm:h-32 rounded-full border-4 border-white shadow-xl overflow-hidden">
              <img
                src={profile.avatar_url || PLACEHOLDER_AVATAR}
                alt={profile.full_name || profile.username || "creator"}
                className="w-full h-full object-cover"
                loading="lazy"
              />
              {profile.is_verified && (
                <Badge className="absolute bottom-2 right-2 bg-cyan-500 text-white border-0 gap-1 shadow-md">
                  <Check className="w-3 h-3" /> Verified
                </Badge>
              )}
            </div>

            <div className="flex-1 space-y-3 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl sm:text-3xl font-bold truncate">
                  @{profile.username || "creator"}
                </h1>
                {priceLabel && (
                  <Badge className="bg-gradient-to-r from-pink-500 to-fuchsia-500 text-white border-0">
                    {priceLabel}
                  </Badge>
                )}
                <Badge variant="outline" className="gap-1 border-pink-200 text-pink-600">
                  Creator
                </Badge>
              </div>
              {profile.full_name && (
                <p className="text-muted-foreground text-sm">{profile.full_name}</p>
              )}
              {profile.bio && (
                <p className="text-sm text-foreground/80 leading-relaxed max-w-3xl">
                  {profile.bio}
                </p>
              )}
              <div className="flex flex-wrap gap-2">
                {profile.nationality && (
                  <Badge variant="outline" className="gap-1">
                    <MapPin className="w-3 h-3" />
                    {profile.nationality}
                  </Badge>
                )}
                {profile.instagram && (
                  <Badge variant="outline" className="gap-1">
                    <Instagram className="w-3 h-3" /> @{profile.instagram}
                  </Badge>
                )}
                {profile.twitter && (
                  <Badge variant="outline" className="gap-1">
                    <Twitter className="w-3 h-3" /> @{profile.twitter}
                  </Badge>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 mt-4">
                <Card className="border border-pink-100">
                  <CardContent className="p-3">
                    <p className="text-xs text-muted-foreground">Followers</p>
                    <p className="text-lg font-semibold">
                      {followAvailable ? followCount ?? "—" : "—"}
                    </p>
                  </CardContent>
                </Card>
                <Card className="border border-pink-100">
                  <CardContent className="p-3">
                    <p className="text-xs text-muted-foreground">Posts</p>
                    <p className="text-lg font-semibold">{posts.length}</p>
                  </CardContent>
                </Card>
                <Card className="border border-pink-100">
                  <CardContent className="p-3 flex items-center gap-2">
                    <Coins className="w-4 h-4 text-amber-500" />
                    <div>
                      <p className="text-xs text-muted-foreground">Candy received</p>
                      <p className="text-lg font-semibold">{giftStats}</p>
                    </div>
                  </CardContent>
                </Card>
                <Card className="border border-pink-100">
                  <CardContent className="p-3">
                    <p className="text-xs text-muted-foreground">Joined</p>
                    <p className="text-lg font-semibold">{joinedLabel}</p>
                  </CardContent>
                </Card>
              </div>

              <div className="pt-2 flex flex-wrap gap-2">
                <Button
                  variant={isFollowing ? "outline" : "default"}
                  onClick={handleFollowToggle}
                  disabled={followLoading}
                  className={isFollowing ? "border-pink-300 text-pink-600" : ""}
                >
                  {followLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : isFollowing ? (
                    <>
                      <UserCheck className="w-4 h-4 mr-2" /> Following
                    </>
                  ) : (
                    <>
                      <UserPlus className="w-4 h-4 mr-2" /> Follow
                    </>
                  )}
                </Button>

                <Button
                  className="bg-gradient-to-r from-pink-500 to-fuchsia-500 text-white"
                  onClick={() => openGiftModal()}
                >
                  <Gift className="w-4 h-4 mr-2" />
                  Send Candy
                </Button>

                <Button variant="outline" onClick={() => (window.location.href = "/candy/shop")}>
                  Buy Candy Packs
                </Button>

                <Button variant="outline" onClick={goToMessages} className="flex items-center gap-2">
                  <MessageSquare className="w-4 h-4" />
                  Message
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Posts */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 pb-12">
        <div className="flex items-center justify-between mb-4">
          <CardTitle className="text-lg font-semibold">Posts</CardTitle>
          <Separator className="flex-1 ml-4" />
        </div>

        {posts.length === 0 && (
          <Card className="border-dashed border-2 border-muted-foreground/20">
            <CardContent className="p-8 text-center text-muted-foreground">
              No posts yet.
            </CardContent>
          </Card>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {posts.map((post) => {
            const isLocked = !!post.is_locked;
            const imgSrc = post.thumbnail_url || post.file_url;
            return (
              <Card key={post.id} className="overflow-hidden group border-0 shadow-md">
                <div className="relative aspect-[4/5] bg-muted">
                  <img
                    src={imgSrc}
                    alt={post.title}
                    className={`w-full h-full object-cover transition duration-300 ${
                      isLocked ? "blur-[2px] brightness-90" : "group-hover:scale-105"
                    }`}
                    loading="lazy"
                  />
                  <div className="absolute top-2 right-2 flex gap-1">
                    <Badge variant="secondary" className="bg-black/60 text-white text-xs border-0">
                      <Eye className="w-3 h-3 mr-1" /> {post.views_count || 0}
                    </Badge>
                    <Badge variant="secondary" className="bg-black/60 text-white text-xs border-0">
                      <Heart className="w-3 h-3 mr-1" /> {post.likes_count || 0}
                    </Badge>
                  </div>
                  {isLocked && (
                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                      <Badge className="bg-yellow-500 text-white gap-1 shadow-lg">
                        <Lock className="w-3 h-3" /> Locked
                      </Badge>
                    </div>
                  )}
                </div>
                <CardContent className="p-3 space-y-2">
                  <p className="font-semibold text-sm line-clamp-1">{post.title}</p>
                  {isLocked && (
                    <p className="text-xs text-muted-foreground">Unlock to view this content.</p>
                  )}
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full"
                      onClick={() => openGiftModal(post.id)}
                    >
                      <Gift className="w-4 h-4 mr-2" />
                      Gift this post
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full"
                      onClick={goToMessages}
                    >
                      <MessageSquare className="w-4 h-4 mr-2" />
                      Message
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>

      {/* Gift Modal */}
      {giftOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg overflow-hidden">
            <div className="p-4 sm:p-5 border-b flex items-center justify-between">
              <h3 className="text-lg font-semibold flex items-center gap-2">
                <Gift className="w-4 h-4" />
                Send Candy
              </h3>
              <Button variant="ghost" size="sm" onClick={() => setGiftOpen(false)}>
                Close
              </Button>
            </div>
            <div className="p-4 sm:p-5 space-y-4">
              <div className="space-y-2">
                <p className="text-sm font-medium">Select a pack</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {packs.map((pack) => {
                    const bonusPct = pack.bonus_percentage ?? 0;
                    const bonus = Math.round(pack.candy_amount * (bonusPct / 100));
                    const total = pack.candy_amount + bonus;
                    const selected = pack.id === (selectedPackId || packs[0]?.id);
                    return (
                      <Card
                        key={pack.id}
                        className={`border ${
                          selected ? "border-pink-400 ring-2 ring-pink-200" : "border-gray-200"
                        } cursor-pointer hover:shadow-md`}
                        onClick={() => setSelectedPackId(pack.id)}
                      >
                        <CardContent className="p-3 space-y-1">
                          <p className="font-semibold text-sm">{pack.name}</p>
                          <p className="text-xs text-muted-foreground">
                            ${pack.price_usd.toFixed(2)} • {pack.candy_amount} base
                            {bonusPct ? ` +${bonus} bonus (${bonusPct}%)` : ""}
                          </p>
                          <p className="text-xs text-pink-600 font-semibold">Total: {total} candy</p>
                        </CardContent>
                      </Card>
                    );
                  })}
                  {packs.length === 0 && (
                    <p className="text-xs text-muted-foreground col-span-full">
                      No active candy packs available.
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-sm font-medium">Quantity</p>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" onClick={() => setGiftQty((q) => Math.max(1, q - 1))}>
                    –
                  </Button>
                  <span className="w-10 text-center font-semibold">{giftQty}</span>
                  <Button variant="outline" size="sm" onClick={() => setGiftQty((q) => q + 1)}>
                    +
                  </Button>
                  <span className="text-sm text-muted-foreground ml-2">Total candy: {totalCandy}</span>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-sm font-medium">Message (optional)</p>
                <textarea
                  className="w-full border rounded-md p-2 text-sm"
                  rows={3}
                  maxLength={200}
                  placeholder="Say thanks or add a note..."
                  value={giftMessage}
                  onChange={(e) => setGiftMessage(e.target.value)}
                />
              </div>

              <div className="text-sm text-muted-foreground">
                Gifting to: <span className="font-semibold">@{profile.username}</span>
                {giftPostId ? ` • Post: ${giftPostId}` : ""}
              </div>
            </div>
            <div className="p-4 sm:p-5 border-t flex justify-end gap-2">
              <Button variant="outline" onClick={() => setGiftOpen(false)}>
                Cancel
              </Button>
              <Button
                className="bg-gradient-to-r from-pink-500 to-fuchsia-500 text-white"
                onClick={handleGift}
                disabled={submitting || !selectedPack || packs.length === 0}
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Sending...
                  </>
                ) : (
                  <>
                    <Gift className="w-4 h-4 mr-2" /> Send Gift ({totalCandy} candy)
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}