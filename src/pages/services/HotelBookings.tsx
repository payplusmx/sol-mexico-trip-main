import React from 'react';
import { Navbar } from '@/components/Navbar';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Hotel, Wifi, Coffee, Waves, ArrowRight, Phone, Mail, CheckCircle, Star } from 'lucide-react';

export const HotelBookings = () => {
  return (
    <div className="min-h-screen bg-white">
     
      
      {/* Hero Section */}
      <section className="relative h-[70vh] md:h-[80vh] bg-gradient-to-br from-indigo-900 to-indigo-700">
        <div className="absolute inset-0 bg-black/40" />
        <div 
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage: 'url(https://images.unsplash.com/photo-1566073771259-6a8506099945?w=1920&q=80)',
          }}
        />
        <div className="relative z-10 container mx-auto px-4 h-full flex items-center">
          <div className="max-w-3xl text-white">
            <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold mb-6 leading-tight">
              Exclusive Adults-Only Hotel Bookings
            </h1>
            <p className="text-xl md:text-2xl mb-8 text-white/90">
              Access to Mexico's best hotels and resorts at exclusive prices
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <Button size="lg" className="text-lg px-8 py-6 bg-red-600 hover:bg-red-700">
                Search Hotels <ArrowRight className="ml-2" />
              </Button>
              <Button size="lg" variant="outline" className="text-lg px-8 py-6 bg-white text-black hover:bg-gray-100">
                <Phone className="mr-2" /> Speak to Expert
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-16 md:py-24 bg-gray-50">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-5xl font-bold mb-4">Why Book With Us?</h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Exclusive deals and personalized service
            </p>
          </div>
          
          <div className="grid md:grid-cols-4 gap-8">
            {[
              { icon: Hotel, title: 'Best Rate', desc: 'Lowest price guarantee' },
              { icon: Wifi, title: 'Instant Confirm', desc: 'Immediate booking confirmation' },
              { icon: Coffee, title: 'Exclusive Perks', desc: 'Free upgrades & amenities' },
              { icon: Waves, title: 'Adults Only', desc: '18+ properties only' },
            ].map((feature, i) => (
              <Card key={i} className="border-0 shadow-lg hover:shadow-xl transition-shadow">
                <CardContent className="p-8 text-center">
                  <feature.icon className="w-16 h-16 mx-auto mb-4 text-indigo-600" />
                  <h3 className="text-2xl font-bold mb-2">{feature.title}</h3>
                  <p className="text-gray-600">{feature.desc}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Hotels Section */}
      <section className="py-16 md:py-24">
        <div className="container mx-auto px-4">
          <h2 className="text-3xl md:text-5xl font-bold text-center mb-16">Featured Hotels</h2>
          
          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                name: 'Secrets The Vine Cancun',
                location: 'Cancun',
                image: 'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?w=800&q=80',
                rating: 4.8,
                price: '$299',
                features: ['All-Inclusive', 'Infinity Pool', 'Spa', 'Beach Club']
              },
              {
                name: 'Live Aqua Boutique Resort',
                location: 'Playa del Carmen',
                image: 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=800&q=80',
                rating: 4.9,
                price: '$349',
                features: ['Ultra-Luxury', 'Rooftop Bar', 'Butler Service', 'Gourmet Dining'],
                featured: true
              },
              {
                name: 'Haven Riviera Cancun',
                location: 'Puerto Morelos',
                image: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=800&q=80',
                rating: 4.7,
                price: '$279',
                features: ['Adults Only', 'Private Beach', 'Swim-up Suites', '24hr Room Service']
              },
            ].map((hotel, i) => (
              <Card key={i} className={`overflow-hidden ${hotel.featured ? 'border-4 border-indigo-600 shadow-2xl' : 'shadow-lg hover:shadow-xl'} transition-shadow`}>
                {hotel.featured && (
                  <div className="bg-indigo-600 text-white text-center py-2 font-bold">
                    FEATURED
                  </div>
                )}
                <div 
                  className="h-64 bg-cover bg-center"
                  style={{ backgroundImage: `url(${hotel.image})` }}
                />
                <CardContent className="p-6">
                  <div className="flex items-center justify-between mb-2">
                    <div className="text-sm text-indigo-600 font-semibold">{hotel.location}</div>
                    <div className="flex items-center">
                      <Star className="w-4 h-4 text-yellow-400 fill-current mr-1" />
                      <span className="font-bold">{hotel.rating}</span>
                    </div>
                  </div>
                  <h3 className="text-2xl font-bold mb-4">{hotel.name}</h3>
                  <div className="text-3xl font-bold text-indigo-600 mb-4">{hotel.price}<span className="text-lg text-gray-500">/night</span></div>
                  <ul className="space-y-2 mb-6">
                    {hotel.features.map((item, j) => (
                      <li key={j} className="flex items-center text-gray-700">
                        <CheckCircle className="w-5 h-5 text-green-600 mr-2" />
                        {item}
                      </li>
                    ))}
                  </ul>
                  <Button className="w-full" size="lg">Book Now</Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 md:py-24 bg-gradient-to-r from-indigo-900 to-indigo-700 text-white">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl md:text-5xl font-bold mb-6">Your Perfect Stay Awaits</h2>
          <p className="text-xl md:text-2xl mb-8 max-w-3xl mx-auto">
            Book now and get exclusive member rates
          </p>
          <Button size="lg" className="text-lg px-8 py-6 bg-white text-indigo-900 hover:bg-gray-100">
            <Mail className="mr-2" /> Find Your Hotel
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
export default HotelBookings;

