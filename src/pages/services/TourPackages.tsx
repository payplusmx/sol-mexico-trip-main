import React from 'react';
import { Navbar } from '@/components/Navbar';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Check, MapPin, Calendar, Users, Star, ArrowRight, Phone, Mail } from 'lucide-react';
import { Link } from 'react-router-dom';

export const TourPackages = () => {
  return (
    <div className="min-h-screen bg-white">
      
      
      {/* Hero Section */}
      <section className="relative h-[70vh] md:h-[80vh] bg-gradient-to-br from-primary/90 to-primary">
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
              Complete Tour Packages for Your Perfect Getaway
            </h1>
            <p className="text-xl md:text-2xl mb-8 text-white/90">
              All-inclusive packages with accommodation, transport, and unforgettable activities
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <Button size="lg" className="text-lg px-8 py-6 bg-red-600 hover:bg-red-700">
                View Packages <ArrowRight className="ml-2" />
              </Button>
              <Button size="lg" variant="outline" className="text-lg px-8 py-6 bg-white text-black hover:bg-gray-100">
                <Phone className="mr-2" /> Call Us Now
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-16 md:py-24 bg-gray-50">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-5xl font-bold mb-4">Why Choose Our Tour Packages?</h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Experience Mexico like never before with our carefully curated adult-only tour packages
            </p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-8">
            {[
              { icon: Check, title: 'All-Inclusive', desc: 'Everything you need in one package' },
              { icon: MapPin, title: 'Premium Locations', desc: 'Adults-only resorts and destinations' },
              { icon: Calendar, title: 'Flexible Dates', desc: 'Choose your perfect travel dates' },
              { icon: Users, title: 'Expert Guides', desc: 'Bilingual professional guides included' },
              { icon: Star, title: '5-Star Service', desc: 'Luxury accommodations and experiences' },
              { icon: Phone, title: '24/7 Support', desc: 'Round-the-clock concierge assistance' },
            ].map((feature, i) => (
              <Card key={i} className="border-0 shadow-lg hover:shadow-xl transition-shadow">
                <CardContent className="p-8 text-center">
                  <feature.icon className="w-16 h-16 mx-auto mb-4 text-primary" />
                  <h3 className="text-2xl font-bold mb-2">{feature.title}</h3>
                  <p className="text-gray-600">{feature.desc}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Package Showcase */}
      <section className="py-16 md:py-24">
        <div className="container mx-auto px-4">
          <h2 className="text-3xl md:text-5xl font-bold text-center mb-16">Featured Tour Packages</h2>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[
              {
                title: 'Cancun Paradise',
                image: 'https://images.unsplash.com/photo-1583417319070-4a69db38a482?w=800&q=80',
                price: '$1,299',
                duration: '5 Days / 4 Nights',
                includes: ['5-Star Resort', 'All Meals', 'Airport Transfer', 'Beach Activities']
              },
              {
                title: 'Tulum Exclusive',
                image: 'https://images.unsplash.com/photo-1518509562904-e7ef99cdcc86?w=800&q=80',
                price: '$1,599',
                duration: '6 Days / 5 Nights',
                includes: ['Boutique Hotel', 'Cenote Tours', 'Spa Treatment', 'Private Beach']
              },
              {
                title: 'Cabo Luxury',
                image: 'https://images.unsplash.com/photo-1544551763-46a013bb70d5?w=800&q=80',
                price: '$1,899',
                duration: '7 Days / 6 Nights',
                includes: ['Villa Stay', 'Yacht Tour', 'Fine Dining', 'Golf Access']
              },
            ].map((pkg, i) => (
              <Card key={i} className="overflow-hidden hover:shadow-2xl transition-shadow">
                <div 
                  className="h-64 bg-cover bg-center"
                  style={{ backgroundImage: `url(${pkg.image})` }}
                />
                <CardContent className="p-6">
                  <h3 className="text-2xl font-bold mb-2">{pkg.title}</h3>
                  <p className="text-gray-600 mb-4">{pkg.duration}</p>
                  <div className="text-3xl font-bold text-primary mb-4">{pkg.price}</div>
                  <ul className="space-y-2 mb-6">
                    {pkg.includes.map((item, j) => (
                      <li key={j} className="flex items-center text-gray-700">
                        <Check className="w-5 h-5 text-green-600 mr-2" />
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
      <section className="py-16 md:py-24 bg-gradient-to-r from-primary to-red-600 text-white">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl md:text-5xl font-bold mb-6">Ready for Your Dream Vacation?</h2>
          <p className="text-xl md:text-2xl mb-8 max-w-3xl mx-auto">
            Book your all-inclusive tour package today and experience luxury Mexican travel
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button size="lg" className="text-lg px-8 py-6 bg-white text-primary hover:bg-gray-100">
              <Mail className="mr-2" /> Get Custom Quote
            </Button>
            <Button size="lg" variant="outline" className="text-lg px-8 py-6 border-white text-white hover:bg-white/10">
              <Phone className="mr-2" /> Call: 1-800-TRAVEL
            </Button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12">
        <div className="container mx-auto px-4 text-center">
          <p className="text-gray-400">Â© 2025 Orgazum911 Travel.All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
};
export default TourPackages;

