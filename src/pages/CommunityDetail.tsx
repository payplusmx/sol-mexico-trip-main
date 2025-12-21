import React, { useEffect, useState, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import {
  Plus,
  MessageCircle,
  Heart,
  ThumbsDown,
  Share2,
  Loader2,
  Edit2,
  Trash2,
  Send,
  Image as ImageIcon,
  X,
  Candy,
} from "lucide-react";

// ============================================================================
// TYPES
// ============================================================================

interface Community {
  id: string;
  name: string;
  slug: string;
  description: string;
  category: string;
  nsfw: boolean;
  owner_id: string;
  avatar_url:  string | null;
  banner_url: string | null;
  member_count: number;
  post_count: number;
  is_verified: boolean;
  is_active: boolean;
  rules:  any;
  moderators: string[];
  created_at: string;
  updated_at: string;
}

interface Post {
  id: string;
  community_id: string;
  user_id: string;
  title: string;
  content: string;
  media_urls: string[] | null;
  nsfw: boolean;
  pinned: boolean;
  locked:  boolean;
  view_count: number;
  upvote_count: number;
  downvote_count: number;
  comment_count: number;
  candy_count: number;
  created_at: string;
  updated_at: string;
  profiles?:  {
    id: string;
    username: string;
    avatar_url:  string | null;
  };
  user_vote?:  {
    type: "upvote" | "downvote" | null;
  };
}

interface Comment {
  id: string;
  post_id: string;
  user_id: string;
  content: string;
  created_at: string;
  updated_at: string;
  profiles?: {
    username: string;
    avatar_url: string | null;
  };
}

interface CandyGift {
  id: string;
  post_id: string;
  user_id: string;
  amount: number;
  message?:  string;
  created_at:  string;
}

// ============================================================================
// COMPONENT
// ============================================================================

export const CommunityDetail: React.FC = () => {
  const { slug } = useParams<{ slug:  string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  // ========================================
  // STATE - MAIN DATA
  // ========================================
  const [community, setCommunity] = useState<Community | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [comments, setComments] = useState<{ [postId: string]: Comment[] }>({});
  const [loading, setLoading] = useState(true);
  const [isMember, setIsMember] = useState(false);
  const [isOwner, setIsOwner] = useState(false);
  const [isModerator, setIsModerator] = useState(false);

  // ========================================
  // STATE - UI
  // ========================================
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [showCandyModal, setShowCandyModal] = useState(false);
  const [selectedPostForCandy, setSelectedPostForCandy] = useState<Post | null>(null);
  const [showCommentInput, setShowCommentInput] = useState<{ [postId: string]: boolean }>({});

  // ========================================
  // STATE - FORMS
  // ========================================
  const [postTitle, setPostTitle] = useState("");
  const [postContent, setPostContent] = useState("");
  const [postImages, setPostImages] = useState<File[]>([]);
  const [commentText, setCommentText] = useState<{ [postId: string]: string }>({});
  const [candyAmount, setCandyAmount] = useState(10);
  const [candyMessage, setCandyMessage] = useState("");

  // ========================================
  // STATE - LOADING
  // ========================================
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isJoining, setIsJoining] = useState(false);
  const [postsLoading, setPostsLoading] = useState(false);
  const [commentsLoading, setCommentsLoading] = useState<{ [postId: string]: boolean }>({});
  const [sendingComment, setSendingComment] = useState<{ [postId: string]: boolean }>({});
  const [sendingCandy, setSendingCandy] = useState(false);
  const [userCandyBalance, setUserCandyBalance] = useState(0);

  // ============================================================================
  // FETCH COMMUNITY
  // ============================================================================
  useEffect(() => {
    const fetchCommunity = async () => {
      if (!slug) {
        toast.error("Invalid community URL");
        navigate("/communities");
        return;
      }

      try {
        setLoading(true);

        const { data, error } = await supabase
          .from("communities")
          .select("*")
          .eq("slug", slug)
          .single();

        if (error || !data) {
          toast.error("Community not found");
          navigate("/communities");
          return;
        }

        setCommunity(data as Community);

        if (user?.id === data.owner_id) {
          setIsOwner(true);
          setIsMember(true);
          setIsModerator(true);
        }
      } catch (error) {
        console.error("Error:", error);
        toast.error("Failed to load community");
        navigate("/communities");
      } finally {
        setLoading(false);
      }
    };

    fetchCommunity();
  }, [slug, user?.id, navigate]);

  // ============================================================================
  // CHECK MEMBERSHIP & CANDY BALANCE
  // ============================================================================
  useEffect(() => {
    const check = async () => {
      if (!user?. id || !community?.id || isOwner) return;

      try {
        // Check membership
        const { data: memberData } = await supabase
          .from("community_members")
          .select("role")
          .eq("community_id", community.id)
          .eq("user_id", user. id)
          .maybeSingle();

        setIsMember(!! memberData);
        setIsModerator(memberData?.role === "moderator");

        // Check candy balance
        const { data: candyData } = await supabase
          .from("user_candy_balance")
          .select("balance")
          .eq("user_id", user.id)
          .maybeSingle();

        setUserCandyBalance(candyData?.balance || 0);
      } catch (error) {
        console.error("Error checking membership/candy:", error);
      }
    };

    check();
  }, [user?.id, community?.id, isOwner]);

  // ============================================================================
  // FETCH POSTS
  // ============================================================================
  useEffect(() => {
    const fetchPosts = async () => {
      if (!community?. id) return;

      try {
        setPostsLoading(true);

        const { data, error } = await supabase
          .from("community_posts")
          .select("*, profiles:  user_id(id, username, avatar_url)")
          .eq("community_id", community.id)
          .order("created_at", { ascending: false });

        if (error) throw error;

        setPosts((data || []) as Post[]);
      } catch (error) {
        console.error("Error fetching posts:", error);
        toast.error("Failed to load posts");
      } finally {
        setPostsLoading(false);
      }
    };

    fetchPosts();
  }, [community?.id]);

  // ============================================================================
  // FETCH COMMENTS FOR POST
  // ============================================================================
  const fetchComments = useCallback(async (postId: string) => {
    try {
      setCommentsLoading((prev) => ({ ...prev, [postId]: true }));

      const { data, error } = await supabase
        .from("community_comments")
        .select("*, profiles: user_id(username, avatar_url)")
        .eq("post_id", postId)
        .order("created_at", { ascending: true });

      if (error) throw error;

      setComments((prev) => ({ ...prev, [postId]: (data || []) as Comment[] }));
    } catch (error) {
      console.error("Error fetching comments:", error);
    } finally {
      setCommentsLoading((prev) => ({ ...prev, [postId]: false }));
    }
  }, []);

  // ============================================================================
  // JOIN COMMUNITY
  // ============================================================================
  const handleJoin = useCallback(async () => {
    if (!user?.id || !community?.id) {
      toast.error("Please login first");
      return;
    }

    try {
      setIsJoining(true);

      const { error } = await supabase. from("community_members").insert({
        community_id: community. id,
        user_id:  user.id,
        role: "member",
      });

      if (error) throw error;

      setIsMember(true);
      setCommunity({
        ...community,
        member_count: community.member_count + 1,
      });
      toast.success(`Joined ${community.name}!`);
    } catch (error) {
      console.error("Error joining:", error);
      if ((error as any).code === "23505") {
        setIsMember(true);
        return;
      }
      toast. error("Failed to join community");
    } finally {
      setIsJoining(false);
    }
  }, [user?.id, community]);

  // ============================================================================
  // CREATE POST WITH IMAGES
  // ============================================================================
  const handleCreatePost = useCallback(async () => {
    if (!postTitle.trim() || !postContent.trim()) {
      toast.error("Title and content are required");
      return;
    }

    if (!user?.id || !community?.id) {
      toast.error("Please login first");
      return;
    }

    if (! isMember && !isOwner) {
      toast.error("You must be a member to post");
      return;
    }

    try {
      setIsSubmitting(true);

      let mediaUrls: string[] = [];

      // Upload images if any
      if (postImages. length > 0) {
        for (const image of postImages) {
          try {
            const fileName = `${Date.now()}-${image.name}`;
            const { error:  uploadError } = await supabase. storage
              .from("community-media")
              .upload(`posts/${community.id}/${fileName}`, image);

            if (uploadError) throw uploadError;

            const { data } = supabase.storage
              .from("community-media")
              .getPublicUrl(`posts/${community.id}/${fileName}`);

            mediaUrls.push(data.publicUrl);
          } catch (error) {
            console.error("Image upload error:", error);
            toast.error("Failed to upload image");
            return;
          }
        }
      }

      const { error } = await supabase. from("community_posts").insert({
        community_id: community.id,
        user_id: user.id,
        title: postTitle. trim(),
        content: postContent.trim(),
        media_urls: mediaUrls. length > 0 ? mediaUrls : null,
        nsfw: community. nsfw,
      });

      if (error) throw error;

      toast.success("Post created!");

      setPostTitle("");
      setPostContent("");
      setPostImages([]);
      setShowCreateForm(false);

      // Refresh posts
      const { data } = await supabase
        .from("community_posts")
        .select("*, profiles: user_id(id, username, avatar_url)")
        .eq("community_id", community.id)
        .order("created_at", { ascending: false });

      setPosts((data || []) as Post[]);

      setCommunity({
        ...community,
        post_count: community.post_count + 1,
      });
    } catch (error) {
      console.error("Error creating post:", error);
      toast.error("Failed to create post");
    } finally {
      setIsSubmitting(false);
    }
  }, [postTitle, postContent, postImages, user?.id, community, isMember, isOwner]);

  // ============================================================================
  // EDIT POST
  // ============================================================================
  const handleEditPost = useCallback(
    async (postId: string) => {
      if (!postTitle.trim() || !postContent.trim()) {
        toast.error("Title and content are required");
        return;
      }

      try {
        setIsSubmitting(true);

        const { error } = await supabase
          .from("community_posts")
          .update({
            title: postTitle.trim(),
            content: postContent.trim(),
            updated_at: new Date().toISOString(),
          })
          .eq("id", postId);

        if (error) throw error;

        toast.success("Post updated!");

        setEditingPostId(null);
        setPostTitle("");
        setPostContent("");

        // Refresh posts
        const { data } = await supabase
          .from("community_posts")
          .select("*, profiles: user_id(id, username, avatar_url)")
          .eq("community_id", community?. id)
          .order("created_at", { ascending: false });

        setPosts((data || []) as Post[]);
      } catch (error) {
        console.error("Error editing post:", error);
        toast.error("Failed to update post");
      } finally {
        setIsSubmitting(false);
      }
    },
    [postTitle, postContent, community?. id]
  );

  // ============================================================================
  // DELETE POST
  // ============================================================================
  const handleDeletePost = useCallback(async (postId: string) => {
    if (!window.confirm("Are you sure you want to delete this post?")) return;

    try {
      const { error } = await supabase
        .from("community_posts")
        .delete()
        .eq("id", postId);

      if (error) throw error;

      toast.success("Post deleted");

      setPosts((prev) => prev.filter((p) => p.id !== postId));

      setCommunity((prev) =>
        prev
          ?  { ...prev, post_count: Math.max(0, prev.post_count - 1) }
          : null
      );
    } catch (error) {
      console.error("Error deleting post:", error);
      toast.error("Failed to delete post");
    }
  }, []);

  // ============================================================================
  // VOTE ON POST
  // ============================================================================
  const handleVote = useCallback(
    async (postId: string, voteType: "upvote" | "downvote") => {
      if (!user?.id) {
        toast.error("Please login to vote");
        return;
      }

      try {
        const { data:  existing } = await supabase
          .from("community_post_votes")
          .select("id")
          .eq("post_id", postId)
          .eq("user_id", user. id)
          .maybeSingle();

        if (existing) {
          // Remove vote
          await supabase
            .from("community_post_votes")
            .delete()
            .eq("id", existing.id);
        } else {
          // Add vote
          await supabase. from("community_post_votes").insert({
            post_id:  postId,
            user_id: user.id,
            vote_type: voteType,
          });
        }

        // Refresh posts
        const { data } = await supabase
          .from("community_posts")
          .select("*, profiles: user_id(id, username, avatar_url)")
          .eq("community_id", community?.id)
          .order("created_at", { ascending: false });

        setPosts((data || []) as Post[]);
      } catch (error) {
        console.error("Error voting:", error);
        toast.error("Failed to vote");
      }
    },
    [user?. id, community?.id]
  );

  // ============================================================================
  // ADD COMMENT
  // ============================================================================
  const handleAddComment = useCallback(
    async (postId: string) => {
      const text = commentText[postId];

      if (!text?. trim()) {
        toast.error("Comment cannot be empty");
        return;
      }

      if (!user?.id) {
        toast.error("Please login to comment");
        return;
      }

      try {
        setSendingComment((prev) => ({ ...prev, [postId]: true }));

        const { error } = await supabase. from("community_comments").insert({
          post_id: postId,
          user_id: user.id,
          content: text. trim(),
        });

        if (error) throw error;

        toast.success("Comment added!");
        setCommentText((prev) => ({ ...prev, [postId]: "" }));

        // Refresh comments
        await fetchComments(postId);

        // Update comment count on post
        setPosts((prev) =>
          prev.map((p) =>
            p.id === postId
              ? { ...p, comment_count: (p.comment_count || 0) + 1 }
              : p
          )
        );
      } catch (error) {
        console.error("Error adding comment:", error);
        toast.error("Failed to add comment");
      } finally {
        setSendingComment((prev) => ({ ...prev, [postId]: false }));
      }
    },
    [commentText, user?.id, fetchComments]
  );

  // ============================================================================
  // SEND CANDY GIFT
  // ============================================================================
  const handleSendCandy = useCallback(async () => {
    if (!user?.id || !selectedPostForCandy) {
      toast.error("Please login first");
      return;
    }

    if (candyAmount > userCandyBalance) {
      toast.error("Insufficient candy balance");
      return;
    }

    try {
      setSendingCandy(true);

      // Create candy gift record
      const { error:  giftError } = await supabase
        .from("candy_gifts")
        .insert({
          post_id: selectedPostForCandy.id,
          user_id: user.id,
          amount: candyAmount,
          message: candyMessage || null,
        });

      if (giftError) throw giftError;

      // Deduct from user balance
      const { error: balanceError } = await supabase
        .from("user_candy_balance")
        .update({ balance: userCandyBalance - candyAmount })
        .eq("user_id", user.id);

      if (balanceError) throw balanceError;

      // Update post candy count
      const { error: updateError } = await supabase
        .from("community_posts")
        .update({
          candy_count: (selectedPostForCandy.candy_count || 0) + candyAmount,
        })
        .eq("id", selectedPostForCandy.id);

      if (updateError) throw updateError;

      toast.success(`Sent ${candyAmount} candy!`);

      setUserCandyBalance(userCandyBalance - candyAmount);
      setCandyAmount(10);
      setCandyMessage("");
      setShowCandyModal(false);

      // Refresh posts
      const { data } = await supabase
        .from("community_posts")
        .select("*, profiles: user_id(id, username, avatar_url)")
        .eq("community_id", community?. id)
        .order("created_at", { ascending: false });

      setPosts((data || []) as Post[]);
    } catch (error) {
      console.error("Error sending candy:", error);
      toast.error("Failed to send candy");
    } finally {
      setSendingCandy(false);
    }
  }, [
    user?.id,
    selectedPostForCandy,
    candyAmount,
    candyMessage,
    userCandyBalance,
    community?. id,
  ]);

  // ============================================================================
  // RENDER
  // ============================================================================

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Loader2 className="w-8 h-8 animate-spin text-gray-400" />
      </div>
    );
  }

  if (! community) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50">
        <MessageCircle className="w-12 h-12 text-gray-400 mb-4" />
        <p className="text-lg font-semibold text-gray-900">Community not found</p>
      </div>
    );
  }

  const canCreatePost = isMember || isOwner;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* BANNER */}
      <div
        className="h-48 bg-gradient-to-r from-pink-300 to-blue-300 bg-cover bg-center"
        style={{
          backgroundImage: community.banner_url
            ? `url('${community.banner_url}')`
            : undefined,
        }}
      />

      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* HEADER */}
        <div className="flex flex-col md:flex-row gap-6 mb-8 items-start">
          <div className="flex gap-6 flex-1">
            <div className="w-28 h-28 rounded-full bg-white border-4 border-white shadow-lg overflow-hidden flex-shrink-0 -mt-16">
              {community.avatar_url && (
                <img
                  src={community.avatar_url}
                  alt={community.name}
                  className="w-full h-full object-cover"
                />
              )}
            </div>

            <div className="pt-4 flex-1">
              <h1 className="text-4xl font-bold text-gray-900 mb-2">
                r/{community.name}
              </h1>
              <p className="text-gray-600 mb-4">{community.description}</p>
              <div className="flex flex-wrap gap-6 text-sm text-gray-600">
                <span>{community.member_count. toLocaleString()} members</span>
                <span>{community.post_count} posts</span>
                <span>
                  Created {new Date(community.created_at).toLocaleDateString()}
                </span>
              </div>
            </div>
          </div>

          {! isMember && ! isOwner && (
            <Button
              onClick={handleJoin}
              disabled={isJoining}
              className="bg-pink-500 hover:bg-pink-600 text-white h-fit"
            >
              <Plus className="w-4 h-4 mr-2" />
              {isJoining ? "Joining..." : "Join"}
            </Button>
          )}

          {user && (
            <div className="text-right">
              <p className="text-sm text-gray-600">Your candy balance</p>
              <p className="text-2xl font-bold text-pink-500">
                <Candy className="w-6 h-6 inline mr-1" />
                {userCandyBalance}
              </p>
            </div>
          )}
        </div>

        {/* MAIN CONTENT */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* POSTS */}
          <div className="lg:col-span-2 space-y-6">
            {/* CREATE POST */}
            {canCreatePost && (
              <Card className="p-6">
                {! showCreateForm ?  (
                  <button
                    onClick={() => setShowCreateForm(true)}
                    className="w-full px-4 py-3 text-left bg-gray-100 rounded-lg text-gray-700 hover:bg-gray-200 transition font-medium"
                  >
                    Create a post... 
                  </button>
                ) : (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-semibold text-gray-900 mb-2">
                        Title
                      </label>
                      <Input
                        placeholder="Enter post title"
                        value={postTitle}
                        onChange={(e) => setPostTitle(e.target.value)}
                        disabled={isSubmitting}
                        maxLength={300}
                      />
                      <p className="text-xs text-gray-500 mt-1">
                        {postTitle.length}/300 characters
                      </p>
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-gray-900 mb-2">
                        Content
                      </label>
                      <Textarea
                        placeholder="What's on your mind?"
                        value={postContent}
                        onChange={(e) => setPostContent(e.target.value)}
                        disabled={isSubmitting}
                        rows={6}
                      />
                    </div>

                    {/* IMAGE UPLOAD */}
                    <div>
                      <label className="block text-sm font-semibold text-gray-900 mb-2">
                        Images (optional)
                      </label>
                      <div className="flex gap-2">
                        <label className="flex-1 px-4 py-2 border-2 border-dashed border-gray-300 rounded-lg text-center cursor-pointer hover:border-gray-400">
                          <ImageIcon className="w-4 h-4 mx-auto mb-1" />
                          <span className="text-sm text-gray-600">Click to upload</span>
                          <input
                            type="file"
                            multiple
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const files = Array.from(e.target.files || []);
                              setPostImages((prev) => [...prev, ...files]);
                            }}
                          />
                        </label>
                      </div>
                      {postImages.length > 0 && (
                        <div className="mt-3 space-y-2">
                          {postImages.map((img, idx) => (
                            <div
                              key={idx}
                              className="flex items-center justify-between bg-gray-100 p-2 rounded"
                            >
                              <span className="text-sm text-gray-600">{img.name}</span>
                              <button
                                onClick={() => {
                                  setPostImages((prev) =>
                                    prev.filter((_, i) => i !== idx)
                                  );
                                }}
                                className="text-red-500 hover:text-red-700"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="flex gap-3 justify-end">
                      <Button
                        variant="outline"
                        onClick={() => {
                          setShowCreateForm(false);
                          setPostTitle("");
                          setPostContent("");
                          setPostImages([]);
                        }}
                        disabled={isSubmitting}
                      >
                        Cancel
                      </Button>
                      <Button
                        onClick={handleCreatePost}
                        disabled={
                          isSubmitting || !postTitle.trim() || !postContent.trim()
                        }
                        className="bg-pink-500 hover:bg-pink-600 text-white"
                      >
                        {isSubmitting ? (
                          <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            Posting...
                          </>
                        ) : (
                          <>
                            <Plus className="w-4 h-4 mr-2" />
                            Post
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                )}
              </Card>
            )}

            {/* POSTS LIST */}
            {postsLoading ?  (
              <div className="flex justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-gray-400" />
              </div>
            ) : posts.length === 0 ? (
              <Card className="p-12 text-center">
                <MessageCircle className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                <h3 className="text-xl font-bold text-gray-900 mb-2">
                  No posts yet
                </h3>
                <p className="text-gray-600 mb-6">
                  Be the first to post in this community!
                </p>
                {canCreatePost && (
                  <Button
                    onClick={() => setShowCreateForm(true)}
                    className="bg-pink-500 hover:bg-pink-600 text-white"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Create First Post
                  </Button>
                )}
              </Card>
            ) : (
              <div className="space-y-6">
                {posts.map((post) => (
                  <Card key={post.id} className="p-6 hover:shadow-md transition">
                    {/* POST HEADER */}
                    <div className="flex justify-between items-start mb-4">
                      <div className="flex gap-3">
                        <div className="w-10 h-10 rounded-full bg-gray-200 flex-shrink-0 overflow-hidden">
                          {post.profiles?. avatar_url && (
                            <img
                              src={post.profiles. avatar_url}
                              alt={post.profiles.username}
                              className="w-full h-full object-cover"
                            />
                          )}
                        </div>
                        <div>
                          <p className="font-semibold text-sm text-gray-900">
                            u/{post.profiles?. username || "deleted"}
                          </p>
                          <p className="text-xs text-gray-500">
                            {new Date(post.created_at).toLocaleDateString()}
                          </p>
                        </div>
                      </div>

                      {/* EDIT/DELETE */}
                      {(user?. id === post.user_id || isOwner || isModerator) && (
                        <div className="flex gap-2">
                          {user?.id === post.user_id && (
                            <>
                              <button
                                onClick={() => {
                                  setEditingPostId(post.id);
                                  setPostTitle(post. title);
                                  setPostContent(post.content);
                                }}
                                className="p-2 hover:bg-gray-100 rounded text-blue-600"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDeletePost(post.id)}
                                className="p-2 hover:bg-gray-100 rounded text-red-600"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </>
                          )}
                        </div>
                      )}
                    </div>

                    {/* POST CONTENT */}
                    {editingPostId === post.id ?  (
                      <div className="space-y-3 mb-4">
                        <Input
                          value={postTitle}
                          onChange={(e) => setPostTitle(e.target. value)}
                          disabled={isSubmitting}
                        />
                        <Textarea
                          value={postContent}
                          onChange={(e) => setPostContent(e.target.value)}
                          disabled={isSubmitting}
                          rows={4}
                        />
                        <div className="flex gap-2 justify-end">
                          <Button
                            variant="outline"
                            onClick={() => {
                              setEditingPostId(null);
                              setPostTitle("");
                              setPostContent("");
                            }}
                          >
                            Cancel
                          </Button>
                          <Button
                            onClick={() => handleEditPost(post.id)}
                            disabled={isSubmitting}
                            className="bg-blue-500 hover:bg-blue-600 text-white"
                          >
                            Save
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <h3 className="text-lg font-bold text-gray-900 mb-3">
                          {post. title}
                        </h3>
                        <p className="text-gray-700 mb-4 whitespace-pre-wrap">
                          {post.content}
                        </p>

                        {/* IMAGES */}
                        {post.media_urls && post.media_urls.length > 0 && (
                          <div className="grid grid-cols-2 gap-2 mb-4 rounded-lg overflow-hidden">
                            {post.media_urls.map((url, idx) => (
                              <img
                                key={idx}
                                src={url}
                                alt={`Post image ${idx + 1}`}
                                className="w-full h-40 object-cover"
                              />
                            ))}
                          </div>
                        )}
                      </>
                    )}

                    {/* ACTIONS */}
                    <div className="flex flex-wrap gap-4 pt-4 border-t">
                      <button className="flex items-center gap-2 text-sm text-gray-600 hover:text-red-500 transition">
                        <Heart className="w-4 h-4" />
                        <span>{post.upvote_count}</span>
                      </button>
                      <button
                        onClick={() => handleVote(post.id, "downvote")}
                        className="flex items-center gap-2 text-sm text-gray-600 hover:text-blue-500 transition"
                      >
                        <ThumbsDown className="w-4 h-4" />
                        <span>{post.downvote_count}</span>
                      </button>
                      <button
                        onClick={() => {
                          setShowCommentInput((prev) => ({
                            ...prev,
                            [post.id]: !prev[post.id],
                          }));
                          if (! comments[post.id]) {
                            fetchComments(post.id);
                          }
                        }}
                        className="flex items-center gap-2 text-sm text-gray-600 hover:text-blue-500 transition"
                      >
                        <MessageCircle className="w-4 h-4" />
                        <span>{post.comment_count}</span>
                      </button>
                      <button
                        onClick={() => {
                          setSelectedPostForCandy(post);
                          setShowCandyModal(true);
                        }}
                        className="flex items-center gap-2 text-sm text-gray-600 hover: text-pink-500 transition"
                      >
                        <Candy className="w-4 h-4" />
                        <span>{post.candy_count}</span>
                      </button>
                    </div>

                    {/* COMMENTS SECTION */}
                    {showCommentInput[post.id] && (
                      <div className="mt-6 space-y-4 border-t pt-4">
                        {commentsLoading[post.id] ? (
                          <div className="flex justify-center">
                            <Loader2 className="w-4 h-4 animate-spin" />
                          </div>
                        ) : (
                          <>
                            {comments[post. id]?.map((comment) => (
                              <div key={comment. id} className="flex gap-3">
                                <div className="w-8 h-8 rounded-full bg-gray-200 overflow-hidden flex-shrink-0">
                                  {comment.profiles?.avatar_url && (
                                    <img
                                      src={comment.profiles.avatar_url}
                                      alt={comment. profiles.username}
                                      className="w-full h-full object-cover"
                                    />
                                  )}
                                </div>
                                <div className="flex-1">
                                  <p className="font-semibold text-sm text-gray-900">
                                    u/{comment.profiles?.username || "user"}
                                  </p>
                                  <p className="text-sm text-gray-700">
                                    {comment.content}
                                  </p>
                                </div>
                              </div>
                            ))}
                          </>
                        )}

                        {/* COMMENT INPUT */}
                        <div className="flex gap-2">
                          <Input
                            placeholder="Write a comment..."
                            value={commentText[post.id] || ""}
                            onChange={(e) => {
                              setCommentText((prev) => ({
                                ...prev,
                                [post.id]: e. target.value,
                              }));
                            }}
                            disabled={sendingComment[post.id]}
                          />
                          <Button
                            onClick={() => handleAddComment(post.id)}
                            disabled={
                              sendingComment[post. id] || ! commentText[post.id]?. trim()
                            }
                            size="icon"
                            className="bg-pink-500 hover:bg-pink-600"
                          >
                            <Send className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    )}
                  </Card>
                ))}
              </div>
            )}
          </div>

          {/* SIDEBAR */}
          <aside className="space-y-6">
            <Card className="p-6">
              <h2 className="text-lg font-bold text-gray-900 mb-4">About</h2>
              <p className="text-sm text-gray-600 mb-6">{community.description}</p>
              <div className="space-y-3 text-sm text-gray-600 border-t pt-4">
                <div className="flex justify-between">
                  <span>Members</span>
                  <span className="font-semibold text-gray-900">
                    {community.member_count. toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Posts</span>
                  <span className="font-semibold text-gray-900">
                    {community.post_count}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Created</span>
                  <span className="font-semibold text-gray-900">
                    {new Date(community.created_at).toLocaleDateString()}
                  </span>
                </div>
              </div>
            </Card>

            <Card className="p-6 bg-pink-50 border-pink-200">
              <h2 className="text-lg font-bold text-gray-900 mb-2">Earn with Candy</h2>
              <p className="text-sm text-gray-600 mb-4">
                Creators earn when members gift candy to their posts! 
              </p>
              <Button className="w-full bg-pink-500 hover:bg-pink-600 text-white font-semibold">
                Buy Candy
              </Button>
            </Card>
          </aside>
        </div>
      </div>

      {/* CANDY GIFT MODAL */}
      <Dialog open={showCandyModal} onOpenChange={setShowCandyModal}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>Gift Candy</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-gray-900 mb-2">
                Amount
              </label>
              <div className="flex gap-2">
                {[5, 10, 25, 50]. map((amount) => (
                  <button
                    key={amount}
                    onClick={() => setCandyAmount(amount)}
                    className={`flex-1 py-2 rounded font-semibold text-sm transition ${
                      candyAmount === amount
                        ?  "bg-pink-500 text-white"
                        : "bg-gray-100 text-gray-900 hover:bg-gray-200"
                    }`}
                  >
                    {amount}
                  </button>
                ))}
              </div>
              <p className="text-xs text-gray-500 mt-2">
                Your balance: {userCandyBalance}
              </p>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-900 mb-2">
                Message (optional)
              </label>
              <Textarea
                placeholder="Send a message with your gift"
                value={candyMessage}
                onChange={(e) => setCandyMessage(e.target. value)}
                rows={3}
              />
            </div>

            <div className="flex gap-2 justify-end">
              <Button
                variant="outline"
                onClick={() => setShowCandyModal(false)}
              >
                Cancel
              </Button>
              <Button
                onClick={handleSendCandy}
                disabled={sendingCandy || candyAmount > userCandyBalance}
                className="bg-pink-500 hover:bg-pink-600 text-white"
              >
                {sendingCandy ? (
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                ) : (
                  <Candy className="w-4 h-4 mr-2" />
                )}
                Send {candyAmount} Candy
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default CommunityDetail;