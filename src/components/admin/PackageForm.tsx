import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Language } from '@/lib/i18n';
import { packages as packagesApi, destinations as destinationsApi, uploads } from '@/services/api';
import { toast } from '@/hooks/use-toast';

interface PackageFormProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  language: Language;
  packageData?: any;
}

export const PackageForm = ({ open, onClose, onSuccess, language, packageData }: PackageFormProps) => {
  const isSpanish = language === 'es';
  const isEdit = !!packageData;

  const [destinations, setDestinations] = useState<any[]>([]);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    destination_id: '',
    type: '',
    price: '',
    duration: '',
    image_url: '',
    itinerary: '',
    highlights: '',
    whats_included: '',
    whats_not_included: '',
  });
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      loadDestinations();
      if (packageData) {
        setFormData({
          title: packageData.title || '',
          description: packageData.description || '',
          destination_id: packageData.destination_id || '',
          type: packageData.type || '',
          price: packageData.price?.toString() || '',
          duration: packageData.duration?.toString() || '',
          image_url: packageData.image_url || '',
          itinerary: packageData.itinerary || '',
          highlights: packageData.highlights || '',
          whats_included: packageData.whats_included || '',
          whats_not_included: packageData.whats_not_included || '',
        });
      }
    }
  }, [open, packageData]);

  const loadDestinations = async () => {
    try {
      const data = await destinationsApi.getAll();
      setDestinations(data || []);
    } catch (error) {
      console.error('Error loading destinations:', error);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const result = await uploads.uploadImage(file, 'packages');
      setFormData(prev => ({ ...prev, image_url: result.url }));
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
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      const payload = {
        ...formData,
        price: parseFloat(formData.price),
        duration: parseInt(formData.duration),
      };

      if (isEdit) {
        await packagesApi.update(packageData.id, payload);
      } else {
        await packagesApi.create(payload);
      }

      toast({
        title: isSpanish ? 'Éxito' : 'Success',
        description: isEdit
          ? (isSpanish ? 'Paquete actualizado' : 'Package updated')
          : (isSpanish ? 'Paquete creado' : 'Package created'),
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
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {isEdit
              ? (isSpanish ? 'Editar Paquete' : 'Edit Package')
              : (isSpanish ? 'Crear Paquete' : 'Create Package')}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label>{isSpanish ? 'Título' : 'Title'}</Label>
            <Input
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              required
            />
          </div>

          <div>
            <Label>{isSpanish ? 'Descripción' : 'Description'}</Label>
            <Textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={4}
            />
          </div>

          <div>
            <Label>{isSpanish ? 'Destino' : 'Destination'}</Label>
            <Select value={formData.destination_id} onValueChange={(value) => setFormData({ ...formData, destination_id: value })}>
              <SelectTrigger>
                <SelectValue placeholder={isSpanish ? 'Selecciona un destino' : 'Select a destination'} />
              </SelectTrigger>
              <SelectContent>
                {destinations.map((dest) => (
                  <SelectItem key={dest.id} value={dest.id}>
                    {dest.name}, {dest.state}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label>{isSpanish ? 'Tipo' : 'Type'}</Label>
            <Select value={formData.type} onValueChange={(value) => setFormData({ ...formData, type: value })}>
              <SelectTrigger>
                <SelectValue placeholder={isSpanish ? 'Selecciona un tipo' : 'Select a type'} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="luxury">{isSpanish ? 'Lujo' : 'Luxury'}</SelectItem>
                <SelectItem value="adventure">{isSpanish ? 'Aventura' : 'Adventure'}</SelectItem>
                <SelectItem value="cultural">{isSpanish ? 'Cultural' : 'Cultural'}</SelectItem>
                <SelectItem value="beach">{isSpanish ? 'Playa' : 'Beach'}</SelectItem>
                <SelectItem value="eco">{isSpanish ? 'Eco' : 'Eco'}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-4">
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

            <div>
              <Label>{isSpanish ? 'Duración (días)' : 'Duration (days)'}</Label>
              <Input
                type="number"
                value={formData.duration}
                onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                required
              />
            </div>
          </div>

          <div>
            <Label>{isSpanish ? 'Imagen' : 'Image'}</Label>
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

          <div>
            <Label>{isSpanish ? 'Itinerario (un elemento por línea)' : 'Itinerary (one item per line)'}</Label>
            <Textarea
              value={formData.itinerary}
              onChange={(e) => setFormData({ ...formData, itinerary: e.target.value })}
              rows={6}
              placeholder={isSpanish ? 'Día 1: Llegada\nDía 2: Ciudad...' : 'Day 1: Arrival\nDay 2: City tour...'}
            />
          </div>

          <div>
            <Label>{isSpanish ? 'Destacados (un elemento por línea)' : 'Highlights (one item per line)'}</Label>
            <Textarea
              value={formData.highlights}
              onChange={(e) => setFormData({ ...formData, highlights: e.target.value })}
              rows={4}
              placeholder={isSpanish ? 'Visita guiada\nHoteles 5 estrellas...' : 'Guided tour\n5-star hotels...'}
            />
          </div>

          <div>
            <Label>{isSpanish ? 'Qué está incluido (un elemento por línea)' : 'What\'s Included (one item per line)'}</Label>
            <Textarea
              value={formData.whats_included}
              onChange={(e) => setFormData({ ...formData, whats_included: e.target.value })}
              rows={4}
              placeholder={isSpanish ? 'Alojamiento\nDesayuno\nTransporte...' : 'Accommodation\nBreakfast\nTransportation...'}
            />
          </div>

          <div>
            <Label>{isSpanish ? 'Qué NO está incluido (un elemento por línea)' : 'What\'s NOT Included (one item per line)'}</Label>
            <Textarea
              value={formData.whats_not_included}
              onChange={(e) => setFormData({ ...formData, whats_not_included: e.target.value })}
              rows={4}
              placeholder={isSpanish ? 'Vuelos\nSeguro de viaje...' : 'Flights\nTravel insurance...'}
            />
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
