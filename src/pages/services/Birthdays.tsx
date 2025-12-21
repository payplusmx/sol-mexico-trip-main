import React from 'react';
import { Navbar } from '@/components/Navbar';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Cake, PartyPopper, Gift, Music, ArrowRight, Phone, Mail, CheckCircle } from 'lucide-react';

export const Birthdays = () => {
  return (
    <div className="min-h-screen bg-white">
      
      
      {/* Hero Section */}
      <section className="relative h-[70vh] md:h-[80vh] bg-gradient-to-br from-purple-900 to-purple-700">
        <div className="absolute inset-0 bg-black/40" />
        <div 
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage: 'url(https://images.unsplash.com/photo-1530103862676-de8c9debad1d?w=1920&q=80)',
          }}
        />
        <div className="relative z-10 container mx-auto px-4 h-full flex items-center">
          <div className="max-w-3xl text-white">
            <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold mb-6 leading-tight">
              Unforgettable Birthday Celebrations
            </h1>
            <p className="text-xl md:text-2xl mb-8 text-white/90">
              Memorable birthday parties with entertainment and catering in Mexico
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <Button size="lg" className="text-lg px-8 py-6 bg-red-600 hover:bg-red-700">
                Plan Birthday <ArrowRight className="ml-2" />
              </Button>
              <Button size="lg" variant="outline" className="text-lg px-8 py-6 bg-white text-black hover:bg-gray-100">
                <Phone className="mr-2" /> Party Planner
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-16 md:py-24 bg-gray-50">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-5xl font-bold mb-4">Make It Legendary</h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              From intimate dinners to epic beach parties
            </p>
          </div>
          
          <div className="grid md:grid-cols-4 gap-8">
            {[
              { icon: Cake, title: 'Custom Cakes', desc: 'Designer birthday cakes' },
              { icon: PartyPopper, title: 'Themed Parties', desc: 'Any theme you imagine' },
              { icon: Gift, title: 'Surprise Planning', desc: 'We coordinate everything' },
              { icon: Music, title: 'Entertainment', desc: 'DJs, bands & performers' },
            ].map((feature, i) => (
              <Card key={i} className="border-0 shadow-lg hover:shadow-xl transition-shadow">
                <CardContent className="p-8 text-center">
                  <feature.icon className="w-16 h-16 mx-auto mb-4 text-purple-600" />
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
          <h2 className="text-3xl md:text-5xl font-bold text-center mb-16">Birthday Packages</h2>
          
          <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
            {[
              {
                name: 'Classic',
                guests: 'Up to 20 guests',
                price: '$1,299',
                features: ['Private Venue', 'Catering & Bar', 'Custom Cake', 'Decorations', 'Music Playlist']
              },
              {
                name: 'VIP',
                guests: 'Up to 40 guests',
                price: '$2,799',
                features: ['Premium Venue', 'Full Open Bar', 'Designer Cake', 'Professional DJ', 'Photo Booth', 'Party Host'],
                featured: true
              },
              {
                name: 'Ultimate',
                guests: 'Up to 75 guests',
                price: '$5,499',
                features: ['Exclusive Resort Access', 'Unlimited Premium Bar', 'Multi-Tier Cake', 'Live Band', 'Fireworks', 'Professional Photography']
              },
            ].map((pkg, i) => (
              <Card key={i} className={`overflow-hidden ${pkg.featured ? 'border-4 border-purple-600 shadow-2xl scale-105' : 'shadow-lg'} transition-shadow`}>
                {pkg.featured && (
                  <div className="bg-purple-600 text-white text-center py-2 font-bold">
                    BEST PARTY
                  </div>
                )}
                <CardContent className="p-8">
                  <h3 className="text-3xl font-bold mb-2">{pkg.name}</h3>
                  <p className="text-gray-600 mb-6">{pkg.guests}</p>
                  <div className="text-4xl font-bold text-purple-600 mb-8">{pkg.price}</div>
                  <ul className="space-y-3 mb-8">
                    {pkg.features.map((item, j) => (
                      <li key={j} className="flex items-start text-gray-700">
                        <CheckCircle className="w-5 h-5 text-green-600 mr-2 flex-shrink-0 mt-0.5" />
                        {item}
                      </li>
                    ))}
                  </ul>
                  <Button className="w-full" size="lg" variant={pkg.featured ? "default" : "outline"}>
                    Book Party
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Gallery Section */}
      <section className="py-16 md:py-24 bg-gray-50">
        <div className="container mx-auto px-4">
          <h2 className="text-3xl md:text-5xl font-bold text-center mb-16">Party Ideas & Themes</h2>
          
          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                theme: 'Beach Bonfire Party',
                image: 'https://images.unsplash.com/photo-1519671482749-fd09be7ccebf?w=800&q=80',
                description: 'Sunset celebration on the beach with bonfire'
              },
              {
                theme: 'Yacht Club Party',
                image: 'https://images.unsplash.com/photo-1567899378494-47b22a2ae96a?w=800&q=80',
                description: 'Sail away with your closest friends'
              },
              {
                theme: 'Pool Party Extravaganza',
                image: 'https://images.unsplash.com/photo-1555086156-e286e6e7e6ad?w=800&q=80',
                description: 'Ultimate pool party with DJ and cocktails'
              },
            ].map((idea, i) => (
              <Card key={i} className="overflow-hidden shadow-lg hover:shadow-2xl transition-shadow">
                <div 
                  className="h-64 bg-cover bg-center"
                  style={{ backgroundImage: `url(${idea.image})` }}
                />
                <CardContent className="p-6">
                  <h3 className="text-2xl font-bold mb-2">{idea.theme}</h3>
                  <p className="text-gray-600 mb-4">{idea.description}</p>
                  <Button className="w-full" variant="outline">Learn More</Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 md:py-24 bg-gradient-to-r from-purple-900 to-purple-700 text-white">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl md:text-5xl font-bold mb-6">Make This Birthday One to Remember</h2>
          <p className="text-xl md:text-2xl mb-8 max-w-3xl mx-auto">
            Let's create the party of the year together
          </p>
          <Button size="lg" className="text-lg px-8 py-6 bg-white text-purple-900 hover:bg-gray-100">
            <Mail className="mr-2" /> Start Planning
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
export default Birthdays;

