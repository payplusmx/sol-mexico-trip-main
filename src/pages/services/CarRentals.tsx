import React from 'react';
import { Navbar } from '@/components/Navbar';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Car, Shield, MapPin, Fuel, ArrowRight, Phone, Mail, CheckCircle } from 'lucide-react';

export const CarRentals = () => {
  return (
    <div className="min-h-screen bg-white">
      
      
      {/* Hero Section */}
      <section className="relative h-[70vh] md:h-[80vh] bg-gradient-to-br from-orange-900 to-orange-700">
        <div className="absolute inset-0 bg-black/40" />
        <div 
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage: 'url(https://images.unsplash.com/photo-1552519507-da3b142c6e3d?w=1920&q=80)',
          }}
        />
        <div className="relative z-10 container mx-auto px-4 h-full flex items-center">
          <div className="max-w-3xl text-white">
            <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold mb-6 leading-tight">
              Premium Car Rentals for Your Mexico Adventure
            </h1>
            <p className="text-xl md:text-2xl mb-8 text-white/90">
              Explore Mexico at your own pace with our luxury vehicle fleet
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <Button size="lg" className="text-lg px-8 py-6 bg-red-600 hover:bg-red-700">
                Browse Fleet <ArrowRight className="ml-2" />
              </Button>
              <Button size="lg" variant="outline" className="text-lg px-8 py-6 bg-white text-black hover:bg-gray-100">
                <Phone className="mr-2" /> Reserve Now
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-16 md:py-24 bg-gray-50">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-5xl font-bold mb-4">Why Rent With Us?</h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Premium vehicles, transparent pricing, and excellent service
            </p>
          </div>
          
          <div className="grid md:grid-cols-4 gap-8">
            {[
              { icon: Shield, title: 'Full Insurance', desc: 'Comprehensive coverage included' },
              { icon: Fuel, title: 'Flexible Fuel', desc: 'Pick up and return policies' },
              { icon: MapPin, title: 'Multiple Locations', desc: 'Pickup points nationwide' },
              { icon: Car, title: 'New Fleet', desc: '2023-2025 models only' },
            ].map((feature, i) => (
              <Card key={i} className="border-0 shadow-lg hover:shadow-xl transition-shadow">
                <CardContent className="p-8 text-center">
                  <feature.icon className="w-16 h-16 mx-auto mb-4 text-orange-600" />
                  <h3 className="text-2xl font-bold mb-2">{feature.title}</h3>
                  <p className="text-gray-600">{feature.desc}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Fleet Section */}
      <section className="py-16 md:py-24">
        <div className="container mx-auto px-4">
          <h2 className="text-3xl md:text-5xl font-bold text-center mb-16">Our Vehicle Fleet</h2>
          
          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                category: 'Economy',
                model: 'Nissan Versa or Similar',
                image: 'https://images.unsplash.com/photo-1609521263047-f8f205293f24?w=800&q=80',
                price: '$25',
                features: ['5 Passengers', 'AC', 'Automatic', 'Bluetooth']
              },
              {
                category: 'SUV',
                model: 'Toyota RAV4 or Similar',
                image: 'https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?w=800&q=80',
                price: '$59',
                features: ['7 Passengers', 'Premium AC', 'AWD', 'Navigation'],
                popular: true
              },
              {
                category: 'Luxury',
                model: 'BMW X5 or Similar',
                image: 'https://images.unsplash.com/photo-1555215695-3004980ad54e?w=800&q=80',
                price: '$129',
                features: ['5 Passengers', 'Leather', 'Premium Sound', 'All Features']
              },
            ].map((vehicle, i) => (
              <Card key={i} className={`overflow-hidden ${vehicle.popular ? 'border-4 border-orange-600 shadow-2xl' : 'shadow-lg hover:shadow-xl'} transition-shadow`}>
                {vehicle.popular && (
                  <div className="bg-orange-600 text-white text-center py-2 font-bold">
                    MOST POPULAR
                  </div>
                )}
                <div 
                  className="h-64 bg-cover bg-center"
                  style={{ backgroundImage: `url(${vehicle.image})` }}
                />
                <CardContent className="p-6">
                  <div className="text-sm text-orange-600 font-semibold mb-1">{vehicle.category}</div>
                  <h3 className="text-2xl font-bold mb-4">{vehicle.model}</h3>
                  <div className="text-3xl font-bold text-orange-600 mb-4">{vehicle.price}<span className="text-lg text-gray-500">/day</span></div>
                  <ul className="space-y-2 mb-6">
                    {vehicle.features.map((item, j) => (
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
      <section className="py-16 md:py-24 bg-gradient-to-r from-orange-900 to-orange-700 text-white">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl md:text-5xl font-bold mb-6">Hit the Road in Style</h2>
          <p className="text-xl md:text-2xl mb-8 max-w-3xl mx-auto">
            Book your rental car today and explore Mexico your way
          </p>
          <Button size="lg" className="text-lg px-8 py-6 bg-white text-orange-900 hover:bg-gray-100">
            <Mail className="mr-2" /> Get Best Rates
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
export default CarRentals;

