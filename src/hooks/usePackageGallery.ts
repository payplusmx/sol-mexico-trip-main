import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from './use-toast';

export interface PackageImage {
  id: string;
  package_id: string;
  image_url: string;
  display_order: number;
  created_at: string;
}

export const usePackageGallery = (packageId: string | null) => {
  const [images, setImages] = useState<PackageImage[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchImages = async () => {
    if (!packageId) {
      setImages([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('package_images')
        .select('*')
        .eq('package_id', packageId)
        .order('display_order', { ascending: true });

      if (error) throw error;
      setImages(data || []);
    } catch (error: any) {
      toast({
        title: 'Error loading gallery',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchImages();
  }, [packageId]);

  const addImage = async (imageUrl: string) => {
    if (!packageId) return;

    const maxOrder = images.length > 0 ? Math.max(...images.map(img => img.display_order)) : -1;

    const { data, error } = await supabase
      .from('package_images')
      .insert({
        package_id: packageId,
        image_url: imageUrl,
        display_order: maxOrder + 1,
      })
      .select()
      .single();

    if (error) throw error;
    await fetchImages();
    return data;
  };

  const deleteImage = async (imageId: string) => {
    const { error } = await supabase
      .from('package_images')
      .delete()
      .eq('id', imageId);

    if (error) throw error;
    await fetchImages();
  };

  const reorderImages = async (imageIds: string[]) => {
    const updates = imageIds.map((id, index) => ({
      id,
      display_order: index,
    }));

    for (const update of updates) {
      await supabase
        .from('package_images')
        .update({ display_order: update.display_order })
        .eq('id', update.id);
    }

    await fetchImages();
  };

  return {
    images,
    loading,
    fetchImages,
    addImage,
    deleteImage,
    reorderImages,
  };
};
