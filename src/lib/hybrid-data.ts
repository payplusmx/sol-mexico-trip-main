import { supabase } from "@/integrations/supabase/client";

export interface Post {
  id:  string;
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
  status: "published" | "draft" | "scheduled" | "archived";
  scheduledFor:  string | null;
  isMock?: boolean;
}

const DEMO_POSTS: Post[] = [
  {
    id: "demo-1",
    type: "image",
    thumbnail: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400",
    title: "Beach Day Vibes 🏖️",
    description: "Enjoying the sunset at Miami Beach",
    likes: 2340,
    comments: 156,
    views: 12450,
    shares: 89,
    isLocked: false,
    price: null,
    createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    status: "published",
    scheduledFor: null,
    isMock: true,
  },
  {
    id: "demo-2",
    type: "video",
    thumbnail: "https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?w=400",
    title: "Exclusive BTS Video 🎬",
    description: "Behind the scenes of my latest photoshoot",
    likes: 5670,
    comments: 289,
    views: 23400,
    shares: 234,
    isLocked: true,
    price: 9.99,
    createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
    status: "published",
    scheduledFor: null,
    isMock: true,
  },
  {
    id: "demo-3",
    type: "image",
    thumbnail: "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=400",
    title: "New Lingerie Set 💎",
    description: "Exclusive premium content for VIP subscribers",
    likes: 8900,
    comments: 423,
    views: 34500,
    shares: 156,
    isLocked: true,
    price: 14.99,
    createdAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString(),
    status: "published",
    scheduledFor: null,
    isMock: true,
  },
];

class HybridDataManager {
  private editKey = "orgazumfans_demo_edits";

  getDemoPosts(): Post[] {
    const edits = this.getEdits();
    return DEMO_POSTS.map((post) => {
      const edit = edits[post.id];
      return edit ? { ...post, ... edit } : post;
    }).filter((p) => p.status !== "archived");
  }

  async getAllPosts(): Promise<Post[]> {
    const realPosts = await this.fetchRealPosts();
    const demoPosts = this.getDemoPosts();
    return [...realPosts, ...demoPosts]. sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  async fetchRealPosts(): Promise<Post[]> {
    try {
      const { data:  { user } } = await supabase.auth.getUser();
      if (!user) return [];

      const { data:  content, error } = await supabase
        .from("creator_content")
        .select("*")
        .eq("creator_id", user.id)
        .order("created_at", { ascending:  false });

      if (error || !content) return [];

      return content.map((item: any) => ({
        id: item. id,
        type: item. media_type,
        thumbnail: item.thumbnail_url || item.media_url,
        title: item.title,
        description: item.description || "",
        likes: item.likes || 0,
        comments:  item.comments || 0,
        views: item.views || 0,
        shares: item. shares || 0,
        isLocked: ! item.is_free,
        price: item.is_free ? null : item.price,
        createdAt: item.created_at,
        updatedAt: item.updated_at,
        status: item.status || "published",
        scheduledFor: item.scheduled_for,
        isMock: false,
      }));
    } catch {
      return [];
    }
  }

  private getEdits(): Record<string, Partial<Post>> {
    try {
      const stored = localStorage.getItem(this. editKey);
      return stored ? JSON.parse(stored) : {};
    } catch {
      return {};
    }
  }

  saveEdit(postId: string, updates: Partial<Post>): void {
    const edits = this.getEdits();
    edits[postId] = { ... edits[postId], ...updates };
    localStorage.setItem(this.editKey, JSON.stringify(edits));
  }

  deleteDemoPost(postId: string): void {
    const edits = this.getEdits();
    edits[postId] = { ... edits[postId], status:  "archived" };
    localStorage. setItem(this.editKey, JSON.stringify(edits));
  }

  async deleteRealPost(postId: string): Promise<boolean> {
    try {
      const { error } = await supabase. from("creator_content").delete().eq("id", postId);
      return ! error;
    } catch {
      return false;
    }
  }

  async updatePost(postId: string, updates: Partial<Post>): Promise<boolean> {
    if (postId. startsWith("demo-")) {
      this.saveEdit(postId, updates);
      return true;
    }

    try {
      const updateData:  any = {};
      if (updates.title) updateData.title = updates.title;
      if (updates.description !== undefined) updateData.description = updates.description;
      if (updates.price !== undefined) updateData.price = updates.price;
      if (updates.isLocked !== undefined) updateData.is_free = ! updates.isLocked;
      if (updates.status) updateData.status = updates.status;
      if (updates.scheduledFor !== undefined) updateData.scheduled_for = updates.scheduledFor;

      const { error } = await supabase
        .from("creator_content")
        .update(updateData)
        .eq("id", postId);

      return !error;
    } catch {
      return false;
    }
  }

  resetDemoContent(): void {
    localStorage.removeItem(this.editKey);
  }
}

export const hybridData = new HybridDataManager();
export default hybridData;