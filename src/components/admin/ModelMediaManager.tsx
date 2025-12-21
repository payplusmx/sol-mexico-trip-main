import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { Upload, Trash2, Eye, EyeOff, Video, Camera } from 'lucide-react';
import { useGalleryUpload } from '@/hooks/useGalleryUpload';

interface ModelMediaManagerProps {
  open: boolean;
  onClose:  () => void;
  modelId: string;
  language: 'en' | 'es';
}

interface Photo {
  id: string;
  photo_url: string;
  caption_en?:  string;
  caption_es?:  string;
  is_visible: boolean;
  display_order: number;
  alt_text?: string;
  title?:  string;
  description?: string;
}

interface Video {
  id:  string;
  video_url:  string;
  thumbnail_url?:  string;
  title_en?:  string;
  title_es?:  string;
  duration_seconds?:  number;
  is_visible:  boolean;
  display_order:  number;
}

export const ModelMediaManager = ({ open, onClose, modelId, language }: ModelMediaManagerProps) => {
  const isSpanish = language === 'es';
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [videos, setVideos] = useState<Video[]>([]);
  const [profileImage, setProfileImage] = useState<string | null>(null);
  const [profileImageFile, setProfileImageFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const { uploadImage, uploading } = useGalleryUpload();

  useEffect(() => {
    if (open && modelId) {
      loadMedia();
      loadProfileImage();
    }
  }, [open, modelId]);

  const loadMedia = async () => {
    try {
      setLoading(true);
      const [photosRes, videosRes] = await Promise.all([
        supabase
          .from('model_photos')
          .select('*')
          .eq('model_id', modelId)
          .order('display_order', { ascending: true }),
        supabase
          .from('model_videos')
          .select('*')
          .eq('model_id', modelId)
          .order('display_order', { ascending:  true }),
      ]);

      if (photosRes.error) throw photosRes.error;
      if (videosRes.error) throw videosRes.error;

      setPhotos(photosRes.data || []);
      setVideos(videosRes.data || []);
    } catch (error:  any) {
      toast({
        title: isSpanish ? 'Error' : 'Error',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const loadProfileImage = async () => {
    try {
      const { data, error } = await supabase
        .from('models')
        .select('profile_image_url')
        .eq('id', modelId)
        .single();

      if (error) throw error;
      setProfileImage(data?.profile_image_url || null);
    } catch (error: any) {
      console.error('Failed to load profile image:', error);
    }
  };

  const handleProfileImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setProfileImageFile(file);
      setProfileImage(URL.createObjectURL(file));
    }
  };

  const updateProfileImage = async () => {
    if (!profileImageFile) return;

    try {
      setLoading(true);

      const { data:  currentModel } = await supabase
        . from('models')
        .select('profile_image_url')
        .eq('id', modelId)
        .single();

      const newImageUrl = await uploadImage(profileImageFile, 'models');

      const { error:  updateError } = await supabase
        .from('models')
        .update({ 
          profile_image_url:  newImageUrl,
          updated_at: new Date().toISOString()
        })
        .eq('id', modelId);

      if (updateError) throw updateError;

      if (currentModel?.profile_image_url) {
        const oldFileName = currentModel.profile_image_url.split('/').pop();
        if (oldFileName) {
          await supabase.storage.from('models').remove([oldFileName]);
        }
      }

      await supabase.from('media_audit_logs').insert({
        model_id: modelId,
        actor_id: (await supabase.auth.getUser()).data.user?.id,
        action: 'update_profile_image',
        media_type: 'photo',
        payload: { 
          old_url: currentModel?. profile_image_url,
          new_url: newImageUrl 
        },
      });

      toast({
        title: isSpanish ? 'Actualizado' : 'Updated',
        description: isSpanish ?  'Foto de perfil actualizada' : 'Profile photo updated',
      });

      setProfileImageFile(null);
      await loadProfileImage();
    } catch (error: any) {
      toast({
        title: isSpanish ? 'Error' :  'Error',
        description:  error.message,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const deleteProfileImage = async () => {
    if (!confirm(isSpanish ? 'Â¿Eliminar foto de perfil?' : 'Delete profile photo?')) return;

    try {
      setLoading(true);

      const { data: currentModel } = await supabase
        .from('models')
        .select('profile_image_url')
        .eq('id', modelId)
        .single();

      if (currentModel?.profile_image_url) {
        const fileName = currentModel.profile_image_url.split('/').pop();
        if (fileName) {
          await supabase.storage.from('models').remove([fileName]);
        }

        const { error } = await supabase
          . from('models')
          .update({ 
            profile_image_url: null,
            updated_at: new Date().toISOString()
          })
          .eq('id', modelId);

        if (error) throw error;

        await supabase.from('media_audit_logs').insert({
          model_id: modelId,
          actor_id: (await supabase.auth.getUser()).data.user?.id,
          action: 'delete_profile_image',
          media_type: 'photo',
          payload: { url: currentModel.profile_image_url },
        });

        toast({
          title: isSpanish ? 'Eliminado' : 'Deleted',
          description: isSpanish ? 'Foto de perfil eliminada' : 'Profile photo deleted',
        });

        setProfileImage(null);
        setProfileImageFile(null);
      }
    } catch (error:  any) {
      toast({
        title: isSpanish ?  'Error' : 'Error',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    try {
      for (const file of Array.from(files)) {
        const url = await uploadImage(file, 'models');
        const maxOrder = photos.length > 0 ? Math.max(...photos.map(p => p.display_order)) : -1;

        const { error } = await supabase.from('model_photos').insert({
          model_id: modelId,
          photo_url: url,
          display_order: maxOrder + 1,
          is_visible: true,
        });

        if (error) throw error;

        await supabase.from('media_audit_logs').insert({
          model_id: modelId,
          actor_id: (await supabase.auth.getUser()).data.user?.id,
          action: 'upload',
          media_type: 'photo',
          payload: { url },
        });
      }

      toast({
        title: isSpanish ? 'Ã‰xito' : 'Success',
        description: isSpanish ? 'Fotos subidas' : 'Photos uploaded',
      });
      loadMedia();
    } catch (error: any) {
      toast({
        title:  isSpanish ? 'Error' : 'Error',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const handleVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    try {
      for (const file of Array.from(files)) {
        const url = await uploadImage(file, 'models');
        const maxOrder = videos.length > 0 ? Math.max(...videos.map(v => v.display_order)) : -1;

        const { error } = await supabase.from('model_videos').insert({
          model_id: modelId,
          video_url:  url,
          display_order:  maxOrder + 1,
          is_visible: true,
        });

        if (error) throw error;

        await supabase.from('media_audit_logs').insert({
          model_id: modelId,
          actor_id: (await supabase.auth.getUser()).data.user?.id,
          action: 'upload',
          media_type: 'video',
          payload: { url },
        });
      }

      toast({
        title: isSpanish ? 'Ã‰xito' : 'Success',
        description: isSpanish ? 'Videos subidos' : 'Videos uploaded',
      });
      loadMedia();
    } catch (error: any) {
      toast({
        title: isSpanish ? 'Error' : 'Error',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const togglePhotoVisibility = async (photoId: string, currentVisibility:  boolean) => {
    try {
      const { error } = await supabase
        .from('model_photos')
        .update({ is_visible: !currentVisibility })
        .eq('id', photoId);

      if (error) throw error;

      await supabase.from('media_audit_logs').insert({
        model_id: modelId,
        actor_id: (await supabase.auth.getUser()).data.user?.id,
        action: 'toggle_visibility',
        media_type: 'photo',
        media_id: photoId,
        payload: { is_visible: ! currentVisibility },
      });

      loadMedia();
    } catch (error: any) {
      toast({
        title: isSpanish ? 'Error' :  'Error',
        description:  error.message,
        variant: 'destructive',
      });
    }
  };

  const toggleVideoVisibility = async (videoId: string, currentVisibility: boolean) => {
    try {
      const { error } = await supabase
        .from('model_videos')
        .update({ is_visible: !currentVisibility })
        .eq('id', videoId);

      if (error) throw error;

      await supabase.from('media_audit_logs').insert({
        model_id: modelId,
        actor_id: (await supabase.auth.getUser()).data.user?.id,
        action: 'toggle_visibility',
        media_type: 'video',
        media_id: videoId,
        payload: { is_visible: !currentVisibility },
      });

      loadMedia();
    } catch (error: any) {
      toast({
        title: isSpanish ? 'Error' : 'Error',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const deletePhoto = async (photoId: string, photoUrl: string) => {
    if (!confirm(isSpanish ? 'Â¿Eliminar esta foto?' : 'Delete this photo?')) return;

    try {
      setLoading(true);
      
      const urlParts = photoUrl.split('/');
      const fileName = urlParts[urlParts.length - 1];

      const user = await supabase.auth.getUser();
      await supabase.from('media_audit_logs').insert({
        model_id: modelId,
        actor_id: user.data.user?.id,
        action: 'delete',
        media_type: 'photo',
        media_id: photoId,
        payload: { 
          url: photoUrl, 
          file_path: fileName,
          timestamp: new Date().toISOString() 
        },
      });

      const { error:  storageError } = await supabase.storage
        .from('models')
        .remove([fileName]);

      if (storageError) {
        console.error('Storage deletion error:', storageError);
      }

      const { error: dbError } = await supabase
        .from('model_photos')
        .delete()
        .eq('id', photoId);
        
      if (dbError) {
        console.error('Database deletion error:', dbError);
        throw dbError;
      }

      toast({
        title: isSpanish ? 'Eliminado' : 'Deleted',
        description: isSpanish ? 'Foto eliminada completamente' : 'Photo deleted completely',
      });
      
      await loadMedia();
    } catch (error: any) {
      console.error('Delete photo error:', error);
      toast({
        title: isSpanish ? 'Error' : 'Error',
        description: error.message || 'Failed to delete photo',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const deleteVideo = async (videoId: string, videoUrl: string, thumbnailUrl?: string) => {
    if (!confirm(isSpanish ? 'Â¿Eliminar este video?' : 'Delete this video?')) return;

    try {
      setLoading(true);
      
      const videoFileName = videoUrl.split('/').pop() || '';
      const thumbnailFileName = thumbnailUrl?.split('/').pop() || '';

      const user = await supabase.auth.getUser();
      await supabase.from('media_audit_logs').insert({
        model_id:  modelId,
        actor_id: user.data.user?.id,
        action: 'delete',
        media_type: 'video',
        media_id: videoId,
        payload:  { 
          url: videoUrl,
          thumbnail_url: thumbnailUrl,
          video_file: videoFileName,
          thumbnail_file: thumbnailFileName,
          timestamp: new Date().toISOString()
        },
      });

      const { error: videoStorageError } = await supabase.storage
        .from('models')
        .remove([videoFileName]);

      if (videoStorageError) {
        console.error('Video storage deletion error:', videoStorageError);
      }

      if (thumbnailFileName) {
        const { error: thumbStorageError } = await supabase.storage
          .from('models')
          .remove([thumbnailFileName]);

        if (thumbStorageError) {
          console.error('Thumbnail storage deletion error:', thumbStorageError);
        }
      }

      const { error: dbError } = await supabase
        .from('model_videos')
        .delete()
        .eq('id', videoId);
        
      if (dbError) {
        console.error('Database deletion error:', dbError);
        throw dbError;
      }

      toast({
        title: isSpanish ? 'Eliminado' : 'Deleted',
        description: isSpanish ? 'Video eliminado completamente' : 'Video deleted completely',
      });
      
      await loadMedia();
    } catch (error: any) {
      console.error('Delete video error:', error);
      toast({
        title: isSpanish ?  'Error' : 'Error',
        description: error.message || 'Failed to delete video',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const updatePhotoCaption = async (photoId: string, field: 'caption_en' | 'caption_es', value: string) => {
    try {
      const { error } = await supabase
        . from('model_photos')
        .update({ [field]: value })
        .eq('id', photoId);

      if (error) throw error;
    } catch (error: any) {
      toast({
        title: isSpanish ? 'Error' : 'Error',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const updateVideoTitle = async (videoId: string, field: 'title_en' | 'title_es', value:  string) => {
    try {
      const { error } = await supabase
        .from('model_videos')
        .update({ [field]: value })
        .eq('id', videoId);

      if (error) throw error;
    } catch (error:  any) {
      toast({
        title: isSpanish ?  'Error' : 'Error',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isSpanish ? 'Gestionar Multimedia' : 'Manage Media'}</DialogTitle>
        </DialogHeader>

        <div className="border rounded-lg p-4 mb-4 space-y-4 bg-gradient-to-br from-primary/5 to-primary/10">
          <div className="flex items-center gap-2">
            <Camera className="w-5 h-5 text-primary" />
            <h3 className="font-semibold text-lg">
              {isSpanish ? 'Foto de Perfil Principal' : 'Main Profile Photo'}
            </h3>
          </div>
          
          {profileImage && (
            <div className="relative w-48 h-48 mx-auto">
              <img
                src={profileImage}
                alt="Profile"
                className="w-full h-full object-cover rounded-lg border-4 border-primary shadow-lg"
              />
            </div>
          )}

          <div className="flex gap-2 justify-center flex-wrap">
            <Label htmlFor="profile-image-upload" className="cursor-pointer">
              <div className="flex items-center gap-2 px-4 py-2 border-2 border-dashed rounded-lg hover:bg-primary/10 transition">
                <Upload className="w-4 h-4" />
                <span>{isSpanish ? 'Seleccionar Foto' : 'Select Photo'}</span>
              </div>
            </Label>
            <Input
              id="profile-image-upload"
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleProfileImageSelect}
            />

            {profileImageFile && (
              <Button onClick={updateProfileImage} disabled={loading || uploading} className="bg-green-600 hover:bg-green-700">
                {loading ?  (isSpanish ? 'Guardando...' : 'Saving...') : (isSpanish ? 'Guardar' : 'Save')}
              </Button>
            )}

            {profileImage && (
              <Button
                variant="destructive"
                onClick={deleteProfileImage}
                disabled={loading}
              >
                <Trash2 className="w-4 h-4 mr-2" />
                {isSpanish ? 'Eliminar' : 'Delete'}
              </Button>
            )}
          </div>
        </div>

        <Tabs defaultValue="photos">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="photos">
              {isSpanish ? 'Fotos' : 'Photos'} ({photos.length})
            </TabsTrigger>
            <TabsTrigger value="videos">
              {isSpanish ? 'Videos' : 'Videos'} ({videos.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="photos" className="space-y-4">
            <div>
              <Label htmlFor="photo-upload" className="cursor-pointer">
                <div className="flex items-center gap-2 p-4 border-2 border-dashed rounded-lg hover: bg-muted/50 transition">
                  <Upload className="w-5 h-5" />
                  <span>{isSpanish ? 'Subir Fotos' : 'Upload Photos'}</span>
                </div>
              </Label>
              <Input
                id="photo-upload"
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={handlePhotoUpload}
                disabled={uploading}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              {photos.map((photo) => (
                <div key={photo.id} className="border rounded-lg p-3 space-y-2">
                  <div className="relative aspect-square">
                    <img
                      src={photo.photo_url}
                      alt={photo.alt_text || ''}
                      className="w-full h-full object-cover rounded"
                    />
                  </div>
                  <Input
                    placeholder={isSpanish ? 'TÃ­tulo' : 'Title'}
                    defaultValue={photo.title}
                    onBlur={(e) =>
                      supabase.from('model_photos').update({ title: e.target.value }).eq('id', photo.id)
                    }
                  />
                  <Input
                    placeholder={isSpanish ? 'Alt Text' : 'Alt Text'}
                    defaultValue={photo.alt_text}
                    onBlur={(e) =>
                      supabase.from('model_photos').update({ alt_text: e.target.value }).eq('id', photo.id)
                    }
                  />
                  <Input
                    placeholder={isSpanish ? 'Caption (ES)' : 'Caption (EN)'}
                    defaultValue={isSpanish ? photo.caption_es : photo.caption_en}
                    onBlur={(e) =>
                      updatePhotoCaption(
                        photo.id,
                        isSpanish ? 'caption_es' : 'caption_en',
                        e.target.value
                      )
                    }
                  />
                  <Input
                    placeholder={isSpanish ? 'DescripciÃ³n' : 'Description'}
                    defaultValue={photo.description}
                    onBlur={(e) =>
                      supabase.from('model_photos').update({ description: e.target.value }).eq('id', photo.id)
                    }
                  />
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => togglePhotoVisibility(photo.id, photo.is_visible)}
                    >
                      {photo.is_visible ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => deletePhoto(photo.id, photo.photo_url)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="videos" className="space-y-4">
            <div>
              <Label htmlFor="video-upload" className="cursor-pointer">
                <div className="flex items-center gap-2 p-4 border-2 border-dashed rounded-lg hover:bg-muted/50 transition">
                  <Video className="w-5 h-5" />
                  <span>{isSpanish ? 'Subir Videos' : 'Upload Videos'}</span>
                </div>
              </Label>
              <Input
                id="video-upload"
                type="file"
                accept="video/mp4,video/webm,video/quicktime"
                multiple
                className="hidden"
                onChange={handleVideoUpload}
                disabled={uploading}
              />
            </div>

            <div className="grid grid-cols-1 gap-4">
              {videos.map((video) => (
                <div key={video.id} className="border rounded-lg p-3 space-y-2">
                  <div className="flex items-center gap-3">
                    <div className="w-32 h-20 bg-muted rounded flex items-center justify-center">
                      {video.thumbnail_url ? (
                        <img src={video.thumbnail_url} alt="" className="w-full h-full object-cover rounded" />
                      ) : (
                        <Video className="w-8 h-8 text-muted-foreground" />
                      )}
                    </div>
                    <div className="flex-1 space-y-2">
                      <Input
                        placeholder={isSpanish ? 'TÃ­tulo (ES)' : 'Title (EN)'}
                        defaultValue={isSpanish ? video.title_es : video.title_en}
                        onBlur={(e) =>
                          updateVideoTitle(
                            video.id,
                            isSpanish ? 'title_es' : 'title_en',
                            e.target.value
                          )
                        }
                      />
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => toggleVideoVisibility(video.id, video.is_visible)}
                        >
                          {video.is_visible ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => deleteVideo(video.id, video.video_url, video.thumbnail_url || undefined)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};
