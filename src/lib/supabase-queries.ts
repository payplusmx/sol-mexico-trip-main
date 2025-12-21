// ============================================================================
// SUPABASE QUERY HELPERS
// Optimized queries for OrgazumFans Creator Dashboard
// ============================================================================

import { supabase } from "@/integrations/supabase/client";

// ============================================================================
// TYPES
// ============================================================================

export interface CreatorContent {
  id: string;
  creator_id: string;
  title: string;
  description: string | null;
  media_url:  string;
  thumbnail_url:  string | null;
  media_type: "image" | "video";
  price: number;
  is_free: boolean;
  views: number;
  likes: number;
  comments:  number;
  shares: number;
  tags: string[] | null;
  category: string | null;
  status: "published" | "draft" | "scheduled" | "archived";
  scheduled_for: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreatorStats {
  total_posts: number;
  total_images: number;
  total_videos: number;
  published_posts: number;
  draft_posts: number;
  free_posts: number;
  paid_posts: number;
  total_views: number;
  total_likes: number;
  total_comments: number;
  total_shares: number;
  avg_views_per_post: number;
  avg_likes_per_post: number;
}

// ============================================================================
// CONTENT QUERIES
// ============================================================================

/**
 * Fetch all content for the authenticated creator
 * Includes drafts, published, and scheduled content
 */
export async function fetchCreatorContent(): Promise<CreatorContent[]> {
  const { data, error } = await supabase
    .from("creator_content")
    .select("*")
    .order("created_at", { ascending:  false });

  if (error) {
    console.error("Error fetching creator content:", error);
    throw error;
  }

  return data || [];
}

/**
 * Fetch published content only
 */
export async function fetchPublishedContent(): Promise<CreatorContent[]> {
  const { data, error } = await supabase
    .from("creator_content")
    .select("*")
    .eq("status", "published")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Error fetching published content:", error);
    throw error;
  }

  return data || [];
}

/**
 * Fetch single content by ID
 */
export async function fetchContentById(id:  string): Promise<CreatorContent | null> {
  const { data, error } = await supabase
    .from("creator_content")
    .select("*")
    .eq("id", id)
    .single();

  if (error) {
    console.error("Error fetching content by ID:", error);
    return null;
  }

  return data;
}

/**
 * Fetch creator statistics
 */
export async function fetchCreatorStats(): Promise<CreatorStats | null> {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data, error } = await supabase
    .from("creator_stats")
    .select("*")
    .eq("creator_id", user.id)
    .single();

  if (error) {
    console.error("Error fetching creator stats:", error);
    return null;
  }

  return data;
}

/**
 * Fetch trending content (last 7 days)
 */
export async function fetchTrendingContent(limit: number = 10): Promise<CreatorContent[]> {
  const { data, error } = await supabase. rpc("get_trending_content", {
    limit_count: limit,
  });

  if (error) {
    console.error("Error fetching trending content:", error);
    return [];
  }

  return data || [];
}

// ============================================================================
// CONTENT MUTATIONS
// ============================================================================

/**
 * Update content (title, description, pricing, etc.)
 */
export async function updateContent(
  id: string,
  updates: Partial<Omit<CreatorContent, "id" | "creator_id" | "created_at" | "updated_at">>
) {
  const { data, error } = await supabase
    .from("creator_content")
    .update(updates)
    .eq("id", id)
    .select()
    .single();

  if (error) {
    console.error("Error updating content:", error);
    throw error;
  }

  return data;
}

/**
 * Delete content and associated media file
 */
export async function deleteContent(id: string): Promise<boolean> {
  try {
    // First, get the content to find the media URL
    const content = await fetchContentById(id);
    if (!content) {
      throw new Error("Content not found");
    }

    // Extract file path from media_url
    const url = new URL(content.media_url);
    const pathParts = url.pathname.split("/");
    const filePath = pathParts. slice(pathParts.indexOf("creator-content") + 1).join("/");

    // Delete from database
    const { error:  dbError } = await supabase. from("creator_content").delete().eq("id", id);

    if (dbError) {
      console.error("Error deleting content from database:", dbError);
      throw dbError;
    }

    // Delete file from storage
    if (filePath) {
      const { error: storageError } = await supabase. storage
        .from("creator-content")
        .remove([filePath]);

      if (storageError) {
        console.warn("Error deleting file from storage:", storageError);
        // Don't throw - database delete succeeded
      }
    }

    return true;
  } catch (error) {
    console.error("Error in deleteContent:", error);
    throw error;
  }
}

/**
 * Change content status (publish, draft, archive)
 */
