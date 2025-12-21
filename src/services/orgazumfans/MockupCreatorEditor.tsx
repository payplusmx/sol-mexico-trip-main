// src/components/orgazumfans/MockupCreatorEditor.tsx
// 🎨 Edit Mockup Creator Cards - Full CRUD
// Version: 1.0.0

import { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet-async';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Plus, Edit2, Trash2, Upload, Loader2, 
  CheckCircle2, MapPin, Users, Star, 
  TrendingUp, DollarSign, Image as ImageIcon
} from 'lucide-react';

interface MockupCreator {
  id: string;
  username: string;
  display_name: string;
  bio: string;
  location: string;
  subscription_price: number;
  rating: number;
  subscribers: number;
  posts_count: number;
  category:  string;
  is_verified:  boolean;
  is_online: boolean;
  avatar_url: string;
  cover_image_url: string;
  created_at: string;
}

interface FormData {
  username: string;
  display_name: string;
  bio: string;
  location: string;
  subscription_price: number;
  rating: number;
  subscribers: number;
  posts_count: number;
  category: string;
  is_verified: boolean;
  is_online: boolean;
  avatar_url: string;
  cover_image_url: string;
}

const CATEGORIES = ['Glamour', 'Fitness', 'Lingerie', 'Bikini', 'Tattoo', 'Goth'];

