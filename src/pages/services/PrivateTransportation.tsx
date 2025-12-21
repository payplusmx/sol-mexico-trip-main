import React from 'react';
import { Navbar } from '@/components/Navbar';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Car, Shield, Clock, Star, ArrowRight, Phone, Mail, CheckCircle } from 'lucide-react';

export const PrivateTransportation = () => {
  return (
    <div className="min-h-screen bg-white">
      
      
      {/* Hero Section */}
      <section className="relative h-[70vh] md:h-[80vh] bg-gradient-to-br from-gray-900 to-gray-700">
        <div className="absolute inset-0 bg-black/40" />
        <div 
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage: 'url(https://images.unsplash.com/photo-1464219789935-c2d9d9aba644?w=1920&q=80)',
          }}
        />
        <div className="relative z-10 container mx-auto px-4 h-full flex items-center">
          <div className="max-w-3xl text-white">
            <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold mb-6 leading-tight">
              Exclusive Private Transportation Service
            </h1>
            <p className="text-xl md:text-2xl mb-8 text-white/90">
              VIP transportation for groups with luxury vehicles and professional drivers
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <Button size="lg" className="text-lg px-8 py-6 bg-red-600 hover:bg-red-700">
                Book Service <ArrowRight className="ml-2" />
              </Button>
              <Button size="lg" variant="outline" className="text-lg px-8 py-6 bg-white text-black hover:bg-gray-100">
                <Phone className="mr-2" /> 24/7 Service
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-16 md:py-24 bg-gray-50">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-5xl font-bold mb-4">Premium Group Transportation</h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Perfect for bachelor parties, corporate events, and group adventures
            </p>
          </div>
          
          <div className="grid md:grid-cols-4 gap-8">
            {[
              { icon: Car, title: 'Luxury Fleet', desc: 'Mercedes Sprinters & SUVs' },
              { icon: Shield, title: 'Fully Licensed', desc: 'Insured & certified drivers' },
              { icon: Clock, title: 'Flexible Hours', desc: 'Hourly or daily rates' },
              { icon: Star, title: 'VIP Service', desc: 'Red carpet treatment' },
            ].map((feature, i) => (
              <Card key={i} className="border-0 shadow-lg hover:shadow-xl transition-shadow">
                <CardContent className="p-8 text-center">
                  <feature.icon className="w-16 h-16 mx-auto mb-4 text-gray-700" />
                  <h3 className="text-2xl font-bold mb-2">{feature.title}</h3>
                  <p className="text-gray-600">{feature.desc}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Services Section */}
      <section className="py-16 md:py-24">
        <div className="container mx-auto px-4">
          <h2 className="text-3xl md:text-5xl font-bold text-center mb-16">Our Services</h2>
          
          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                name: 'Executive SUV',
                capacity: '6 passengers',
                image: 'https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?w=800&q=80',
                price: '$89',
                duration: 'per hour',
                features: ['Leather Seats', 'WiFi', 'Refreshments', 'Phone Chargers']
              },
              {
                name: 'Mercedes Sprinter',
                capacity: '14 passengers',
                image: 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?w=800&q=80',
                price: '$149',
                duration: 'per hour',
                features: ['Premium Bar', 'Sound System', 'LED Lighting', 'Captain Seats'],
                featured: true
              },
              {
                name: 'Party Bus',
                capacity: '20+ passengers',
                image: 'https://images.unsplash.com/photo-1570125909232-eb263c188f7e?w=800&q=80',
                price: '$249',
                duration: 'per hour',
                features: ['Full Bar', 'Dance Floor', 'Premium Sound', 'Disco Lights']
              },
            ].map((service, i) => (
              <Card key={i} className={`overflow-hidden ${service.featured ? 'border-4 border-gray-700 shadow-2xl' : 'shadow-lg hover:shadow-xl'} transition-shadow`}>
                {service.featured && (
                  <div className="bg-gray-700 text-white text-center py-2 font-bold">
                    MOST POPULAR
                  </div>
                )}
                <div 
                  className="h-64 bg-cover bg-center"
                  style={{ backgroundImage: `url(${service.image})` }}
                />
                <CardContent className="p-6">
                  <h3 className="text-2xl font-bold mb-2">{service.name}</h3>
                  <p className="text-gray-600 mb-4">{service.capacity}</p>
                  <div className="text-3xl font-bold text-gray-700 mb-1">{service.price}</div>
                  <p className="text-gray-500 mb-4">{service.duration}</p>
                  <ul className="space-y-2 mb-6">
                    {service.features.map((item, j) => (
                      <li key={j} className="flex items-center text-gray-700">
                        <CheckCircle className="w-5 h-5 text-green-600 mr-2" />
                        {item}
                      </li>
                    ))}
                  </ul>
                  <Button className="w-full" size="lg">Reserve Now</Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 md:py-24 bg-gradient-to-r from-gray-900 to-gray-700 text-white">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl md:text-5xl font-bold mb-6">Travel in Luxury & Style</h2>
          <p className="text-xl md:text-2xl mb-8 max-w-3xl mx-auto">
            Book your private transportation and arrive in style
          </p>
          <Button size="lg" className="text-lg px-8 py-6 bg-white text-gray-900 hover:bg-gray-100">
            <Mail className="mr-2" /> Get Custom Quote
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
export default PrivateTransportation;

