import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { PackageCard } from '@/components/PackageCard';
import { HeroSearch } from '@/components/HeroSearch';
import { Language } from '@/lib/i18n';
import { supabase } from '@/integrations/supabase/client';

interface HomeProps {
  language: Language;
}

interface Package {
  id: string;
  title:  string;
  description: string | null;
  destination_id:  string | null;
  type:  string | null;
  price:  number;
  duration: number;
  image_url: string | null;
  destinations?: {
    name: string;
    state: string;
  };
}

export const Home = ({ language }: HomeProps) => {
  const [featuredPackages, setFeaturedPackages] = useState<Package[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchFeaturedPackages = async () => {
      try {
        const { data, error } = await supabase
          .from('packages')
          .select(
            `
            *,
            destinations: destination_id (
              name,
              state
            )
          `
          )
          .eq('visible', true)
          .limit(3);

        if (error) throw error;

        const safeData: Package[] = (data || []).map((pkg: any) => {
          const dest =
            pkg?.destinations &&
            typeof pkg.destinations === 'object' &&
            ! ('error' in pkg.destinations)
              ? {
                  name: pkg.destinations?.name ?? '',
                  state: pkg.destinations?.state ?? '',
                }
              : undefined;

          return {
            id: pkg.id,
            title: pkg.title,
            description: pkg.description,
            destination_id: pkg.destination_id,
            type:  pkg.type,
            price: pkg.price,
            duration: pkg.duration,
            image_url: pkg.image_url,
            destinations: dest,
          };
        });

        setFeaturedPackages(safeData);
      } catch (error) {
        console.error('Error fetching packages:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchFeaturedPackages();
  }, []);

  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section */}
      <section className="bg-gradient-to-r from-[hsl(350,100%,88%)] via-[hsl(350,80%,90%)] to-[hsl(186,100%,88%)] py-16 md:py-20">
        <div className="max-w-7xl mx-auto px-4 sm: px-6 lg:px-8">
          <div className="text-center mb-10">
            <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold mb-4 text-gray-900">
              Escape Ordinary.Discover Elevated Travel.</h1>
            <p className="text-base md:text-lg text-gray-700 max-w-2xl mx-auto mb-6">
              Exclusive getaways for adults only.</p>
           <Button
  asChild
  size="default"
  className="bg-gradient-to-r from-[hsl(350,100%,80%)] to-[hsl(186,100%,80%)] text-gray-900 font-semibold hover:from-[hsl(350,100%,75%)] hover:to-[hsl(186,100%,75%)] px-6 py-2 shadow-md hover:shadow-lg transition-all border-0"
>
  <Link to="/explore">Explore Now</Link>
</Button>
          </div>

          {/* Search Module */}
          <HeroSearch language={language} />
        </div>
      </section>

      {/* Promotional Banners */}
      <section className="py-12 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm: px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white border-2 border-[hsl(350,40%,90%)] rounded-xl p-8 text-center shadow-sm hover:shadow-md hover:border-[hsl(186,60%,80%)] transition-all">
              <h3 className="text-2xl font-bold mb-3 text-gray-900">Fall Fiesta Sale</h3>
              <p className="text-xl font-semibold mb-2 text-[hsl(350,80%,60%)]">Save up to 60%</p>
              <p className="text-sm text-gray-600">Limited time offer on select destinations</p>
            </div>
            <div className="bg-white border-2 border-[hsl(350,40%,90%)] rounded-xl p-8 text-center shadow-sm hover:shadow-md hover:border-[hsl(186,60%,80%)] transition-all">
              <h3 className="text-2xl font-bold mb-3 text-gray-900">Nearby Hotel Sale</h3>
              <p className="text-xl font-semibold mb-2 text-[hsl(186,80%,40%)]">Exclusive Deals</p>
              <p className="text-sm text-gray-600">Book Now and save on premium stays</p>
            </div>
            <div className="bg-white border-2 border-[hsl(350,40%,90%)] rounded-xl p-8 text-center shadow-sm hover:shadow-md hover:border-[hsl(186,60%,80%)] transition-all">
              <h3 className="text-2xl font-bold mb-3 text-gray-900">Long Stay Deal</h3>
              <p className="text-xl font-semibold mb-2 text-[hsl(350,80%,60%)]">Stay longer & save more</p>
              <p className="text-sm text-gray-600">Extended booking discounts available</p>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Packages */}
      <section className="py-16 bg-gradient-to-br from-[hsl(350,50%,97%)] to-[hsl(186,50%,97%)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">Featured Packages</h2>
            <p className="text-base md:text-lg text-gray-600 max-w-2xl mx-auto">
              Discover our most popular offers with real pricing and verified reviews
            </p>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-96 bg-[hsl(350,30%,95%)] animate-pulse rounded-lg" />
              ))}
            </div>
          ) : featuredPackages.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {featuredPackages.map((pkg) => (
                <PackageCard
                  key={pkg.id}
                  id={pkg.id}
                  title={pkg.title}
                  description={pkg.description || ''}
                  destination={pkg.destinations?.name || pkg.destinations?.state || ''}
                  type={pkg.type || 'Package'}
                  price={pkg.price}
                  duration={pkg.duration}
                  imageUrl={pkg.image_url || ''}
                  language={language}
                />
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <p className="text-gray-500">No packages available</p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
