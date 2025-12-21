import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Star, MapPin, Calendar, Heart, Share2, ArrowLeft, Globe, Instagram, Twitter, Facebook, Video } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

// Reusable gradient button classes
const gradientButtonClass = "bg-gradient-to-r from-[hsl(350,100%,80%)] to-[hsl(186,100%,80%)] text-gray-900 font-semibold hover:from-[hsl(350,100%,75%)] hover:to-[hsl(186,100%,75%)] border-0 shadow-md hover:shadow-lg transition-all";

export default function ModelProfile() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [reviewText, setReviewText] = useState('');
  const [rating, setRating] = useState(5);

  const { data: model, isLoading } = useQuery({
    queryKey: ['model', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('models')
        .select(`
          *,
          model_photos(*),
          model_videos(*)
        `)
        .eq('id', id)
        .single();
      
      if (error) throw error;
      
      // Increment views
      await supabase
        .from('models')
        .update({ views: (data.views || 0) + 1 })
        .eq('id', id);
      
      return data;
    }
  });

  const { data: reviews } = useQuery({
    queryKey: ['reviews', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('model_reviews')
        .select('*')
        .eq('model_id', id)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data;
    }
  });

  const submitReview = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error('Please sign in to leave a review');
      
      const { error } = await supabase
        .from('model_reviews')
        .insert({
          model_id: id,
          user_id: user.id,
          rating,
          review_text: reviewText
        });
      
      if (error) throw error;
    },
    onSuccess: () => {
      toast({ title: 'Review submitted successfully' });
      setReviewText('');
      setRating(5);
      queryClient.invalidateQueries({ queryKey:  ['reviews', id] });
      queryClient.invalidateQueries({ queryKey:  ['model', id] });
    },
    onError: (error:  Error) => {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    }
  });

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[hsl(350,50%,97%)] to-[hsl(186,50%,97%)]">
        <div className="animate-pulse text-lg text-gray-600">Loading...</div>
      </div>
    );
  }

  if (!model) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[hsl(350,50%,97%)] to-[hsl(186,50%,97%)]">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-4 text-gray-900">Model not found</h2>
          <Button onClick={() => navigate('/models')} className={gradientButtonClass}>
            Back to Models
          </Button>
        </div>
      </div>
    );
  }

  const sortedPhotos = model.model_photos?. sort((a, b) => a.display_order - b.display_order) || [];
  const sortedVideos = model.model_videos?. filter(v => v.is_visible)?.sort((a, b) => a.display_order - b.display_order) || [];

  return (
    <div className="min-h-screen bg-gradient-to-br from-[hsl(350,50%,98%)] to-[hsl(186,50%,98%)] pb-12">
      <div className="container mx-auto px-4 py-6">
        <Button variant="ghost" onClick={() => navigate('/models')} className="mb-4 text-gray-700 hover:text-gray-900 hover:bg-[hsl(350,50%,95%)]">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Models
        </Button>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Profile Header */}
            <Card className="border-[hsl(350,40%,90%)]">
              <CardContent className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h1 className="text-3xl font-bold mb-2 text-gray-900">{model.stage_name}</h1>
                    <div className="flex items-center gap-2 text-gray-600">
                      <MapPin className="h-4 w-4 text-[hsl(350,80%,65%)]" />
                      <span>{model.city}, {model.state}</span>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    {model.is_vip && (
                      <Badge className="bg-gradient-to-r from-[hsl(350,100%,80%)] to-[hsl(186,100%,80%)] text-gray-900">
                        <Star className="h-3 w-3 mr-1" />
                        VIP
                      </Badge>
                    )}
                    {model.is_verified && (
                      <Badge className="bg-gradient-to-r from-[hsl(186,100%,75%)] to-[hsl(186,80%,65%)] text-gray-900">
                        Verified
                      </Badge>
                    )}
                  </div>
                </div>

                {model.rating > 0 && (
                  <div className="flex items-center gap-2 mb-4">
                    <div className="flex">
                      {[...Array(5)].map((_, i) => (
                        <Star
                          key={i}
                          className={`h-5 w-5 ${
                            i < Math.round(model.rating)
                              ? 'fill-[hsl(350,80%,70%)] text-[hsl(350,80%,70%)]'
                              : 'text-gray-300'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="font-medium text-gray-900">{model.rating.toFixed(1)}</span>
                    <span className="text-gray-500">({model.total_reviews} reviews)</span>
                  </div>
                )}

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
                  {model.age && (
                    <div>
                      <p className="text-sm text-gray-500">Age</p>
                      <p className="font-semibold text-gray-900">{model.age}</p>
                    </div>
                  )}
                  {model.height && (
                    <div>
                      <p className="text-sm text-gray-500">Height</p>
                      <p className="font-semibold text-gray-900">{model.height}</p>
                    </div>
                  )}
                  {model.languages && model.languages.length > 0 && (
                    <div>
                      <p className="text-sm text-gray-500">Languages</p>
                      <p className="font-semibold text-gray-900">{model.languages.join(', ')}</p>
                    </div>
                  )}
                  {model.hourly_rate && (
                    <div>
                      <p className="text-sm text-gray-500">Rate</p>
                      <p className="font-semibold text-[hsl(350,80%,55%)]">${model.hourly_rate}/hr</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Tabs */}
            <Tabs defaultValue="about">
              <TabsList className="w-full bg-gradient-to-r from-[hsl(350,50%,95%)] to-[hsl(186,50%,95%)]">
                <TabsTrigger value="about" className="flex-1 data-[state=active]:bg-white data-[state=active]:shadow-sm">About</TabsTrigger>
                <TabsTrigger value="gallery" className="flex-1 data-[state=active]:bg-white data-[state=active]:shadow-sm">Gallery</TabsTrigger>
                {sortedVideos.length > 0 && (
                  <TabsTrigger value="videos" className="flex-1 data-[state=active]:bg-white data-[state=active]:shadow-sm">Videos</TabsTrigger>
                )}
                <TabsTrigger value="reviews" className="flex-1 data-[state=active]:bg-white data-[state=active]:shadow-sm">Reviews</TabsTrigger>
              </TabsList>

              <TabsContent value="about" className="mt-6">
                <Card className="border-[hsl(350,40%,90%)]">
                  <CardHeader>
                    <CardTitle className="text-gray-900">About Me</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-gray-600 whitespace-pre-wrap">
                      {model.bio || 'No bio available'}
                    </p>

                    {model.services_offered && model.services_offered.length > 0 && (
                      <div className="mt-6">
                        <h3 className="font-semibold mb-3 text-gray-900">Services Offered</h3>
                        <div className="flex flex-wrap gap-2">
                          {model.services_offered.map((service, i) => (
                            <Badge key={i} className="bg-gradient-to-r from-[hsl(186,100%,85%)] to-[hsl(186,80%,75%)] text-gray-800">
                              {service}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Social Media Links */}
                    {(model.website_url || model.instagram_url || model.twitter_url || model.tiktok_url || model.facebook_url || model.onlyfans_url) && (
                      <div className="mt-6 pt-6 border-t border-[hsl(350,40%,90%)]">
                        <h3 className="font-semibold mb-3 text-gray-900">Connect</h3>
                        <div className="flex flex-wrap gap-2">
                          {model.website_url && (
                            <Button variant="outline" size="sm" asChild className="border-[hsl(350,40%,85%)] hover:border-[hsl(186,60%,75%)] hover:bg-[hsl(350,50%,97%)]">
                              <a href={model.website_url} target="_blank" rel="noopener noreferrer">
                                <Globe className="h-4 w-4 mr-2 text-[hsl(350,80%,65%)]" />
                                Website
                              </a>
                            </Button>
                          )}
                          {model.instagram_url && (
                            <Button variant="outline" size="sm" asChild className="border-[hsl(350,40%,85%)] hover:border-[hsl(186,60%,75%)] hover:bg-[hsl(350,50%,97%)]">
                              <a href={model.instagram_url} target="_blank" rel="noopener noreferrer">
                                <Instagram className="h-4 w-4 mr-2 text-[hsl(350,80%,65%)]" />
                                Instagram
                              </a>
                            </Button>
                          )}
                          {model.twitter_url && (
                            <Button variant="outline" size="sm" asChild className="border-[hsl(350,40%,85%)] hover:border-[hsl(186,60%,75%)] hover:bg-[hsl(350,50%,97%)]">
                              <a href={model.twitter_url} target="_blank" rel="noopener noreferrer">
                                <Twitter className="h-4 w-4 mr-2 text-[hsl(186,80%,45%)]" />
                                Twitter
                              </a>
                            </Button>
                          )}
                          {model.facebook_url && (
                            <Button variant="outline" size="sm" asChild className="border-[hsl(350,40%,85%)] hover:border-[hsl(186,60%,75%)] hover:bg-[hsl(350,50%,97%)]">
                              <a href={model.facebook_url} target="_blank" rel="noopener noreferrer">
                                <Facebook className="h-4 w-4 mr-2 text-[hsl(186,80%,45%)]" />
                                Facebook
                              </a>
                            </Button>
                          )}
                          {model.tiktok_url && (
                            <Button variant="outline" size="sm" asChild className="border-[hsl(350,40%,85%)] hover:border-[hsl(186,60%,75%)] hover:bg-[hsl(350,50%,97%)]">
                              <a href={model.tiktok_url} target="_blank" rel="noopener noreferrer">
                                <Video className="h-4 w-4 mr-2 text-[hsl(350,80%,65%)]" />
                                TikTok
                              </a>
                            </Button>
                          )}
                          {model.onlyfans_url && (
                            <Button variant="outline" size="sm" asChild className="border-[hsl(350,40%,85%)] hover:border-[hsl(186,60%,75%)] hover:bg-[hsl(350,50%,97%)]">
                              <a href={model.onlyfans_url} target="_blank" rel="noopener noreferrer">
                                <Star className="h-4 w-4 mr-2 text-[hsl(350,80%,65%)]" />
                                OnlyFans
                              </a>
                            </Button>
                          )}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="gallery" className="mt-6">
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {sortedPhotos.map((photo) => (
                    <div key={photo.id} className="aspect-square overflow-hidden rounded-lg border border-[hsl(350,40%,90%)]">
                      <img
                        src={photo.photo_url}
                        alt={photo.alt_text || "Model photo"}
                        className="w-full h-full object-cover hover:scale-110 transition-transform duration-300"
                      />
                    </div>
                  ))}
                </div>
              </TabsContent>

              {sortedVideos.length > 0 && (
                <TabsContent value="videos" className="mt-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {sortedVideos.map((video) => (
                      <Card key={video.id} className="border-[hsl(350,40%,90%)]">
                        <CardContent className="p-4">
                          {video.title_en && (
                            <h4 className="font-semibold mb-2 text-gray-900">{video.title_en}</h4>
                          )}
                          <video
                            src={video.video_url}
                            controls
                            className="w-full rounded-lg"
                            poster={video.thumbnail_url || undefined}
                          >
                            Your browser does not support the video tag.</video>
                          {video.description_en && (
                            <p className="text-sm text-gray-600 mt-2">{video.description_en}</p>
                          )}
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </TabsContent>
              )}

              <TabsContent value="reviews" className="mt-6 space-y-4">
                {user && (
                  <Card className="border-[hsl(350,40%,90%)]">
                    <CardHeader>
                      <CardTitle className="text-gray-900">Leave a Review</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div>
                        <label className="text-sm font-medium mb-2 block text-gray-700">Rating</label>
                        <div className="flex gap-2">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <button
                              key={star}
                              onClick={() => setRating(star)}
                              className="focus:outline-none focus:ring-2 focus:ring-[hsl(186,60%,70%)] rounded"
                            >
                              <Star
                                className={`h-6 w-6 ${
                                  star <= rating
                                    ? 'fill-[hsl(350,80%,70%)] text-[hsl(350,80%,70%)]'
                                    : 'text-gray-300'
                                }`}
                              />
                            </button>
                          ))}
                        </div>
                      </div>
                      <Textarea
                        placeholder="Share your experience..."
                        value={reviewText}
                        onChange={(e) => setReviewText(e.target.value)}
                        rows={4}
                        className="border-[hsl(350,40%,90%)] focus:border-[hsl(186,60%,70%)]"
                      />
                      <Button onClick={() => submitReview.mutate()} disabled={!reviewText} className={gradientButtonClass}>
                        Submit Review
                      </Button>
                    </CardContent>
                  </Card>
                )}

                {reviews && reviews.length > 0 ?  (
                  reviews.map((review) => (
                    <Card key={review.id} className="border-[hsl(350,40%,90%)]">
                      <CardContent className="p-6">
                        <div className="flex items-start gap-4">
                          <Avatar className="border-2 border-[hsl(350,60%,85%)]">
                            <AvatarFallback className="bg-gradient-to-br from-[hsl(350,100%,90%)] to-[hsl(186,100%,90%)] text-gray-700">U</AvatarFallback>
                          </Avatar>
                          <div className="flex-1">
                            <div className="flex items-center justify-between mb-2">
                              <p className="font-semibold text-gray-900">Anonymous</p>
                              <div className="flex">
                                {[... Array(5)].map((_, i) => (
                                  <Star
                                    key={i}
                                    className={`h-4 w-4 ${
                                      i < review.rating
                                        ? 'fill-[hsl(350,80%,70%)] text-[hsl(350,80%,70%)]'
                                        : 'text-gray-300'
                                    }`}
                                  />
                                ))}
                              </div>
                            </div>
                            <p className="text-gray-500 text-sm mb-2">
                              {new Date(review.created_at).toLocaleDateString()}
                            </p>
                            <p className="text-sm text-gray-700">{review.review_text}</p>
                            {review.is_verified_booking && (
                              <Badge className="mt-2 bg-gradient-to-r from-[hsl(186,100%,85%)] to-[hsl(186,80%,75%)] text-gray-800">
                                Verified Booking
                              </Badge>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))
                ) : (
                  <Card className="border-[hsl(350,40%,90%)]">
                    <CardContent className="p-6 text-center text-gray-500">
                      No reviews yet.Be the first to leave a review!
                    </CardContent>
                  </Card>
                )}
              </TabsContent>
            </Tabs>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            <Card className="sticky top-6 border-[hsl(350,40%,90%)]">
              <CardContent className="p-6">
                <img
                  src={model.profile_image_url || 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=600'}
                  alt={model.stage_name}
                  className="w-full aspect-[3/4] object-cover rounded-lg mb-4 border border-[hsl(350,40%,90%)]"
                />
                <Button className={`w-full mb-2 ${gradientButtonClass}`} size="lg">
                  <Calendar className="h-4 w-4 mr-2" />
                  Book Now
                </Button>
                <Button variant="outline" className="w-full mb-2 border-[hsl(350,40%,85%)] hover:border-[hsl(186,60%,75%)] hover:bg-[hsl(350,50%,97%)]">
                  <Heart className="h-4 w-4 mr-2 text-[hsl(350,80%,65%)]" />
                  Save
                </Button>
                <Button variant="outline" className="w-full border-[hsl(350,40%,85%)] hover:border-[hsl(186,60%,75%)] hover:bg-[hsl(350,50%,97%)]">
                  <Share2 className="h-4 w-4 mr-2 text-[hsl(186,80%,45%)]" />
                  Share
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
