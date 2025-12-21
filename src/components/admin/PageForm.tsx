import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Language } from '@/lib/i18n';
import { pages as pagesApi } from '@/services/api';
import { toast } from '@/hooks/use-toast';

interface PageFormProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  language: Language;
  pageData?: any;
}

export const PageForm = ({ open, onClose, onSuccess, language, pageData }: PageFormProps) => {
  const isSpanish = language === 'es';
  const isEdit = !!pageData;

  const [formData, setFormData] = useState({
    title: '',
    slug: '',
    content: '',
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open && pageData) {
      setFormData({
        title: pageData.title || '',
        slug: pageData.slug || '',
        content: pageData.content || '',
      });
    } else if (open) {
      setFormData({
        title: '',
        slug: '',
        content: '',
      });
    }
  }, [open, pageData]);

  const generateSlug = (title: string) => {
    return title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      if (isEdit) {
        await pagesApi.update(pageData.id, formData);
      } else {
        await pagesApi.create(formData);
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
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {isEdit
              ? (isSpanish ? 'Editar Página' : 'Edit Page')
              : (isSpanish ? 'Crear Página' : 'Create Page')}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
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
              {isSpanish ? 'URL de la página: ' : 'Page URL: '}/{formData.slug || 'my-page'}
            </p>
          </div>

          <div>
            <Label>{isSpanish ? 'Contenido' : 'Content'}</Label>
            <Textarea
              value={formData.content}
              onChange={(e) => setFormData({ ...formData, content: e.target.value })}
              rows={15}
              placeholder={isSpanish ? 'Contenido de la página...' : 'Page content...'}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              {isSpanish ? 'Cancelar' : 'Cancel'}
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? (isSpanish ? 'Guardando...' : 'Saving...') : (isSpanish ? 'Guardar' : 'Save')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