export function MockupCreatorEditor() {
  const { toast } = useToast();
  const [creators, setCreators] = useState<MockupCreator[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [currentCreator, setCurrentCreator] = useState<MockupCreator | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [creatorToDelete, setCreatorToDelete] = useState<string | null>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);

  const [formData, setFormData] = useState<FormData>({
    username: '',
    display_name: '',
    bio: '',
    location: '',
    subscription_price: 9.99,
    rating: 5.0,
    subscribers: 0,
    posts_count: 0,
    category: 'Glamour',
    is_verified: false,
    is_online: false,
    avatar_url: '',
    cover_image_url:  '',
  });

  useEffect(() => {
    fetchCreators();
  }, []);

  const fetchCreators = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('mockup_creators')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setCreators(data || []);
    } catch (error:  any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleImageUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    type: 'avatar' | 'cover'
  ) => {
    const file = e.target.files?.[0];
    if (! file) return;

    if (!file.type.startsWith('image/')) {
      toast({
        title: 'Invalid file type',
        description: 'Please upload an image',
        variant: 'destructive',
      });
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toast({
        title: 'File too large',
        description: 'Maximum 10MB',
        variant:  'destructive',
      });
      return;
    }

    type === 'avatar' ? setUploadingAvatar(true) : setUploadingCover(true);

    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
      const filePath = `mockup-creators/${type}/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('media')
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('media')
        .getPublicUrl(filePath);

      if (type === 'avatar') {
        setFormData(prev => ({ ...prev, avatar_url: publicUrl }));
      } else {
        setFormData(prev => ({ ...prev, cover_image_url: publicUrl }));
      }

      toast({
        title: '✅ Image uploaded',
        description: `${type === 'avatar' ? 'Avatar' : 'Cover image'} updated`,
      });
    } catch (error:  any) {
      toast({
        title: 'Upload failed',
        description: error. message,
        variant: 'destructive',
      });
    } finally {
      type === 'avatar' ? setUploadingAvatar(false) : setUploadingCover(false);
    }
  };

  const resetForm = () => {
    setFormData({
      username: '',
      display_name: '',
      bio: '',
      location:  '',
      subscription_price: 9.99,
      rating: 5.0,
      subscribers: 0,
      posts_count: 0,
      category: 'Glamour',
      is_verified: false,
      is_online: false,
      avatar_url: '',
      cover_image_url: '',
    });
    setEditMode(false);
    setCurrentCreator(null);
  };

  const handleCreate = async () => {
    if (!formData.username.trim() || !formData.display_name.trim()) {
      toast({
        title: 'Required fields',
        description: 'Username and display name are required',
        variant: 'destructive',
      });
      return;
    }

    try {
      const { error } = await supabase. from('mockup_creators').insert(formData);

      if (error) throw error;

      toast({
        title:  '✅ Creator added',
        description: `@${formData.username} has been created`,
      });

      setDialogOpen(false);
      resetForm();
      fetchCreators();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error. message,
        variant: 'destructive',
      });
    }
  };

  const handleEdit = (creator: MockupCreator) => {
    setCurrentCreator(creator);
    setFormData({
      username: creator. username,
      display_name:  creator.display_name,
      bio: creator.bio || '',
      location: creator.location || '',
      subscription_price:  creator.subscription_price,
      rating: creator.rating,
      subscribers: creator.subscribers,
      posts_count: creator.posts_count,
      category: creator. category,
      is_verified:  creator.is_verified,
      is_online: creator.is_online,
      avatar_url:  creator.avatar_url || '',
      cover_image_url: creator.cover_image_url || '',
    });
    setEditMode(true);
    setDialogOpen(true);
  };

  const handleUpdate = async () => {
    if (!currentCreator) return;

    try {
      const { error } = await supabase
        .from('mockup_creators')
        .update(formData)
        .eq('id', currentCreator.id);

      if (error) throw error;

      toast({
        title: '✅ Updated',
        description: `@${formData.username} has been updated`,
      });

      setDialogOpen(false);
      resetForm();
      fetchCreators();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const confirmDelete = (creatorId: string) => {
    setCreatorToDelete(creatorId);
    setDeleteDialogOpen(true);
  };

  const handleDelete = async () => {
    if (!creatorToDelete) return;

    try {
      const { error } = await supabase
        .from('mockup_creators')
        .delete()
        .eq('id', creatorToDelete);

      if (error) throw error;

      toast({
        title: '🗑️ Deleted',
        description: 'Creator removed successfully',
      });

      setDeleteDialogOpen(false);
      setCreatorToDelete(null);
      fetchCreators();
    } catch (error: any) {
      toast({
        title:  'Error',
        description:  error.message,
        variant: 'destructive',
      });
    }
  };

  const formatNumber = (num: number): string => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
  };

  return (
    <>
      <Helmet>
        <title>Mockup Creator Editor - OrgazumFans</title>
        <meta name="description" content="Edit mockup creator cards and profiles" />
      </Helmet>

      <div className="min-h-screen bg-background">
        {/* Header */}
        <div className="sticky top-0 z-10 bg-background/95 backdrop-blur-sm border-b">
          <div className="container mx-auto px-4 py-4">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl md:text-3xl font-bold bg-gradient-to-r from-pink-500 to-purple-600 bg-clip-text text-transparent">
                  🎨 Mockup Creator Editor
                </h1>
                <p className="text-sm text-muted-foreground mt-1">
                  {creators.length} mockup profiles
                </p>
              </div>
              <Button
                onClick={() => {
                  resetForm();
                  setDialogOpen(true);
                }}
                className="gap-2 bg-gradient-to-r from-pink-500 to-purple-600"
              >
                <Plus className="w-4 h-4" />
                Add Creator
              </Button>
            </div>
          </div>
        </div>

        <div className="container mx-auto px-4 py-6">
          {loading ?  (
            <div className="flex justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : creators.length === 0 ? (
            <Card>
              <CardContent className="text-center py-12">
                <Users className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground mb-4">No mockup creators yet</p>
                <Button onClick={() => setDialogOpen(true)}>Create First Creator</Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {creators. map((creator) => (
                <Card key={creator.id} className="overflow-hidden hover:shadow-lg transition-shadow">
                  {/* Cover Image */}
                  <div className="relative h-48 bg-gradient-to-br from-pink-500 to-purple-600">
                    {creator.cover_image_url ?  (
                      <img
                        src={creator.cover_image_url}
                        alt={creator.display_name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <ImageIcon className="w-12 h-12 text-white/50" />
                      </div>
                    )}

                    {/* Badges */}
                    <div className="absolute top-3 left-3 flex gap-2">
                      <Badge className="bg-pink-500 text-white">{creator.category}</Badge>
                      {creator.is_verified && (
                        <Badge className="bg-blue-500 text-white">
                          <CheckCircle2 className="w-3 h-3 mr-1" />
                          Verified
                        </Badge>
                      )}
                    </div>

                    {creator.is_online && (
                      <div className="absolute top-3 right-3">
                        <Badge className="bg-green-500 text-white">Online</Badge>
                      </div>
                    )}

                    {/* Avatar */}
                    <div className="absolute -bottom-12 left-1/2 -translate-x-1/2">
                      <Avatar className="w-24 h-24 border-4 border-background">
                        <AvatarImage src={creator.avatar_url} alt={creator.username} />
                        <AvatarFallback>{creator.display_name[0]}</AvatarFallback>
                      </Avatar>
                    </div>
                  </div>

                  <CardContent className="pt-16 pb-4 px-4">
                    {/* Username & Name */}
                    <div className="text-center mb-3">
                      <h3 className="font-bold text-lg">@{creator.username}</h3>
                      <p className="text-sm text-muted-foreground">{creator.display_name}</p>
                    </div>

                    {/* Bio */}
                    {creator.bio && (
                      <p className="text-sm text-center text-muted-foreground mb-3 line-clamp-2">
                        {creator.bio}
                      </p>
                    )}

                    {/* Location */}
                    {creator.location && (
                      <div className="flex items-center justify-center gap-1 text-sm text-muted-foreground mb-3">
                        <MapPin className="w-3 h-3" />
                        {creator.location}
                      </div>
                    )}

                    {/* Stats */}
                    <div className="grid grid-cols-3 gap-2 mb-3 text-center">
                      <div>
                        <div className="flex items-center justify-center gap-1">
                          <Users className="w-4 h-4" />
                          <span className="font-bold">{formatNumber(creator.subscribers)}</span>
                        </div>
                        <p className="text-xs text-muted-foreground">Subs</p>
                      </div>
                      <div>
                        <div className="flex items-center justify-center gap-1">
                          <Star className="w-4 h-4 text-yellow-500" />
                          <span className="font-bold">{creator.rating. toFixed(1)}</span>
                        </div>
                        <p className="text-xs text-muted-foreground">Rating</p>
                      </div>
                      <div>
                        <div className="flex items-center justify-center gap-1">
                          <TrendingUp className="w-4 h-4" />
                          <span className="font-bold">{creator.posts_count}</span>
                        </div>
                        <p className="text-xs text-muted-foreground">Posts</p>
                      </div>
                    </div>

                    {/* Price */}
                    <div className="text-center mb-4">
                      <div className="text-2xl font-bold text-primary">
                        ${creator.subscription_price. toFixed(2)}/mo
                      </div>
                    </div>

                    <Separator className="mb-4" />

                    {/* Actions */}
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleEdit(creator)}
                        className="flex-1"
                      >
                        <Edit2 className="w-3 h-3 mr-1" />
                        Edit
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => confirmDelete(creator.id)}
                        className="flex-1"
                      >
                        <Trash2 className="w-3 h-3 mr-1" />
                        Delete
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* CREATE/EDIT DIALOG */}
      <Dialog open={dialogOpen} onOpenChange={(open) => {
        setDialogOpen(open);
        if (!open) resetForm();
      }}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden">
          <DialogHeader>
            <DialogTitle>
              {editMode ? '✏️ Edit Creator' : '➕ New Creator'}
            </DialogTitle>
          </DialogHeader>

          <Tabs defaultValue="basic" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="basic">Basic Info</TabsTrigger>
              <TabsTrigger value="stats">Stats & Price</TabsTrigger>
              <TabsTrigger value="media">Images</TabsTrigger>
            </TabsList>

            <ScrollArea className="h-[500px] pr-4">
              {/* BASIC INFO TAB */}
              <TabsContent value="basic" className="space-y-4 mt-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <Label>Username *</Label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">@</span>
                      <Input
                        placeholder="champagne_chic"
                        value={formData.username}
                        onChange={(e) => setFormData({ ...formData, username: e. target.value })}
                        className="pl-7"
                      />
                    </div>
                  </div>

                  <div>
                    <Label>Display Name *</Label>
                    <Input
                      placeholder="Champagne Chic"
                      value={formData.display_name}
                      onChange={(e) => setFormData({ ...formData, display_name: e.target.value })}
                    />
                  </div>
                </div>

                <div>
                  <Label>Bio</Label>
                  <Textarea
                    placeholder="Luxury lifestyle model 🥂✨ Yachts, jets & designer access only..."
                    value={formData. bio}
                    onChange={(e) => setFormData({ ...formData, bio: e.target. value })}
                    rows={3}
                  />
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <Label>Location</Label>
                    <div className="relative">
                      <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <Input
                        placeholder="Monaco"
                        value={formData. location}
                        onChange={(e) => setFormData({ ...formData, location: e.target. value })}
                        className="pl-10"
                      />
                    </div>
                  </div>

                  <div>
                    <Label>Category</Label>
                    <Select
                      value={formData.category}
                      onValueChange={(value) => setFormData({ ... formData, category: value })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {CATEGORIES.map((cat) => (
                          <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="flex gap-4">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="verified"
                      checked={formData.is_verified}
                      onChange={(e) => setFormData({ ...formData, is_verified: e. target.checked })}
                      className="w-4 h-4"
                    />
                    <Label htmlFor="verified" className="cursor-pointer">Verified</Label>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="online"
                      checked={formData.is_online}
                      onChange={(e) => setFormData({ ...formData, is_online: e.target. checked })}
                      className="w-4 h-4"
                    />
                    <Label htmlFor="online" className="cursor-pointer">Online</Label>
                  </div>
                </div>
              </TabsContent>

              {/* STATS TAB */}
              <TabsContent value="stats" className="space-y-4 mt-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <Label>Subscription Price ($/month)</Label>
                    <div className="relative">
                      <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        value={formData.subscription_price}
                        onChange={(e) => setFormData({ ...formData, subscription_price: parseFloat(e.target.value) })}
                        className="pl-10"
                      />
                    </div>
                  </div>

                  <div>
                    <Label>Rating (0-5)</Label>
                    <div className="relative">
                      <Star className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <Input
                        type="number"
                        step="0.1"
                        min="0"
                        max="5"
                        value={formData.rating}
                        onChange={(e) => setFormData({ ...formData, rating: parseFloat(e.target.value) })}
                        className="pl-10"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <Label>Subscribers</Label>
                    <div className="relative">
                      <Users className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <Input
                        type="number"
                        min="0"
                        value={formData.subscribers}
                        onChange={(e) => setFormData({ ...formData, subscribers: parseInt(e.target.value) || 0 })}
                        className="pl-10"
                        placeholder="82100"
                      />
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      Display:  {formatNumber(formData.subscribers)}
                    </p>
                  </div>

                  <div>
                    <Label>Posts Count</Label>
                    <div className="relative">
                      <TrendingUp className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <Input
                        type="number"
                        min="0"
                        value={formData.posts_count}
                        onChange={(e) => setFormData({ ...formData, posts_count: parseInt(e.target.value) || 0 })}
                        className="pl-10"
                        placeholder="398"
                      />
                    </div>
                  </div>
                </div>
              </TabsContent>

              {/* MEDIA TAB */}
              <TabsContent value="media" className="space-y-6 mt-4">
                {/* Avatar Upload */}
                <div>
                  <Label>Avatar (Profile Picture)</Label>
                  <div className="mt-2 flex flex-col items-center gap-4">
                    <Avatar className="w-32 h-32 border-4 border-pink-500">
                      <AvatarImage src={formData. avatar_url} />
                      <AvatarFallback>{formData.display_name[0] || '?'}</AvatarFallback>
                    </Avatar>
                    <label>
                      <Button variant="outline" size="sm" disabled={uploadingAvatar} asChild>
                        <span>
                          {uploadingAvatar ?  <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Upload className="w-4 h-4 mr-2" />}
                          Upload Avatar
                        </span>
                      </Button>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handleImageUpload(e, 'avatar')}
                        disabled={uploadingAvatar}
                      />
                    </label>
                  </div>
                </div>

                <Separator />

                {/* Cover Image Upload */}
                <div>
                  <Label>Cover Image (Background)</Label>
                  <div className="mt-2 space-y-4">
                    {formData.cover_image_url ?  (
                      <div className="relative w-full h-48 rounded-lg overflow-hidden border">
                        <img
                          src={formData.cover_image_url}
                          alt="Cover"
                          className="w-full h-full object-cover"
                        />
                        <Button
                          variant="destructive"
                          size="icon"
                          className="absolute top-2 right-2"
                          onClick={() => setFormData({ ...formData, cover_image_url: '' })}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    ) : (
                      <div className="w-full h-48 border-2 border-dashed rounded-lg flex items-center justify-center bg-muted/50">
                        <ImageIcon className="w-12 h-12 text-muted-foreground" />
                      </div>
                    )}
                    <label>
                      <Button variant="outline" disabled={uploadingCover} asChild className="w-full">
                        <span>
                          {uploadingCover ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Upload className="w-4 h-4 mr-2" />}
                          Upload Cover Image
                        </span>
                      </Button>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handleImageUpload(e, 'cover')}
                        disabled={uploadingCover}
                      />
                    </label>
                  </div>
                </div>
              </TabsContent>
            </ScrollArea>
          </Tabs>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={editMode ? handleUpdate : handleCreate}
              className="bg-gradient-to-r from-pink-500 to-purple-600"
            >
              {editMode ? 'Update' : 'Create'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* DELETE CONFIRMATION */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Creator? </AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete this mockup creator card. This action cannot be undone. 
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}