import { supabase } from '@/integrations/supabase/client';
import { toast } from './use-toast';

interface DeleteMediaOptions {
  url: string;
  bucket: string;
  entityType: string;
  entityId: string;
  mediaType: 'image' | 'video';
}

interface AuditLogEntry {
  entity_type: string;
  entity_id: string;
  media_type: string;
  file_path: string;
  action: 'DELETE' | 'ORPHAN_CLEANUP';
  deleted_by?: string;
}

export const useMediaDeletion = () => {
  /**
   * Extract file path from storage URL
   */
  const extractFilePath = (url: string, bucket: string): string | null => {
    try {
      const urlObj = new URL(url);
      const pathParts = urlObj.pathname.split(`/storage/v1/object/public/${bucket}/`);
      return pathParts[1] || null;
    } catch {
      // Fallback: try to extract filename from end of URL
      const fileName = url.split('/').pop();
      return fileName || null;
    }
  };

  /**
   * Check if file exists in storage
   */
  const fileExists = async (bucket: string, filePath: string): Promise<boolean> => {
    try {
      const { data, error } = await supabase.storage
        .from(bucket)
        .list('', {
          search: filePath,
        });

      if (error) return false;
      return data && data.length > 0;
    } catch {
      return false;
    }
  };

  /**
   * Log deletion to audit trail
   */
  const logDeletion = async (entry: AuditLogEntry) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      await supabase.from('media_audit_logs').insert({
        model_id: entry.entity_type === 'model' ? entry.entity_id : null,
        media_type: entry.media_type,
        media_id: entry.entity_id,
        action: entry.action,
        actor_id: user?.id || null,
        payload: {
          file_path: entry.file_path,
          entity_type: entry.entity_type,
          timestamp: new Date().toISOString(),
        },
      });
    } catch (error) {
      console.error('Failed to log deletion:', error);
    }
  };

  /**
   * Forcefully delete media from storage and database
   */
  const forceDeleteMedia = async (options: DeleteMediaOptions): Promise<boolean> => {
    const { url, bucket, entityType, entityId, mediaType } = options;

    try {
      const filePath = extractFilePath(url, bucket);
      if (!filePath) {
        throw new Error('Could not extract file path from URL');
      }

      // Check if file exists BEFORE deletion
      const existsBefore = await fileExists(bucket, filePath);
      console.log(`[DELETE] File exists before: ${existsBefore} - ${filePath}`);

      // Delete from storage
      const { error: storageError } = await supabase.storage
        .from(bucket)
        .remove([filePath]);

      if (storageError) {
        console.error('Storage deletion error:', storageError);
        throw storageError;
      }

      // Verify deletion
      const existsAfter = await fileExists(bucket, filePath);
      console.log(`[DELETE] File exists after: ${existsAfter} - ${filePath}`);

      // Log the deletion
      await logDeletion({
        entity_type: entityType,
        entity_id: entityId,
        media_type: mediaType,
        file_path: filePath,
        action: 'DELETE',
      });

      return !existsAfter;
    } catch (error: any) {
      console.error('Force delete failed:', error);
      toast({
        title: 'Deletion Failed',
        description: error.message || 'Failed to delete media',
        variant: 'destructive',
      });
      return false;
    }
  };

  /**
   * Delete media from database table
   */
  const deleteFromDatabase = async (
    table: 'model_photos' | 'model_videos' | 'package_images',
    id: string
  ): Promise<boolean> => {
    try {
      const { error } = await supabase
        .from(table)
        .delete()
        .eq('id', id);

      if (error) throw error;
      return true;
    } catch (error: any) {
      console.error(`Failed to delete from ${table}:`, error);
      return false;
    }
  };

  /**
   * Delete model photo (storage + database)
   */
  const deleteModelPhoto = async (photoId: string, photoUrl: string, modelId: string): Promise<boolean> => {
    const storageDeleted = await forceDeleteMedia({
      url: photoUrl,
      bucket: 'models',
      entityType: 'model',
      entityId: modelId,
      mediaType: 'image',
    });

    if (storageDeleted) {
      return await deleteFromDatabase('model_photos', photoId);
    }
    return false;
  };

  /**
   * Delete model video (storage + database + thumbnail)
   */
  const deleteModelVideo = async (
    videoId: string,
    videoUrl: string,
    thumbnailUrl: string | null,
    modelId: string
  ): Promise<boolean> => {
    // Delete video file
    const videoDeleted = await forceDeleteMedia({
      url: videoUrl,
      bucket: 'models',
      entityType: 'model',
      entityId: modelId,
      mediaType: 'video',
    });

    // Delete thumbnail if exists
    if (thumbnailUrl) {
      await forceDeleteMedia({
        url: thumbnailUrl,
        bucket: 'models',
        entityType: 'model',
        entityId: modelId,
        mediaType: 'image',
      });
    }

    if (videoDeleted) {
      return await deleteFromDatabase('model_videos', videoId);
    }
    return false;
  };

  /**
   * Delete package image (storage + database)
   */
  const deletePackageImage = async (imageId: string, imageUrl: string, packageId: string): Promise<boolean> => {
    const storageDeleted = await forceDeleteMedia({
      url: imageUrl,
      bucket: 'packages',
      entityType: 'package',
      entityId: packageId,
      mediaType: 'image',
    });

    if (storageDeleted) {
      return await deleteFromDatabase('package_images', imageId);
    }
    return false;
  };

  return {
    forceDeleteMedia,
    deleteModelPhoto,
    deleteModelVideo,
    deletePackageImage,
    fileExists,
    extractFilePath,
  };
};
