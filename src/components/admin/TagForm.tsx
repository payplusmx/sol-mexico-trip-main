import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Language } from '@/lib/i18n';
import { tags as tagsApi } from '@/services/api';
import { toast } from '@/hooks/use-toast';

interface TagFormProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  language: Language;
  tagData?: any;
}

export const TagForm = ({ open, onClose, onSuccess, language, tagData }: TagFormProps) => {
  const isSpanish = language === 'es';
  const isEdit = !!tagData;

  const [name, setName] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open && tagData) {
      setName(tagData.name || '');
    } else if (open) {
      setName('');
    }
  }, [open, tagData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      if (isEdit) {
        await tagsApi.update(tagData.id, { name });
      } else {
        await tagsApi.create({ name });
      }

      toast({
        title: isSpanish ? 'Éxito' : 'Success',
        description: isEdit
          ? (isSpanish ? 'Etiqueta actualizada' : 'Tag updated')
          : (isSpanish ? 'Etiqueta creada' : 'Tag created'),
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
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {isEdit
              ? (isSpanish ? 'Editar Etiqueta' : 'Edit Tag')
              : (isSpanish ? 'Crear Etiqueta' : 'Create Tag')}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label>{isSpanish ? 'Nombre' : 'Name'}</Label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              placeholder={isSpanish ? 'Ej: Playa, Aventura' : 'E.g: Beach, Adventure'}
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
