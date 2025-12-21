import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from '@/hooks/use-toast';
import { modelsAPI, uploadAPI } from '@/lib/api';
import { Language } from '@/lib/i18n';
import { mexicanStates } from '@/data/mexicanStates';
import { Loader2, Trash2, Upload, Camera } from 'lucide-react';
import { z } from 'zod';
import { supabase } from '@/integrations/supabase/client';
import { MediaUploader } from '@/components/upload/MediaUploader';
import { VideoUploader } from '@/components/upload/VideoUploader';
import { useAutoAssignUser } from '@/hooks/useAutoAssignUser';

const urlOrEmpty = z.string().url().optional().or(z.literal(''));

const modelSchema = z.object({
  user_id: z.string().trim().uuid({ message: 'User ID must be a valid UUID' }),
  stage_name: z.string().trim().min(1, { message: 'Stage name is required' }).max(100),
  bio: z.string().trim().max(2000).optional().or(z.literal('')),
  age: z.number().int().min(18).max(99).nullable().optional(),
  height: z.string().trim().max(50).optional().or(z.literal('')),
  state: z.string().trim().min(1, { message: 'State is required' }),
  city: z.string().trim().min(1, { message: 'City is required' }),
  hourly_rate: z.number().min(0).nullable().optional(),
  languages: z.array(z.string()).max(20).optional().default([]),
  services_offered: z.array(z.string()).max(50).optional().default([]),
  profile_image_url: z.string().url().optional().or(z.literal('')),
  video_url: z.string().url().optional().or(z.literal('')),
  website_url: urlOrEmpty,
  instagram_url: urlOrEmpty,
  twitter_url: urlOrEmpty,
  tiktok_url: urlOrEmpty,
  onlyfans_url: urlOrEmpty,
  facebook_url: urlOrEmpty,
  is_active: z.boolean(),
  is_verified: z.boolean(),
  is_vip: z.boolean(),
});

interface ModelFormProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  language: Language;
  modelData?: any;
}

const str = (v: any) => (v ?? '').toString().trim();
const numOrNull = (v: any) => {
  const s = (v ?? '').toString().trim();
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
};
const pathFromPublicUrl = (url: string, bucket: string) => {
  const marker = `/storage/v1/object/public/${bucket}/`;
  const idx = url.indexOf(marker);
  if (idx === -1) return url.split('/').pop() || url;
  return url.slice(idx + marker.length);
};

