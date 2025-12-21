import { useState, useEffect } from 'react';
import { Calendar, Users, DollarSign } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Language } from '@/lib/i18n';
import { packages as packagesAPI, extras as extrasAPI, bookings as bookingsAPI } from '@/services/api';
import { toast } from '@/hooks/use-toast';
import { z } from 'zod';

const bookingSchema = z.object({
  package_id: z.string().uuid('Invalid package selected'),
  start_date: z.string().refine((date) => {
    const selectedDate = new Date(date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return selectedDate >= today;
  }, 'Start date cannot be in the past'),
  end_date: z.string(),
  traveler_count: z.number().int().min(1, 'At least 1 traveler required').max(50, 'Maximum 50 travelers'),
  selected_extras: z.array(z.string().uuid()).default([])
}).refine((data) => {
  const start = new Date(data.start_date);
  const end = new Date(data.end_date);
  return end > start;
}, {
  message: 'End date must be after start date',
  path: ['end_date']
});

interface BookingFormProps {
  language: Language;
  packageId?: string;
}

export const BookingForm = ({ language, packageId }: BookingFormProps) => {
  const isSpanish = language === 'es';
  
  const [packages, setPackages] = useState<any[]>([]);
  const [extras, setExtras] = useState<any[]>([]);
  const [selectedPackage, setSelectedPackage] = useState<string>(packageId || '');
  const [selectedExtras, setSelectedExtras] = useState<string[]>([]);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [travelerCount, setTravelerCount] = useState(1);
  const [totalPrice, setTotalPrice] = useState(0);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    calculateTotal();
  }, [selectedPackage, selectedExtras, travelerCount]);

  const loadData = async () => {
    try {
      const [pkgs, exts] = await Promise.all([
        packagesAPI.getAll({ visible: true }),
        extrasAPI.getAll()
      ]);
      setPackages(pkgs || []);
      setExtras(exts || []);
    } catch (error) {
      console.error('Error loading data:', error);
    }
  };

  const calculateTotal = () => {
    let total = 0;
    
    const pkg = packages.find(p => p.id === selectedPackage);
    if (pkg) {
      total += pkg.price * travelerCount;
    }

    selectedExtras.forEach(extraId => {
      const extra = extras.find(e => e.id === extraId);
      if (extra) {
        total += extra.price * travelerCount;
      }
    });

    setTotalPrice(total);
  };

  const handleExtraToggle = (extraId: string) => {
    setSelectedExtras(prev =>
      prev.includes(extraId)
        ? prev.filter(id => id !== extraId)
        : [...prev, extraId]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedPackage || !startDate || !endDate) {
      toast({
        title: isSpanish ? 'Error' : 'Error',
        description: isSpanish ? 'Por favor completa todos los campos' : 'Please fill all fields',
        variant: 'destructive'
      });
      return;
    }

    setLoading(true);

    try {
      const validation = bookingSchema.safeParse({
        package_id: selectedPackage,
        start_date: startDate,
        end_date: endDate,
        traveler_count: travelerCount,
        selected_extras: selectedExtras
      });

      if (!validation.success) {
        const firstError = validation.error.errors[0];
        toast({
          title: isSpanish ? 'Error de validación' : 'Validation error',
          description: firstError.message,
          variant: 'destructive'
        });
        setLoading(false);
        return;
      }

      const selectedPkg = packages.find(p => p.id === selectedPackage);
      if (!selectedPkg) {
        toast({
          title: isSpanish ? 'Error' : 'Error',
          description: isSpanish ? 'Paquete no válido' : 'Invalid package',
          variant: 'destructive'
        });
        setLoading(false);
        return;
      }

      const bookingData = {
        package_id: selectedPackage,
        start_date: startDate,
        end_date: endDate,
        traveler_count: travelerCount,
        total_price: totalPrice,
        selected_extras: selectedExtras
      };

      await bookingsAPI.create(bookingData);

      toast({
        title: isSpanish ? '¡Éxito!' : 'Success!',
        description: isSpanish ? 'Reserva creada exitosamente' : 'Booking created successfully'
      });

      setSelectedPackage('');
      setSelectedExtras([]);
      setStartDate('');
      setEndDate('');
      setTravelerCount(1);
    } catch (error: any) {
      toast({
        title: isSpanish ? 'Error' : 'Error',
        description: error.message || (isSpanish ? 'No se pudo crear la reserva' : 'Could not create booking'),
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>{isSpanish ? 'Reservar Tu Viaje' : 'Book Your Trip'}</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Package Selection */}
          <div className="space-y-2">
            <Label>{isSpanish ? 'Selecciona Paquete' : 'Select Package'}</Label>
            <Select value={selectedPackage} onValueChange={setSelectedPackage}>
              <SelectTrigger>
                <SelectValue placeholder={isSpanish ? 'Elige un paquete' : 'Choose a package'} />
              </SelectTrigger>
              <SelectContent>
                {packages.map(pkg => (
                  <SelectItem key={pkg.id} value={pkg.id}>
                    {pkg.title} - ${pkg.price}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Dates */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="start-date">
                <Calendar className="w-4 h-4 inline mr-2" />
                {isSpanish ? 'Fecha de Inicio' : 'Start Date'}
              </Label>
              <Input
                id="start-date"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="end-date">
                <Calendar className="w-4 h-4 inline mr-2" />
                {isSpanish ? 'Fecha de Fin' : 'End Date'}
              </Label>
              <Input
                id="end-date"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
          </div>

          {/* Traveler Count */}
          <div className="space-y-2">
            <Label htmlFor="travelers">
              <Users className="w-4 h-4 inline mr-2" />
              {isSpanish ? 'Número de Viajeros' : 'Number of Travelers'}
            </Label>
            <Input
              id="travelers"
              type="number"
              min="1"
              value={travelerCount}
              onChange={(e) => setTravelerCount(parseInt(e.target.value) || 1)}
            />
          </div>

          {/* Extras */}
          {extras.length > 0 && (
            <div className="space-y-3">
              <Label>{isSpanish ? 'Servicios Adicionales' : 'Additional Services'}</Label>
              <div className="space-y-2">
                {extras.map(extra => (
                  <div key={extra.id} className="flex items-center space-x-2">
                    <Checkbox
                      id={extra.id}
                      checked={selectedExtras.includes(extra.id)}
                      onCheckedChange={() => handleExtraToggle(extra.id)}
                    />
                    <label
                      htmlFor={extra.id}
                      className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                    >
                      {extra.name} - ${extra.price}
                    </label>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Total Price */}
          <div className="bg-muted p-4 rounded-lg">
            <div className="flex items-center justify-between text-lg font-bold">
              <span className="flex items-center gap-2">
                <DollarSign className="w-5 h-5" />
                {isSpanish ? 'Total' : 'Total'}
              </span>
              <span className="text-primary">${totalPrice.toLocaleString()}</span>
            </div>
          </div>

          {/* Submit Button */}
          <Button type="submit" className="w-full" size="lg" disabled={loading}>
            {loading
              ? isSpanish ? 'Procesando...' : 'Processing...'
              : isSpanish ? 'Confirmar Reserva' : 'Confirm Booking'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};
