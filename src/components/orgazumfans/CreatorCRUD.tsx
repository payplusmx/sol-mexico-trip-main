// src/components/orgazumfans/CreatorCRUD.tsx
// 🎯 Enterprise Creator Management System - Full CRUD
// Version: 1.0.0 - Mobile First

import { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet-async';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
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
import { 
  Plus, Eye, Edit2, Trash2, MapPin, Users, DollarSign,
  Loader2, CheckCircle2, XCircle, Upload, Search, Filter,
  MoreVertical, Shield, Star, TrendingUp
} from 'lucide-react';

interface Creator {
  id: string;
  username: string;
  display_name: string;
  location: string;
  subscriber_count: number;
  subscription_price: number;
  category: string;
  is_verified: boolean;
  avatar_url?:  string;
  bio?: string;
  created_at: string;
}

interface CreatorFormData {
  username: string;
  display_name: string;
  location: string;
  subscription_price: number;
  category: 'Bikini' | 'Lingerie';
  is_verified: boolean;
  avatar_url:  string;
  bio: string;
}

export function CreatorCRUD() {
  const { toast } = useToast();
  const [creators, setCreators] = useState<Creator[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [currentCreator, setCurrentCreator] = useState<Creator | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [creatorToDelete, setCreatorToDelete] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const [formData, setFormData] = useState<CreatorFormData>({
    username: '',
    display_name: '',
    location:  '',
    subscription_price: 9.99,
    category: 'Bikini',
    is_verified: false,
    avatar_url: '',
    bio:  '',
  });

  useEffect(() => {
    fetchCreators();
  }, []);

  const fetchCreators = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('creators')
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

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (! file.type.startsWith('image/')) {
      toast({
        title: 'Tipo inválido',
        description: 'Solo se permiten imágenes',
        variant: 'destructive',
      });
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: 'Archivo muy grande',
        description: 'Máximo 5MB',
        variant: 'destructive',
      });
      return;
    }

    setUploading(true);

    try {
      const fileExt = file.name.split('. ').pop();
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
      const filePath = `creators/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('media')
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('media')
        .getPublicUrl(filePath);

      setFormData(prev => ({ ...prev, avatar_url: publicUrl }));

      toast({
        title: '✅ Imagen cargada',
        description:  'Avatar actualizado',
      });
    } catch (error: any) {
      toast({
        title: 'Error al subir imagen',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setUploading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      username: '',
      display_name: '',
      location: '',
      subscription_price: 9.99,
      category: 'Bikini',
      is_verified: false,
      avatar_url: '',
      bio: '',
    });
    setEditMode(false);
    setCurrentCreator(null);
  };

  const handleCreate = async () => {
    if (!formData.username.trim() || !formData.display_name.trim()) {
      toast({
        title: 'Campos requeridos',
        description: 'Username y nombre son obligatorios',
        variant:  'destructive',
      });
      return;
    }

    try {
      const { error } = await supabase.from('creators').insert({
        username: formData.username,
        display_name: formData.display_name,
        location: formData.location,
        subscription_price: formData. subscription_price,
        category:  formData.category,
        is_verified: formData.is_verified,
        avatar_url:  formData.avatar_url,
        bio: formData.bio,
        subscriber_count: 0,
      });

      if (error) throw error;

      toast({
        title: '✅ Creador agregado',
        description: `@${formData.username} ha sido creado`,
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

  const handleEdit = (creator: Creator) => {
    setCurrentCreator(creator);
    setFormData({
      username: creator. username,
      display_name:  creator.display_name,
      location: creator.location || '',
      subscription_price: creator.subscription_price,
      category: creator.category as 'Bikini' | 'Lingerie',
      is_verified: creator.is_verified,
      avatar_url: creator.avatar_url || '',
      bio: creator.bio || '',
    });
    setEditMode(true);
    setDialogOpen(true);
  };

  const handleUpdate = async () => {
    if (!currentCreator) return;

    try {
      const { error } = await supabase
        .from('creators')
        .update({
          username: formData.username,
          display_name: formData.display_name,
          location: formData.location,
          subscription_price: formData.subscription_price,
          category: formData. category,
          is_verified:  formData.is_verified,
          avatar_url: formData. avatar_url,
          bio:  formData.bio,
        })
        .eq('id', currentCreator.id);

      if (error) throw error;

      toast({
        title: '✅ Actualizado',
        description: `@${formData.username} ha sido actualizado`,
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
        .from('creators')
        .delete()
        .eq('id', creatorToDelete);

      if (error) throw error;

      toast({
        title: '🗑️ Eliminado',
        description: 'Creador eliminado exitosamente',
      });

      setDeleteDialogOpen(false);
      setCreatorToDelete(null);
      fetchCreators();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const filteredCreators = creators.filter(creator => {
    const matchesSearch = 
      creator.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
      creator.display_name. toLowerCase().includes(searchQuery.toLowerCase()) ||
      creator.location?. toLowerCase().includes(searchQuery.toLowerCase());

    const matchesCategory = filterCategory === 'all' || creator.category === filterCategory;

    return matchesSearch && matchesCategory;
  });

  const stats = {
    total: creators.length,
    verified: creators.filter(c => c.is_verified).length,
    totalSubs: creators.reduce((sum, c) => sum + c.subscriber_count, 0),
    avgPrice: creators.length > 0 
      ? (creators.reduce((sum, c) => sum + c.subscription_price, 0) / creators.length).toFixed(2) 
      : '0.00',
  };

  return (
    <>
      {/* SEO */}
      <Helmet>
        <title>Manage Creators - OrgazumFans Admin</title>
        <meta name="description" content="Manage creator profiles, subscriptions, and verification status" />
      </Helmet>

      <div className="min-h-screen bg-background">
        {/* Header */}
        <div className="sticky top-0 z-10 bg-background/95 backdrop-blur-sm border-b">
          <div className="container mx-auto px-4 py-4">
            <div className="flex items-center justify-between gap-4">
              <div className="flex-1 min-w-0">
                <h1 className="text-xl sm:text-2xl md:text-3xl font-bold bg-gradient-to-r from-pink-500 to-purple-600 bg-clip-text text-transparent truncate">
                  💋 Manage Creators
                </h1>
                <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                  {creators.length} creators registered
                </p>
              </div>
              <Button 
                size="default" 
                className="gap-2 flex-shrink-0 bg-gradient-to-r from-pink-500 to-purple-600"
                onClick={() => {
                  resetForm();
                  setDialogOpen(true);
                }}
              >
                <Plus className="w-4 h-4" />
                <span className="hidden sm:inline">New Creator</span>
                <span className="sm:hidden">New</span>
              </Button>
            </div>
          </div>
        </div>

        <div className="container mx-auto px-4 py-4 sm:py-6 space-y-4 sm:space-y-6">
          {/* Stats */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <Users className="w-8 h-8 text-pink-500" />
                  <div>
                    <p className="text-xs text-muted-foreground">Total</p>
                    <p className="text-2xl font-bold">{stats.total}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <Shield className="w-8 h-8 text-blue-500" />
                  <div>
                    <p className="text-xs text-muted-foreground">Verified</p>
                    <p className="text-2xl font-bold">{stats.verified}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <Star className="w-8 h-8 text-yellow-500" />
                  <div>
                    <p className="text-xs text-muted-foreground">Subscribers</p>
                    <p className="text-2xl font-bold">{stats. totalSubs. toLocaleString()}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <DollarSign className="w-8 h-8 text-green-500" />
                  <div>
                    <p className="text-xs text-muted-foreground">Avg Price</p>
                    <p className="text-2xl font-bold">${stats.avgPrice}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Filters */}
          <Card>
            <CardContent className="p-4">
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    placeholder="Search creators..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                  />
                </div>
                <Select value={filterCategory} onValueChange={setFilterCategory}>
                  <SelectTrigger className="w-full sm:w-[180px]">
                    <Filter className="w-4 h-4 mr-2" />
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Categories</SelectItem>
                    <SelectItem value="Bikini">Bikini</SelectItem>
                    <SelectItem value="Lingerie">Lingerie</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Creators List */}
          <Card>
            <CardHeader>
              <CardTitle>Creators ({filteredCreators.length})</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {loading ? (
                <div className="flex justify-center py-12">
                  <Loader2 className="w-8 h-8 animate-spin text-primary" />
                </div>
              ) : filteredCreators.length === 0 ? (
                <div className="text-center py-12 px-4">
                  <Users className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">No creators found</p>
                </div>
              ) : (
                <ScrollArea className="h-[600px]">
                  <div className="divide-y">
                    {filteredCreators.map((creator) => (
                      <div key={creator. id} className="p-4 hover:bg-accent/50 transition-colors">
                        <div className="flex items-start gap-4">
                          <Avatar className="w-16 h-16 sm:w-20 sm:h-20 flex-shrink-0 border-2 border-pink-500">
                            <AvatarImage src={creator.avatar_url} alt={creator.username} />
                            <AvatarFallback>{creator.display_name[0]}</AvatarFallback>
                          </Avatar>

                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2 mb-2">
                              <div>
                                <div className="flex items-center gap-2 flex-wrap">
                                  <h3 className="font-bold text-lg">@{creator.username}</h3>
                                  {creator.is_verified && (
                                    <Badge variant="default" className="bg-blue-500">
                                      <CheckCircle2 className="w-3 h-3 mr-1" />
                                      Verified
                                    </Badge>
                                  )}
                                  <Badge variant="secondary">{creator.category}</Badge>
                                </div>
                                <p className="text-sm text-muted-foreground">{creator.display_name}</p>
                              </div>
                            </div>

                            {creator.location && (
                              <p className="text-sm text-muted-foreground flex items-center gap-1 mb-2">
                                <MapPin className="w-3 h-3" />
                                {creator. location}
                              </p>
                            )}

                            <div className="flex items-center gap-4 text-sm mb-3">
                              <span className="flex items-center gap-1">
                                <Users className="w-4 h-4" />
                                {creator.subscriber_count. toLocaleString()} subs
                              </span>
                              <span className="flex items-center gap-1">
                                <DollarSign className="w-4 h-4" />
                                ${creator.subscription_price}/mo
                              </span>
                            </div>

                            <div className="flex gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleEdit(creator)}
                                className="gap-1"
                              >
                                <Edit2 className="w-3 h-3" />
                                Edit
                              </Button>
                              <Button
                                variant="destructive"
                                size="sm"
                                onClick={() => confirmDelete(creator.id)}
                                className="gap-1"
                              >
                                <Trash2 className="w-3 h-3" />
                                Delete
                              </Button>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* CREATE/EDIT DIALOG */}
      <Dialog open={dialogOpen} onOpenChange={(open) => {
        setDialogOpen(open);
        if (!open) resetForm();
      }}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editMode ? '✏️ Edit Creator' : '➕ New Creator'}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {/* Avatar Upload */}
            <div className="flex flex-col items-center gap-4">
              <Avatar className="w-24 h-24 border-4 border-pink-500">
                <AvatarImage src={formData.avatar_url} />
                <AvatarFallback>{formData.display_name[0] || '?'}</AvatarFallback>
              </Avatar>
              <label>
                <Button variant="outline" size="sm" disabled={uploading} asChild>
                  <span>
                    {uploading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Upload className="w-4 h-4 mr-2" />}
                    Upload Avatar
                  </span>
                </Button>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleImageUpload}
                  disabled={uploading}
                />
              </label>
            </div>

            <Separator />

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <Label>Username *</Label>
                <Input
                  placeholder="sofia_beach"
                  value={formData.username}
                  onChange={(e) => setFormData({ ...formData, username: e. target.value })}
                />
              </div>

              <div>
                <Label>Display Name *</Label>
                <Input
                  placeholder="Sofia Beach"
                  value={formData.display_name}
                  onChange={(e) => setFormData({ ...formData, display_name: e.target.value })}
                />
              </div>
            </div>

            <div>
              <Label>Location</Label>
              <Input
                placeholder="Miami, FL"
                value={formData.location}
                onChange={(e) => setFormData({ ... formData, location: e.target.value })}
              />
            </div>

            <div>
              <Label>Bio</Label>
              <Textarea
                placeholder="About the creator..."
                value={formData.bio}
                onChange={(e) => setFormData({ ...formData, bio: e.target. value })}
                rows={3}
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <Label>Category</Label>
                <Select
                  value={formData.category}
                  onValueChange={(value:  'Bikini' | 'Lingerie') => setFormData({ ...formData, category: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Bikini">Bikini</SelectItem>
                    <SelectItem value="Lingerie">Lingerie</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>Subscription Price ($/month)</Label>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.subscription_price}
                  onChange={(e) => setFormData({ ...formData, subscription_price: parseFloat(e.target.value) })}
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="verified"
                checked={formData. is_verified}
                onChange={(e) => setFormData({ ... formData, is_verified: e.target.checked })}
                className="w-4 h-4"
              />
              <Label htmlFor="verified" className="cursor-pointer">
                Verified Creator (Blue Checkmark)
              </Label>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={editMode ? handleUpdate : handleCreate}
              className="bg-gradient-to-r from-pink-500 to-purple-600"
            >
              {editMode ? 'Update Creator' : 'Create Creator'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* DELETE CONFIRMATION */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete this creator and all their content. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}