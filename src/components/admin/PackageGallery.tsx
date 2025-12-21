import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { X, GripVertical, Upload } from 'lucide-react';
import { Language } from '@/lib/i18n';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

interface PackageGalleryProps {
  open: boolean;
  onClose: () => void;
  packageId: string;
  language: Language;
}

export const PackageGallery = ({ open, onClose, packageId, language }: PackageGalleryProps) => {
  const isSpanish = language === 'es';
  const [images, setImages] = useState<any[]>([]);
  const [uploading, setUploading] = useState(false);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);

  useEffect(() => {
    if (open) {
      loadImages();
    }
  }, [open, packageId]);

  const loadImages = async () => {
    try {
      const { data, error } = await supabase
        .from('package_images')
        .select('*')
        .eq('package_id', packageId)
        .order('display_order', { ascending: true });

      if (error) throw error;
      setImages(data || []);
    } catch (error: any) {
      toast({
        title: isSpanish ? 'Error' : 'Error',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${packageId}-${Date.now()}.${fileExt}`;
      
      const { error: uploadError } = await supabase.storage
        .from('packages')
        .upload(fileName, file);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('packages')
        .getPublicUrl(fileName);

      const { error: insertError } = await supabase
        .from('package_images')
        .insert({
          package_id: packageId,
          image_url: publicUrl,
          display_order: images.length,
        });

      if (insertError) throw insertError;

      toast({
        title: isSpanish ? 'Imagen agregada' : 'Image added',
      });
      loadImages();
    } catch (error: any) {
      toast({
        title: isSpanish ? 'Error' : 'Error',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (imageId: string) => {
    try {
      const { error } = await supabase
        .from('package_images')
        .delete()
        .eq('id', imageId);

      if (error) throw error;

      toast({
        title: isSpanish ? 'Imagen eliminada' : 'Image deleted',
      });
      loadImages();
    } catch (error: any) {
      toast({
        title: isSpanish ? 'Error' : 'Error',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const handleDragStart = (index: number) => {
    setDraggedIndex(index);
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === index) return;

    const newImages = [...images];
    const draggedImage = newImages[draggedIndex];
    newImages.splice(draggedIndex, 1);
    newImages.splice(index, 0, draggedImage);

    setImages(newImages);
    setDraggedIndex(index);
  };

  const handleDragEnd = async () => {
    if (draggedIndex === null) return;

    try {
      const updates = images.map((img, idx) => ({
        id: img.id,
        display_order: idx,
      }));

      for (const update of updates) {
        await supabase
          .from('package_images')
          .update({ display_order: update.display_order })
          .eq('id', update.id);
      }

      toast({
        title: isSpanish ? 'Orden actualizado' : 'Order updated',
      });
    } catch (error: any) {
      toast({
        title: isSpanish ? 'Error' : 'Error',
        description: error.message,
        variant: 'destructive',
      });
    }

    setDraggedIndex(null);
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isSpanish ? 'GalerÃ­a del Paquete' : 'Package Gallery'}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <Input
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              disabled={uploading}
            />
            <p className="text-sm text-muted-foreground mt-2">
              {isSpanish ? 'Arrastra las imÃ¡genes para reordenarlas' : 'Drag images to reorder them'}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {images.map((img, index) => (
              <div
                key={img.id}
                draggable
                onDragStart={() => handleDragStart(index)}
                onDragOver={(e) => handleDragOver(e, index)}
                onDragEnd={handleDragEnd}
                className="relative group cursor-move border-2 border-border rounded-lg overflow-hidden hover:border-primary transition-colors"
              >
                <GripVertical className="absolute top-2 left-2 text-white bg-black/50 rounded p-1 w-6 h-6 z-10" />
                <img src={img.image_url} alt="" className="w-full h-48 object-cover" />
                <Button
                  variant="destructive"
                  size="sm"
                  className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity"
                  onClick={() => handleDelete(img.id)}
                >
                  <X className="w-4 h-4" />
                </Button>
                <div className="absolute bottom-2 left-2 bg-black/50 text-white px-2 py-1 rounded text-sm">
                  #{index + 1}
                </div>
              </div>
            ))}
          </div>

          {images.length === 0 && (
            <div className="text-center py-12 text-muted-foreground">
              <Upload className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>{isSpanish ? 'No hay imÃ¡genes.Sube la primera.' : 'No images.Upload the first one.'}</p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
