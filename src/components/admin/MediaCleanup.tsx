import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { Trash2, Loader2, AlertTriangle } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';

interface OrphanedMedia {
  id: string;
  url: string;
  type: 'photo' | 'video';
  table: string;
  reason: string;
}

export const MediaCleanup = () => {
  const [scanning, setScanning] = useState(false);
  const [cleaning, setCleaning] = useState(false);
  const [orphans, setOrphans] = useState<OrphanedMedia[]>([]);

  const scanForOrphans = async () => {
    setScanning(true);
    const foundOrphans: OrphanedMedia[] = [];

    try {
      // Scan model photos
      const { data: modelPhotos } = await supabase.from('model_photos').select('id, photo_url, model_id');
      const { data: models } = await supabase.from('models').select('id');
      const modelIds = new Set(models?.map(m => m.id) || []);

      modelPhotos?.forEach(photo => {
        if (!modelIds.has(photo.model_id)) {
          foundOrphans.push({
            id: photo.id,
            url: photo.photo_url,
            type: 'photo',
            table: 'model_photos',
            reason: `Model ${photo.model_id} not found`,
          });
        }
      });

      // Scan model videos
      const { data: modelVideos } = await supabase.from('model_videos').select('id, video_url, model_id');
      modelVideos?.forEach(video => {
        if (!modelIds.has(video.model_id)) {
          foundOrphans.push({
            id: video.id,
            url: video.video_url,
            type: 'video',
            table: 'model_videos',
            reason: `Model ${video.model_id} not found`,
          });
        }
      });

      // Scan package images
      const { data: packageImages } = await supabase.from('package_images').select('id, image_url, package_id');
      const { data: packages } = await supabase.from('packages').select('id');
      const packageIds = new Set(packages?.map(p => p.id) || []);

      packageImages?.forEach(img => {
        if (!packageIds.has(img.package_id)) {
          foundOrphans.push({
            id: img.id,
            url: img.image_url,
            type: 'photo',
            table: 'package_images',
            reason: `Package ${img.package_id} not found`,
          });
        }
      });

      setOrphans(foundOrphans);
      toast({
        title: 'Scan Complete',
        description: `Found ${foundOrphans.length} orphaned media items`,
      });
    } catch (error: any) {
      toast({
        title: 'Scan Failed',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setScanning(false);
    }
  };

  const cleanupOrphans = async () => {
    if (!confirm(`Delete ${orphans.length} orphaned media items? This cannot be undone.`)) return;

    setCleaning(true);
    let deleted = 0;

    try {
      for (const orphan of orphans) {
        // Extract filename
        const fileName = orphan.url.split('/').pop() || '';
        
        // Determine bucket
        const bucket = orphan.table.startsWith('model_') ? 'models' : 'packages';

        // Delete from storage
        await supabase.storage.from(bucket).remove([fileName]);

        // Delete from database
        await supabase.from(orphan.table as any).delete().eq('id', orphan.id);

        // Log deletion
        const { data: { user } } = await supabase.auth.getUser();
        await supabase.from('media_audit_logs').insert({
          media_type: orphan.type,
          media_id: orphan.id,
          action: 'DELETE',
          actor_id: user?.id || null,
          payload: {
            url: orphan.url,
            reason: 'orphan_cleanup',
            file_path: fileName,
            timestamp: new Date().toISOString(),
          },
        });

        deleted++;
      }

      toast({
        title: 'Cleanup Complete',
        description: `Deleted ${deleted} orphaned media items`,
      });

      setOrphans([]);
    } catch (error: any) {
      toast({
        title: 'Cleanup Failed',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setCleaning(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Trash2 className="w-5 h-5" />
          Orphaned Media Cleanup
        </CardTitle>
        <CardDescription>
          Scan and remove media files that no longer have associated entities
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex gap-2">
          <Button onClick={scanForOrphans} disabled={scanning}>
            {scanning ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Scanning...
              </>
            ) : (
              'Scan for Orphans'
            )}
          </Button>

          {orphans.length > 0 && (
            <Button variant="destructive" onClick={cleanupOrphans} disabled={cleaning}>
              {cleaning ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Cleaning...
                </>
              ) : (
                <>
                  <Trash2 className="w-4 h-4 mr-2" />
                  Delete {orphans.length} Orphans
                </>
              )}
            </Button>
          )}
        </div>

        {orphans.length > 0 && (
          <ScrollArea className="h-[400px] border rounded-lg p-4">
            <div className="space-y-2">
              {orphans.map((orphan, idx) => (
                <div key={idx} className="p-3 bg-destructive/10 border border-destructive/20 rounded-lg">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <Badge variant="outline">{orphan.type}</Badge>
                        <Badge variant="outline">{orphan.table}</Badge>
                      </div>
                      <p className="text-sm font-mono truncate text-muted-foreground">{orphan.url}</p>
                      <p className="text-xs text-destructive mt-1">
                        <AlertTriangle className="w-3 h-3 inline mr-1" />
                        {orphan.reason}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
        )}

        {orphans.length === 0 && !scanning && (
          <div className="text-center py-8 text-muted-foreground">
            <Trash2 className="w-12 h-12 mx-auto mb-2 opacity-50" />
            <p>No orphaned media found.Click "Scan for Orphans" to check.</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

