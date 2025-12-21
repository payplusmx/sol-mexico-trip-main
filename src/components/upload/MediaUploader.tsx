import { useState } from 'react';
import { Upload, X, GripVertical } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { toast } from '@/hooks/use-toast';
import { useGalleryUpload } from '@/hooks/useGalleryUpload';
import { Language } from '@/lib/i18n';

interface MediaUploaderProps {
  images: Array<{ id: string; url: string; order: number; persisted?: boolean }>;
  onImagesChange: (images: Array<{ id: string; url: string; order: number; persisted?: boolean }>) => void;
  onRemoveImage?: (image: { id: string; url: string; order: number; persisted?: boolean }) => Promise<void> | void;
  minImages?: number;
  maxImages?: number;
  language: Language;
  bucketName?: string;
}

export const MediaUploader = ({
  images,
  onImagesChange,
  onRemoveImage,
  minImages = 1,
  maxImages = 20,
  language,
  bucketName = 'models'
}: MediaUploaderProps) => {
  const isSpanish = language === 'es';
  const { uploadImage, uploading } = useGalleryUpload();
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    
    if (images.length + files.length > maxImages) {
      toast({
        title: isSpanish ? 'Error' : 'Error',
        description: isSpanish 
          ? `Máximo ${maxImages} imágenes permitidas` 
          : `Maximum ${maxImages} images allowed`,
        variant: 'destructive',
      });
      return;
    }

    for (const file of files) {
      if (!file.type.startsWith('image/')) {
        toast({
          title: isSpanish ? 'Error' : 'Error',
          description: isSpanish ? 'Solo se permiten imágenes' : 'Only images allowed',
          variant: 'destructive',
        });
        continue;
      }

      try {
        const url = await uploadImage(file, bucketName);
        const newImage = {
          id: crypto.randomUUID(),
          url,
          order: images.length,
        };
        onImagesChange([...images, newImage]);
      } catch (error) {
        console.error('Upload failed:', error);
      }
    }
  };

  const handleRemove = async (image: { id: string; url: string; order: number; persisted?: boolean }) => {
    try {
      if (onRemoveImage) {
        await onRemoveImage(image);
      }
      const updated = images.filter(img => img.id !== image.id);
      onImagesChange(updated.map((img, idx) => ({ ...img, order: idx })));
    } catch (err: any) {
      toast({
        title: isSpanish ? 'Error' : 'Error',
        description: err?.message || (isSpanish ? 'No se pudo eliminar la imagen' : 'Failed to remove image'),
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
    const draggedItem = newImages[draggedIndex];
    newImages.splice(draggedIndex, 1);
    newImages.splice(index, 0, draggedItem);
    
    onImagesChange(newImages.map((img, idx) => ({ ...img, order: idx })));
    setDraggedIndex(index);
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
  };

  const isValid = images.length >= minImages;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Label className="text-base font-semibold">
          {isSpanish ? 'Imágenes' : 'Images'}
          {minImages > 0 && (
            <span className="text-destructive ml-1">*</span>
          )}
        </Label>
        <span className="text-sm text-muted-foreground">
          {images.length}/{maxImages}
          {minImages > 0 && ` (${isSpanish ? 'mínimo' : 'min'} ${minImages})`}
        </span>
      </div>

      {!isValid && images.length === 0 && (
        <p className="text-sm text-destructive">
          {isSpanish 
            ? `Se requiere al menos ${minImages} imagen${minImages > 1 ? 's' : ''}`
            : `At least ${minImages} image${minImages > 1 ? 's' : ''} required`
          }
        </p>
      )}

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {images.map((img, index) => (
          <div
            key={img.id}
            draggable
            onDragStart={() => handleDragStart(index)}
            onDragOver={(e) => handleDragOver(e, index)}
            onDragEnd={handleDragEnd}
            className="relative group aspect-square border-2 border-border rounded-lg overflow-hidden bg-muted cursor-move hover:border-primary transition-colors"
          >
            <img 
              src={img.url} 
              alt={`Upload ${index + 1}`}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
              <GripVertical className="w-5 h-5 text-white" />
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={() => handleRemove(img)}
                className="rounded-full w-8 h-8 p-0"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
            <div className="absolute top-2 left-2 bg-black/70 text-white text-xs px-2 py-1 rounded">
              {index + 1}
            </div>
          </div>
        ))}

        {images.length < maxImages && (
          <label className="aspect-square border-2 border-dashed border-border rounded-lg flex flex-col items-center justify-center gap-2 cursor-pointer hover:border-primary hover:bg-muted/50 transition-colors">
            <Upload className="w-8 h-8 text-muted-foreground" />
            <span className="text-sm text-muted-foreground text-center px-2">
              {isSpanish ? 'Subir imagen' : 'Upload image'}
            </span>
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={handleFileSelect}
              className="hidden"
              disabled={uploading}
            />
          </label>
        )}
      </div>

      {uploading && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary"></div>
          {isSpanish ? 'Subiendo...' : 'Uploading...'}
        </div>
      )}
    </div>
  );
};
