import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { Download, Play, Loader2, AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { MediaCleanup } from './MediaCleanup';

interface AuditReport {
  timestamp: string;
  total_entities: number;
  media_orphans: number;
  broken_links: number;
  metadata_issues: number;
  injected_components_removed: string[];
  entities_scanned: {
    models: number;
    packages: number;
    listings: number;
    destinations: number;
  };
  orphaned_files: Array<{
    bucket: string;
    path: string;
    size: number;
  }>;
  broken_media: Array<{
    entity_type: string;
    entity_id: string;
    media_url: string;
  }>;
}

export const AuditSystem = () => {
  const [scanning, setScanning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [report, setReport] = useState<AuditReport | null>(null);

  const runFullAudit = async () => {
    setScanning(true);
    setProgress(0);

    try {
      const auditReport: AuditReport = {
        timestamp: new Date().toISOString(),
        total_entities: 0,
        media_orphans: 0,
        broken_links: 0,
        metadata_issues: 0,
        injected_components_removed: [],
        entities_scanned: {
          models: 0,
          packages: 0,
          listings: 0,
          destinations: 0,
        },
        orphaned_files: [],
        broken_media: [],
      };

      // Scan Models
      setProgress(10);
      const { data: models } = await supabase.from('models').select('*');
      auditReport.entities_scanned.models = models?.length || 0;
      auditReport.total_entities += models?.length || 0;

      // Scan model photos
      setProgress(20);
      const { data: modelPhotos } = await supabase.from('model_photos').select('*');
      
      // Check for orphaned model photos
      const modelIds = new Set(models?.map(m => m.id) || []);
      const orphanedPhotos = modelPhotos?.filter(p => !modelIds.has(p.model_id)) || [];
      auditReport.media_orphans += orphanedPhotos.length;

      // Scan model videos
      setProgress(30);
      const { data: modelVideos } = await supabase.from('model_videos').select('*');
      const orphanedVideos = modelVideos?.filter(v => !modelIds.has(v.model_id)) || [];
      auditReport.media_orphans += orphanedVideos.length;

      // Scan Packages
      setProgress(40);
      const { data: packages } = await supabase.from('packages').select('*');
      auditReport.entities_scanned.packages = packages?.length || 0;
      auditReport.total_entities += packages?.length || 0;

      // Check for broken metadata
      const packagesWithoutMeta = packages?.filter(p => !p.meta_title || !p.meta_description) || [];
      auditReport.metadata_issues += packagesWithoutMeta.length;

      // Scan package images
      setProgress(50);
      const { data: packageImages } = await supabase.from('package_images').select('*');
      const packageIds = new Set(packages?.map(p => p.id) || []);
      const orphanedPackageImages = packageImages?.filter(i => !packageIds.has(i.package_id)) || [];
      auditReport.media_orphans += orphanedPackageImages.length;

      // Scan Listings
      setProgress(60);
      const { data: listings } = await supabase.from('listings').select('*');
      auditReport.entities_scanned.listings = listings?.length || 0;
      auditReport.total_entities += listings?.length || 0;

      const listingsWithoutMeta = listings?.filter(l => !l.meta_title || !l.meta_description) || [];
      auditReport.metadata_issues += listingsWithoutMeta.length;

      // Scan Destinations
      setProgress(70);
      const { data: destinations } = await supabase.from('destinations').select('*');
      auditReport.entities_scanned.destinations = destinations?.length || 0;
      auditReport.total_entities += destinations?.length || 0;

      const destinationsWithoutMeta = destinations?.filter(d => !d.meta_title || !d.meta_description) || [];
      auditReport.metadata_issues += destinationsWithoutMeta.length;

      // Check for broken image URLs
      setProgress(80);
      const allEntities = [
        ...(models?.map(m => ({ type: 'model', id: m.id, url: m.profile_image_url })) || []),
        ...(packages?.map(p => ({ type: 'package', id: p.id, url: p.image_url })) || []),
        ...(listings?.map(l => ({ type: 'listing', id: l.id, url: l.image_url })) || []),
        ...(destinations?.map(d => ({ type: 'destination', id: d.id, url: d.image_url })) || []),
      ];

      for (const entity of allEntities) {
        if (entity.url && !entity.url.startsWith('http')) {
          auditReport.broken_links++;
          auditReport.broken_media.push({
            entity_type: entity.type,
            entity_id: entity.id,
            media_url: entity.url,
          });
        }
      }

      // Scan storage buckets for orphaned files
      setProgress(90);
      const buckets = ['models', 'packages', 'listings', 'destinations'];
      
      for (const bucket of buckets) {
        const { data: files } = await supabase.storage.from(bucket).list();
        
        if (files) {
          // Check each file against database records
          for (const file of files) {
            const fileUrl = supabase.storage.from(bucket).getPublicUrl(file.name).data.publicUrl;
            
            // Check if file is referenced in any database record
            const isReferenced = allEntities.some(e => e.url === fileUrl);
            
            if (!isReferenced) {
              auditReport.orphaned_files.push({
                bucket,
                path: file.name,
                size: file.metadata?.size || 0,
              });
            }
          }
        }
      }

      setProgress(100);
      setReport(auditReport);

      toast({
        title: 'Audit Complete',
        description: `Scanned ${auditReport.total_entities} entities.Found ${auditReport.media_orphans} orphaned media files.`,
      });
    } catch (error: any) {
      toast({
        title: 'Audit Failed',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setScanning(false);
    }
  };

  const downloadReport = () => {
    if (!report) return;

    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `audit-report-${new Date().toISOString()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const downloadHTMLReport = () => {
    if (!report) return;

    const html = `
<!DOCTYPE html>
<html>
<head>
  <title>Site Audit Report - ${new Date(report.timestamp).toLocaleString()}</title>
  <style>
    body { font-family: Arial, sans-serif; margin: 40px; background: #f5f5f5; }
    .container { max-width: 1200px; margin: 0 auto; background: white; padding: 30px; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.1); }
    h1 { color: #333; border-bottom: 3px solid #007bff; padding-bottom: 10px; }
    h2 { color: #555; margin-top: 30px; }
    .summary { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 20px; margin: 20px 0; }
    .stat { background: #f8f9fa; padding: 20px; border-radius: 8px; text-align: center; }
    .stat-value { font-size: 32px; font-weight: bold; color: #007bff; }
    .stat-label { color: #666; margin-top: 8px; }
    .warning { background: #fff3cd; border-left: 4px solid #ffc107; padding: 12px; margin: 10px 0; }
    .success { background: #d4edda; border-left: 4px solid #28a745; padding: 12px; margin: 10px 0; }
    .error { background: #f8d7da; border-left: 4px solid #dc3545; padding: 12px; margin: 10px 0; }
    table { width: 100%; border-collapse: collapse; margin: 20px 0; }
    th, td { padding: 12px; text-align: left; border-bottom: 1px solid #ddd; }
    th { background: #007bff; color: white; }
    tr:hover { background: #f8f9fa; }
  </style>
</head>
<body>
  <div class="container">
    <h1>ðŸ” Full Site Audit Report</h1>
    <p><strong>Generated:</strong> ${new Date(report.timestamp).toLocaleString()}</p>
    
    <div class="summary">
      <div class="stat">
        <div class="stat-value">${report.total_entities}</div>
        <div class="stat-label">Total Entities</div>
      </div>
      <div class="stat">
        <div class="stat-value">${report.media_orphans}</div>
        <div class="stat-label">Orphaned Media</div>
      </div>
      <div class="stat">
        <div class="stat-value">${report.broken_links}</div>
        <div class="stat-label">Broken Links</div>
      </div>
      <div class="stat">
        <div class="stat-value">${report.metadata_issues}</div>
        <div class="stat-label">Metadata Issues</div>
      </div>
    </div>

    <h2>ðŸ“Š Entities Scanned</h2>
    <table>
      <tr><th>Entity Type</th><th>Count</th></tr>
      <tr><td>Models</td><td>${report.entities_scanned.models}</td></tr>
      <tr><td>Packages</td><td>${report.entities_scanned.packages}</td></tr>
      <tr><td>Listings</td><td>${report.entities_scanned.listings}</td></tr>
      <tr><td>Destinations</td><td>${report.entities_scanned.destinations}</td></tr>
    </table>

    ${report.orphaned_files.length > 0 ? `
    <h2>ðŸ—‘ï¸ Orphaned Files</h2>
    <div class="warning">Found ${report.orphaned_files.length} orphaned files in storage</div>
    <table>
      <tr><th>Bucket</th><th>Path</th><th>Size (bytes)</th></tr>
      ${report.orphaned_files.map(f => `<tr><td>${f.bucket}</td><td>${f.path}</td><td>${f.size}</td></tr>`).join('')}
    </table>
    ` : '<div class="success">âœ… No orphaned files found</div>'}

    ${report.broken_media.length > 0 ? `
    <h2>ðŸ”— Broken Media Links</h2>
    <div class="error">Found ${report.broken_media.length} broken media URLs</div>
    <table>
      <tr><th>Entity Type</th><th>Entity ID</th><th>Media URL</th></tr>
      ${report.broken_media.map(m => `<tr><td>${m.entity_type}</td><td>${m.entity_id}</td><td>${m.media_url}</td></tr>`).join('')}
    </table>
    ` : '<div class="success">âœ… No broken media links found</div>'}

    <h2>ðŸ“ Summary</h2>
    ${report.media_orphans === 0 && report.broken_links === 0 && report.metadata_issues === 0 
      ? '<div class="success">âœ… Site is clean! No issues detected.</div>'
      : '<div class="warning">âš ï¸ Issues detected.Please review and clean up orphaned media and broken links.</div>'}
  </div>
</body>
</html>`;

    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `audit-report-${new Date().toISOString()}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <MediaCleanup />
      
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5" />
            Full Site Audit System
          </CardTitle>
          <CardDescription>
            Comprehensive scan for orphaned media, broken links, and metadata issues
          </CardDescription>
        </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex gap-2">
          <Button onClick={runFullAudit} disabled={scanning}>
            {scanning ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Scanning...
              </>
            ) : (
              <>
                <Play className="w-4 h-4 mr-2" />
                Run Full Audit
              </>
            )}
          </Button>
          
          {report && (
            <>
              <Button variant="outline" onClick={downloadReport}>
                <Download className="w-4 h-4 mr-2" />
                Download JSON
              </Button>
              <Button variant="outline" onClick={downloadHTMLReport}>
                <Download className="w-4 h-4 mr-2" />
                Download HTML Report
              </Button>
            </>
          )}
        </div>

        {scanning && (
          <div className="space-y-2">
            <Progress value={progress} />
            <p className="text-sm text-muted-foreground">Progress: {progress}%</p>
          </div>
        )}

        {report && (
          <ScrollArea className="h-[400px] border rounded-lg p-4">
            <div className="space-y-4">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-primary/10 p-4 rounded-lg">
                  <div className="text-2xl font-bold text-primary">{report.total_entities}</div>
                  <div className="text-sm text-muted-foreground">Total Entities</div>
                </div>
                <div className="bg-destructive/10 p-4 rounded-lg">
                  <div className="text-2xl font-bold text-destructive">{report.media_orphans}</div>
                  <div className="text-sm text-muted-foreground">Orphaned Media</div>
                </div>
                <div className="bg-warning/10 p-4 rounded-lg">
                  <div className="text-2xl font-bold text-warning">{report.broken_links}</div>
                  <div className="text-sm text-muted-foreground">Broken Links</div>
                </div>
                <div className="bg-warning/10 p-4 rounded-lg">
                  <div className="text-2xl font-bold text-warning">{report.metadata_issues}</div>
                  <div className="text-sm text-muted-foreground">Metadata Issues</div>
                </div>
              </div>

              <div>
                <h3 className="font-semibold mb-2">Entities Scanned</h3>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span>Models:</span>
                    <Badge>{report.entities_scanned.models}</Badge>
                  </div>
                  <div className="flex justify-between">
                    <span>Packages:</span>
                    <Badge>{report.entities_scanned.packages}</Badge>
                  </div>
                  <div className="flex justify-between">
                    <span>Listings:</span>
                    <Badge>{report.entities_scanned.listings}</Badge>
                  </div>
                  <div className="flex justify-between">
                    <span>Destinations:</span>
                    <Badge>{report.entities_scanned.destinations}</Badge>
                  </div>
                </div>
              </div>

              {report.orphaned_files.length > 0 && (
                <div>
                  <h3 className="font-semibold mb-2 flex items-center gap-2">
                    <XCircle className="w-4 h-4 text-destructive" />
                    Orphaned Files ({report.orphaned_files.length})
                  </h3>
                  <div className="space-y-1 text-sm">
                    {report.orphaned_files.slice(0, 10).map((file, idx) => (
                      <div key={idx} className="flex justify-between p-2 bg-muted rounded">
                        <span className="font-mono text-xs">{file.bucket}/{file.path}</span>
                        <span className="text-muted-foreground">{(file.size / 1024).toFixed(2)} KB</span>
                      </div>
                    ))}
                    {report.orphaned_files.length > 10 && (
                      <p className="text-muted-foreground">...and {report.orphaned_files.length - 10} more</p>
                    )}
                  </div>
                </div>
              )}

              {report.broken_media.length > 0 && (
                <div>
                  <h3 className="font-semibold mb-2 flex items-center gap-2">
                    <XCircle className="w-4 h-4 text-destructive" />
                    Broken Media ({report.broken_media.length})
                  </h3>
                  <div className="space-y-1 text-sm">
                    {report.broken_media.slice(0, 5).map((media, idx) => (
                      <div key={idx} className="p-2 bg-muted rounded">
                        <div className="font-semibold">{media.entity_type}</div>
                        <div className="font-mono text-xs text-muted-foreground">{media.entity_id}</div>
                        <div className="text-xs truncate">{media.media_url}</div>
                      </div>
                    ))}
                    {report.broken_media.length > 5 && (
                      <p className="text-muted-foreground">...and {report.broken_media.length - 5} more</p>
                    )}
                  </div>
                </div>
              )}

              {report.media_orphans === 0 && report.broken_links === 0 && report.metadata_issues === 0 && (
                <div className="flex items-center gap-2 p-4 bg-green-50 dark:bg-green-950 rounded-lg text-green-700 dark:text-green-300">
                  <CheckCircle2 className="w-5 h-5" />
                  <span className="font-semibold">Site is clean! No issues detected.</span>
                </div>
              )}
            </div>
          </ScrollArea>
        )}
      </CardContent>
    </Card>
    </div>
  );
};

