import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Language } from '@/lib/i18n';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { useGalleryUpload } from '@/hooks/useGalleryUpload';
import { useAutoAssignUser } from '@/hooks/useAutoAssignUser';
import { Plus, Edit, Trash2, GripVertical, Eye, EyeOff, Code, Save, X, ImageIcon } from 'lucide-react';
import DOMPurify from 'dompurify';

interface FooterBannersProps {
  open: boolean;
  onClose:  () => void;
  language: Language;
}

export const FooterBanners = ({ open, onClose, language }: FooterBannersProps) => {
  const isSpanish = language === 'es';
  const [banners, setBanners] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [editBanner, setEditBanner] = useState<any>(null);
  const [previewHtml, setPreviewHtml] = useState('');
  const { uploadImage, uploading } = useGalleryUpload();
  const { currentUserId, assignCreator } = useAutoAssignUser();

  const [formData, setFormData] = useState({
    title: '',
    title_es: '',
    html_content: '',
    html_content_es: '',
    image_url: '',
    link_url: '',
    visible: true,
    display_order: 0,
  });

  useEffect(() => {
    if (open) {
      loadBanners();
    }
  }, [open]);

  const loadBanners = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('footer_banners')
        .select('*')
        .order('display_order', { ascending: true });

      if (error) throw error;
      setBanners(data || []);
    } catch (error:  any) {
      toast({
        title: isSpanish ?  'Error' : 'Error',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const url = await uploadImage(file, 'models');
      setFormData(prev => ({ ...prev, image_url: url }));
      toast({
        title: isSpanish ? 'Imagen subida' : 'Image uploaded',
      });
    } catch (error:  any) {
      toast({
        title: isSpanish ?  'Error' : 'Error',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const handleDeleteImage = async () => {
    if (!formData.image_url) return;
    
    try {
      const fileName = formData.image_url.split('/').pop();
      if (fileName) {
        await supabase.storage.from('models').remove([fileName]);
      }
      setFormData(prev => ({ ...prev, image_url: '' }));
      toast({
        title: isSpanish ? 'Imagen eliminada' : 'Image deleted',
      });
    } catch (error: any) {
      toast({
        title: isSpanish ? 'Error' : 'Error',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const sanitizeHtml = (html: string) => {
    return DOMPurify.sanitize(html, {
      ALLOWED_TAGS: ['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'a', 'ul', 'ol', 'li', 'br', 'strong', 'em', 'span', 'div', 'b', 'i', 'u'],
      ALLOWED_ATTR:  ['href', 'class', 'target', 'rel', 'style'],
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const payload = assignCreator({
        ... formData,
        html_content: sanitizeHtml(formData.html_content),
        html_content_es: formData.html_content_es ?  sanitizeHtml(formData.html_content_es) : null,
        updated_at: new Date().toISOString(),
      });

      if (editBanner) {
        const { error } = await supabase
          .from('footer_banners')
          .update(payload)
          .eq('id', editBanner.id);

        if (error) throw error;

        toast({
          title: isSpanish ? 'âœ… Actualizado' : 'âœ… Updated',
          description: isSpanish ? 'Banner actualizado exitosamente' : 'Banner updated successfully',
        });
      } else {
        const { error } = await supabase
          . from('footer_banners')
          .insert(payload);

        if (error) throw error;

        toast({
          title: isSpanish ? 'âœ… Creado' : 'âœ… Created',
          description: isSpanish ? 'Banner creado exitosamente' : 'Banner created successfully',
        });
      }

      await triggerDeploymentHooks();
      await loadBanners();
      resetForm();
    } catch (error: any) {
      toast({
        title:  isSpanish ? 'Error' : 'Error',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string, imageUrl?:  string) => {
    if (!confirm(isSpanish ? 'Â¿Eliminar este banner permanentemente?' : 'Delete this banner permanently?')) return;

    setLoading(true);
    try {
      // Delete image from storage if exists
      if (imageUrl) {
        const fileName = imageUrl.split('/').pop();
        if (fileName) {
          await supabase.storage.from('models').remove([fileName]);
        }
      }

      // Delete from database
      const { error } = await supabase
        .from('footer_banners')
        .delete()
        .eq('id', id);

      if (error) throw error;

      toast({
        title: isSpanish ? 'ðŸ—‘ï¸ Eliminado' : 'ðŸ—‘ï¸ Deleted',
        description: isSpanish ? 'Banner eliminado exitosamente' : 'Banner deleted successfully',
      });

      await triggerDeploymentHooks();
      await loadBanners();
    } catch (error:  any) {
      toast({
        title: isSpanish ?  'Error' : 'Error',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleToggleVisibility = async (id: string, currentVisible: boolean) => {
    try {
      const { error } = await supabase
        .from('footer_banners')
        .update({ 
          visible: !currentVisible,
          updated_at: new Date().toISOString()
        })
        .eq('id', id);

      if (error) throw error;

      toast({
        title: isSpanish ? 'ðŸ‘ï¸ Visibilidad actualizada' : 'ðŸ‘ï¸ Visibility updated',
        description:  ! currentVisible 
          ? (isSpanish ? 'Banner ahora visible' : 'Banner now visible')
          : (isSpanish ? 'Banner ahora oculto' : 'Banner now hidden'),
      });

      await triggerDeploymentHooks();
      await loadBanners();
    } catch (error: any) {
      toast({
        title: isSpanish ? 'Error' : 'Error',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const handleUpdateOrder = async (id: string, newOrder: number) => {
    try {
      const { error } = await supabase
        . from('footer_banners')
        .update({ 
          display_order: newOrder,
          updated_at: new Date().toISOString()
        })
        .eq('id', id);

      if (error) throw error;

      await triggerDeploymentHooks();
      await loadBanners();
    } catch (error: any) {
      toast({
        title: isSpanish ? 'Error' : 'Error',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const triggerDeploymentHooks = async () => {
    try {
      const { data } = await supabase
        . from('system_settings')
        .select('setting_value')
        .eq('setting_key', 'deployment_webhooks')
        .single();

      if (data) {
        const value = data.setting_value as any;
        const webhooks = value?. webhooks || [];
        
        for (const webhook of webhooks) {
          if (webhook.is_active) {
            fetch(webhook.url, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                event: 'footer_banner_updated',
                timestamp: new Date().toISOString(),
              }),
            }).catch(console.error);
          }
        }
      }
    } catch (error) {
      console.error('Deployment hook error:', error);
    }
  };

  const resetForm = () => {
    setFormData({
      title: '',
      title_es: '',
      html_content: '',
      html_content_es: '',
      image_url: '',
      link_url: '',
      visible: true,
      display_order: banners.length,
    });
    setEditBanner(null);
    setPreviewHtml('');
  };

  const handleEdit = (banner: any) => {
    setEditBanner(banner);
    setFormData({
      title: banner.title || '',
      title_es:  banner.title_es || '',
      html_content: banner.html_content || '',
      html_content_es: banner.html_content_es || '',
      image_url: banner.image_url || '',
      link_url:  banner.link_url || '',
      visible: banner.visible ??  true,
      display_order:  banner.display_order ??  0,
    });
    
    // Scroll to form
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-7xl max-h-[95vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <Code className="w-6 h-6 text-primary" />
            {isSpanish ? 'Banners de Pie de PÃ¡gina' : 'Footer Banners'}
            <span className="text-sm text-muted-foreground ml-auto">
              ({banners.length} {isSpanish ? 'banners' : 'banners'})
            </span>
          </DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* FORM SECTION */}
          <div className="space-y-4 border-r pr-6">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-lg flex items-center gap-2">
                {editBanner ? (
                  <>
                    <Edit className="w-5 h-5 text-blue-500" />
                    {isSpanish ? 'Editar Banner' : 'Edit Banner'}
                  </>
                ) : (
                  <>
                    <Plus className="w-5 h-5 text-green-500" />
                    {isSpanish ? 'Nuevo Banner' : 'New Banner'}
                  </>
                )}
              </h3>
              {editBanner && (
                <Button variant="ghost" size="sm" onClick={resetForm}>
                  <X className="w-4 h-4 mr-1" />
                  {isSpanish ? 'Cancelar' : 'Cancel'}
                </Button>
              )}
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>{isSpanish ? 'TÃ­tulo (InglÃ©s)' : 'Title (English)'}</Label>
                  <Input
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    placeholder="About Us"
                  />
                </div>

                <div>
                  <Label>{isSpanish ? 'TÃ­tulo (EspaÃ±ol)' : 'Title (Spanish)'}</Label>
                  <Input
                    value={formData.title_es}
                    onChange={(e) => setFormData({ ...formData, title_es: e.target.value })}
                    placeholder="Sobre Nosotros"
                  />
                </div>
              </div>

              <div>
                <Label className="flex items-center gap-2">
                  {isSpanish ? 'HTML (InglÃ©s)' : 'HTML (English)'}
                  <span className="text-red-500">*</span>
                </Label>
                <Textarea
                  value={formData.html_content}
                  onChange={(e) => setFormData({ ...formData, html_content: e.target.value })}
                  rows={5}
                  placeholder="<h3>Quick Links</h3><p>Packages</p><p>Models</p><p>Contact</p>"
                  required
                  className="font-mono text-sm"
                />
              </div>

              <div>
                <Label>{isSpanish ? 'HTML (EspaÃ±ol)' : 'HTML (Spanish)'}</Label>
                <Textarea
                  value={formData.html_content_es}
                  onChange={(e) => setFormData({ ...formData, html_content_es:  e.target.value })}
                  rows={5}
                  placeholder="<h3>Enlaces RÃ¡pidos</h3><p>Paquetes</p><p>Modelos</p><p>Contacto</p>"
                  className="font-mono text-sm"
                />
              </div>

              <div>
                <Label className="flex items-center gap-2">
                  <ImageIcon className="w-4 h-4" />
                  {isSpanish ? 'Imagen (opcional)' : 'Image (optional)'}
                </Label>
                <Input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  disabled={uploading}
                />
                {formData.image_url && (
                  <div className="mt-2 relative inline-block">
                    <img 
                      src={formData.image_url} 
                      alt="Preview" 
                      className="w-32 h-32 object-cover rounded border-2 border-primary"
                    />
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      className="absolute -top-2 -right-2"
                      onClick={handleDeleteImage}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                )}
              </div>

              <div>
                <Label>{isSpanish ? 'URL de enlace' : 'Link URL'}</Label>
                <Input
                  type="url"
                  value={formData.link_url}
                  onChange={(e) => setFormData({ ...formData, link_url: e.target.value })}
                  placeholder="https://example.com"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>{isSpanish ? 'Orden' : 'Display Order'}</Label>
                  <Input
                    type="number"
                    value={formData.display_order}
                    onChange={(e) => setFormData({ ...formData, display_order: parseInt(e.target.value) || 0 })}
                    min="0"
                  />
                </div>

                <div className="flex items-end">
                  <div className="flex items-center gap-2 h-10">
                    <Switch
                      checked={formData.visible}
                      onCheckedChange={(checked) => setFormData({ ...formData, visible: checked })}
                    />
                    <Label className="cursor-pointer">{isSpanish ? 'Visible' : 'Visible'}</Label>
                  </div>
                </div>
              </div>

              <div className="flex gap-2 pt-4 border-t">
                <Button 
                  type="submit" 
                  disabled={loading || uploading || !formData.html_content}
                  className="flex-1 bg-gradient-to-r from-green-500 to-emerald-500"
                >
                  <Save className="w-4 h-4 mr-2" />
                  {editBanner 
                    ? (isSpanish ? 'Actualizar Banner' : 'Update Banner')
                    : (isSpanish ? 'Crear Banner' : 'Create Banner')
                  }
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setPreviewHtml(sanitizeHtml(formData.html_content))}
                  disabled={!formData.html_content}
                >
                  <Eye className="w-4 h-4 mr-2" />
                  {isSpanish ? 'Vista Previa' : 'Preview'}
                </Button>
              </div>
            </form>

            {previewHtml && (
              <div className="p-4 border-2 border-primary rounded-lg bg-muted/30">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-semibold flex items-center gap-2">
                    <Eye className="w-4 h-4" />
                    {isSpanish ? 'Vista Previa' : 'Preview'}
                  </h4>
                  <Button variant="ghost" size="sm" onClick={() => setPreviewHtml('')}>
                    <X className="w-4 h-4" />
                  </Button>
                </div>
                <div 
                  dangerouslySetInnerHTML={{ __html: previewHtml }} 
                  className="prose prose-sm max-w-none dark:prose-invert"
                />
              </div>
            )}
          </div>

          {/* LIST SECTION */}
          <div className="space-y-3">
            <h3 className="font-semibold text-lg">{isSpanish ? 'Banners Existentes' : 'Existing Banners'}</h3>

            {loading ? (
              <div className="flex items-center justify-center p-12">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
              </div>
            ) : banners.length === 0 ? (
              <div className="text-center py-12 border-2 border-dashed rounded-lg">
                <Code className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
                <p className="text-muted-foreground">
                  {isSpanish ?  'No hay banners.Crea uno nuevo â†’' : 'No banners.Create a new one â†’'}
                </p>
              </div>
            ) : (
              <div className="space-y-3 max-h-[calc(100vh-300px)] overflow-y-auto pr-2">
                {banners.map((banner) => (
                  <div 
                    key={banner.id} 
                    className={`p-4 border-2 rounded-lg transition-all ${
                      editBanner?. id === banner.id 
                        ? 'border-primary bg-primary/5 shadow-lg' 
                        :  'border-border hover:border-primary/50'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <GripVertical className="w-5 h-5 text-muted-foreground flex-shrink-0 cursor-move mt-1" />
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <h4 className="font-semibold text-sm truncate">
                            {banner.title || banner.title_es || 'Untitled'}
                          </h4>
                          <div className="flex items-center gap-1 flex-shrink-0">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleToggleVisibility(banner.id, banner.visible)}
                              title={banner.visible ? 'Hide' : 'Show'}
                            >
                              {banner.visible ? (
                                <Eye className="w-4 h-4 text-green-500" />
                              ) : (
                                <EyeOff className="w-4 h-4 text-gray-400" />
                              )}
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleEdit(banner)}
                              title="Edit"
                            >
                              <Edit className="w-4 h-4 text-blue-500" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDelete(banner.id, banner.image_url)}
                              title="Delete"
                            >
                              <Trash2 className="w-4 h-4 text-red-500" />
                            </Button>
                          </div>
                        </div>

                        {banner.image_url && (
                          <img 
                            src={banner.image_url} 
                            alt="" 
                            className="w-20 h-20 object-cover rounded mb-2"
                          />
                        )}
                        
                        <div 
                          dangerouslySetInnerHTML={{ 
                            __html: sanitizeHtml(banner.html_content).substring(0, 150) + (banner.html_content.length > 150 ? '...' : '')
                          }} 
                          className="text-xs text-muted-foreground line-clamp-2 prose prose-sm"
                        />
                        
                        <div className="flex items-center gap-2 mt-2 flex-wrap">
                          <span className="text-xs bg-muted px-2 py-1 rounded flex items-center gap-1">
                            <GripVertical className="w-3 h-3" />
                            {isSpanish ? 'Orden: ' : 'Order:'} {banner.display_order}
                          </span>
                          {banner.visible && (
                            <span className="text-xs bg-green-500 text-white px-2 py-1 rounded flex items-center gap-1">
                              <Eye className="w-3 h-3" />
                              {isSpanish ? 'Visible' : 'Visible'}
                            </span>
                          )}
                          {! banner.visible && (
                            <span className="text-xs bg-gray-400 text-white px-2 py-1 rounded flex items-center gap-1">
                              <EyeOff className="w-3 h-3" />
                              {isSpanish ? 'Oculto' : 'Hidden'}
                            </span>
                          )}
                          {banner.link_url && (
                            <span className="text-xs bg-blue-500 text-white px-2 py-1 rounded">
                              ðŸ”— Link
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
