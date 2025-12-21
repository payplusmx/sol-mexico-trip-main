import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Users,
  Plus,
  Search,
  TrendingUp,
  Star,
  Eye,
  EyeOff,
  Flame,
  Heart,
  Shield,
  Sparkles,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

type SortOption = "trending" | "new" | "members";

interface Community {
  id: string;
  name: string;
  slug: string;
  description: string;
  category: string;
  nsfw: boolean;
  member_count: number;
  post_count: number;
  avatar_url?: string;
  banner_url?: string;
  created_at: string;
  owner_id: string;
  is_verified: boolean;
  is_active?: boolean;
}

// Use untyped supabase to avoid deep type instantiation errors
const sb = supabase as any;

const CATEGORIES = [
  { value: "all", label: "All Communities", icon: Users },
  { value: "swingers", label: "Swingers", icon: Heart },
  { value: "lesbian", label: "Lesbian", icon: Heart },
  { value: "gay", label: "Gay", icon: Heart },
  { value: "trans", label: "Trans", icon: Sparkles },
  { value: "bdsm", label: "BDSM", icon: Flame },
  { value: "goth", label: "Goth", icon: Star },
  { value: "fetish", label: "Fetish", icon: Flame },
  { value: "kink", label: "Kink", icon: Heart },
  { value: "roleplay", label: "Roleplay", icon: Users },
  { value: "couples", label: "Couples", icon: Heart },
  { value: "singles", label: "Singles", icon: Users },
];

const RESERVED_SLUGS = new Set(["create", "new", "admin", "settings", "community", "communities"]);

