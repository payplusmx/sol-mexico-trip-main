import React, { useState, useEffect } from 'react';
import { PackageCard } from '@/components/PackageCard';
import { Language } from '@/lib/i18n';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card } from '@/components/ui/card';
import { supabase } from '@/integrations/supabase/client';
import { Skeleton } from '@/components/ui/skeleton';
import { AlertCircle, Package as PackageIcon } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

interface PackagesProps {
  language: Language;
}

interface Package {
  id: string;
  title: string;
  description: string | null;
  destination_id: string | null;
  type: string | null;
  price: number;
  duration: number;
  image_url: string | null;
  destinations?: {
    id: string;
    name: string;
    state: string;
  };
}

interface Destination {
  id: string;
  name:  string;
  state: string;
}

export const Packages = ({ language }: PackagesProps) => {
  const [packages, setPackages] = useState<Package[]>([]);
  const [filteredPackages, setFilteredPackages] = useState<Package[]>([]);
  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedDestination, setSelectedDestination] = useState('All');
  const [selectedType, setSelectedType] = useState('All');
  const [maxPrice, setMaxPrice] = useState(5000);

  const isSpanish = language === 'es';

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);

        console.log('Starting to fetch packages and destinations...');

        // Fetch packages with destinations join
        const { data:  packagesData, error: packagesError } = await supabase
          .from('packages')
          .select(`
            *,
            destinations (
              id,
              name,
              state
            )
          `)
          .eq('visible', true)
          .order('created_at', { ascending: false });

        if (packagesError) {
          console.error('Packages error:', packagesError);
          throw new Error(`Packages:  ${packagesError.message}`);
        }

        console.log('Packages data:', packagesData);

        // Fetch destinations
        const { data: destinationsData, error: destinationsError } = await supabase
          .from('destinations')
          .select('*')
          .order('name');

        if (destinationsError) {
          console.error('Destinations error:', destinationsError);
          throw new Error(`Destinations: ${destinationsError.message}`);
        }

        console.log('Destinations data:', destinationsData);

        setPackages(packagesData || []);
        setFilteredPackages(packagesData || []);
        setDestinations(destinationsData || []);

        if (! packagesData || packagesData.length === 0) {
          setError(isSpanish ? 'No hay paquetes disponibles' : 'No packages available');
        }
      } catch (error:  any) {
        console.error('Fetch error:', error);
        setError(error.message || (isSpanish ? 'Error al cargar paquetes' :  'Error loading packages'));
      } finally {
        setLoading(false);
      }
    };

    fetchData();

    // Real-time subscription for packages with destinations
    const packagesSubscription = supabase
      .channel('packages-changes')
      .on(
        'postgres_changes',
        {
          event:  '*',
          schema: 'public',
          table: 'packages',
          filter: 'visible=eq.true'
        },
        async (payload) => {
          console.log('Real-time update:', payload);

          // Fetch the complete package with destination
          const { data: updatedPackage } = await supabase
            . from('packages')
            .select(`
              *,
              destinations (
                id,
                name,
                state
              )
            `)
            .eq('id', payload.new?.id || payload.old?.id)
            .single();

          if (payload.eventType === 'INSERT' && updatedPackage) {
            setPackages(prev => [updatedPackage as Package, ...prev]);
          } else if (payload.eventType === 'UPDATE' && updatedPackage) {
            setPackages(prev =>
              prev.map(pkg => pkg.id === updatedPackage.id ? updatedPackage as Package : pkg)
            );
          } else if (payload.eventType === 'DELETE') {
            setPackages(prev => prev.filter(pkg => pkg.id !== payload.old.id));
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(packagesSubscription);
    };
  }, [isSpanish]);

  useEffect(() => {
    applyFilters(selectedDestination, selectedType, maxPrice);
  }, [packages, selectedDestination, selectedType, maxPrice]);

  const applyFilters = (destination: string, type:  string, price: number) => {
    let filtered = packages;

    if (destination !== 'All') {
      filtered = filtered.filter((pkg) =>
        pkg.destinations?.state === destination || pkg.destinations?.name === destination
      );
    }

    if (type !== 'All') {
      filtered = filtered.filter((pkg) => pkg.type?.toLowerCase() === type.toLowerCase());
    }

    filtered = filtered.filter((pkg) => pkg.price <= price);

    setFilteredPackages(filtered);
  };

  const handleDestinationChange = (value: string) => {
    setSelectedDestination(value);
  };

  const handleTypeChange = (value: string) => {
    setSelectedType(value);
  };

  const handlePriceChange = (value: string) => {
    const price = parseInt(value);
    setMaxPrice(price);
  };

  const types = ['All', 'luxury', 'adventure', 'cultural'];
  const uniqueDestinations = Array.from(new Set(destinations.map(d => d.state))).sort();

  return (
    <div className="min-h-screen bg-gradient-to-br from-[hsl(350,50%,97%)] to-[hsl(186,50%,97%)]">
      {/* Hero Section */}
      <div className="bg-gradient-to-r from-[hsl(350,100%,88%)] via-[hsl(350,80%,90%)] to-[hsl(186,100%,88%)] py-16 md:py-20">
        <div className="container mx-auto px-4">
          <div className="text-center">
            <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
              {isSpanish ? 'Paquetes de Viaje' : 'Travel Packages'}
            </h1>
            <p className="text-lg md:text-xl text-gray-700 max-w-2xl mx-auto">
              {isSpanish
                ? 'Encuentra el paquete perfecto para tu prÃ³xima aventura en MÃ©xico'
                : 'Find the perfect package for your next adventure in Mexico'}
            </p>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-12">
        {/* Filters */}
        <Card className="p-6 mb-8 shadow-lg border-2 border-[hsl(350,40%,90%)] bg-white">
          <div className="grid grid-cols-1 md: grid-cols-3 gap-6">
            {/* Destination Filter */}
            <div className="space-y-2">
              <Label className="text-gray-900 font-semibold">{isSpanish ? 'Destino' : 'Destination'}</Label>
              <Select value={selectedDestination} onValueChange={handleDestinationChange}>
                <SelectTrigger className="bg-white border-[hsl(350,40%,85%)] hover:border-[hsl(350,60%,70%)] transition-colors">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-white border-[hsl(350,40%,85%)] z-50">
                  <SelectItem value="All">{isSpanish ? 'Todos' : 'All'}</SelectItem>
                  {uniqueDestinations.map((dest) => (
                    <SelectItem key={dest} value={dest}>{dest}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Type Filter */}
            <div className="space-y-2">
              <Label className="text-gray-900 font-semibold">{isSpanish ?  'Tipo' : 'Type'}</Label>
              <Select value={selectedType} onValueChange={handleTypeChange}>
                <SelectTrigger className="bg-white border-[hsl(186,40%,85%)] hover:border-[hsl(186,60%,70%)] transition-colors">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-white border-[hsl(186,40%,85%)] z-50">
                  {types.map((type) => (
                    <SelectItem key={type} value={type}>
                      {type === 'All'
                        ? isSpanish ? 'Todos' : 'All'
                        : type.charAt(0).toUpperCase() + type.slice(1)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Price Filter */}
            <div className="space-y-2">
              <Label className="text-gray-900 font-semibold">
                {isSpanish ? 'Precio MÃ¡ximo' : 'Max Price'}: <span className="text-[hsl(350,80%,50%)]">${maxPrice}</span>
              </Label>
              <Input
                type="range"
                min="500"
                max="5000"
                step="100"
                value={maxPrice}
                onChange={(e) => handlePriceChange(e.target.value)}
                className="cursor-pointer accent-[hsl(350,80%,60%)]"
              />
            </div>
          </div>
        </Card>

        {/* Error Alert */}
        {error && (
          <Alert variant="destructive" className="mb-6">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>{isSpanish ? 'Error' : 'Error'}</AlertTitle>
            <AlertDescription>
              {error}
              <br />
              <span className="text-xs mt-2 block">
                {isSpanish 
                  ? 'Verifica que las tablas existan en Supabase.' 
                  : 'Check that tables exist in Supabase.'}
              </span>
            </AlertDescription>
          </Alert>
        )}

        {/* Results Count */}
        <div className="mb-6 text-gray-600 font-medium">
          {isSpanish
            ? `${filteredPackages.length} paquetes encontrados`
            : `${filteredPackages.length} packages found`}
        </div>

        {/* Package Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <Card key={i} className="overflow-hidden">
                <Skeleton className="h-48 w-full" />
                <div className="p-5 space-y-3">
                  <Skeleton className="h-6 w-3/4" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-10 w-full" />
                </div>
              </Card>
            ))}
          </div>
        ) : filteredPackages.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredPackages.map((pkg) => (
              <PackageCard
                key={pkg.id}
                id={pkg.id}
                title={pkg.title}
                description={pkg.description || ''}
                destination={pkg.destinations?.name || pkg.destinations?.state || 'Unknown'}
                type={pkg.type || 'Package'}
                price={pkg.price}
                duration={pkg.duration}
                imageUrl={pkg.image_url || 'https://images.unsplash.com/photo-1518638150340-f706e86654de?w=800'}
                language={language}
              />
            ))}
          </div>
        ) : (
          <Card className="p-16">
            <div className="text-center">
              <PackageIcon className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <p className="text-xl text-gray-600 mb-2">
                {isSpanish
                  ?  'No se encontraron paquetes'
                  : 'No packages found'}
              </p>
              <p className="text-gray-500">
                {isSpanish
                  ? 'Intenta ajustar los filtros o verifica que los datos existan en la base de datos'
                  : 'Try adjusting the filters or verify that data exists in the database'}
              </p>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
};
