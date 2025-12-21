import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import {
  ArrowUp,
  ArrowDown,
  MessageCircle,
  Share2,
  MoreVertical,
  Pin,
  Lock,
  Edit,
  Trash2,
  Flag,
  Heart,
  Sparkles
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';

interface CommunityPostProps {
  post: {
    id: string;
    title: string;
    content: string;
    media_urls: string[];
    user_id: string;
    upvote_count: number;
    downvote_count: number;
    comment_count: number;
    candy_count: number;
    pinned: boolean;
    locked: boolean;
    created_at: string;
    profiles?:  {
      username: string;
      avatar_url?:  string;
    };
  };
  onGiftCandy: () => void;
  onRefresh: () => void;
}

export const CommunityPost = ({ post, onGiftCandy, onRefresh }: CommunityPostProps) => {
  const { user } = useAuth();
  const [userVote, setUserVote] = useState<'up' | 'down' | null>(null);
  const [showMenu, setShowMenu] = useState(false);

  const handleVote = async (voteType: 'up' | 'down') => {
    if (!user) {
      toast.error('Please login to vote');
      return;
    }

    try {
      // Check if user already voted
      const { data: existingVote } = await supabase
        .from('community_votes')
        .select('*')
        .eq('user_id', user.id)
        .eq('post_id', post.id)
        .single();

      if (existingVote) {
        // If same vote, remove it
        if (existingVote.vote_type === voteType) {
          await supabase
            .from('community_votes')
            .delete()
            .eq('id', existingVote.id);

          // Update post counts
          const field = voteType === 'up' ?  'upvote_count' : 'downvote_count';
          await supabase
            .from('community_posts')
            .update({ [field]: post[field] - 1 })
            .eq('id', post.id);

          setUserVote(null);
        } else {
          // Change vote
          await supabase
            .from('community_votes')
            .update({ vote_type: voteType })
            .eq('id', existingVote.id);

          // Update both counts
          const oldField = existingVote.vote_type === 'up' ? 'upvote_count' : 'downvote_count';
          const newField = voteType === 'up' ?  'upvote_count' : 'downvote_count';
          await supabase
            .from('community_posts')
            .update({
              [oldField]: post[oldField] - 1,
              [newField]: post[newField] + 1
            })
            .eq('id', post.id);

          setUserVote(voteType);
        }
      } else {
        // New vote
        await supabase
          .from('community_votes')
          .insert({
            user_id: user.id,
            post_id: post.id,
            vote_type: voteType
          });

        // Update post count
        const field = voteType === 'up' ? 'upvote_count' : 'downvote_count';
        await supabase
          . from('community_posts')
          .update({ [field]: post[field] + 1 })
          .eq('id', post.id);

        setUserVote(voteType);
      }

      onRefresh();
    } catch (error:  any) {
      console.error('Error voting:', error);
      toast.error(error.message || 'Failed to vote');
    }
  };

  const handleDelete = async () => {
    if (!user || user.id !== post.user_id) return;

    if (! confirm('Are you sure you want to delete this post?')) return;

    try {
      const { error } = await supabase
        .from('community_posts')
        .delete()
        .eq('id', post.id);

      if (error) throw error;

      toast.success('Post deleted');
      onRefresh();
    } catch (error: any) {
      console.error('Error deleting post:', error);
      toast.error(error.message || 'Failed to delete post');
    }
  };

  const getVoteCount = () => {
    return post.upvote_count - post.downvote_count;
  };

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (seconds < 60) return `${seconds}s ago`;
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
    if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`;
    return date.toLocaleDateString();
  };

  return (
    <Card className="bg-white rounded-2xl shadow-card hover:shadow-elevated transition-all duration-300 overflow-hidden">
      <div className="flex gap-4 p-6">
        {/* Vote Section */}
        <div className="flex flex-col items-center gap-2 flex-shrink-0">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => handleVote('up')}
            className={`p-1 hover:bg-green-50 ${userVote === 'up' ? 'text-green-600' : 'text-gray-400'}`}
          >
            <ArrowUp className="w-6 h-6" />
          </Button>
          <span className={`font-bold text-lg ${
            getVoteCount() > 0 ? 'text-green-600' : 
            getVoteCount() < 0 ? 'text-red-600' : 
            'text-gray-600'
          }`}>
            {getVoteCount()}
          </span>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => handleVote('down')}
            className={`p-1 hover:bg-red-50 ${userVote === 'down' ? 'text-red-600' : 'text-gray-400'}`}
          >
            <ArrowDown className="w-6 h-6" />
          </Button>
        </div>

        {/* Content Section */}
        <div className="flex-1 min-w-0">
          {/* Header */}
          <div className="flex items-start justify-between mb-3">
            <div className="flex items-center gap-3 flex-wrap">
              {/* Author Avatar */}
              <Link to={`/profile/${post.user_id}`} className="flex items-center gap-2 hover:opacity-80 transition-opacity">
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[hsl(350,100%,80%)] to-[hsl(186,100%,80%)] overflow-hidden">
                  {post.profiles?.avatar_url ?  (
                    <img src={post.profiles.avatar_url} alt={post.profiles.username} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-white font-bold text-sm">
                      {post.profiles?.username?.[0]?.toUpperCase() || 'U'}
                    </div>
                  )}
                </div>
                <span className="font-semibold text-gray-900 hover:text-[hsl(350,80%,60%)]">
                  {post.profiles?.username || 'Anonymous'}
                </span>
              </Link>
              <span className="text-sm text-gray-500">â€¢</span>
              <span className="text-sm text-gray-500">{formatTimeAgo(post.created_at)}</span>
              
              {/* Badges */}
              {post.pinned && (
                <Badge className="bg-blue-100 text-blue-700 border-0 flex items-center gap-1">
                  <Pin className="w-3 h-3" />
                  Pinned
                </Badge>
              )}
              {post.locked && (
                <Badge className="bg-gray-100 text-gray-700 border-0 flex items-center gap-1">
                  <Lock className="w-3 h-3" />
                  Locked
                </Badge>
              )}
            </div>

            {/* Menu */}
            <div className="relative">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowMenu(!showMenu)}
                className="p-1"
              >
                <MoreVertical className="w-5 h-5 text-gray-400" />
              </Button>
              {showMenu && (
                <div className="absolute right-0 top-8 bg-white rounded-lg shadow-elevated border-2 border-gray-100 py-2 min-w-[160px] z-10">
                  {user?.id === post.user_id ? (
                    <>
                      <button className="w-full px-4 py-2 text-left hover:bg-gray-50 flex items-center gap-2 text-sm">
                        <Edit className="w-4 h-4" />
                        Edit
                      </button>
                      <button
                        onClick={handleDelete}
                        className="w-full px-4 py-2 text-left hover:bg-red-50 flex items-center gap-2 text-sm text-red-600"
                      >
                        <Trash2 className="w-4 h-4" />
                        Delete
                      </button>
                    </>
                  ) : (
                    <button className="w-full px-4 py-2 text-left hover:bg-gray-50 flex items-center gap-2 text-sm">
                      <Flag className="w-4 h-4" />
                      Report
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Title */}
          <h3 className="text-xl font-bold text-gray-900 mb-2 hover:text-[hsl(350,80%,60%)] cursor-pointer transition-colors">
            {post.title}
          </h3>

          {/* Content */}
          <p className="text-gray-700 mb-4 whitespace-pre-wrap">{post.content}</p>

          {/* Media */}
          {post.media_urls && post.media_urls.length > 0 && (
            <div className="grid grid-cols-2 gap-2 mb-4">
              {post.media_urls.slice(0, 4).map((url, index) => (
                <div key={index} className="relative aspect-video rounded-lg overflow-hidden bg-gray-100">
                  <img src={url} alt="" className="w-full h-full object-cover" />
                  {index === 3 && post.media_urls.length > 4 && (
                    <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                      <span className="text-white font-bold text-2xl">+{post.media_urls.length - 4}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center gap-4 text-sm text-gray-500">
            <button className="flex items-center gap-1 hover:text-blue-600 transition-colors">
              <MessageCircle className="w-5 h-5" />
              <span>{post.comment_count} Comments</span>
            </button>
            <button
              onClick={onGiftCandy}
              className="flex items-center gap-1 hover:text-[hsl(350,80%,60%)] transition-colors"
            >
              <Sparkles className="w-5 h-5" />
              <span>{post.candy_count} Candy</span>
            </button>
            <button className="flex items-center gap-1 hover: text-gray-700 transition-colors">
              <Share2 className="w-5 h-5" />
              <span>Share</span>
            </button>
            <Button
              onClick={onGiftCandy}
              size="sm"
              className="ml-auto bg-gradient-to-r from-[hsl(350,100%,80%)] to-[hsl(350,80%,70%)] text-gray-900 border-0 hover:shadow-md transition-all"
            >
              <Heart className="w-4 h-4 mr-1" />
              Gift Candy
            </Button>
          </div>
        </div>
      </div>
    </Card>
  );
};
