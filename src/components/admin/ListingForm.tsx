import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Language } from '@/lib/i18n';
import { listings as listingsApi, destinations as destinationsApi, uploads } from '@/services/api';
import { toast } from '@/hooks/use-toast';

interface ListingFormProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  language: Language;
  listingData?: any;
}

export const ListingForm = ({ open, onClose, onSuccess, language, listingData }: ListingFormProps) => {
  const isSpanish = language === 'es';
  const isEdit = !!listingData;

  const [destinations, setDestinations] = useState<any[]>([]);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    destination_id: '',
    price_per_night: '',
    bedrooms: '',
    bathrooms: '',
    max_guests: '',
    image_url: '',
  });
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      loadDestinations();
      if (listingData) {
        setFormData({
          title: listingData.title || '',
          description: listingData.description || '',
          destination_id: listingData.destination_id || '',
          price_per_night: listingData.price_per_night?.toString() || '',
          bedrooms: listingData.bedrooms?.toString() || '',
          bathrooms: listingData.bathrooms?.toString() || '',
          max_guests: listingData.max_guests?.toString() || '',
          image_url: listingData.image_url || '',
        });
      }
    }
  }, [open, listingData]);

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
      const result = await uploads.uploadImage(file, 'listings');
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
        price_per_night: parseFloat(formData.price_per_night),
        bedrooms: parseInt(formData.bedrooms),
        bathrooms: parseInt(formData.bathrooms),
        max_guests: parseInt(formData.max_guests),
      };

      if (isEdit) {
        await listingsApi.update(listingData.id, payload);
      } else {
        await listingsApi.create(payload);
      }

      toast({
        title: isSpanish ? 'Éxito' : 'Success',
        description: isEdit
          ? (isSpanish ? 'Propiedad actualizada' : 'Listing updated')
          : (isSpanish ? 'Propiedad creada' : 'Listing created'),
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
              ? (isSpanish ? 'Editar Propiedad' : 'Edit Listing')
              : (isSpanish ? 'Crear Propiedad' : 'Create Listing')}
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

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>{isSpanish ? 'Precio por Noche (USD)' : 'Price per Night (USD)'}</Label>
              <Input
                type="number"
                step="0.01"
                value={formData.price_per_night}
                onChange={(e) => setFormData({ ...formData, price_per_night: e.target.value })}
                required
              />
            </div>

            <div>
              <Label>{isSpanish ? 'Huéspedes Máx.' : 'Max Guests'}</Label>
              <Input
                type="number"
                value={formData.max_guests}
                onChange={(e) => setFormData({ ...formData, max_guests: e.target.value })}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>{isSpanish ? 'Recámaras' : 'Bedrooms'}</Label>
              <Input
                type="number"
                value={formData.bedrooms}
                onChange={(e) => setFormData({ ...formData, bedrooms: e.target.value })}
                required
              />
            </div>

            <div>
              <Label>{isSpanish ? 'Baños' : 'Bathrooms'}</Label>
              <Input
                type="number"
                value={formData.bathrooms}
                onChange={(e) => setFormData({ ...formData, bathrooms: e.target.value })}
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
