import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { Globe, Code, Image as ImageIcon } from 'lucide-react';

interface SEOEditorProps {
  entityType: 'package' | 'model' | 'listing' | 'page' | 'destination';
  entityId: string;
  language: 'en' | 'es';
  onSave?: () => void;
}

interface SEOData {
  meta_title?: string;
  meta_description?: string;
  meta_keywords?: string[];
  og_title?: string;
  og_description?: string;
  og_image?: string;
  og_type?: string;
  canonical_url?: string;
  schema_enabled?: boolean;
  schema_json?: any;
}

export const SEOEditor = ({ entityType, entityId, language, onSave }: SEOEditorProps) => {
  const isSpanish = language === 'es';
  const [seoData, setSeoData] = useState<SEOData>({});
  const [schemaTemplates, setSchemaTemplates] = useState<any[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState<string>('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadSEOData();
    loadSchemaTemplates();
  }, [entityType, entityId]);

  const loadSEOData = async () => {
    try {
      setLoading(true);
      
      let tableName: 'pages' | 'packages' | 'models' | 'listings' | 'destinations';
      if (entityType === 'page') {
        tableName = 'pages';
      } else if (entityType === 'package') {
        tableName = 'packages';
      } else if (entityType === 'model') {
        tableName = 'models';
      } else if (entityType === 'listing') {
        tableName = 'listings';
      } else {
        tableName = 'destinations';
      }
      
      const { data, error } = await supabase
        .from(tableName)
        .select('meta_title, meta_description, meta_keywords, og_title, og_description, og_image, og_type, canonical_url, schema_enabled, schema_json')
        .eq('id', entityId)
        .single();

      if (error) throw error;
      if (data) {
        setSeoData(data as SEOData);
      }
    } catch (error: any) {
      toast({
        title: isSpanish ? 'Error' : 'Error',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const loadSchemaTemplates = async () => {
    try {
      const { data, error } = await supabase
        .from('schema_templates')
        .select('*')
        .eq('is_active', true)
        .order('template_name');

      if (error) throw error;
      setSchemaTemplates(data || []);
    } catch (error: any) {
      console.error('Failed to load schema templates:', error);
    }
  };

  const handleSave = async () => {
    try {
      setLoading(true);
      
      let tableName: 'pages' | 'packages' | 'models' | 'listings' | 'destinations';
      if (entityType === 'page') {
        tableName = 'pages';
      } else if (entityType === 'package') {
        tableName = 'packages';
      } else if (entityType === 'model') {
        tableName = 'models';
      } else if (entityType === 'listing') {
        tableName = 'listings';
      } else {
        tableName = 'destinations';
      }

      const { error } = await supabase
        .from(tableName)
        .update(seoData)
        .eq('id', entityId);

      if (error) throw error;

      toast({
        title: isSpanish ? 'Guardado' : 'Saved',
        description: isSpanish ? 'SEO actualizado exitosamente' : 'SEO updated successfully',
      });

      onSave?.();
    } catch (error: any) {
      toast({
        title: isSpanish ? 'Error' : 'Error',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const applyTemplate = (templateId: string) => {
    const template = schemaTemplates.find(t => t.id === templateId);
    if (!template) return;

    setSeoData(prev => ({
      ...prev,
      schema_json: template.template_json,
      schema_enabled: true,
    }));

    toast({
      title: isSpanish ? 'Plantilla aplicada' : 'Template applied',
      description: isSpanish ? 'Edita los campos según sea necesario' : 'Edit the fields as needed',
    });
  };

  const updateKeyword = (index: number, value: string) => {
    const newKeywords = [...(seoData.meta_keywords || [])];
    newKeywords[index] = value;
    setSeoData({ ...seoData, meta_keywords: newKeywords.filter(k => k.trim()) });
  };

  const addKeyword = () => {
    setSeoData({ ...seoData, meta_keywords: [...(seoData.meta_keywords || []), ''] });
  };

  const removeKeyword = (index: number) => {
    const newKeywords = [...(seoData.meta_keywords || [])];
    newKeywords.splice(index, 1);
    setSeoData({ ...seoData, meta_keywords: newKeywords });
  };

  return (
    <div className="space-y-6">
      <Tabs defaultValue="meta">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="meta">
            <Globe className="w-4 h-4 mr-2" />
            {isSpanish ? 'Meta Tags' : 'Meta Tags'}
          </TabsTrigger>
          <TabsTrigger value="opengraph">
            <ImageIcon className="w-4 h-4 mr-2" />
            OpenGraph
          </TabsTrigger>
          <TabsTrigger value="schema">
            <Code className="w-4 h-4 mr-2" />
            Schema
          </TabsTrigger>
        </TabsList>

        <TabsContent value="meta" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>{isSpanish ? 'Metadatos HTML' : 'HTML Meta Tags'}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>{isSpanish ? 'Título (Meta Title)' : 'Meta Title'}</Label>
                <Input
                  placeholder={isSpanish ? 'Título para motores de búsqueda (55-60 caracteres)' : 'Title for search engines (55-60 chars)'}
                  value={seoData.meta_title || ''}
                  onChange={(e) => setSeoData({ ...seoData, meta_title: e.target.value })}
                  maxLength={60}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  {seoData.meta_title?.length || 0}/60
                </p>
              </div>

              <div>
                <Label>{isSpanish ? 'Meta Descripción' : 'Meta Description'}</Label>
                <Textarea
                  placeholder={isSpanish ? 'Descripción para resultados de búsqueda (150-160 caracteres)' : 'Description for search results (150-160 chars)'}
                  value={seoData.meta_description || ''}
                  onChange={(e) => setSeoData({ ...seoData, meta_description: e.target.value })}
                  maxLength={160}
                  rows={3}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  {seoData.meta_description?.length || 0}/160
                </p>
              </div>

              <div>
                <Label>{isSpanish ? 'Palabras Clave' : 'Keywords'}</Label>
                {(seoData.meta_keywords || []).map((keyword, i) => (
                  <div key={i} className="flex gap-2 mt-2">
                    <Input
                      value={keyword}
                      onChange={(e) => updateKeyword(i, e.target.value)}
                      placeholder={isSpanish ? 'Palabra clave' : 'Keyword'}
                    />
                    <Button variant="outline" size="sm" onClick={() => removeKeyword(i)}>
                      {isSpanish ? 'Eliminar' : 'Remove'}
                    </Button>
                  </div>
                ))}
                <Button variant="outline" size="sm" onClick={addKeyword} className="mt-2">
                  {isSpanish ? '+ Añadir palabra clave' : '+ Add keyword'}
                </Button>
              </div>

              <div>
                <Label>{isSpanish ? 'URL Canónica' : 'Canonical URL'}</Label>
                <Input
                  placeholder="https://example.com/page"
                  value={seoData.canonical_url || ''}
                  onChange={(e) => setSeoData({ ...seoData, canonical_url: e.target.value })}
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="opengraph" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>OpenGraph Tags</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>OG:Title</Label>
                <Input
                  placeholder={isSpanish ? 'Título para redes sociales' : 'Title for social media'}
                  value={seoData.og_title || ''}
                  onChange={(e) => setSeoData({ ...seoData, og_title: e.target.value })}
                />
              </div>

              <div>
                <Label>OG:Description</Label>
                <Textarea
                  placeholder={isSpanish ? 'Descripción para compartir en redes' : 'Description for social sharing'}
                  value={seoData.og_description || ''}
                  onChange={(e) => setSeoData({ ...seoData, og_description: e.target.value })}
                  rows={3}
                />
              </div>

              <div>
                <Label>OG:Image URL</Label>
                <Input
                  placeholder="https://example.com/image.jpg"
                  value={seoData.og_image || ''}
                  onChange={(e) => setSeoData({ ...seoData, og_image: e.target.value })}
                />
                {seoData.og_image && (
                  <div className="mt-2 border rounded-lg p-2">
                    <img src={seoData.og_image} alt="OG Preview" className="max-h-40 rounded" />
                  </div>
                )}
              </div>

              <div>
                <Label>OG:Type</Label>
                <Select
                  value={seoData.og_type || 'website'}
                  onValueChange={(value) => setSeoData({ ...seoData, og_type: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="website">Website</SelectItem>
                    <SelectItem value="article">Article</SelectItem>
                    <SelectItem value="product">Product</SelectItem>
                    <SelectItem value="profile">Profile</SelectItem>
                    <SelectItem value="place">Place</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="schema" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Schema.org JSON-LD</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-2">
                <Switch
                  checked={seoData.schema_enabled || false}
                  onCheckedChange={(checked) => setSeoData({ ...seoData, schema_enabled: checked })}
                />
                <Label>{isSpanish ? 'Habilitar Schema' : 'Enable Schema'}</Label>
              </div>

              {seoData.schema_enabled && (
                <>
                  <div>
                    <Label>{isSpanish ? 'Plantilla' : 'Template'}</Label>
                    <Select value={selectedTemplate} onValueChange={(val) => { setSelectedTemplate(val); applyTemplate(val); }}>
                      <SelectTrigger>
                        <SelectValue placeholder={isSpanish ? 'Seleccionar plantilla' : 'Select template'} />
                      </SelectTrigger>
                      <SelectContent>
                        {schemaTemplates.map((t) => (
                          <SelectItem key={t.id} value={t.id}>
                            {t.template_name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label>Schema JSON</Label>
                    <Textarea
                      value={JSON.stringify(seoData.schema_json, null, 2)}
                      onChange={(e) => {
                        try {
                          setSeoData({ ...seoData, schema_json: JSON.parse(e.target.value) });
                        } catch {}
                      }}
                      rows={12}
                      className="font-mono text-xs"
                    />
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <div className="flex justify-end gap-2">
        <Button onClick={handleSave} disabled={loading}>
          {loading ? (isSpanish ? 'Guardando...' : 'Saving...') : (isSpanish ? 'Guardar SEO' : 'Save SEO')}
        </Button>
      </div>
    </div>
  );
};
