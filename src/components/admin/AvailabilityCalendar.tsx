import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Calendar } from '@/components/ui/calendar';
import { Language } from '@/lib/i18n';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { format } from 'date-fns';

interface AvailabilityCalendarProps {
  open: boolean;
  onClose: () => void;
  packageId: string;
  language: Language;
}

export const AvailabilityCalendar = ({ open, onClose, packageId, language }: AvailabilityCalendarProps) => {
  const isSpanish = language === 'es';
  const [availability, setAvailability] = useState<any[]>([]);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>();
  const [slots, setSlots] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      loadAvailability();
    }
  }, [open, packageId]);

  const loadAvailability = async () => {
    try {
      const { data, error } = await supabase
        .from('availability')
        .select('*')
        .eq('package_id', packageId)
        .order('date', { ascending: true });

      if (error) throw error;
      setAvailability(data || []);
    } catch (error: any) {
      toast({
        title: isSpanish ? 'Error' : 'Error',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const handleAddAvailability = async () => {
    if (!selectedDate || !slots) {
      toast({
        title: isSpanish ? 'Error' : 'Error',
        description: isSpanish ? 'Selecciona una fecha y número de espacios' : 'Select a date and number of slots',
        variant: 'destructive',
      });
      return;
    }

    setLoading(true);
    try {
      const dateStr = format(selectedDate, 'yyyy-MM-dd');

      const existing = availability.find(a => a.date === dateStr);

      if (existing) {
        const { error } = await supabase
          .from('availability')
          .update({ available_slots: parseInt(slots) })
          .eq('id', existing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('availability')
          .insert({
            package_id: packageId,
            date: dateStr,
            available_slots: parseInt(slots),
          });
        if (error) throw error;
      }

      toast({
        title: isSpanish ? 'Guardado' : 'Saved',
        description: isSpanish ? 'Disponibilidad actualizada' : 'Availability updated',
      });
      setSelectedDate(undefined);
      setSlots('');
      loadAvailability();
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
        .from('availability')
        .delete()
        .eq('id', id);

      if (error) throw error;

      toast({
        title: isSpanish ? 'Eliminado' : 'Deleted',
      });
      loadAvailability();
    } catch (error: any) {
      toast({
        title: isSpanish ? 'Error' : 'Error',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const bookedDates = availability.map(a => new Date(a.date));

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isSpanish ? 'Calendario de Disponibilidad' : 'Availability Calendar'}</DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <Label className="mb-2 block">{isSpanish ? 'Seleccionar fecha' : 'Select date'}</Label>
            <Calendar
              mode="single"
              selected={selectedDate}
              onSelect={setSelectedDate}
              className="rounded-md border"
            />
          </div>

          <div className="space-y-4">
            <div>
              <Label>{isSpanish ? 'Espacios disponibles' : 'Available slots'}</Label>
              <Input
                type="number"
                min="0"
                value={slots}
                onChange={(e) => setSlots(e.target.value)}
                placeholder="10"
              />
            </div>

            <Button onClick={handleAddAvailability} disabled={loading} className="w-full">
              {loading
                ? (isSpanish ? 'Guardando...' : 'Saving...')
                : (isSpanish ? 'Agregar/Actualizar' : 'Add/Update')}
            </Button>

            <div className="border-t pt-4 mt-4">
              <h3 className="font-semibold mb-3">{isSpanish ? 'Fechas configuradas' : 'Configured dates'}</h3>
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {availability.map(avail => (
                  <div key={avail.id} className="flex items-center justify-between p-3 border rounded-lg">
                    <div>
                      <p className="font-medium">{format(new Date(avail.date), 'PPP')}</p>
                      <p className="text-sm text-muted-foreground">
                        {avail.available_slots} {isSpanish ? 'espacios' : 'slots'}
                      </p>
                    </div>
                    <Button variant="destructive" size="sm" onClick={() => handleDelete(avail.id)}>
                      {isSpanish ? 'Eliminar' : 'Delete'}
                    </Button>
                  </div>
                ))}
                {availability.length === 0 && (
                  <p className="text-center text-muted-foreground py-4">
                    {isSpanish ? 'No hay fechas configuradas' : 'No dates configured'}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};