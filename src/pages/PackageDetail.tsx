import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { MapPin, Clock, Users, Calendar, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Language } from '@/lib/i18n';
import { toast } from '@/hooks/use-toast';
import { packages, extras as extrasAPI, auth, bookings } from '@/services/api';

interface PackageDetailProps {
  language: Language;
}

interface PackageData {
  id: string;
  title: string;
  description: string | null;
  type: string | null;
  price: number;
  duration: number;
  image_url: string | null;
  destinations?:  {
    name: string;
    state: string;
  };
}

interface Extra {
  id: string;
  name: string;
  price: number;
  category: string | null;
}

export const PackageDetail = ({ language }: PackageDetailProps) => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [packageData, setPackageData] = useState<PackageData | null>(null);
  const [availableExtras, setAvailableExtras] = useState<Extra[]>([]);
  const [loading, setLoading] = useState(true);
  const [travelers, setTravelers] = useState(2);
  const [selectedExtras, setSelectedExtras] = useState<string[]>([]);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [user, setUser] = useState<any>(null);

  const isSpanish = language === 'es';

  // Default fallback image
  const defaultImage = 'https://images.unsplash.com/photo-1518638150340-f706e86654de?w=800';

  useEffect(() => {
    const fetchData = async () => {
      try {
        const user = await auth.getUser();
        setUser(user);

        const [packageData, extrasData] = await Promise.all([
          packages.getById(id! ),
          extrasAPI.getAll()
        ]);

        setPackageData(packageData);
        setAvailableExtras(extrasData || []);
      } catch (error) {
        console.error('Error fetching data:', error);
        toast({
          title: isSpanish ? 'Error' : 'Error',
          description: isSpanish ? 'No se pudo cargar el paquete' : 'Could not load package',
          variant:  'destructive'
        });
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [id, isSpanish]);

  const handleExtraToggle = (extraId: string) => {
    setSelectedExtras((prev) =>
      prev.includes(extraId) ? prev.filter((eid) => eid !== extraId) : [...prev, extraId]
    );
  };

  const calculateTotal = () => {
    if (!packageData) return 0;
    let total = packageData.price * travelers;
    selectedExtras.forEach((extraId) => {
      const extra = availableExtras.find((e) => e.id === extraId);
      if (extra) total += extra.price * travelers;
    });
    return total;
  };

  const handleBooking = async () => {
    if (!user) {
      toast({
        title: isSpanish ? 'AutenticaciÃ³n requerida' : 'Authentication required',
        description: isSpanish ? 'Por favor inicia sesiÃ³n para reservar' :  'Please sign in to book',
        variant:  'destructive'
      });
      navigate('/auth');
      return;
    }

    if (!startDate || !endDate) {
      toast({
        title: isSpanish ? 'Fechas requeridas' : 'Dates required',
        description: isSpanish ? 'Por favor selecciona las fechas' : 'Please select dates',
        variant: 'destructive'
      });
      return;
    }

    try {
      await bookings.create({
        user_id: user.id,
        package_id: id,
        start_date: startDate,
        end_date: endDate,
        traveler_count:  travelers,
        total_price:  calculateTotal(),
        extras: selectedExtras,
        status: 'pending',
        payment_status: 'pending'
      });

      toast({
        title: isSpanish ?  'Â¡Reserva exitosa!' : 'Booking successful!',
        description: isSpanish ? 'Tu reserva ha sido creada' : 'Your booking has been created'
      });

      navigate('/dashboard');
    } catch (error) {
      console.error('Booking error:', error);
      toast({
        title: isSpanish ? 'Error' : 'Error',
        description: isSpanish ? 'No se pudo crear la reserva' : 'Could not create booking',
        variant:  'destructive'
      });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen py-24 bg-gradient-to-br from-[hsl(350,50%,97%)] to-[hsl(186,50%,97%)] flex items-center justify-center">
        <div className="text-gray-600">{isSpanish ? 'Cargando...' : 'Loading...'}</div>
      </div>
    );
  }

  if (!packageData) {
    return (
      <div className="min-h-screen py-24 bg-gradient-to-br from-[hsl(350,50%,97%)] to-[hsl(186,50%,97%)] flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600 mb-4">
            {isSpanish ? 'Paquete no encontrado' : 'Package not found'}
          </p>
          <Link to="/packages">
            <Button className="bg-gradient-to-r from-[hsl(350,100%,80%)] to-[hsl(186,100%,80%)] text-gray-900">
              {isSpanish ?  'Ver Paquetes' : 'View Packages'}
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen py-24 bg-gradient-to-br from-[hsl(350,50%,97%)] to-[hsl(186,50%,97%)]">
      <div className="container mx-auto px-4">
        {/* Back Button */}
        <Link to="/packages" className="inline-flex items-center gap-2 text-[hsl(350,80%,50%)] hover:underline mb-6">
          <ArrowLeft className="w-4 h-4" />
          {isSpanish ?  'Volver a Paquetes' : 'Back to Packages'}
        </Link>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Package Details */}
          <div className="lg:col-span-2 space-y-6">
            {/* Hero Image */}
            <div className="relative h-96 rounded-lg overflow-hidden shadow-lg">
              <div
                className="w-full h-full bg-cover bg-center"
                style={{ backgroundImage: `url(${packageData.image_url || defaultImage})` }}
              />
              <div className="absolute top-4 left-4 bg-gradient-to-r from-[hsl(350,100%,85%)] to-[hsl(186,100%,85%)] text-gray-800 px-4 py-2 rounded-full font-medium">
                {packageData.type}
              </div>
            </div>

            {/* Title & Info */}
            <div>
              <h1 className="text-4xl font-bold text-gray-900 mb-4">{packageData.title}</h1>
              <div className="flex flex-wrap gap-6 text-gray-600 mb-6">
                <div className="flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-[hsl(350,80%,60%)]" />
                  <span>{packageData.destinations?.name || packageData.destinations?.state || ''}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="w-5 h-5 text-[hsl(186,80%,45%)]" />
                  <span>
                    {packageData.duration} {isSpanish ? 'dÃ­as' : 'days'}
                  </span>
                </div>
              </div>
              <p className="text-lg text-gray-700 leading-relaxed">{packageData.description}</p>
            </div>
          </div>

          {/* Booking Form */}
          <div className="lg:col-span-1">
            <Card className="sticky top-24 shadow-lg border-2 border-[hsl(350,40%,90%)]">
              <CardHeader>
                <CardTitle className="text-2xl">
                  {isSpanish ? 'Reserva tu Viaje' : 'Book Your Trip'}
                </CardTitle>
                <div className="text-3xl font-bold text-[hsl(350,80%,55%)]">
                  ${packageData.price}
                  <span className="text-sm text-gray-500 font-normal ml-2">
                    {isSpanish ? 'por persona' : 'per person'}
                  </span>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Travelers */}
                <div className="space-y-2">
                  <Label htmlFor="travelers" className="flex items-center gap-2">
                    <Users className="w-4 h-4" />
                    {isSpanish ? 'NÃºmero de Viajeros' : 'Number of Travelers'}
                  </Label>
                  <Input
                    id="travelers"
                    type="number"
                    min="1"
                    max="10"
                    value={travelers}
                    onChange={(e) => setTravelers(parseInt(e.target.value) || 1)}
                    className="border-[hsl(350,40%,85%)]"
                  />
                </div>

                {/* Dates */}
                <div className="space-y-2">
                  <Label htmlFor="start-date" className="flex items-center gap-2">
                    <Calendar className="w-4 h-4" />
                    {isSpanish ? 'Fecha de Inicio' : 'Start Date'}
                  </Label>
                  <Input
                    id="start-date"
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="border-[hsl(350,40%,85%)]"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="end-date">{isSpanish ? 'Fecha de Fin' : 'End Date'}</Label>
                  <Input
                    id="end-date"
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    min={startDate}
                    className="border-[hsl(186,40%,85%)]"
                  />
                </div>

                {/* Extras */}
                {availableExtras.length > 0 && (
                  <div className="space-y-3">
                    <Label>{isSpanish ? 'Extras Opcionales' : 'Optional Extras'}</Label>
                    {availableExtras.map((extra) => (
                      <div key={extra.id} className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Checkbox
                            id={extra.id}
                            checked={selectedExtras.includes(extra.id)}
                            onCheckedChange={() => handleExtraToggle(extra.id)}
                          />
                          <label htmlFor={extra.id} className="text-sm cursor-pointer">
                            {extra.name}
                          </label>
                        </div>
                        <span className="text-sm text-gray-600">+${extra.price}</span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Total */}
                <div className="pt-4 border-t border-gray-200">
                  <div className="flex justify-between items-center mb-4">
                    <span className="text-lg font-medium">{isSpanish ? 'Total' : 'Total'}</span>
                    <span className="text-2xl font-bold text-[hsl(350,80%,55%)]">${calculateTotal().toLocaleString()}</span>
                  </div>
                  <Button 
                    className="w-full bg-gradient-to-r from-[hsl(350,100%,80%)] to-[hsl(186,100%,80%)] text-gray-900 hover:from-[hsl(350,100%,75%)] hover:to-[hsl(186,100%,75%)]" 
                    size="lg" 
                    onClick={handleBooking}
                  >
                    {isSpanish ? 'Proceder al Pago' : 'Proceed to Payment'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};