export async function updateContentStatus(
  id: string,
  status: "published" | "draft" | "scheduled" | "archived",
  scheduledFor?: string
) {
  const updates:  any = { status };

  if (status === "scheduled" && scheduledFor) {
    updates.scheduled_for = scheduledFor;
  } else if (status !== "scheduled") {
    updates.scheduled_for = null;
  }

  return updateContent(id, updates);
}

/**
 * Toggle content free/paid status
 */
export async function toggleContentPricing(id: string, isFree: boolean, price?: number) {
  return updateContent(id, {
    is_free: isFree,
    price: isFree ? 0 : price || 9.99,
  });
}

// ============================================================================
// ENGAGEMENT FUNCTIONS
// ============================================================================

/**
 * Increment view count
 */
export async function incrementViews(contentId: string) {
  const { error } = await supabase. rpc("increment_content_views", {
    content_id: contentId,
  });

  if (error) {
    console.error("Error incrementing views:", error);
  }
}

/**
 * Increment like count
 */
export async function incrementLikes(contentId: string) {
  const { error } = await supabase.rpc("increment_content_likes", {
    content_id: contentId,
  });

  if (error) {
    console.error("Error incrementing likes:", error);
  }
}

/**
 * Increment comment count
 */
export async function incrementComments(contentId: string) {
  const { error } = await supabase.rpc("increment_content_comments", {
    content_id: contentId,
  });

  if (error) {
    console.error("Error incrementing comments:", error);
  }
}

// ============================================================================
// BULK OPERATIONS
// ============================================================================

/**
 * Bulk delete content
 */
export async function bulkDeleteContent(ids: string[]): Promise<{ success: string[]; failed: string[] }> {
  const success: string[] = [];
  const failed: string[] = [];

  for (const id of ids) {
    try {
      await deleteContent(id);
      success.push(id);
    } catch (error) {
      console.error(`Failed to delete content ${id}:`, error);
      failed.push(id);
    }
  }

  return { success, failed };
}

/**
 * Bulk update status
 */
export async function bulkUpdateStatus(
  ids:  string[],
  status: "published" | "draft" | "archived"
): Promise<{ success:  string[]; failed: string[] }> {
  const success: string[] = [];
  const failed:  string[] = [];

  for (const id of ids) {
    try {
      await updateContentStatus(id, status);
      success.push(id);
    } catch (error) {
      console.error(`Failed to update status for content ${id}:`, error);
      failed.push(id);
    }
  }

  return { success, failed };
}

// ============================================================================
// SEARCH & FILTER
// ============================================================================

/**
 * Search content by title, description, or tags
 */
export async function searchContent(query: string): Promise<CreatorContent[]> {
  const { data, error } = await supabase
    . from("creator_content")
    .select("*")
    .or(`title.ilike.%${query}%,description.ilike.%${query}%`)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Error searching content:", error);
    return [];
  }

  return data || [];
}

/**
 * Filter content by multiple criteria
 */
export async function filterContent(filters: {
  status?: string;
  mediaType?: string;
  isFree?: boolean;
  category?: string;
  dateFrom?: string;
  dateTo?:  string;
}): Promise<CreatorContent[]> {
  let query = supabase.from("creator_content").select("*");

  if (filters.status) {
    query = query.eq("status", filters.status);
  }

  if (filters.mediaType) {
    query = query.eq("media_type", filters.mediaType);
  }

  if (filters.isFree !== undefined) {
    query = query.eq("is_free", filters.isFree);
  }

  if (filters.category) {
    query = query.eq("category", filters.category);
  }

  if (filters. dateFrom) {
    query = query.gte("created_at", filters.dateFrom);
  }

  if (filters.dateTo) {
    query = query.lte("created_at", filters.dateTo);
  }

  query = query.order("created_at", { ascending: false });

  const { data, error } = await query;

  if (error) {
    console.error("Error filtering content:", error);
    return [];
  }

  return data || [];
}

// ============================================================================
// EXPORT
// ============================================================================

export const supabaseQueries = {
  // Content
  fetchCreatorContent,
  fetchPublishedContent,
  fetchContentById,
  fetchCreatorStats,
  fetchTrendingContent,

  // Mutations
  updateContent,
  deleteContent,
  updateContentStatus,
  toggleContentPricing,

  // Engagement
  incrementViews,
  incrementLikes,
  incrementComments,

  // Bulk
  bulkDeleteContent,
  bulkUpdateStatus,

  // Search
  searchContent,
  filterContent,
};

export default supabaseQueries;