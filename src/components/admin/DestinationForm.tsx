import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Language } from '@/lib/i18n';
import { supabase } from '@/integrations/supabase/client';
import { useGalleryUpload } from '@/hooks/useGalleryUpload';
import { toast } from '@/hooks/use-toast';
import { mexicanStates } from '@/data/mexicanStates';

interface DestinationFormProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  language: Language;
  destinationData?: any;
}

export const DestinationForm = ({ open, onClose, onSuccess, language, destinationData }: DestinationFormProps) => {
  const isSpanish = language === 'es';
  const isEdit = !!destinationData;
  const { uploadImage, uploading } = useGalleryUpload();

  const [formData, setFormData] = useState({
    name: '',
    state: '',
    description: '',
    image_url: '',
    meta_title: '',
    meta_description: '',
    meta_keywords: [] as string[],
    og_title: '',
    og_description: '',
    og_image: '',
    canonical_url: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [keywordInput, setKeywordInput] = useState('');

  useEffect(() => {
    if (open && destinationData) {
      setFormData({
        name: destinationData.name || '',
        state: destinationData.state || '',
        description: destinationData.description || '',
        image_url: destinationData.image_url || '',
        meta_title: destinationData.meta_title || '',
        meta_description: destinationData.meta_description || '',
        meta_keywords: destinationData.meta_keywords || [],
        og_title: destinationData.og_title || '',
        og_description: destinationData.og_description || '',
        og_image: destinationData.og_image || '',
        canonical_url: destinationData.canonical_url || '',
      });
    } else if (open) {
      setFormData({
        name: '',
        state: '',
        description: '',
        image_url: '',
        meta_title: '',
        meta_description: '',
        meta_keywords: [],
        og_title: '',
        og_description: '',
        og_image: '',
        canonical_url: '',
      });
    }
  }, [open, destinationData]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const url = await uploadImage(file, 'destinations');
      setFormData(prev => ({ ...prev, image_url: url }));
      toast({
        title: isSpanish ? 'Imagen subida' : 'Image uploaded',
        description: isSpanish ? 'La imagen se subió correctamente' : 'Image uploaded successfully',
      });
    } catch (error: any) {
      toast({
        title: isSpanish ? 'Error' : 'Error',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const handleAddKeyword = () => {
    if (keywordInput.trim()) {
      setFormData(prev => ({
        ...prev,
        meta_keywords: [...prev.meta_keywords, keywordInput.trim()]
      }));
      setKeywordInput('');
    }
  };

  const handleRemoveKeyword = (index: number) => {
    setFormData(prev => ({
      ...prev,
      meta_keywords: prev.meta_keywords.filter((_, i) => i !== index)
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      const payload = {
        name: formData.name,
        state: formData.state,
        description: formData.description,
        image_url: formData.image_url,
        meta_title: formData.meta_title || null,
        meta_description: formData.meta_description || null,
        meta_keywords: formData.meta_keywords.length > 0 ? formData.meta_keywords : null,
        og_title: formData.og_title || null,
        og_description: formData.og_description || null,
        og_image: formData.og_image || formData.image_url || null,
        canonical_url: formData.canonical_url || null,
      };

      if (isEdit) {
        const { error } = await supabase
          .from('destinations')
          .update(payload)
          .eq('id', destinationData.id);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('destinations')
          .insert([payload]);

        if (error) throw error;
      }

      toast({
        title: isSpanish ? 'Éxito' : 'Success',
        description: isEdit
          ? (isSpanish ? 'Destino actualizado' : 'Destination updated')
          : (isSpanish ? 'Destino creado' : 'Destination created'),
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
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {isEdit
              ? (isSpanish ? 'Editar Destino' : 'Edit Destination')
              : (isSpanish ? 'Crear Destino' : 'Create Destination')}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>{isSpanish ? 'Nombre' : 'Name'}</Label>
              <Input
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
                placeholder={isSpanish ? 'Ej: Cancún' : 'E.g: Cancun'}
              />
            </div>

            <div>
              <Label>{isSpanish ? 'Estado' : 'State'}</Label>
              <Select value={formData.state} onValueChange={(value) => setFormData({ ...formData, state: value })}>
                <SelectTrigger>
                  <SelectValue placeholder={isSpanish ? 'Selecciona un estado' : 'Select a state'} />
                </SelectTrigger>
                <SelectContent>
                  {mexicanStates.map((stateData) => (
                    <SelectItem key={stateData.state} value={stateData.state}>
                      {stateData.state}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <Label>{isSpanish ? 'Descripción' : 'Description'}</Label>
            <Textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={4}
              placeholder={isSpanish ? 'Describe este destino...' : 'Describe this destination...'}
            />
          </div>

          <div>
            <Label>{isSpanish ? 'Imagen Principal' : 'Main Image'}</Label>
            <Input
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              disabled={uploading}
            />
            {formData.image_url && (
              <img src={formData.image_url} alt="Preview" className="mt-2 w-full h-48 object-cover rounded" />
            )}
          </div>

          <div className="border-t pt-4 mt-4">
            <h3 className="font-semibold mb-3">{isSpanish ? 'SEO Metadata' : 'SEO Metadata'}</h3>
            
            <div className="space-y-4">
              <div>
                <Label>{isSpanish ? 'Meta Título' : 'Meta Title'}</Label>
                <Input
                  value={formData.meta_title}
                  onChange={(e) => setFormData({ ...formData, meta_title: e.target.value })}
                  placeholder={isSpanish ? 'Título para motores de búsqueda' : 'Title for search engines'}
                />
              </div>

              <div>
                <Label>{isSpanish ? 'Meta Descripción' : 'Meta Description'}</Label>
                <Textarea
                  value={formData.meta_description}
                  onChange={(e) => setFormData({ ...formData, meta_description: e.target.value })}
                  rows={2}
                  maxLength={160}
                  placeholder={isSpanish ? 'Descripción para motores de búsqueda (max 160 caracteres)' : 'Description for search engines (max 160 characters)'}
                />
              </div>

              <div>
                <Label>{isSpanish ? 'Palabras Clave' : 'Keywords'}</Label>
                <div className="flex gap-2">
                  <Input
                    value={keywordInput}
                    onChange={(e) => setKeywordInput(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddKeyword())}
                    placeholder={isSpanish ? 'Agregar palabra clave' : 'Add keyword'}
                  />
                  <Button type="button" onClick={handleAddKeyword} variant="outline">
                    {isSpanish ? 'Agregar' : 'Add'}
                  </Button>
                </div>
                <div className="flex flex-wrap gap-2 mt-2">
                  {formData.meta_keywords.map((keyword, index) => (
                    <span key={index} className="bg-primary/10 text-primary px-3 py-1 rounded-full text-sm flex items-center gap-1">
                      {keyword}
                      <button type="button" onClick={() => handleRemoveKeyword(index)} className="ml-1 hover:text-destructive">×</button>
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <Label>{isSpanish ? 'OG Título' : 'OG Title'}</Label>
                <Input
                  value={formData.og_title}
                  onChange={(e) => setFormData({ ...formData, og_title: e.target.value })}
                  placeholder={isSpanish ? 'Título para redes sociales' : 'Title for social media'}
                />
              </div>

              <div>
                <Label>{isSpanish ? 'OG Descripción' : 'OG Description'}</Label>
                <Textarea
                  value={formData.og_description}
                  onChange={(e) => setFormData({ ...formData, og_description: e.target.value })}
                  rows={2}
                  placeholder={isSpanish ? 'Descripción para redes sociales' : 'Description for social media'}
                />
              </div>

              <div>
                <Label>{isSpanish ? 'URL Canónica' : 'Canonical URL'}</Label>
                <Input
                  value={formData.canonical_url}
                  onChange={(e) => setFormData({ ...formData, canonical_url: e.target.value })}
                  placeholder="https://example.com/destinations/cancun"
                />
              </div>
            </div>
          </div>

          <DialogFooter>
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