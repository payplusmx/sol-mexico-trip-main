import { useState } from 'react';
import { Video, Upload, X, Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { toast } from '@/hooks/use-toast';
import { useGalleryUpload } from '@/hooks/useGalleryUpload';
import { Language } from '@/lib/i18n';

interface VideoUploaderProps {
  videos: Array<{ id: string; url: string; title?: string; persisted?: boolean }>;
  onVideosChange: (videos: Array<{ id: string; url: string; title?: string; persisted?: boolean }>) => void;
  onRemoveVideo?: (video: { id: string; url: string; title?: string; persisted?: boolean }) => Promise<void> | void;
  maxVideos?: number;
  language: Language;
  bucketName?: string;
  required?: boolean;
}

export const VideoUploader = ({
  videos,
  onVideosChange,
  onRemoveVideo,
  maxVideos = 5,
  language,
  bucketName = 'models',
  required = false
}: VideoUploaderProps) => {
  const isSpanish = language === 'es';
  const { uploadImage, uploading } = useGalleryUpload();
  const [previewVideo, setPreviewVideo] = useState<string | null>(null);

  const MAX_VIDEO_SIZE = 100 * 1024 * 1024; // 100MB
  const ALLOWED_FORMATS = ['video/mp4', 'video/webm', 'video/quicktime'];

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    
    if (videos.length + files.length > maxVideos) {
      toast({
        title: isSpanish ? 'Error' : 'Error',
        description: isSpanish 
          ? `Máximo ${maxVideos} videos permitidos` 
          : `Maximum ${maxVideos} videos allowed`,
        variant: 'destructive',
      });
      return;
    }

    for (const file of files) {
      if (!ALLOWED_FORMATS.includes(file.type)) {
        toast({
          title: isSpanish ? 'Formato no válido' : 'Invalid format',
          description: isSpanish 
            ? 'Solo se permiten MP4, WebM y MOV' 
            : 'Only MP4, WebM and MOV allowed',
          variant: 'destructive',
        });
        continue;
      }

      if (file.size > MAX_VIDEO_SIZE) {
        toast({
          title: isSpanish ? 'Archivo muy grande' : 'File too large',
          description: isSpanish 
            ? 'Tamaño máximo: 100MB' 
            : 'Maximum size: 100MB',
          variant: 'destructive',
        });
        continue;
      }

      try {
        const url = await uploadImage(file, bucketName);
        const newVideo = {
          id: crypto.randomUUID(),
          url,
          title: file.name.replace(/\.[^/.]+$/, ''),
        };
        onVideosChange([...videos, newVideo]);
        
        toast({
          title: isSpanish ? 'Video subido' : 'Video uploaded',
          description: isSpanish ? 'El video se subió correctamente' : 'Video uploaded successfully',
        });
      } catch (error) {
        console.error('Upload failed:', error);
      }
    }
  };

  const handleRemove = async (video: { id: string; url: string; title?: string; persisted?: boolean }) => {
    try {
      if (onRemoveVideo) {
        await onRemoveVideo(video);
      }
      const updated = videos.filter(vid => vid.id !== video.id);
      onVideosChange(updated);
    } catch (err: any) {
      toast({
        title: isSpanish ? 'Error' : 'Error',
        description: err?.message || (isSpanish ? 'No se pudo eliminar el video' : 'Failed to remove video'),
        variant: 'destructive',
      });
    }
  };
  const isValid = !required || videos.length > 0;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Label className="text-base font-semibold">
          {isSpanish ? 'Videos' : 'Videos'}
          {required && (
            <span className="text-destructive ml-1">*</span>
          )}
        </Label>
        <span className="text-sm text-muted-foreground">
          {videos.length}/{maxVideos}
        </span>
      </div>

      {!isValid && (
        <p className="text-sm text-destructive">
          {isSpanish ? 'Se requiere al menos 1 video' : 'At least 1 video required'}
        </p>
      )}

      <div className="space-y-3">
        {videos.map((video) => (
          <div
            key={video.id}
            className="flex items-center gap-3 p-3 border border-border rounded-lg bg-card hover:bg-muted/50 transition-colors"
          >
            <div
              className="relative w-24 h-16 bg-black rounded overflow-hidden cursor-pointer flex-shrink-0"
              onClick={() => setPreviewVideo(video.url)}
            >
              <video src={video.url} className="w-full h-full object-cover" />
              <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                <Play className="w-6 h-6 text-white" fill="white" />
              </div>
            </div>
            
            <div className="flex-1 min-w-0">
              <p className="font-medium text-sm truncate">{video.title || 'Untitled'}</p>
              <p className="text-xs text-muted-foreground">
                {video.url.split('/').pop()?.substring(0, 30)}...
              </p>
            </div>

            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={() => handleRemove(video)}
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        ))}

        {videos.length < maxVideos && (
          <label className="flex items-center gap-3 p-4 border-2 border-dashed border-border rounded-lg cursor-pointer hover:border-primary hover:bg-muted/50 transition-colors">
            <Upload className="w-8 h-8 text-muted-foreground flex-shrink-0" />
            <div className="flex-1">
              <p className="font-medium text-sm">
                {isSpanish ? 'Subir video' : 'Upload video'}
              </p>
              <p className="text-xs text-muted-foreground">
                MP4, WebM, MOV (max 100MB)
              </p>
            </div>
            <input
              type="file"
              accept="video/mp4,video/webm,video/quicktime"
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
          {isSpanish ? 'Subiendo video...' : 'Uploading video...'}
        </div>
      )}

      {previewVideo && (
        <div 
          className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4"
          onClick={() => setPreviewVideo(null)}
        >
          <div className="relative max-w-4xl w-full" onClick={(e) => e.stopPropagation()}>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setPreviewVideo(null)}
              className="absolute -top-12 right-0 text-white hover:text-white hover:bg-white/20"
            >
              <X className="w-6 h-6" />
            </Button>
            <video 
              src={previewVideo} 
              controls 
              autoPlay 
              className="w-full rounded-lg"
            />
          </div>
        </div>
      )}
    </div>
  );
};
