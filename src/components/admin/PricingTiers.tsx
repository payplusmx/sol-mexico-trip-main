import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Language } from '@/lib/i18n';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { format } from 'date-fns';
import { CalendarIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface PricingTiersProps {
  open: boolean;
  onClose: () => void;
  packageId: string;
  language: Language;
}

export const PricingTiers = ({ open, onClose, packageId, language }: PricingTiersProps) => {
  const isSpanish = language === 'es';
  const [tiers, setTiers] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    tier_name: '',
    price: '',
    start_date: undefined as Date | undefined,
    end_date: undefined as Date | undefined,
    min_travelers: '',
    max_travelers: '',
  });

  useEffect(() => {
    if (open) {
      loadTiers();
    }
  }, [open, packageId]);

  const loadTiers = async () => {
    try {
      const { data, error } = await supabase
        .from('pricing_tiers')
        .select('*')
        .eq('package_id', packageId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setTiers(data || []);
    } catch (error: any) {
      toast({
        title: isSpanish ? 'Error' : 'Error',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const payload = {
        package_id: packageId,
        tier_name: formData.tier_name,
        price: parseFloat(formData.price),
        start_date: formData.start_date ? format(formData.start_date, 'yyyy-MM-dd') : null,
        end_date: formData.end_date ? format(formData.end_date, 'yyyy-MM-dd') : null,
        min_travelers: formData.min_travelers ? parseInt(formData.min_travelers) : null,
        max_travelers: formData.max_travelers ? parseInt(formData.max_travelers) : null,
      };

      const { error } = await supabase.from('pricing_tiers').insert(payload);
      if (error) throw error;

      toast({
        title: isSpanish ? 'Guardado' : 'Saved',
        description: isSpanish ? 'Tarifa creada' : 'Tier created',
      });

      setFormData({
        tier_name: '',
        price: '',
        start_date: undefined,
        end_date: undefined,
        min_travelers: '',
        max_travelers: '',
      });
      loadTiers();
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

  const handleDelete = async (id: string) => {
    try {
      const { error } = await supabase
        .from('pricing_tiers')
        .delete()
        .eq('id', id);

      if (error) throw error;

      toast({
        title: isSpanish ? 'Eliminado' : 'Deleted',
      });
      loadTiers();
    } catch (error: any) {
      toast({
        title: isSpanish ? 'Error' : 'Error',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isSpanish ? 'Tarifas y Precios Estacionales' : 'Pricing Tiers & Seasonal Rates'}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 mb-6 p-4 border rounded-lg">
          <div>
            <Label>{isSpanish ? 'Nombre de tarifa' : 'Tier name'}</Label>
            <Input
              value={formData.tier_name}
              onChange={(e) => setFormData({ ...formData, tier_name: e.target.value })}
              placeholder={isSpanish ? 'Temporada alta, Grupo grande, etc.' : 'High season, Large group, etc.'}
              required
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

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>{isSpanish ? 'Fecha inicio (opcional)' : 'Start date (optional)'}</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      'w-full justify-start text-left font-normal',
                      !formData.start_date && 'text-muted-foreground'
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {formData.start_date ? format(formData.start_date, 'PPP') : <span>{isSpanish ? 'Seleccionar' : 'Pick a date'}</span>}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar
                    mode="single"
                    selected={formData.start_date}
                    onSelect={(date) => setFormData({ ...formData, start_date: date })}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>

            <div>
              <Label>{isSpanish ? 'Fecha fin (opcional)' : 'End date (optional)'}</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      'w-full justify-start text-left font-normal',
                      !formData.end_date && 'text-muted-foreground'
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {formData.end_date ? format(formData.end_date, 'PPP') : <span>{isSpanish ? 'Seleccionar' : 'Pick a date'}</span>}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar
                    mode="single"
                    selected={formData.end_date}
                    onSelect={(date) => setFormData({ ...formData, end_date: date })}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>{isSpanish ? 'MÃ­n.viajeros (opcional)' : 'Min travelers (optional)'}</Label>
              <Input
                type="number"
                value={formData.min_travelers}
                onChange={(e) => setFormData({ ...formData, min_travelers: e.target.value })}
                placeholder="1"
              />
            </div>

            <div>
              <Label>{isSpanish ? 'MÃ¡x.viajeros (opcional)' : 'Max travelers (optional)'}</Label>
              <Input
                type="number"
                value={formData.max_travelers}
                onChange={(e) => setFormData({ ...formData, max_travelers: e.target.value })}
                placeholder="10"
              />
            </div>
          </div>

          <Button type="submit" disabled={loading} className="w-full">
            {loading ? (isSpanish ? 'Creando...' : 'Creating...') : (isSpanish ? 'Crear Tarifa' : 'Create Tier')}
          </Button>
        </form>

        <div className="space-y-3">
          <h3 className="font-semibold">{isSpanish ? 'Tarifas existentes' : 'Existing tiers'}</h3>
          {tiers.map(tier => (
            <div key={tier.id} className="flex items-start justify-between p-4 border rounded-lg">
              <div className="flex-1">
                <p className="font-semibold">{tier.tier_name}</p>
                <p className="text-lg text-primary">${tier.price}</p>
                {tier.start_date && tier.end_date && (
                  <p className="text-sm text-muted-foreground">
                    {format(new Date(tier.start_date), 'PP')} - {format(new Date(tier.end_date), 'PP')}
                  </p>
                )}
                {tier.min_travelers && tier.max_travelers && (
                  <p className="text-sm text-muted-foreground">
                    {tier.min_travelers} - {tier.max_travelers} {isSpanish ? 'viajeros' : 'travelers'}
                  </p>
                )}
              </div>
              <Button variant="destructive" size="sm" onClick={() => handleDelete(tier.id)}>
                {isSpanish ? 'Eliminar' : 'Delete'}
              </Button>
            </div>
          ))}
          {tiers.length === 0 && (
            <p className="text-center text-muted-foreground py-8">
              {isSpanish ? 'No hay tarifas configuradas' : 'No tiers configured'}
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