export const CommunitiesBrowse = () => {
  const navigate = useNavigate();
  const [communities, setCommunities] = useState<Community[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [sortBy, setSortBy] = useState<SortOption>("trending");
  const [showNSFW, setShowNSFW] = useState(true);

  // Modal state
  const [createOpen, setCreateOpen] = useState(false);
  const [createLoading, setCreateLoading] = useState(false);
  const [form, setForm] = useState({
    name: "",
    description: "",
    category: "swingers",
    nsfw: true,
  });

  useEffect(() => {
    fetchCommunities();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCategory, sortBy, showNSFW]);

  const fetchCommunities = async () => {
    try {
      setLoading(true);

      let query = sb
        .from("communities")
        .select(
          `
          id,
          name,
          slug,
          description,
          category,
          nsfw,
          member_count,
          post_count,
          avatar_url,
          banner_url,
          created_at,
          owner_id,
          is_verified,
          is_active
        `
        )
        .eq("is_active", true);

      if (selectedCategory !== "all") {
        query = query.eq("category", selectedCategory);
      }

      if (!showNSFW) {
        query = query.eq("nsfw", false);
      }

      switch (sortBy) {
        case "trending":
          query = query.order("post_count", { ascending: false });
          break;
        case "new":
          query = query.order("created_at", { ascending: false });
          break;
        case "members":
          query = query.order("member_count", { ascending: false });
          break;
        default:
          break;
      }

      const { data, error } = await query.limit(50);
      if (error) throw error;

      setCommunities((data as Community[]) ?? []);
    } catch (err) {
      console.error("Error fetching communities:", err);
      setCommunities([]);
    } finally {
      setLoading(false);
    }
  };

  const filteredCommunities = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return communities.filter((c) => {
      const nameMatch = c.name.toLowerCase().includes(q);
      const descMatch = (c.description || "").toLowerCase().includes(q);
      return nameMatch || descMatch;
    });
  }, [communities, searchQuery]);

  const generateSlug = (name: string): string =>
    name
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, "")
      .replace(/[\s_-]+/g, "-")
      .replace(/^-+|-+$/g, "");

  const handleCreateClick = async () => {
    // Check live session; if none, send to auth with redirect back
    const { data, error } = await supabase.auth.getSession();
    if (error) {
      toast.error("Unable to check session. Please log in.");
      navigate("/auth?redirect=/communities");
      return;
    }
    if (!data.session) {
      toast.error("Please log in to create a community");
      navigate("/auth?redirect=/communities");
      return;
    }
    setCreateOpen(true);
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const name = form.name.trim();
    const description = form.description.trim();
    if (name.length < 3) {
      toast.error("Community name must be at least 3 characters");
      return;
    }
    if (description.length < 20) {
      toast.error("Description must be at least 20 characters");
      return;
    }
    const slug = generateSlug(name);
    if (!slug || RESERVED_SLUGS.has(slug)) {
      toast.error("Please choose a different community name");
      return;
    }

    setCreateLoading(true);
    try {
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      if (sessionError || !sessionData.session) {
        toast.error("Please log in to create a community");
        navigate("/auth?redirect=/communities");
        return;
      }
      const userId = sessionData.session.user.id;

      // Uniqueness check
      const { data: existing, error: existingError } = await sb
        .from("communities")
        .select("id")
        .eq("slug", slug)
        .maybeSingle();
      if (existingError) throw existingError;
      if (existing) {
        toast.error("That community name is already taken");
        return;
      }

      // Insert community
      const { data: community, error: communityError } = await sb
        .from("communities")
        .insert({
          name,
          slug,
          description,
          category: form.category,
          nsfw: form.nsfw,
          is_active: true,
          owner_id: userId,
          member_count: 1,
          post_count: 0,
        })
        .select()
        .single();
      if (communityError) throw communityError;
      if (!community) throw new Error("Community creation failed");

      // Insert owner membership
      const { error: memberError } = await sb.from("community_members").insert({
        community_id: community.id,
        user_id: userId,
        role: "owner",
      });
      if (memberError) throw memberError;

      toast.success("Community created!");
      // Optimistically add to list
      setCommunities((prev) => [community as Community, ...prev]);
      setCreateOpen(false);
      setForm({ name: "", description: "", category: "swingers", nsfw: true });
      navigate(`/communities/${community.slug}`);
    } catch (error: any) {
      console.error("Error creating community:", error);
      toast.error(error.message || "Failed to create community");
    } finally {
      setCreateLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section */}
      <section className="bg-gradient-to-br from-[hsl(350,100%,88%)] via-[hsl(280,100%,90%)] to-[hsl(186,100%,88%)] py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-8">
            <h1 className="text-4xl md:text-5xl font-bold mb-4 text-gray-900">
              Orgazum <span className="text-gradient-vip">Communities</span>
            </h1>
            <p className="text-lg text-gray-700 max-w-2xl mx-auto mb-6">
              Join NSFW communities, share content, and earn candy from your followers
            </p>
            <Button
              size="lg"
              onClick={handleCreateClick}
              className="bg-gradient-to-r from-[hsl(350,100%,80%)] to-[hsl(350,80%,70%)] text-gray-900 font-semibold hover:shadow-lg transition-all border-0"
            >
              <Plus className="mr-2 w-5 h-5" />
              Create Community
            </Button>
          </div>

          {/* Search Bar */}
          <div className="max-w-2xl mx-auto">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-500" />
              <Input
                type="text"
                placeholder="Search communities..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-12 pr-4 py-6 text-lg rounded-full bg-white shadow-md border-2 border-transparent focus:border-[hsl(350,80%,70%)]"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Filters Section */}
      <section className="py-8 bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            {/* Category Filter */}
            <div className="flex items-center gap-2 overflow-x-auto pb-2">
              {CATEGORIES.map((cat) => {
                const Icon = cat.icon;
                const active = selectedCategory === cat.value;
                return (
                  <Button
                    key={cat.value}
                    variant={active ? "default" : "outline"}
                    size="sm"
                    onClick={() => setSelectedCategory(cat.value)}
                    className={`flex-shrink-0 ${
                      active
                        ? "bg-gradient-to-r from-[hsl(350,100%,80%)] to-[hsl(350,80%,70%)] text-gray-900 border-0"
                        : ""
                    }`}
                  >
                    <Icon className="w-4 h-4 mr-2" />
                    {cat.label}
                  </Button>
                );
              })}
            </div>

            {/* Sort & NSFW Toggle */}
            <div className="flex items-center gap-4">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="px-4 py-2 rounded-lg border-2 border-gray-200 focus:border-[hsl(350,80%,70%)] outline-none"
              >
                <option value="trending">🔥 Trending</option>
                <option value="new">🆕 Newest</option>
                <option value="members">👥 Most Members</option>
              </select>

              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowNSFW((prev) => !prev)}
                className={showNSFW ? "border-[hsl(350,80%,70%)]" : ""}
              >
                {showNSFW ? (
                  <>
                    <Eye className="w-4 h-4 mr-2" />
                    NSFW On
                  </>
                ) : (
                  <>
                    <EyeOff className="w-4 h-4 mr-2" />
                    NSFW Off
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Communities Grid */}
      <section className="py-12 bg-gradient-to-br from-[hsl(350,50%,97%)] to-[hsl(186,50%,97%)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="h-64 bg-white rounded-2xl animate-pulse" />
              ))}
            </div>
          ) : filteredCommunities.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredCommunities.map((community) => (
                <Link key={community.id} to={`/communities/${community.slug}`}>
                  <Card className="group hover-lift cursor-pointer overflow-hidden bg-white rounded-2xl shadow-card hover:shadow-elevated transition-all duration-300">
                    {/* Banner */}
                    <div className="relative h-32 bg-gradient-to-r from-[hsl(350,100%,85%)] to-[hsl(186,100%,85%)] overflow-hidden">
                      {community.banner_url ? (
                        <img
                          src={community.banner_url}
                          alt={community.name}
                          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-[hsl(350,80%,80%)] to-[hsl(186,80%,80%)]" />
                      )}

                      {community.nsfw && (
                        <div className="absolute top-2 right-2">
                          <Badge className="bg-red-500 text-white">18+</Badge>
                        </div>
                      )}

                      {community.is_verified && (
                        <div className="absolute top-2 left-2">
                          <Badge className="bg-blue-500 text-white flex items-center gap-1">
                            <Shield className="w-3 h-3" />
                            Verified
                          </Badge>
                        </div>
                      )}
                    </div>

                    {/* Avatar */}
                    <div className="relative px-6 -mt-12">
                      <div className="w-24 h-24 rounded-full border-4 border-white shadow-lg overflow-hidden bg-white">
                        {community.avatar_url ? (
                          <img src={community.avatar_url} alt={community.name} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-[hsl(350,80%,80%)] to-[hsl(186,80%,80%)] flex items-center justify-center">
                            <Users className="w-10 h-10 text-gray-700" />
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Content */}
                    <div className="p-6 pt-4">
                      <h3 className="text-xl font-bold text-gray-900 mb-2 group-hover:text-[hsl(350,80%,60%)] transition-colors">
                        {community.name}
                      </h3>

                      <Badge className="mb-3 bg-[hsl(350,100%,95%)] text-[hsl(350,80%,60%)] border-0">
                        {community.category}
                      </Badge>

                      <p className="text-sm text-gray-600 mb-4 line-clamp-2">{community.description}</p>

                      <div className="flex items-center justify-between text-sm text-gray-500">
                        <div className="flex items-center gap-1">
                          <Users className="w-4 h-4" />
                          <span>{community.member_count.toLocaleString()} members</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <TrendingUp className="w-4 h-4" />
                          <span>{community.post_count} posts</span>
                        </div>
                      </div>
                    </div>
                  </Card>
                </Link>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <Users className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-xl font-bold text-gray-900 mb-2">No communities found</h3>
              <p className="text-gray-600 mb-6">Try adjusting your filters or create a new community</p>
              <Button
                className="bg-gradient-to-r from-[hsl(350,100%,80%)] to-[hsl(350,80%,70%)] text-gray-900 border-0"
                onClick={handleCreateClick}
              >
                <Plus className="mr-2 w-4 h-4" />
                Create Community
              </Button>
            </div>
          )}
        </div>
      </section>

      {/* Info Section */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">How Candy Works</h2>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              Support your favorite community creators and earn money from your content
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="text-center p-6 group hover-lift">
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[hsl(350,100%,80%)] to-[hsl(350,80%,70%)] flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform duration-300 shadow-md">
                <Sparkles className="w-8 h-8 text-gray-900" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">1. Buy Candy</h3>
              <p className="text-gray-600">Purchase candy packages to support creators in communities you love</p>
            </div>

            <div className="text-center p-6 group hover-lift">
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[hsl(186,100%,80%)] to-[hsl(186,80%,70%)] flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform duration-300 shadow-md">
                <Heart className="w-8 h-8 text-gray-900" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">2. Gift to Creators</h3>
              <p className="text-gray-600">Gift candy to posts and creators you enjoy to show appreciation</p>
            </div>

            <div className="text-center p-6 group hover-lift">
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[hsl(140,100%,80%)] to-[hsl(140,80%,70%)] flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform duration-300 shadow-md">
                <Star className="w-8 h-8 text-gray-900" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">3. Earn Money</h3>
              <p className="text-gray-600">Collect 2000+ candies to unlock payouts and monetize your content</p>
            </div>
          </div>
        </div>
      </section>

      {/* Create Community Modal */}
      <Dialog open={createOpen} onOpenChange={(open) => setCreateOpen(open)}>
        <DialogContent className="sm:max-w-[540px] bg-white">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold">Create Community</DialogTitle>
            <DialogDescription>
              Fill in the details below to start a new community. You’ll be added as the owner.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateSubmit} className="space-y-4">
            <div>
              <Label htmlFor="name">Name *</Label>
              <Input
                id="name"
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="e.g., LA Swingers Paradise"
                required
              />
              <p className="text-xs text-gray-500 mt-1">
                Slug: {generateSlug(form.name) || "your-community-name"}
              </p>
            </div>

            <div>
              <Label htmlFor="description">Description *</Label>
              <Textarea
                id="description"
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                placeholder="Describe your community..."
                rows={4}
                required
              />
              <p className="text-xs text-gray-500 mt-1">
                {form.description.length} / 500 characters (min 20)
              </p>
            </div>

            <div>
              <Label htmlFor="category">Category *</Label>
              <select
                id="category"
                value={form.category}
                onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                className="w-full px-3 py-2 border rounded-md"
              >
                {CATEGORIES.filter((c) => c.value !== "all").map((cat) => (
                  <option key={cat.value} value={cat.value}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-between rounded-md border p-3 bg-red-50">
              <div className="space-y-1">
                <p className="text-sm font-semibold text-red-900">NSFW (18+)</p>
                <p className="text-xs text-red-700">Toggle if the community allows adult content.</p>
              </div>
              <Switch
                id="nsfw"
                checked={form.nsfw}
                onCheckedChange={(checked) => setForm((p) => ({ ...p, nsfw: checked }))}
              />
            </div>

            <div className="flex gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                className="flex-1"
                onClick={() => setCreateOpen(false)}
                disabled={createLoading}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="flex-1 bg-gradient-to-r from-[hsl(350,100%,80%)] to-[hsl(350,80%,70%)] text-gray-900 font-semibold border-0"
                disabled={createLoading}
              >
                {createLoading ? "Creating..." : "Create"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};