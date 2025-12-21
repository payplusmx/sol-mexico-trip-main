import React from 'react';
import { Navbar } from '@/components/Navbar';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Users, Globe, Star, Award, ArrowRight, Phone, Mail, CheckCircle } from 'lucide-react';

export const TourGuides = () => {
  return (
    <div className="min-h-screen bg-white">
     
      
      {/* Hero Section */}
      <section className="relative h-[70vh] md:h-[80vh] bg-gradient-to-br from-purple-900 to-purple-700">
        <div className="absolute inset-0 bg-black/40" />
        <div 
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage: 'url(https://images.unsplash.com/photo-1528543606781-2f6e6857f318?w=1920&q=80)',
          }}
        />
        <div className="relative z-10 container mx-auto px-4 h-full flex items-center">
          <div className="max-w-3xl text-white">
            <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold mb-6 leading-tight">
              Professional Bilingual Tour Guides
            </h1>
            <p className="text-xl md:text-2xl mb-8 text-white/90">
              Expert local guides with deep knowledge of Mexican culture and hidden gems
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <Button size="lg" className="text-lg px-8 py-6 bg-red-600 hover:bg-red-700">
                Book a Guide <ArrowRight className="ml-2" />
              </Button>
              <Button size="lg" variant="outline" className="text-lg px-8 py-6 bg-white text-black hover:bg-gray-100">
                <Phone className="mr-2" /> Contact Us
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-16 md:py-24 bg-gray-50">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-5xl font-bold mb-4">Why Our Guides Stand Out</h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Certified professionals who bring Mexico to life
            </p>
          </div>
          
          <div className="grid md:grid-cols-4 gap-8">
            {[
              { icon: Globe, title: 'Bilingual Experts', desc: 'Fluent in English & Spanish' },
              { icon: Award, title: 'Certified & Licensed', desc: 'Government certified guides' },
              { icon: Star, title: 'Highly Rated', desc: '4.9/5 average rating' },
              { icon: Users, title: 'Local Knowledge', desc: 'Born and raised in Mexico' },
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

      {/* Guides Showcase */}
      <section className="py-16 md:py-24">
        <div className="container mx-auto px-4">
          <h2 className="text-3xl md:text-5xl font-bold text-center mb-16">Meet Our Expert Guides</h2>
          
          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                name: 'Carlos Rodriguez',
                specialty: 'Mayan History & Archaeology',
                image: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&q=80',
                experience: '15 years',
                rating: 4.9
              },
              {
                name: 'Maria Garcia',
                specialty: 'Culinary & Food Tours',
                image: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400&q=80',
                experience: '12 years',
                rating: 5.0
              },
              {
                name: 'Diego Martinez',
                specialty: 'Adventure & Eco-Tours',
                image: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400&q=80',
                experience: '10 years',
                rating: 4.8
              },
            ].map((guide, i) => (
              <Card key={i} className="overflow-hidden hover:shadow-2xl transition-shadow">
                <div 
                  className="h-80 bg-cover bg-center"
                  style={{ backgroundImage: `url(${guide.image})` }}
                />
                <CardContent className="p-6">
                  <h3 className="text-2xl font-bold mb-2">{guide.name}</h3>
                  <p className="text-purple-600 font-semibold mb-2">{guide.specialty}</p>
                  <div className="flex items-center justify-between text-gray-600 mb-4">
                    <span>{guide.experience} experience</span>
                    <div className="flex items-center">
                      <Star className="w-5 h-5 text-yellow-400 fill-current mr-1" />
                      <span className="font-bold">{guide.rating}</span>
                    </div>
                  </div>
                  <Button className="w-full" size="lg">Request This Guide</Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Tour Types */}
      <section className="py-16 md:py-24 bg-gray-50">
        <div className="container mx-auto px-4">
          <h2 className="text-3xl md:text-5xl font-bold text-center mb-16">Tour Specialties</h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-6xl mx-auto">
            {[
              'Archaeological Sites',
              'Food & Culinary',
              'Adventure Tours',
              'Cultural Experiences',
              'Wildlife & Nature',
              'Historical Tours',
              'Photography Tours',
              'Custom Private Tours'
            ].map((specialty, i) => (
              <Card key={i} className="shadow-lg hover:shadow-xl transition-shadow">
                <CardContent className="p-6 text-center">
                  <CheckCircle className="w-12 h-12 mx-auto mb-4 text-purple-600" />
                  <h3 className="text-lg font-bold">{specialty}</h3>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 md:py-24 bg-gradient-to-r from-purple-900 to-purple-700 text-white">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl md:text-5xl font-bold mb-6">Discover Mexico with an Expert</h2>
          <p className="text-xl md:text-2xl mb-8 max-w-3xl mx-auto">
            Book your private tour guide and unlock hidden treasures
          </p>
          <Button size="lg" className="text-lg px-8 py-6 bg-white text-purple-900 hover:bg-gray-100">
            <Mail className="mr-2" /> Book Now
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
export default TourGuides;

