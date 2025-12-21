import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Upload as UploadIcon, Image, Video, Lock, Eye, Loader2 } from 'lucide-react';
import { Switch } from '@/components/ui/switch';

export const UploadSimple = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [uploading, setUploading] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    price: 0,
    is_free:  true,
    media_type: 'image' as 'image' | 'video',
  });
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string>('');

  if (!user) {
    navigate('/auth');
    return null;
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;
    setFile(selectedFile);
    const reader = new FileReader();
    reader.onloadend = () => { setPreview(reader.result as string); };
    reader.readAsDataURL(selectedFile);
    if (selectedFile.type.startsWith('video/')) {
      setFormData({ ...formData, media_type: 'video' });
    } else {
      setFormData({ ...formData, media_type: 'image' });
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) { toast.error('Please select a file to upload'); return; }
    setUploading(true);
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = ${user.id}/.;
      const { error: uploadError } = await supabase.storage.from('creator-content').upload(fileName, file);
      if (uploadError) throw uploadError;
      const { data: { publicUrl } } = supabase.storage.from('creator-content').getPublicUrl(fileName);
      const { error: dbError } = await (supabase.from as any)('creator_content').insert({
        creator_id: user.id, title: formData.title, description: formData.description || null,
        media_url: publicUrl, media_type: formData.media_type, price: formData.is_free ? 0 : formData.price,
        is_free: formData.is_free, thumbnail_url: publicUrl, views: 0, likes: 0,
      });
      if (dbError) throw dbError;
      toast.success('Content uploaded successfully!');
      navigate('/orgazumfans/dashboard');
    } catch (error:  any) {
      console.error('Upload error:', error);
      toast.error(error.message || 'Failed to upload content');
    } finally { setUploading(false); }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[hsl(350,50%,97%)] to-[hsl(186,50%,97%)] py-12">
      <div className="container mx-auto px-4 max-w-4xl">
        <Card className="p-8"><form onSubmit={handleUpload} className="space-y-6">
          <div><Label>Media File *</Label>
            <div className="border-2 border-dashed rounded-lg p-8 text-center">
              <input type="file" accept="image/*,video/*" onChange={handleFileChange} className="hidden" id="file-upload"/>
              <label htmlFor="file-upload" className="cursor-pointer">
                {preview ? <img src={preview} alt="Preview" className="max-h-64 mx-auto"/> : <p>Click to upload</p>}
              </label>
            </div>
          </div>
          <div><Label htmlFor="title">Title *</Label>
            <Input id="title" value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} required/>
          </div>
          <div><Label htmlFor="description">Description</Label>
            <Textarea id="description" value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })}/>
          </div>
          <Button type="submit" disabled={uploading || !file} className="w-full">
            {uploading ? 'Uploading...' : 'Upload Content'}
          </Button>
        </form></Card>
      </div>
    </div>
  );
};

export default UploadSimple;

