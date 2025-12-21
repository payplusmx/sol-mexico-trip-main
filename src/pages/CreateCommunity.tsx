// Minor tweaks: no logic changes, kept wiring intact.
import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Card } from "@/components/ui/card";
import { Users, Upload, AlertCircle, CheckCircle2, Sparkles, Shield } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

const CATEGORIES = [
  "swingers",
  "lesbian",
  "gay",
  "trans",
  "bdsm",
  "goth",
  "fetish",
  "kink",
  "roleplay",
  "couples",
  "singles",
  "other",
];

const RESERVED_SLUGS = new Set(["create", "new", "admin", "settings", "community", "communities"]);
const sb = supabase as any;

export const CreateCommunity = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    category: "swingers",
    nsfw: true,
    rules: "",
  });
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string>("");
  const [bannerPreview, setBannerPreview] = useState<string>("");

  useEffect(() => {
    if (!user) return;
    const channel = supabase
      .channel("community-realtime")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "communities",
          filter: `owner_id=eq.${user.id}`,
        },
        (payload) => {
          const slug = (payload.new as any)?.slug as string | undefined;
          if (slug) navigate(`/communities/${slug}`);
        }
      )
      .subscribe();
    channelRef.current = channel;
    return () => {
      channelRef.current?.unsubscribe();
      channelRef.current = null;
    };
  }, [user, navigate]);

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const validateImage = (file: File) => {
    const MAX_MB = 8;
    const allowed = ["image/jpeg", "image/png", "image/webp"];
    if (!allowed.includes(file.type)) {
      toast.error("Only JPEG, PNG, or WEBP images are allowed");
      return false;
    }
    if (file.size > MAX_MB * 1024 * 1024) {
      toast.error(`Image must be under ${MAX_MB}MB`);
      return false;
    }
    return true;
  };

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && validateImage(file)) {
      setAvatarFile(file);
      const reader = new FileReader();
      reader.onloadend = () => setAvatarPreview(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleBannerChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && validateImage(file)) {
      setBannerFile(file);
      const reader = new FileReader();
      reader.onloadend = () => setBannerPreview(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const uploadImage = async (file: File, path: string): Promise<string | null> => {
    try {
      const fileExt = file.name.split(".").pop();
      const fileName = `${crypto.randomUUID()}.${fileExt}`;
      const filePath = `${path}/${fileName}`;

      const { error: uploadError } = await supabase.storage.from("community-media").upload(filePath, file);
      if (uploadError) throw uploadError;

      const {
        data: { publicUrl },
      } = supabase.storage.from("community-media").getPublicUrl(filePath);
      return publicUrl;
    } catch (error) {
      console.error("Error uploading image:", error);
      return null;
    }
  };

  const generateSlug = (name: string): string =>
    name
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, "")
      .replace(/[\s_-]+/g, "-")
      .replace(/^-+|-+$/g, "");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast.error("You must be logged in to create a community");
      return;
    }
    if (formData.name.length < 3) {
      toast.error("Community name must be at least 3 characters");
      return;
    }
    if (formData.description.length < 20) {
      toast.error("Description must be at least 20 characters");
      return;
    }

    const slug = generateSlug(formData.name);
    if (!slug || RESERVED_SLUGS.has(slug)) {
      toast.error("Please choose a different community name");
      return;
    }

    setLoading(true);
    try {
      const { data: existing, error: existingError } = await sb
        .from("communities")
        .select("id")
        .eq("slug", slug)
        .maybeSingle();
      if (existingError) throw existingError;
      if (existing) {
        toast.error("That community name is already taken");
        setLoading(false);
        return;
      }

      let avatarUrl = null;
      let bannerUrl = null;
      if (avatarFile) avatarUrl = await uploadImage(avatarFile, "avatars");
      if (bannerFile) bannerUrl = await uploadImage(bannerFile, "banners");

      const rules = formData.rules
        .split("\n")
        .filter((rule) => rule.trim())
        .map((rule) => ({ text: rule.trim() }));

      const { data: community, error: communityError } = await sb
        .from("communities")
        .insert({
          name: formData.name.trim(),
          slug,
          description: formData.description.trim(),
          category: formData.category,
          nsfw: formData.nsfw,
          is_active: true,
          owner_id: user.id,
          avatar_url: avatarUrl,
          banner_url: bannerUrl,
          rules,
          moderators: [user.id],
          member_count: 1,
          post_count: 0,
        })
        .select()
        .single();
      if (communityError) throw communityError;
      if (!community) throw new Error("Community creation failed");

      const { error: memberError } = await sb.from("community_members").insert({
        community_id: community.id,
        user_id: user.id,
        role: "owner",
      });
      if (memberError) throw memberError;

      const { data: verify } = await sb.from("communities").select("slug").eq("id", community.id).maybeSingle();
      toast.success("Community created successfully!");
      navigate(`/communities/${verify?.slug || slug}`);
    } catch (error: any) {
      console.error("Error creating community:", error);
      toast.error(error.message || "Failed to create community");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background py-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 bg-gradient-to-r from-pink-100 to-blue-100 px-4 py-2 rounded-full mb-6">
            <Sparkles className="w-5 h-5 text-pink-500" />
            <span className="text-sm font-semibold text-gray-900">Create Your Community</span>
          </div>
          <h1 className="text-4xl md:text-5xl font-bold mb-4 text-gray-900">
            Start Your Own <span className="bg-gradient-to-r from-pink-600 to-purple-600 bg-clip-text text-transparent">NSFW Community</span>
          </h1>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Build a community around your interests and earn rewards from your members
          </p>
        </div>

        {/* Form */}
        <Card className="bg-white rounded-2xl shadow-lg p-8">
          <form onSubmit={handleSubmit} className="space-y-8">
            {/* Banner Upload */}
            <div>
              <Label className="text-lg font-semibold mb-2 block">Community Banner</Label>
              <div className="relative h-48 bg-gradient-to-r from-pink-100 to-blue-100 rounded-xl overflow-hidden border-2 border-dashed border-gray-300 hover:border-pink-300 transition-colors">
                {bannerPreview ? (
                  <img src={bannerPreview} alt="Banner preview" className="w-full h-full object-cover" />
                ) : (
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <Upload className="w-12 h-12 text-gray-400 mb-2" />
                    <span className="text-sm text-gray-500">Click to upload banner (1200x300)</span>
                  </div>
                )}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleBannerChange}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
              </div>
            </div>

            {/* Avatar Upload */}
            <div>
              <Label className="text-lg font-semibold mb-2 block">Community Avatar</Label>
              <div className="flex items-center gap-4">
                <div className="relative w-32 h-32 rounded-full bg-gradient-to-br from-pink-100 to-blue-100 border-4 border-white shadow-lg overflow-hidden">
                  {avatarPreview ? (
                    <img src={avatarPreview} alt="Avatar preview" className="w-full h-full object-cover" />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <Users className="w-12 h-12 text-gray-400" />
                    </div>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarChange}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                </div>
                <div>
                  <p className="text-sm text-gray-500 mt-2">Recommended: 400x400px</p>
                </div>
              </div>
            </div>

            {/* Community Name */}
            <div>
              <Label htmlFor="name" className="text-lg font-semibold mb-2 block">
                Community Name *
              </Label>
              <Input
                id="name"
                name="name"
                type="text"
                value={formData.name}
                onChange={handleInputChange}
                placeholder="e.g., LA Swingers Paradise"
                className="text-lg"
                required
              />
              <p className="text-sm text-gray-500 mt-2">Slug: {generateSlug(formData.name) || "your-community-name"}</p>
            </div>

            {/* Description */}
            <div>
              <Label htmlFor="description" className="text-lg font-semibold mb-2 block">
                Description *
              </Label>
              <Textarea
                id="description"
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                placeholder="Describe your community..."
                rows={5}
                className="text-base"
                required
              />
              <p className="text-sm text-gray-500 mt-2">{formData.description.length} / 500 characters (min 20)</p>
            </div>

            {/* Category */}
            <div>
              <Label htmlFor="category" className="text-lg font-semibold mb-2 block">
                Category *
              </Label>
              <select
                id="category"
                name="category"
                value={formData.category}
                onChange={handleInputChange}
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-pink-300 outline-none text-base"
                required
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat.charAt(0).toUpperCase() + cat.slice(1)}
                  </option>
                ))}
              </select>
            </div>

            {/* Rules */}
            <div>
              <Label htmlFor="rules" className="text-lg font-semibold mb-2 block">
                Community Rules
              </Label>
              <Textarea
                id="rules"
                name="rules"
                value={formData.rules}
                onChange={handleInputChange}
                placeholder={`Enter each rule on a new line\n1. Be respectful\n2. No spam\n3. Mark NSFW content appropriately`}
                rows={6}
                className="text-base font-mono"
              />
            </div>

            {/* NSFW Toggle */}
            <div className="flex items-center justify-between p-4 bg-red-50 rounded-xl border-2 border-red-200">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-6 h-6 text-red-600 flex-shrink-0 mt-1" />
                <div>
                  <Label htmlFor="nsfw" className="text-base font-semibold text-gray-900">
                    NSFW Content (18+)
                  </Label>
                  <p className="text-sm text-gray-600 mt-1">This community will contain adult content</p>
                </div>
              </div>
              <Switch
                id="nsfw"
                checked={formData.nsfw}
                onCheckedChange={(checked) => setFormData({ ...formData, nsfw: checked })}
              />
            </div>

            {/* Info Box */}
            <div className="bg-blue-50 border-2 border-blue-200 rounded-xl p-6">
              <div className="flex items-start gap-3">
                <Shield className="w-6 h-6 text-blue-600 flex-shrink-0" />
                <div>
                  <h3 className="font-semibold text-gray-900 mb-2">Community Guidelines</h3>
                  <ul className="text-sm text-gray-600 space-y-1">
                    <li>• All content must comply with our Terms of Service</li>
                    <li>• You're responsible for moderating your community</li>
                    <li>• Earn candy when members gift your posts</li>
                    <li>• Reach 2000 candies to unlock payouts</li>
                  </ul>
                </div>
              </div>
            </div>

            {/* Submit Button */}
            <div className="flex gap-4">
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={() => navigate("/communities")}
                className="flex-1"
                disabled={loading}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="lg"
                className="flex-1 bg-gradient-to-r from-[hsl(350,100%,80%)] to-[hsl(350,80%,70%)] text-gray-900 font-semibold hover:shadow-lg transition-all border-0"
                disabled={loading}
              >
                {loading ? <>Creating...</> : <><CheckCircle2 className="w-5 h-5 mr-2" /> Create Community</>}
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
};