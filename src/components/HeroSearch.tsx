import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Hotel, Plane, Home, MapPin, Package, Calendar, Star } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Language } from '@/lib/i18n';
import { Card } from '@/components/ui/card';
import { supabase } from '@/integrations/supabase/client';

interface HeroSearchProps {
  language: Language;
}

type Item = {
  id?: string;
  name: string;
  desc: string;
  price?: number | null;
  image?: string | null;
  href?: string;
};

// Reusable gradient button classes
const gradientButtonClass =
  'bg-gradient-to-r from-[hsl(350,100%,80%)] to-[hsl(186,100%,80%)] text-gray-900 font-semibold hover:from-[hsl(350,100%,75%)] hover:to-[hsl(186,100%,75%)] border-0 shadow-md hover:shadow-lg transition-all';

export const HeroSearch = ({ language }: HeroSearchProps) => {
  const [activeTab, setActiveTab] = useState('hotels');
  const [packagesData, setPackagesData] = useState<any[]>([]);
  const [eventsData, setEventsData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Fetch packages once
  useEffect(() => {
    let isMounted = true;
    (async () => {
      const { data, error } = await supabase
        .from('packages')
        .select('id, title, description, type, price, duration, image_url, visible')
        .eq('visible', true)
        .order('created_at', { ascending: false })
        .limit(12);
      if (!isMounted) return;
      if (error) console.error('Packages fetch error (HeroSearch):', error);
      setPackagesData(data || []);
      setLoading(false);
    })();
    return () => {
      isMounted = false;
    };
  }, []);

  // Fetch events once (Orgazum events tab)
  useEffect(() => {
    let isMounted = true;
    (async () => {
      const { data, error } = await supabase
        .from('events')
        .select('id, title, description, price, image_url, visible')
        .eq('visible', true)
        .order('created_at', { ascending: false })
        .limit(12);
      if (!isMounted) return;
      if (error) console.error('Events fetch error (HeroSearch):', error);
      setEventsData(data || []);
    })();
    return () => {
      isMounted = false;
    };
  }, []);

  const toCard = (item: any): Item => ({
    id: item.id,
    name: item.title ?? 'Package',
    desc: item.description ?? '',
    price: item.price,
    image: item.image_url,
    href: item.id ? `/packages/${item.id}` : '/packages',
  });

  const hotelsCards = useMemo(() => {
    const filtered = packagesData.filter(
      (p) => typeof p.type === 'string' && p.type.toLowerCase().includes('hotel')
    );
    if (filtered.length > 0) return filtered.map(toCard);
    return [
      { name: 'Luxury Beach Resort', desc: 'Adults only resort', price: 150, href: '/packages' },
      { name: 'Downtown Boutique Hotel', desc: 'Adults only resort', price: 200, href: '/packages' },
      { name: 'Spa & Wellness Retreat', desc: 'Adults only resort', price: 250, href: '/packages' },
    ];
  }, [packagesData]);

  const airbnbCards = useMemo(() => {
    const filtered = packagesData.filter(
      (p) => typeof p.type === 'string' && p.type.toLowerCase().includes('airbnb')
    );
    if (filtered.length > 0) return filtered.map(toCard);
    return [
      { name: 'Oceanfront Villa', desc: 'Entire home • 3 beds', price: 200, href: '/packages' },
      { name: 'Private Penthouse', desc: 'Entire home • 4 beds', price: 275, href: '/packages' },
      { name: 'Secluded Cabin', desc: 'Entire home • 3 beds', price: 350, href: '/packages' },
    ];
  }, [packagesData]);

  const packagesCards = useMemo(() => {
    const filtered = packagesData.filter(
      (p) =>
        !p.type || // if type missing, still show
        (typeof p.type === 'string' && p.type.toLowerCase().includes('package'))
    );
    if (filtered.length > 0) return filtered.map(toCard);
    return [
      { name: 'Romantic Getaway', desc: '5 days / 4 nights', price: 1200, href: '/packages' },
      { name: 'Luxury Spa Package', desc: '5 days / 4 nights', price: 1500, href: '/packages' },
      { name: 'Adventure & Relaxation', desc: '5 days / 4 nights', price: 1800, href: '/packages' },
    ];
  }, [packagesData]);

  const eventsCards = useMemo(() => {
    if (eventsData.length > 0) {
      return eventsData.map((e) => ({
        id: e.id,
        name: e.title ?? 'Event',
        desc: e.description ?? '',
        price: e.price,
        image: e.image_url,
        href: e.id ? `/events/${e.id}` : '/events',
      }));
    }
    return [
      { name: 'Bachelor Party Package', desc: 'VIP events & activities', price: 800, href: '/events' },
      { name: 'Bachelorette Getaway', desc: 'Spa, beach & events', price: 1000, href: '/events' },
      { name: 'Romantic Escape', desc: 'Couples retreat & fine dining', price: 1200, href: '/events' },
    ];
  }, [eventsData]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    console.log('Search submitted for:', activeTab);
  };

  return (
    <div className="w-full max-w-5xl mx-auto">
      <Card className="bg-white rounded-2xl shadow-elevated p-6 border-[hsl(350,40%,90%)]">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid grid-cols-3 md:grid-cols-5 w-full mb-6 h-auto gap-2 bg-gradient-to-r from-[hsl(350,50%,95%)] to-[hsl(186,50%,95%)] p-1.5">
            <TabsTrigger value="hotels" className="gap-2 py-2.5 text-xs md:text-sm data-[state=active]:bg-white data-[state=active]:shadow-sm">
              <Hotel className="w-4 h-4" />
              <span className="hidden sm:inline">Hotels</span>
            </TabsTrigger>
            <TabsTrigger value="flights" className="gap-2 py-2.5 text-xs md:text-sm data-[state=active]:bg-white data-[state=active]:shadow-sm">
              <Plane className="w-4 h-4" />
              <span className="hidden sm:inline">Flights</span>
            </TabsTrigger>
            <TabsTrigger value="airbnb" className="gap-2 py-2.5 text-xs md:text-sm data-[state=active]:bg-white data-[state=active]:shadow-sm">
              <Home className="w-4 h-4" />
              <span className="hidden sm:inline">Airbnbs</span>
            </TabsTrigger>
            <TabsTrigger value="packages" className="gap-2 py-2.5 text-xs md:text-sm data-[state=active]:bg-white data-[state=active]:shadow-sm">
              <Package className="w-4 h-4" />
              <span className="hidden sm:inline">Packages</span>
            </TabsTrigger>
            <TabsTrigger value="nightlife" className="gap-2 py-2.5 text-xs md:text-sm data-[state=active]:bg-white data-[state=active]:shadow-sm">
              <Calendar className="w-4 h-4" />
              <span className="hidden sm:inline">Orgazum events</span>
            </TabsTrigger>
          </TabsList>

          {/* Hotels */}
          <TabsContent value="hotels">
            <form onSubmit={handleSearch} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-6 gap-3">
                <div className="md:col-span-2">
                  <Input placeholder="Destination" className="h-12 text-base border-[hsl(350,40%,90%)] focus:border-[hsl(186,60%,70%)]" />
                </div>
                <div>
                  <Input type="date" className="h-12 text-base border-[hsl(350,40%,90%)] focus:border-[hsl(186,60%,70%)]" />
                </div>
                <div>
                  <Input type="date" className="h-12 text-base border-[hsl(350,40%,90%)] focus:border-[hsl(186,60%,70%)]" />
                </div>
                <div>
                  <Input type="number" min="1" defaultValue="1" placeholder="Rooms" className="h-12 text-base border-[hsl(350,40%,90%)] focus:border-[hsl(186,60%,70%)]" />
                </div>
                <div>
                  <Input type="number" min="1" defaultValue="2" placeholder="Adults" className="h-12 text-base border-[hsl(350,40%,90%)] focus:border-[hsl(186,60%,70%)]" />
                </div>
              </div>
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-4">
                  <label className="flex items-center gap-2 text-sm cursor-pointer">
                    <Checkbox />
                    <span>I'm traveling for work</span>
                  </label>
                  <div className="flex items-center gap-2">
                    <Star className="w-4 h-4 text-[hsl(350,80%,65%)]" />
                    <select className="border border-[hsl(350,40%,90%)] rounded-md px-3 py-2 bg-white h-10 text-sm focus:border-[hsl(186,60%,70%)] outline-none">
                      <option value="">Star Rating</option>
                      <option value="5">5 stars</option>
                      <option value="4">4+ stars</option>
                      <option value="3">3+ stars</option>
                    </select>
                  </div>
                </div>
                <Button type="submit" size="default" className={`w-full sm:w-auto px-6 ${gradientButtonClass}`}>
                  Search
                </Button>
              </div>
            </form>

            <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
              {hotelsCards.map((item, i) => (
                <Card key={item.id ?? i} className="p-4 hover:shadow-md transition-shadow border-[hsl(350,40%,90%)] hover:border-[hsl(186,60%,80%)]">
                  <div className="aspect-video bg-gradient-to-br from-[hsl(350,50%,95%)] to-[hsl(186,50%,95%)] rounded-md mb-3 overflow-hidden">
                    {item.image && <img src={item.image} alt={item.name} className="w-full h-full object-cover" />}
                  </div>
                  <h4 className="font-semibold mb-1 text-gray-900">{item.name}</h4>
                  <p className="text-sm text-gray-600 mb-2">{item.desc}</p>
                  <div className="flex items-center gap-1 mb-2">
                    {[...Array(5)].map((_, j) => (
                      <Star key={j} className="w-3 h-3 fill-[hsl(350,80%,70%)] text-[hsl(350,80%,70%)]" />
                    ))}
                    <span className="text-xs text-gray-500 ml-1">(4.8)</span>
                  </div>
                  <p className="text-lg font-bold text-[hsl(350,80%,55%)] mb-2">
                    {item.price ? `$${item.price}/night` : 'Contact for pricing'}
                  </p>
                  <Button asChild size="sm" className={`w-full ${gradientButtonClass}`}>
                    <Link to={item.href ?? '/packages'}>Book Now</Link>
                  </Button>
                </Card>
              ))}
            </div>
          </TabsContent>

          {/* Flights (still static; adjust to your data source if available) */}
          <TabsContent value="flights">
            <form onSubmit={handleSearch} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <Input placeholder="From" className="h-12 text-base border-[hsl(350,40%,90%)] focus:border-[hsl(186,60%,70%)]" />
                <Input placeholder="To" className="h-12 text-base border-[hsl(350,40%,90%)] focus:border-[hsl(186,60%,70%)]" />
                <Input type="date" className="h-12 text-base border-[hsl(350,40%,90%)] focus:border-[hsl(186,60%,70%)]" />
                <Input type="date" className="h-12 text-base border-[hsl(350,40%,90%)] focus:border-[hsl(186,60%,70%)]" />
              </div>
              <div className="flex justify-end">
                <Button type="submit" size="default" className={`px-6 ${gradientButtonClass}`}>Search Flights</Button>
              </div>
            </form>

            <div className="mt-6 space-y-3">
              {['Miami → Cancún', 'Los Angeles → Cabo', 'New York → Tulum'].map((route, i) => (
                <Card key={i} className="p-4 hover:shadow-md transition-shadow border-[hsl(350,40%,90%)] hover:border-[hsl(186,60%,80%)]">
                  <div className="flex justify-between items-center">
                    <div>
                      <h4 className="font-semibold text-gray-900">{route}</h4>
                      <p className="text-sm text-gray-600">Direct • 3h {20 + i * 10}m</p>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-bold text-[hsl(350,80%,55%)]">${250 + i * 50}</p>
                      <Button size="sm" className={`mt-2 ${gradientButtonClass}`}>Select</Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </TabsContent>

          {/* Airbnbs */}
          <TabsContent value="airbnb">
            <form onSubmit={handleSearch} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <div className="md:col-span-2">
                  <Input placeholder="Destination" className="h-12 text-base border-[hsl(350,40%,90%)] focus:border-[hsl(186,60%,70%)]" />
                </div>
                <Input type="date" className="h-12 text-base border-[hsl(350,40%,90%)] focus:border-[hsl(186,60%,70%)]" />
                <Input type="number" min="1" defaultValue="2" placeholder="Guests" className="h-12 text-base border-[hsl(350,40%,90%)] focus:border-[hsl(186,60%,70%)]" />
              </div>
              <div className="flex justify-end">
                <Button type="submit" size="default" className={`px-6 ${gradientButtonClass}`}>Search Properties</Button>
              </div>
            </form>

            <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
              {airbnbCards.map((item, i) => (
                <Card key={item.id ?? i} className="p-4 hover:shadow-md transition-shadow border-[hsl(350,40%,90%)] hover:border-[hsl(186,60%,80%)]">
                  <div className="aspect-video bg-gradient-to-br from-[hsl(350,50%,95%)] to-[hsl(186,50%,95%)] rounded-md mb-3 overflow-hidden">
                    {item.image && <img src={item.image} alt={item.name} className="w-full h-full object-cover" />}
                  </div>
                  <h4 className="font-semibold mb-1 text-gray-900">{item.name}</h4>
                  <p className="text-sm text-gray-600 mb-2">{item.desc}</p>
                  <div className="flex items-center gap-1 mb-2">
                    {[...Array(5)].map((_, j) => (
                      <Star key={j} className="w-3 h-3 fill-[hsl(350,80%,70%)] text-[hsl(350,80%,70%)]" />
                    ))}
                    <span className="text-xs text-gray-500 ml-1">(4.9)</span>
                  </div>
                  <p className="text-lg font-bold text-[hsl(350,80%,55%)] mb-2">
                    {item.price ? `$${item.price}/night` : 'Contact for pricing'}
                  </p>
                  <Button asChild size="sm" className={`w-full ${gradientButtonClass}`}>
                    <Link to={item.href ?? '/packages'}>Book Now</Link>
                  </Button>
                </Card>
              ))}
            </div>
          </TabsContent>

          {/* Packages */}
          <TabsContent value="packages">
            <form onSubmit={handleSearch} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <div className="md:col-span-2">
                  <Input placeholder="Destination" className="h-12 text-base border-[hsl(350,40%,90%)] focus:border-[hsl(186,60%,70%)]" />
                </div>
                <Input type="date" className="h-12 text-base border-[hsl(350,40%,90%)] focus:border-[hsl(186,60%,70%)]" />
                <Input type="number" min="1" defaultValue="2" placeholder="Travelers" className="h-12 text-base border-[hsl(350,40%,90%)] focus:border-[hsl(186,60%,70%)]" />
              </div>
              <div className="flex justify-end">
                <Button type="submit" size="default" className={`px-6 ${gradientButtonClass}`}>Find Packages</Button>
              </div>
            </form>

            <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
              {packagesCards.map((item, i) => (
                <Card key={item.id ?? i} className="p-4 hover:shadow-md transition-shadow border-[hsl(350,40%,90%)] hover:border-[hsl(186,60%,80%)]">
                  <div className="aspect-video bg-gradient-to-br from-[hsl(350,50%,95%)] to-[hsl(186,50%,95%)] rounded-md mb-3 overflow-hidden">
                    {item.image && <img src={item.image} alt={item.name} className="w-full h-full object-cover" />}
                  </div>
                  <h4 className="font-semibold mb-1 text-gray-900">{item.name}</h4>
                  <p className="text-sm text-gray-600 mb-2">{item.desc}</p>
                  <div className="flex items-center gap-1 mb-2">
                    {[...Array(5)].map((_, j) => (
                      <Star key={j} className="w-3 h-3 fill-[hsl(350,80%,70%)] text-[hsl(350,80%,70%)]" />
                    ))}
                    <span className="text-xs text-gray-500 ml-1">(4.9)</span>
                  </div>
                  <p className="text-lg font-bold text-[hsl(350,80%,55%)] mb-2">
                    {item.price ? `$${item.price}` : 'Contact for pricing'}
                  </p>
                  <Button asChild size="sm" className={`w-full ${gradientButtonClass}`}>
                    <Link to={item.href ?? '/packages'}>View Details</Link>
                  </Button>
                </Card>
              ))}
            </div>
          </TabsContent>

          {/* Orgazum events / Nightlife */}
          <TabsContent value="nightlife">
            <form onSubmit={handleSearch} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <Input placeholder="Experience type" className="h-12 text-base border-[hsl(350,40%,90%)] focus:border-[hsl(186,60%,70%)]" />
                <Input placeholder="Destination" className="h-12 text-base border-[hsl(350,40%,90%)] focus:border-[hsl(186,60%,70%)]" />
                <Input type="date" className="h-12 text-base border-[hsl(350,40%,90%)] focus:border-[hsl(186,60%,70%)]" />
              </div>
              <div className="flex justify-end">
                <Button type="submit" size="default" className={`px-6 ${gradientButtonClass}`}>Search Orgazum events</Button>
              </div>
            </form>

            <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
              {eventsCards.map((item, i) => (
                <Card key={item.id ?? i} className="p-4 hover:shadow-md transition-shadow border-[hsl(350,40%,90%)] hover:border-[hsl(186,60%,80%)]">
                  <div className="aspect-video bg-gradient-to-br from-[hsl(350,50%,95%)] to-[hsl(186,50%,95%)] rounded-md mb-3 overflow-hidden">
                    {item.image && <img src={item.image} alt={item.name} className="w-full h-full object-cover" />}
                  </div>
                  <h4 className="font-semibold mb-1 text-gray-900">{item.name}</h4>
                  <p className="text-sm text-gray-600 mb-2">{item.desc}</p>
                  <div className="flex items-center gap-1 mb-2">
                    {[...Array(5)].map((_, j) => (
                      <Star key={j} className="w-3 h-3 fill-[hsl(350,80%,70%)] text-[hsl(350,80%,70%)]" />
                    ))}
                    <span className="text-xs text-gray-500 ml-1">(4.9)</span>
                  </div>
                  <p className="text-lg font-bold text-[hsl(350,80%,55%)] mb-2">
                    {item.price ? `$${item.price}/person` : 'Contact for pricing'}
                  </p>
                  <Button asChild size="sm" className={`w-full ${gradientButtonClass}`}>
                    <Link to={item.href ?? '/events'}>Get Quote</Link>
                  </Button>
                </Card>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </Card>
    </div>
  );
};