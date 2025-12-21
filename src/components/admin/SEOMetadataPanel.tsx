import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { Badge } from '@/components/ui/badge';
import { Eye, Save, RotateCcw, ExternalLink } from 'lucide-react';

interface RouteMetadata {
  id: string;
  route_path: string;
  page_title: string | null;
  meta_description: string | null;
  keywords: string[] | null;
  canonical_url: string | null;
  robots_directive: string | null;
  og_title: string | null;
  og_description: string | null;
  og_image: string | null;
  og_type: string | null;
  og_url: string | null;
  schema_json: any | null;
  schema_enabled: boolean | null;
  locale: string | null;
}

export const SEOMetadataPanel = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedRoute, setSelectedRoute] = useState<string>('/');
  const [editedMetadata, setEditedMetadata] = useState<Partial<RouteMetadata>>({});
  const [showPreview, setShowPreview] = useState(false);

  // Fetch all routes
  const { data: routes } = useQuery({
    queryKey: ['route-metadata'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('route_metadata')
        .select('*')
        .order('route_path');
      
      if (error) throw error;
      return data as RouteMetadata[];
    }
  });

  // Fetch schema templates
  const { data: schemaTemplates } = useQuery({
    queryKey: ['schema-templates'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('schema_templates')
        .select('*')
        .eq('is_active', true);
      
      if (error) throw error;
      return data;
    }
  });

  // Current route data
  const currentRoute = routes?.find(r => r.route_path === selectedRoute);

  // Update metadata mutation
  const updateMetadata = useMutation({
    mutationFn: async (metadata: Partial<RouteMetadata>) => {
      if (!currentRoute) return;

      const { error } = await supabase
        .from('route_metadata')
        .update(metadata)
        .eq('id', currentRoute.id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['route-metadata'] });
      toast({
        title: 'Success',
        description: 'Metadata updated successfully'
      });
      setEditedMetadata({});
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive'
      });
    }
  });

  const handleSave = () => {
    updateMetadata.mutate(editedMetadata);
  };

  const handleReset = () => {
    setEditedMetadata({});
  };

  const getValue = (key: keyof RouteMetadata) => {
    return editedMetadata[key] !== undefined ? editedMetadata[key] : currentRoute?.[key];
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>SEO & Metadata Management</CardTitle>
          <CardDescription>
            Manage page-level metadata, OpenGraph, and Schema.org for all routes
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-4">
            <div className="flex-1">
              <Label>Select Route</Label>
              <Select value={selectedRoute} onValueChange={setSelectedRoute}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {routes?.map(route => (
                    <SelectItem key={route.id} value={route.route_path}>
                      {route.route_path}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowPreview(!showPreview)}
              className="mt-6"
            >
              <Eye className="h-4 w-4 mr-2" />
              {showPreview ? 'Hide' : 'Show'} Preview
            </Button>
          </div>

          {currentRoute && (
            <Tabs defaultValue="basic" className="w-full">
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="basic">Basic SEO</TabsTrigger>
                <TabsTrigger value="opengraph">OpenGraph</TabsTrigger>
                <TabsTrigger value="schema">Schema.org</TabsTrigger>
                <TabsTrigger value="advanced">Advanced</TabsTrigger>
              </TabsList>

              <TabsContent value="basic" className="space-y-4 mt-4">
                <div>
                  <Label htmlFor="page_title">Page Title</Label>
                  <Input
                    id="page_title"
                    value={getValue('page_title') || ''}
                    onChange={(e) => setEditedMetadata({ ...editedMetadata, page_title: e.target.value })}
                    placeholder="Enter page title (max 60 characters)"
                    maxLength={60}
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    {(getValue('page_title') || '').length}/60 characters
                  </p>
                </div>

                <div>
                  <Label htmlFor="meta_description">Meta Description</Label>
                  <Textarea
                    id="meta_description"
                    value={getValue('meta_description') || ''}
                    onChange={(e) => setEditedMetadata({ ...editedMetadata, meta_description: e.target.value })}
                    placeholder="Enter meta description (max 160 characters)"
                    maxLength={160}
                    rows={3}
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    {(getValue('meta_description') || '').length}/160 characters
                  </p>
                </div>

                <div>
                  <Label htmlFor="keywords">Keywords (comma-separated)</Label>
                  <Input
                    id="keywords"
                    value={getValue('keywords')?.join(', ') || ''}
                    onChange={(e) => setEditedMetadata({ 
                      ...editedMetadata, 
                      keywords: e.target.value.split(',').map(k => k.trim()).filter(Boolean)
                    })}
                    placeholder="keyword1, keyword2, keyword3"
                  />
                </div>

                <div>
                  <Label htmlFor="robots">Robots Directive</Label>
                  <Select
                    value={getValue('robots_directive') || 'index,follow'}
                    onValueChange={(value) => setEditedMetadata({ ...editedMetadata, robots_directive: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="index,follow">Index, Follow</SelectItem>
                      <SelectItem value="noindex,follow">No Index, Follow</SelectItem>
                      <SelectItem value="index,nofollow">Index, No Follow</SelectItem>
                      <SelectItem value="noindex,nofollow">No Index, No Follow</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="canonical_url">Canonical URL</Label>
                  <Input
                    id="canonical_url"
                    type="url"
                    value={getValue('canonical_url') || ''}
                    onChange={(e) => setEditedMetadata({ ...editedMetadata, canonical_url: e.target.value })}
                    placeholder="https://example.com/page"
                  />
                </div>
              </TabsContent>

              <TabsContent value="opengraph" className="space-y-4 mt-4">
                <div>
                  <Label htmlFor="og_title">OG Title</Label>
                  <Input
                    id="og_title"
                    value={getValue('og_title') || ''}
                    onChange={(e) => setEditedMetadata({ ...editedMetadata, og_title: e.target.value })}
                    placeholder="OpenGraph title"
                  />
                </div>

                <div>
                  <Label htmlFor="og_description">OG Description</Label>
                  <Textarea
                    id="og_description"
                    value={getValue('og_description') || ''}
                    onChange={(e) => setEditedMetadata({ ...editedMetadata, og_description: e.target.value })}
                    placeholder="OpenGraph description"
                    rows={3}
                  />
                </div>

                <div>
                  <Label htmlFor="og_image">OG Image URL</Label>
                  <Input
                    id="og_image"
                    type="url"
                    value={getValue('og_image') || ''}
                    onChange={(e) => setEditedMetadata({ ...editedMetadata, og_image: e.target.value })}
                    placeholder="https://example.com/image.jpg"
                  />
                </div>

                <div>
                  <Label htmlFor="og_type">OG Type</Label>
                  <Select
                    value={getValue('og_type') || 'website'}
                    onValueChange={(value) => setEditedMetadata({ ...editedMetadata, og_type: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="website">Website</SelectItem>
                      <SelectItem value="profile">Profile</SelectItem>
                      <SelectItem value="video">Video</SelectItem>
                      <SelectItem value="article">Article</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="og_url">OG URL</Label>
                  <Input
                    id="og_url"
                    type="url"
                    value={getValue('og_url') || ''}
                    onChange={(e) => setEditedMetadata({ ...editedMetadata, og_url: e.target.value })}
                    placeholder="https://example.com/page"
                  />
                </div>

                {showPreview && getValue('og_image') && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-sm">Social Media Preview</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="border rounded-lg overflow-hidden">
                        <img 
                          src={getValue('og_image') || ''} 
                          alt="OG Preview" 
                          className="w-full h-48 object-cover"
                        />
                        <div className="p-3 bg-muted">
                          <h3 className="font-semibold text-sm">{getValue('og_title') || 'Title'}</h3>
                          <p className="text-xs text-muted-foreground mt-1">
                            {getValue('og_description') || 'Description'}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </TabsContent>

              <TabsContent value="schema" className="space-y-4 mt-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={getValue('schema_enabled') || false}
                      onCheckedChange={(checked) => setEditedMetadata({ ...editedMetadata, schema_enabled: checked })}
                    />
                    <Label>Enable Schema.org</Label>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => window.open('https://schema.org', '_blank')}
                  >
                    <ExternalLink className="h-4 w-4 mr-2" />
                    Schema.org Docs
                  </Button>
                </div>

                {schemaTemplates && schemaTemplates.length > 0 && (
                  <div>
                    <Label>Load Template</Label>
                    <div className="flex gap-2 mt-2 flex-wrap">
                      {schemaTemplates.map((template: any) => (
                        <Badge
                          key={template.id}
                          variant="outline"
                          className="cursor-pointer hover:bg-accent"
                          onClick={() => setEditedMetadata({ 
                            ...editedMetadata, 
                            schema_json: template.template_json 
                          })}
                        >
                          {template.template_name}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                <div>
                  <Label htmlFor="schema_json">JSON-LD Schema</Label>
                  <Textarea
                    id="schema_json"
                    value={JSON.stringify(getValue('schema_json') || {}, null, 2)}
                    onChange={(e) => {
                      try {
                        const parsed = JSON.parse(e.target.value);
                        setEditedMetadata({ ...editedMetadata, schema_json: parsed });
                      } catch (err) {
                        // Invalid JSON, keep as is
                      }
                    }}
                    className="font-mono text-xs"
                    rows={12}
                    placeholder='{\n  "@context": "https://schema.org",\n  "@type": "WebPage"\n}'
                  />
                </div>
              </TabsContent>

              <TabsContent value="advanced" className="space-y-4 mt-4">
                <div>
                  <Label htmlFor="locale">Locale</Label>
                  <Select
                    value={getValue('locale') || 'en'}
                    onValueChange={(value) => setEditedMetadata({ ...editedMetadata, locale: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="en">English</SelectItem>
                      <SelectItem value="es">Spanish</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm">Version History</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-xs text-muted-foreground">
                      Changes to metadata are automatically versioned.You can view and restore previous versions.</p>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          )}

          <div className="flex justify-end gap-2 pt-4 border-t">
            <Button
              variant="outline"
              onClick={handleReset}
              disabled={Object.keys(editedMetadata).length === 0}
            >
              <RotateCcw className="h-4 w-4 mr-2" />
              Reset
            </Button>
            <Button
              onClick={handleSave}
              disabled={Object.keys(editedMetadata).length === 0 || updateMetadata.isPending}
            >
              <Save className="h-4 w-4 mr-2" />
              Save Changes
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

