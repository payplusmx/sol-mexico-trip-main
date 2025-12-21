import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Language } from '@/lib/i18n';
import { extras as extrasApi } from '@/services/api';
import { toast } from '@/hooks/use-toast';

interface ExtraFormProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  language: Language;
  extraData?: any;
}

const EXTRA_CATEGORIES = [
  { value: 'airport_pickup', label_en: 'Airport Pickup', label_es: 'Recogida en Aeropuerto' },
  { value: 'insurance', label_en: 'Insurance', label_es: 'Seguro' },
  { value: 'guide', label_en: 'Guide', label_es: 'Guía' },
  { value: 'car_rental', label_en: 'Car Rental', label_es: 'Renta de Auto' },
  { value: 'attraction_tickets', label_en: 'Attraction Tickets', label_es: 'Boletos a Atracciones' },
  { value: 'hotel', label_en: 'Hotel', label_es: 'Hotel' },
  { value: 'boat_rental', label_en: 'Boat Rental', label_es: 'Renta de Barco' },
  { value: 'transportation', label_en: 'Private Transportation', label_es: 'Transporte Privado' },
  { value: 'wedding', label_en: 'Wedding Planning', label_es: 'Planificación de Boda' },
  { value: 'bachelor', label_en: 'Bachelor Party', label_es: 'Despedida de Soltero' },
  { value: 'anniversary', label_en: 'Anniversary', label_es: 'Aniversario' },
  { value: 'birthday', label_en: 'Birthday', label_es: 'Cumpleaños' },
  { value: 'baby_shower', label_en: 'Baby Shower', label_es: 'Baby Shower' },
  { value: 'retirement', label_en: 'Retirement Party', label_es: 'Fiesta de Jubilación' },
];

export const ExtraForm = ({ open, onClose, onSuccess, language, extraData }: ExtraFormProps) => {
  const isSpanish = language === 'es';
  const isEdit = !!extraData;

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    category: '',
    price: '',
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open && extraData) {
      setFormData({
        name: extraData.name || '',
        description: extraData.description || '',
        category: extraData.category || '',
        price: extraData.price?.toString() || '',
      });
    } else if (open) {
      setFormData({
        name: '',
        description: '',
        category: '',
        price: '',
      });
    }
  }, [open, extraData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      const payload = {
        ...formData,
        price: parseFloat(formData.price),
      };

      if (isEdit) {
        await extrasApi.update(extraData.id, payload);
      } else {
        await extrasApi.create(payload);
      }

      toast({
        title: isSpanish ? 'Éxito' : 'Success',
        description: isEdit
          ? (isSpanish ? 'Servicio actualizado' : 'Service updated')
          : (isSpanish ? 'Servicio creado' : 'Service created'),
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
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {isEdit
              ? (isSpanish ? 'Editar Servicio Extra' : 'Edit Extra Service')
              : (isSpanish ? 'Crear Servicio Extra' : 'Create Extra Service')}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label>{isSpanish ? 'Nombre' : 'Name'}</Label>
            <Input
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
            />
          </div>

          <div>
            <Label>{isSpanish ? 'Categoría' : 'Category'}</Label>
            <Select value={formData.category} onValueChange={(value) => setFormData({ ...formData, category: value })}>
              <SelectTrigger>
                <SelectValue placeholder={isSpanish ? 'Selecciona una categoría' : 'Select a category'} />
              </SelectTrigger>
              <SelectContent>
                {EXTRA_CATEGORIES.map((cat) => (
                  <SelectItem key={cat.value} value={cat.value}>
                    {isSpanish ? cat.label_es : cat.label_en}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label>{isSpanish ? 'Descripción' : 'Description'}</Label>
            <Textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={3}
            />
          </div>

          <div>
            <Label>{isSpanish ? 'Precio (USD)' : 'Price (USD)'}</Label>
            <Input
              type="number"
              step="0.01"
              value={formData.price}
              onChange={(e) => setFormData({ ...formData, price: e.target.value })}
              required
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