export const ModelForm = ({ open, onClose, onSuccess, language, modelData }: ModelFormProps) => {
  const isSpanish = language === 'es';
  const isEdit = !!modelData;
  const { currentUserId } = useAutoAssignUser();

  const [formData, setFormData] = useState({
    user_id: '',
    stage_name: '',
    bio: '',
    age: '',
    height: '',
    state: '',
    city: '',
    hourly_rate: '',
    languages: '',
    services_offered: '',
    profile_image_url: '',
    video_url: '',
    website_url: '',
    instagram_url: '',
    twitter_url: '',
    tiktok_url: '',
    onlyfans_url: '',
    facebook_url: '',
    is_active: true,
    is_verified: false,
    is_vip: false,
  });

  const [galleryImages, setGalleryImages] = useState<Array<{ id: string; url: string; order: number; persisted?: boolean }>>([]);
  const [videos, setVideos] = useState<Array<{ id: string; url: string; title?: string; persisted?: boolean }>>([]);
  const [profileImageFile, setProfileImageFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const loadModelData = async () => {
      if (!open) return;

      if (isEdit && modelData) {
        setFormData({
          user_id: modelData.user_id || '',
          stage_name: modelData.stage_name || '',
          bio: modelData.bio || '',
          age: modelData.age?.toString() || '',
          height: modelData.height || '',
          state: modelData.state || '',
          city: modelData.city || '',
          hourly_rate: modelData.hourly_rate?.toString() || '',
          languages: Array.isArray(modelData.languages) ? modelData.languages.join(', ') : '',
          services_offered: Array.isArray(modelData.services_offered) ? modelData.services_offered.join(', ') : '',
          profile_image_url: modelData.profile_image_url || '',
          video_url: modelData.video_url || '',
          website_url: modelData.website_url || '',
          instagram_url: modelData.instagram_url || '',
          twitter_url: modelData.twitter_url || '',
          tiktok_url: modelData.tiktok_url || '',
          onlyfans_url: modelData.onlyfans_url || '',
          facebook_url: modelData.facebook_url || '',
          is_active: modelData.is_active ?? true,
          is_verified: modelData.is_verified ?? false,
          is_vip: modelData.is_vip ?? false,
        });

        const { data: photos } = await supabase
          .from('model_photos')
          .select('*')
          .eq('model_id', modelData.id)
          .order('display_order', { ascending: true });

        if (photos) {
          setGalleryImages(
            photos.map((photo: any) => ({
              id: photo.id,
              url: photo.photo_url,
              order: photo.display_order ?? 0,
              persisted: true,
            }))
          );
        }

        const { data: vids } = await supabase.from('model_videos').select('*').eq('model_id', modelData.id);
        if (vids) {
          setVideos(
            vids.map((vid: any) => ({
              id: vid.id,
              url: vid.video_url,
              title: vid.title_en || '',
              persisted: true,
            }))
          );
        }
      } else {
        setFormData({
          user_id: currentUserId || '',
          stage_name: '',
          bio: '',
          age: '',
          height: '',
          state: '',
          city: '',
          hourly_rate: '',
          languages: '',
          services_offered: '',
          profile_image_url: '',
          video_url: '',
          website_url: '',
          instagram_url: '',
          twitter_url: '',
          tiktok_url: '',
          onlyfans_url: '',
          facebook_url: '',
          is_active: true,
          is_verified: false,
          is_vip: false,
        });
        setGalleryImages([]);
        setVideos([]);
      }
      setProfileImageFile(null);
    };

    loadModelData();
  }, [open, isEdit, modelData, currentUserId]);

  const handleProfileImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setProfileImageFile(file);
      setFormData((prev) => ({ ...prev, profile_image_url: URL.createObjectURL(file) }));
    }
  };

  const uploadProfileImage = async (): Promise<string> => {
    if (!profileImageFile) return formData.profile_image_url;
    const { url } = await uploadAPI.uploadImage(profileImageFile, 'models');
    return url;
  };

  const deleteOldProfileImage = async (oldUrl: string) => {
    try {
      const path = pathFromPublicUrl(oldUrl, 'models');
      if (path) {
        await supabase.storage.from('models').remove([path]);
      }
    } catch (error) {
      console.error('Failed to delete old profile image:', error);
    }
  };

  const handleDeleteProfileImage = async () => {
    if (!confirm(isSpanish ? 'Â¿Eliminar foto de perfil?' : 'Delete profile photo?')) return;
    try {
      setUploading(true);
      if (formData.profile_image_url) {
        await deleteOldProfileImage(formData.profile_image_url);
      }
      if (isEdit && modelData?.id) {
        await supabase
          .from('models')
          .update({ profile_image_url: null, updated_at: new Date().toISOString() })
          .eq('id', modelData.id);
      }
      setFormData((prev) => ({ ...prev, profile_image_url: '' }));
      setProfileImageFile(null);
      toast({ title: isSpanish ? 'Eliminado' : 'Deleted', description: isSpanish ? 'Foto de perfil eliminada' : 'Profile photo deleted' });
    } catch (error: any) {
      toast({ title: isSpanish ? 'Error' : 'Error', description: error.message, variant: 'destructive' });
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      // normalize numbers
      const ageVal = numOrNull(formData.age);
      const rateVal = numOrNull(formData.hourly_rate);

      if (formData.age && ageVal === null) {
        throw new Error(isSpanish ? 'Edad invÃ¡lida' : 'Invalid age');
      }
      if (formData.hourly_rate && rateVal === null) {
        throw new Error(isSpanish ? 'Tarifa invÃ¡lida' : 'Invalid hourly rate');
      }

      let profileImageUrl = formData.profile_image_url;
      if (profileImageFile) {
        if (isEdit && modelData?.profile_image_url) {
          await deleteOldProfileImage(modelData.profile_image_url);
        }
        profileImageUrl = await uploadProfileImage();
      }

      const sanitized = {
        user_id: str(formData.user_id),
        stage_name: str(formData.stage_name),
        bio: str(formData.bio),
        age: ageVal,
        height: str(formData.height),
        state: str(formData.state),
        city: str(formData.city),
        hourly_rate: rateVal,
        languages: formData.languages
          ? formData.languages.split(',').map((l) => l.trim()).filter(Boolean)
          : [],
        services_offered: formData.services_offered
          ? formData.services_offered.split(',').map((s) => s.trim()).filter(Boolean)
          : [],
        profile_image_url: profileImageUrl || '',
        video_url: str(formData.video_url),
        website_url: str(formData.website_url),
        instagram_url: str(formData.instagram_url),
        twitter_url: str(formData.twitter_url),
        tiktok_url: str(formData.tiktok_url),
        onlyfans_url: str(formData.onlyfans_url),
        facebook_url: str(formData.facebook_url),
        is_active: !!formData.is_active,
        is_verified: !!formData.is_verified,
        is_vip: !!formData.is_vip,
      };

      const parsed = modelSchema.safeParse(sanitized);
      if (!parsed.success) {
        const first = parsed.error.issues[0];
        throw new Error(first.message);
      }

      const payload = parsed.data;
      let modelId: string;

      if (isEdit) {
        await modelsAPI.update(modelData.id, payload);
        modelId = modelData.id;
        toast({ title: isSpanish ? 'Actualizado' : 'Updated', description: isSpanish ? 'Modelo actualizado' : 'Model updated' });
      } else {
        const newModel = await modelsAPI.create(payload);
        modelId = newModel.id;
        toast({ title: isSpanish ? 'Creado' : 'Created', description: isSpanish ? 'Modelo creado' : 'Model created' });
      }

      // photos
      if (galleryImages.length > 0) {
        if (isEdit) {
          await supabase.from('model_photos').delete().eq('model_id', modelId);
        }
        const photoInserts = galleryImages.map((img, idx) => ({
          model_id: modelId,
          photo_url: img.url,
          display_order: Number.isFinite(img.order) ? img.order : idx,
          is_visible: true,
        }));
        const { error: photosError } = await supabase.from('model_photos').insert(photoInserts);
        if (photosError) throw photosError;
      }

      // videos
      if (videos.length > 0) {
        if (isEdit) {
          await supabase.from('model_videos').delete().eq('model_id', modelId);
        }
        const videoInserts = videos.map((video) => ({
          model_id: modelId,
          video_url: video.url,
          title_en: video.title || '',
          is_visible: true,
        }));
        const { error: videosError } = await supabase.from('model_videos').insert(videoInserts);
        if (videosError) throw videosError;
      }

      onSuccess();
      onClose();
    } catch (error: any) {
      toast({
        title: isSpanish ? 'Error' : 'Error',
        description: error.message || (isSpanish ? 'No se pudo guardar el modelo' : 'Could not save model'),
        variant: 'destructive',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? (isSpanish ? 'Editar Modelo' : 'Edit Model') : (isSpanish ? 'Crear Modelo' : 'Create Model')}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="user_id">{isSpanish ? 'ID de Usuario (UUID)' : 'User ID (UUID)'} *</Label>
            <div className="flex gap-2">
              <Input
                id="user_id"
                value={formData.user_id}
                onChange={(e) => setFormData({ ...formData, user_id: e.target.value })}
                placeholder="e.g.123e4567-e89b-12d3-a456-426614174000"
                pattern="[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-5][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}"
                title={isSpanish ? 'Debe ser un UUID vÃ¡lido' : 'Must be a valid UUID'}
                required
                disabled={isEdit}
              />
              {!isEdit && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={async () => {
                    const { data } = await supabase.auth.getUser();
                    const id = data.user?.id;
                    if (id) setFormData((prev) => ({ ...prev, user_id: id }));
                  }}
                >
                  {isSpanish ? 'Usar mi ID' : 'Use my ID'}
                </Button>
              )}
            </div>
          </div>

          <div>
            <Label htmlFor="stage_name">{isSpanish ? 'Nombre ArtÃ­stico' : 'Stage Name'} *</Label>
            <Input
              id="stage_name"
              value={formData.stage_name}
              onChange={(e) => setFormData({ ...formData, stage_name: e.target.value })}
              required
            />
          </div>

          <div>
            <Label htmlFor="bio">{isSpanish ? 'BiografÃ­a' : 'Bio'}</Label>
            <Textarea
              id="bio"
              value={formData.bio}
              onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
              rows={3}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="age">{isSpanish ? 'Edad' : 'Age'}</Label>
              <Input
                id="age"
                type="number"
                value={formData.age}
                onChange={(e) => setFormData({ ...formData, age: e.target.value })}
              />
            </div>

            <div>
              <Label htmlFor="height">{isSpanish ? 'Altura' : 'Height'}</Label>
              <Input
                id="height"
                value={formData.height}
                onChange={(e) => setFormData({ ...formData, height: e.target.value })}
                placeholder="e.g.5'7&quot;"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="state">{isSpanish ? 'Estado' : 'State'} *</Label>
              <Select value={formData.state} onValueChange={(value) => setFormData({ ...formData, state: value })}>
                <SelectTrigger>
                  <SelectValue placeholder={isSpanish ? 'Seleccionar estado' : 'Select state'} />
                </SelectTrigger>
                <SelectContent>
                  {mexicanStates.map((state) => (
                    <SelectItem key={state.state} value={state.state}>
                      {state.state}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="city">{isSpanish ? 'Ciudad' : 'City'} *</Label>
              <Input
                id="city"
                value={formData.city}
                onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                required
              />
            </div>
          </div>

          <div>
            <Label htmlFor="hourly_rate">{isSpanish ? 'Tarifa por Hora (USD)' : 'Hourly Rate (USD)'}</Label>
            <Input
              id="hourly_rate"
              type="number"
              step="0.01"
              value={formData.hourly_rate}
              onChange={(e) => setFormData({ ...formData, hourly_rate: e.target.value })}
            />
          </div>

          <div>
            <Label htmlFor="languages">{isSpanish ? 'Idiomas (separados por coma)' : 'Languages (comma separated)'}</Label>
            <Input
              id="languages"
              value={formData.languages}
              onChange={(e) => setFormData({ ...formData, languages: e.target.value })}
              placeholder="English, Spanish, French"
            />
          </div>

          <div>
            <Label htmlFor="services_offered">{isSpanish ? 'Servicios Ofrecidos (separados por coma)' : 'Services Offered (comma separated)'}</Label>
            <Textarea
              id="services_offered"
              value={formData.services_offered}
              onChange={(e) => setFormData({ ...formData, services_offered: e.target.value })}
              rows={2}
              placeholder="Modeling, Events, Tours"
            />
          </div>

          <MediaUploader
            images={galleryImages}
            onImagesChange={setGalleryImages}
            minImages={1}
            maxImages={20}
            language={language}
            bucketName="models"
          />

          <VideoUploader
            videos={videos}
            onVideosChange={setVideos}
            maxVideos={5}
            language={language}
            bucketName="models"
            required={false}
          />

          <div className="border rounded-lg p-4 space-y-3 bg-gradient-to-br from-primary/5 to-primary/10">
            <div className="flex items-center gap-2">
              <Camera className="w-5 h-5 text-primary" />
              <Label className="font-semibold text-lg">
                {isSpanish ? 'Imagen de Perfil (Principal)' : 'Profile Image (Main)'}
              </Label>
            </div>

            {formData.profile_image_url && (
              <div className="relative w-48 h-48 mx-auto">
                <img
                  src={formData.profile_image_url}
                  alt="Profile Preview"
                  className="w-full h-full object-cover rounded-lg border-4 border-primary shadow-lg"
                />
              </div>
            )}

            <div className="flex gap-2 justify-center flex-wrap">
              <Label htmlFor="profile_image_upload" className="cursor-pointer">
                <div className="flex items-center gap-2 px-4 py-2 border-2 border-dashed rounded-lg hover:bg-primary/10 transition">
                  <Upload className="w-4 h-4" />
                  <span>{isSpanish ? 'Seleccionar Foto' : 'Select Photo'}</span>
                </div>
              </Label>
              <Input
                id="profile_image_upload"
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleProfileImageSelect}
                disabled={uploading}
              />

              {formData.profile_image_url && (
                <Button type="button" variant="destructive" onClick={handleDeleteProfileImage} disabled={uploading}>
                  <Trash2 className="w-4 h-4 mr-2" />
                  {isSpanish ? 'Eliminar' : 'Delete'}
                </Button>
              )}
            </div>
          </div>

          <div className="space-y-4 border-t pt-4">
            <h3 className="font-semibold">
              {isSpanish ? 'Enlaces de Redes Sociales y Sitio Web' : 'Social Media & Website Links'}
            </h3>

            <div>
              <Label htmlFor="website_url">{isSpanish ? 'Sitio Web' : 'Website'}</Label>
              <Input
                id="website_url"
                type="url"
                value={formData.website_url}
                onChange={(e) => setFormData({ ...formData, website_url: e.target.value })}
                placeholder="https://example.com"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="instagram_url">Instagram</Label>
                <Input
                  id="instagram_url"
                  type="url"
                  value={formData.instagram_url}
                  onChange={(e) => setFormData({ ...formData, instagram_url: e.target.value })}
                  placeholder="https://instagram.com/username"
                />
              </div>

              <div>
                <Label htmlFor="twitter_url">Twitter/X</Label>
                <Input
                  id="twitter_url"
                  type="url"
                  value={formData.twitter_url}
                  onChange={(e) => setFormData({ ...formData, twitter_url: e.target.value })}
                  placeholder="https://twitter.com/username"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="tiktok_url">TikTok</Label>
                <Input
                  id="tiktok_url"
                  type="url"
                  value={formData.tiktok_url}
                  onChange={(e) => setFormData({ ...formData, tiktok_url: e.target.value })}
                  placeholder="https://tiktok.com/@username"
                />
              </div>

              <div>
                <Label htmlFor="facebook_url">Facebook</Label>
                <Input
                  id="facebook_url"
                  type="url"
                  value={formData.facebook_url}
                  onChange={(e) => setFormData({ ...formData, facebook_url: e.target.value })}
                  placeholder="https://facebook.com/username"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="onlyfans_url">OnlyFans</Label>
              <Input
                id="onlyfans_url"
                type="url"
                value={formData.onlyfans_url}
                onChange={(e) => setFormData({ ...formData, onlyfans_url: e.target.value })}
                placeholder="https://onlyfans.com/username"
              />
            </div>
          </div>

          <div className="flex gap-4">
            <Button type="button" variant="outline" onClick={onClose}>
              {isSpanish ? 'Cancelar' : 'Cancel'}
            </Button>
            <Button type="submit" disabled={submitting || uploading}>
              {submitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              {isEdit ? (isSpanish ? 'Actualizar' : 'Update') : (isSpanish ? 'Crear' : 'Create')}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
