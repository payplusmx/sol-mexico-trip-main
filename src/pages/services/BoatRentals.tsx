import React from 'react';
import { Navbar } from '@/components/Navbar';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Anchor, Waves, Users, Sun, ArrowRight, Phone, Mail, CheckCircle } from 'lucide-react';

export const BoatRentals = () => {
  return (
    <div className="min-h-screen bg-white">
      
      
      {/* Hero Section */}
      <section className="relative h-[70vh] md:h-[80vh] bg-gradient-to-br from-cyan-900 to-cyan-700">
        <div className="absolute inset-0 bg-black/40" />
        <div 
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage: 'url(https://images.unsplash.com/photo-1567899378494-47b22a2ae96a?w=1920&q=80)',
          }}
        />
        <div className="relative z-10 container mx-auto px-4 h-full flex items-center">
          <div className="max-w-3xl text-white">
            <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold mb-6 leading-tight">
              Luxury Yacht & Boat Rentals
            </h1>
            <p className="text-xl md:text-2xl mb-8 text-white/90">
              Private tours along the stunning Mexican coastline
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <Button size="lg" className="text-lg px-8 py-6 bg-red-600 hover:bg-red-700">
                View Fleet <ArrowRight className="ml-2" />
              </Button>
              <Button size="lg" variant="outline" className="text-lg px-8 py-6 bg-white text-black hover:bg-gray-100">
                <Phone className="mr-2" /> Charter Now
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-16 md:py-24 bg-gray-50">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-5xl font-bold mb-4">Set Sail in Style</h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Experience the Caribbean from your private vessel
            </p>
          </div>
          
          <div className="grid md:grid-cols-4 gap-8">
            {[
              { icon: Anchor, title: 'Private Charter', desc: 'Exclusive use of vessel' },
              { icon: Waves, title: 'Pro Captain', desc: 'Licensed & experienced crew' },
              { icon: Users, title: 'Up to 20 Guests', desc: 'Perfect for groups' },
              { icon: Sun, title: 'Full Day Tours', desc: '4 to 8 hour charters' },
            ].map((feature, i) => (
              <Card key={i} className="border-0 shadow-lg hover:shadow-xl transition-shadow">
                <CardContent className="p-8 text-center">
                  <feature.icon className="w-16 h-16 mx-auto mb-4 text-cyan-600" />
                  <h3 className="text-2xl font-bold mb-2">{feature.title}</h3>
                  <p className="text-gray-600">{feature.desc}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Boats Section */}
      <section className="py-16 md:py-24">
        <div className="container mx-auto px-4">
          <h2 className="text-3xl md:text-5xl font-bold text-center mb-16">Our Fleet</h2>
          
          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                name: 'Luxury Catamaran',
                capacity: 'Up to 15 guests',
                image: 'https://images.unsplash.com/photo-1544551763-46a013bb70d5?w=800&q=80',
                price: '$899',
                duration: '4 hours',
                features: ['Open Bar', 'Snorkeling Gear', 'Captain & Crew', 'Lunch Included']
              },
              {
                name: 'Private Yacht',
                capacity: 'Up to 12 guests',
                image: 'https://images.unsplash.com/photo-1569263979104-865ab7cd8d13?w=800&q=80',
                price: '$1,499',
                duration: '6 hours',
                features: ['Premium Bar', 'Chef Onboard', 'Water Toys', 'Sunset Cruise'],
                featured: true
              },
              {
                name: 'Sport Fishing Boat',
                capacity: 'Up to 8 guests',
                image: 'https://images.unsplash.com/photo-1559827260-dc66d52bef19?w=800&q=80',
                price: '$699',
                duration: '4 hours',
                features: ['Fishing Gear', 'Bait Included', 'Pro Guide', 'Fish Cleaning']
              },
            ].map((boat, i) => (
              <Card key={i} className={`overflow-hidden ${boat.featured ? 'border-4 border-cyan-600 shadow-2xl' : 'shadow-lg hover:shadow-xl'} transition-shadow`}>
                {boat.featured && (
                  <div className="bg-cyan-600 text-white text-center py-2 font-bold">
                    MOST LUXURIOUS
                  </div>
                )}
                <div 
                  className="h-64 bg-cover bg-center"
                  style={{ backgroundImage: `url(${boat.image})` }}
                />
                <CardContent className="p-6">
                  <h3 className="text-2xl font-bold mb-2">{boat.name}</h3>
                  <p className="text-gray-600 mb-4">{boat.capacity}</p>
                  <div className="text-3xl font-bold text-cyan-600 mb-1">{boat.price}</div>
                  <p className="text-gray-500 mb-4">{boat.duration}</p>
                  <ul className="space-y-2 mb-6">
                    {boat.features.map((item, j) => (
                      <li key={j} className="flex items-center text-gray-700">
                        <CheckCircle className="w-5 h-5 text-green-600 mr-2" />
                        {item}
                      </li>
                    ))}
                  </ul>
                  <Button className="w-full" size="lg">Book Charter</Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 md:py-24 bg-gradient-to-r from-cyan-900 to-cyan-700 text-white">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl md:text-5xl font-bold mb-6">Cast Off to Paradise</h2>
          <p className="text-xl md:text-2xl mb-8 max-w-3xl mx-auto">
            Create unforgettable memories on the water
          </p>
          <Button size="lg" className="text-lg px-8 py-6 bg-white text-cyan-900 hover:bg-gray-100">
            <Mail className="mr-2" /> Request Charter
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
export default BoatRentals;

