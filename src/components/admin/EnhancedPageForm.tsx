import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Language } from '@/lib/i18n';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

interface EnhancedPageFormProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  language: Language;
  pageData?: any;
}

export const EnhancedPageForm = ({ open, onClose, onSuccess, language, pageData }: EnhancedPageFormProps) => {
  const isSpanish = language === 'es';
  const isEdit = !!pageData;

  const [allPages, setAllPages] = useState<any[]>([]);
  const [allTags, setAllTags] = useState<any[]>([]);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [formData, setFormData] = useState({
    title: '',
    slug: '',
    content: '',
    parent_page_id: '',
    meta_description: '',
    meta_keywords: '',
    og_image: '',
    layout_type: 'single',
    image_url: '',
  });
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      loadData();
      if (pageData) {
        setFormData({
          title: pageData.title || '',
          slug: pageData.slug || '',
          content: pageData.content || '',
          parent_page_id: pageData.parent_page_id || '',
          meta_description: pageData.meta_description || '',
          meta_keywords: pageData.meta_keywords || '',
          og_image: pageData.og_image || '',
          layout_type: pageData.layout_type || 'single',
          image_url: pageData.image_url || '',
        });
        loadPageTags();
      }
    }
  }, [open, pageData]);

  const loadData = async () => {
    try {
      const [pagesRes, tagsRes] = await Promise.all([
        supabase.from('pages').select('id, title').order('title'),
        supabase.from('tags').select('*').order('name'),
      ]);

      if (pagesRes.error) throw pagesRes.error;
      if (tagsRes.error) throw tagsRes.error;

      setAllPages(pagesRes.data || []);
      setAllTags(tagsRes.data || []);
    } catch (error: any) {
      console.error('Error loading data:', error);
    }
  };

  const loadPageTags = async () => {
    if (!pageData?.id) return;
    try {
      const { data, error } = await supabase
        .from('page_tags')
        .select('tag_id')
        .eq('page_id', pageData.id);

      if (error) throw error;
      setSelectedTags(data?.map(t => t.tag_id) || []);
    } catch (error: any) {
      console.error('Error loading page tags:', error);
    }
  };

  const generateSlug = (title: string) => {
    return title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>, field: 'image_url' | 'og_image') => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `page-${Date.now()}.${fileExt}`;
      
      const { error: uploadError } = await supabase.storage
        .from('packages')
        .upload(fileName, file);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('packages')
        .getPublicUrl(fileName);

      setFormData(prev => ({ ...prev, [field]: publicUrl }));
      toast({
        title: isSpanish ? 'Imagen subida' : 'Image uploaded',
      });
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

  const toggleTag = (tagId: string) => {
    setSelectedTags(prev =>
      prev.includes(tagId)
        ? prev.filter(id => id !== tagId)
        : [...prev, tagId]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      let pageId = pageData?.id;

      if (isEdit) {
        const { error } = await supabase
          .from('pages')
          .update(formData)
          .eq('id', pageId);
        if (error) throw error;
      } else {
        const { data, error } = await supabase
          .from('pages')
          .insert(formData)
          .select()
          .single();
        if (error) throw error;
        pageId = data.id;
      }

      await supabase.from('page_tags').delete().eq('page_id', pageId);

      if (selectedTags.length > 0) {
        const inserts = selectedTags.map(tagId => ({
          page_id: pageId,
          tag_id: tagId,
        }));
        const { error } = await supabase.from('page_tags').insert(inserts);
        if (error) throw error;
      }

      toast({
        title: isSpanish ? 'Éxito' : 'Success',
        description: isEdit
          ? (isSpanish ? 'Página actualizada' : 'Page updated')
          : (isSpanish ? 'Página creada' : 'Page created'),
      });
      onSuccess();
      onClose();
    } catch (error: any) {
      toast({
        title: isSpanish ? 'Error' : 'Error',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {isEdit
              ? (isSpanish ? 'Editar Página' : 'Edit Page')
              : (isSpanish ? 'Crear Página' : 'Create Page')}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit}>
          <Tabs defaultValue="basic" className="w-full">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="basic">{isSpanish ? 'Básico' : 'Basic'}</TabsTrigger>
              <TabsTrigger value="content">{isSpanish ? 'Contenido' : 'Content'}</TabsTrigger>
              <TabsTrigger value="seo">SEO</TabsTrigger>
              <TabsTrigger value="tags">{isSpanish ? 'Etiquetas' : 'Tags'}</TabsTrigger>
            </TabsList>

            <TabsContent value="basic" className="space-y-4">
              <div>
                <Label>{isSpanish ? 'Título' : 'Title'}</Label>
                <Input
                  value={formData.title}
                  onChange={(e) => {
                    setFormData({ ...formData, title: e.target.value });
                    if (!isEdit) {
                      setFormData(prev => ({ ...prev, slug: generateSlug(e.target.value) }));
                    }
                  }}
                  required
                />
              </div>

              <div>
                <Label>{isSpanish ? 'Slug (URL)' : 'Slug (URL)'}</Label>
                <Input
                  value={formData.slug}
                  onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                  required
                  placeholder="my-page"
                />
                <p className="text-sm text-muted-foreground mt-1">
                  {isSpanish ? 'URL: ' : 'URL: '}/{formData.slug || 'my-page'}
                </p>
              </div>

              <div>
                <Label>{isSpanish ? 'Página Padre' : 'Parent Page'}</Label>
                <Select 
                  value={formData.parent_page_id || 'none'} 
                  onValueChange={(value) => setFormData({ ...formData, parent_page_id: value === 'none' ? '' : value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder={isSpanish ? 'Sin padre' : 'No parent'} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">{isSpanish ? 'Sin padre' : 'No parent'}</SelectItem>
                    {allPages.filter(p => p.id !== pageData?.id).map((page) => (
                      <SelectItem key={page.id} value={page.id}>
                        {page.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>{isSpanish ? 'Diseño' : 'Layout'}</Label>
                <Select value={formData.layout_type} onValueChange={(value) => setFormData({ ...formData, layout_type: value })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="single">{isSpanish ? 'Una columna' : 'Single Column'}</SelectItem>
                    <SelectItem value="two-column">{isSpanish ? 'Dos columnas' : 'Two Columns'}</SelectItem>
                    <SelectItem value="three-column">{isSpanish ? 'Tres columnas' : 'Three Columns'}</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>{isSpanish ? 'Imagen destacada' : 'Featured Image'}</Label>
                <Input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleImageUpload(e, 'image_url')}
                  disabled={uploading}
                />
                {formData.image_url && (
                  <img src={formData.image_url} alt="Preview" className="mt-2 w-full h-48 object-cover rounded" />
                )}
              </div>
            </TabsContent>

            <TabsContent value="content" className="space-y-4">
              <div>
                <Label>{isSpanish ? 'Contenido (Markdown soportado)' : 'Content (Markdown supported)'}</Label>
                <Textarea
                  value={formData.content}
                  onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                  rows={20}
                  placeholder={isSpanish ? '# Título\n\nTu contenido aquí...\n\n**Negrita** *cursiva*' : '# Heading\n\nYour content here...\n\n**Bold** *italic*'}
                  className="font-mono"
                />
              </div>
            </TabsContent>

            <TabsContent value="seo" className="space-y-4">
              <div>
                <Label>{isSpanish ? 'Meta Descripción' : 'Meta Description'}</Label>
                <Textarea
                  value={formData.meta_description}
                  onChange={(e) => setFormData({ ...formData, meta_description: e.target.value })}
                  rows={3}
                  maxLength={160}
                  placeholder={isSpanish ? 'Máximo 160 caracteres' : 'Maximum 160 characters'}
                />
                <p className="text-sm text-muted-foreground">
                  {formData.meta_description.length}/160
                </p>
              </div>

              <div>
                <Label>{isSpanish ? 'Palabras clave (separadas por comas)' : 'Keywords (comma-separated)'}</Label>
                <Input
                  value={formData.meta_keywords}
                  onChange={(e) => setFormData({ ...formData, meta_keywords: e.target.value })}
                  placeholder="travel, mexico, vacation"
                />
              </div>

              <div>
                <Label>{isSpanish ? 'Imagen Open Graph (redes sociales)' : 'Open Graph Image (social media)'}</Label>
                <Input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleImageUpload(e, 'og_image')}
                  disabled={uploading}
                />
                {formData.og_image && (
                  <img src={formData.og_image} alt="OG Preview" className="mt-2 w-full h-32 object-cover rounded" />
                )}
              </div>
            </TabsContent>

            <TabsContent value="tags" className="space-y-3">
              <Label>{isSpanish ? 'Selecciona etiquetas' : 'Select tags'}</Label>
              {allTags.map(tag => (
                <div key={tag.id} className="flex items-center space-x-3 p-3 border border-border rounded-lg">
                  <Checkbox
                    checked={selectedTags.includes(tag.id)}
                    onCheckedChange={() => toggleTag(tag.id)}
                  />
                  <span className="font-semibold text-foreground">{tag.name}</span>
                </div>
              ))}
            </TabsContent>
          </Tabs>

          <DialogFooter className="mt-6">
            <Button type="button" variant="outline" onClick={onClose}>
              {isSpanish ? 'Cancelar' : 'Cancel'}
            </Button>
            <Button type="submit" disabled={submitting || uploading}>
              {submitting ? (isSpanish ? 'Guardando...' : 'Saving...') : (isSpanish ? 'Guardar' : 'Save')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};