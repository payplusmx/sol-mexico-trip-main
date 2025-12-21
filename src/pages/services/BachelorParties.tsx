import React from 'react';
import { Navbar } from '@/components/Navbar';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { PartyPopper, Users, Music, Martini, ArrowRight, Phone, Mail, CheckCircle } from 'lucide-react';

export const BachelorParties = () => {
  return (
    <div className="min-h-screen bg-white">
      
      
      {/* Hero Section */}
      <section className="relative h-[70vh] md:h-[80vh] bg-gradient-to-br from-amber-900 to-amber-700">
        <div className="absolute inset-0 bg-black/50" />
        <div 
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage: 'url(https://images.unsplash.com/photo-1530103862676-de8c9debad1d?w=1920&q=80)',
          }}
        />
        <div className="relative z-10 container mx-auto px-4 h-full flex items-center">
          <div className="max-w-3xl text-white">
            <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold mb-6 leading-tight">
              Epic Bachelor & Bachelorette Parties
            </h1>
            <p className="text-xl md:text-2xl mb-8 text-white/90">
              Unforgettable celebrations with custom VIP party packages
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <Button size="lg" className="text-lg px-8 py-6 bg-red-600 hover:bg-red-700">
                Plan Party <ArrowRight className="ml-2" />
              </Button>
              <Button size="lg" variant="outline" className="text-lg px-8 py-6 bg-white text-black hover:bg-gray-100">
                <Phone className="mr-2" /> 24/7 Concierge
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-16 md:py-24 bg-gray-50">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-5xl font-bold mb-4">The Ultimate Send-Off</h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Everything you need for an legendary celebration
            </p>
          </div>
          
          <div className="grid md:grid-cols-4 gap-8">
            {[
              { icon: PartyPopper, title: 'VIP Access', desc: 'Skip lines at top clubs' },
              { icon: Users, title: 'Group Packages', desc: 'Rates for 8+ people' },
              { icon: Music, title: 'Entertainment', desc: 'DJs, shows & activities' },
              { icon: Martini, title: 'Open Bars', desc: 'Premium drink packages' },
            ].map((feature, i) => (
              <Card key={i} className="border-0 shadow-lg hover:shadow-xl transition-shadow">
                <CardContent className="p-8 text-center">
                  <feature.icon className="w-16 h-16 mx-auto mb-4 text-amber-600" />
                  <h3 className="text-2xl font-bold mb-2">{feature.title}</h3>
                  <p className="text-gray-600">{feature.desc}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Packages Section */}
      <section className="py-16 md:py-24">
        <div className="container mx-auto px-4">
          <h2 className="text-3xl md:text-5xl font-bold text-center mb-16">Party Packages</h2>
          
          <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
            {[
              {
                name: 'Party Starter',
                size: '8-12 people',
                price: '$2,499',
                features: ['2 Nights Hotel', 'Club Entry (2 nights)', 'Private Transportation', 'Welcome Drinks', 'Party Host']
              },
              {
                name: 'All Out',
                size: '10-16 people',
                price: '$4,999',
                features: ['3 Nights Hotel', 'VIP Tables (3 nights)', 'Yacht Party', 'Beach Club Access', 'Open Bar', 'Professional Photos'],
                featured: true
              },
              {
                name: 'Legendary',
                size: '15-25 people',
                price: '$9,999',
                features: ['4 Nights Villa', 'Ultra VIP Access', 'Private Jet Ski Tour', 'Chef & Butler', 'Unlimited Premium Bar', 'Videographer']
              },
            ].map((pkg, i) => (
              <Card key={i} className={`overflow-hidden ${pkg.featured ? 'border-4 border-amber-600 shadow-2xl scale-105' : 'shadow-lg'} transition-shadow`}>
                {pkg.featured && (
                  <div className="bg-amber-600 text-white text-center py-2 font-bold">
                    BEST VALUE
                  </div>
                )}
                <CardContent className="p-8">
                  <h3 className="text-3xl font-bold mb-2">{pkg.name}</h3>
                  <p className="text-gray-600 mb-6">{pkg.size}</p>
                  <div className="text-4xl font-bold text-amber-600 mb-8">{pkg.price}</div>
                  <ul className="space-y-3 mb-8">
                    {pkg.features.map((item, j) => (
                      <li key={j} className="flex items-start text-gray-700">
                        <CheckCircle className="w-5 h-5 text-green-600 mr-2 flex-shrink-0 mt-0.5" />
                        {item}
                      </li>
                    ))}
                  </ul>
                  <Button className="w-full" size="lg" variant={pkg.featured ? "default" : "outline"}>
                    Book Now
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 md:py-24 bg-gradient-to-r from-amber-900 to-amber-700 text-white">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl md:text-5xl font-bold mb-6">Let's Make History</h2>
          <p className="text-xl md:text-2xl mb-8 max-w-3xl mx-auto">
            Create memories that will last a lifetime
          </p>
          <Button size="lg" className="text-lg px-8 py-6 bg-white text-amber-900 hover:bg-gray-100">
            <Mail className="mr-2" /> Get Custom Package
          </Button>
        </div>
      </section>

      <footer className="bg-gray-900 text-white py-12">
        <div className="container mx-auto px-4 text-center">
          <p className="text-gray-400">Â© 2025 Orgazum911 Travel.All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
};
export default BachelorParties;

