import React from 'react';
import { Navbar } from '@/components/Navbar';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Heart, Camera, Users, Sparkles, ArrowRight, Phone, Mail, CheckCircle } from 'lucide-react';

export const Weddings = () => {
  return (
    <div className="min-h-screen bg-white">
      
      
      {/* Hero Section */}
      <section className="relative h-[70vh] md:h-[80vh] bg-gradient-to-br from-rose-900 to-rose-700">
        <div className="absolute inset-0 bg-black/30" />
        <div 
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage: 'url(https://images.unsplash.com/photo-1519741497674-611481863552?w=1920&q=80)',
          }}
        />
        <div className="relative z-10 container mx-auto px-4 h-full flex items-center">
          <div className="max-w-3xl text-white">
            <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold mb-6 leading-tight">
              Destination Weddings in Paradise
            </h1>
            <p className="text-xl md:text-2xl mb-8 text-white/90">
              Complete wedding planning in Mexico's most beautiful locations
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <Button size="lg" className="text-lg px-8 py-6 bg-red-600 hover:bg-red-700">
                Plan Your Wedding <ArrowRight className="ml-2" />
              </Button>
              <Button size="lg" variant="outline" className="text-lg px-8 py-6 bg-white text-black hover:bg-gray-100">
                <Phone className="mr-2" /> Talk to Planner
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-16 md:py-24 bg-gray-50">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-5xl font-bold mb-4">Your Dream Wedding, Our Expertise</h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Full-service wedding planning for stress-free celebrations
            </p>
          </div>
          
          <div className="grid md:grid-cols-4 gap-8">
            {[
              { icon: Heart, title: 'Personalized', desc: 'Tailored to your vision' },
              { icon: Camera, title: 'Photography', desc: 'Professional photo/video' },
              { icon: Users, title: 'Guest Services', desc: 'Complete guest management' },
              { icon: Sparkles, title: 'All-Inclusive', desc: 'Everything included' },
            ].map((feature, i) => (
              <Card key={i} className="border-0 shadow-lg hover:shadow-xl transition-shadow">
                <CardContent className="p-8 text-center">
                  <feature.icon className="w-16 h-16 mx-auto mb-4 text-rose-600" />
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
          <h2 className="text-3xl md:text-5xl font-bold text-center mb-16">Wedding Packages</h2>
          
          <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
            {[
              {
                name: 'Intimate',
                guests: 'Up to 30 guests',
                price: '$5,999',
                features: ['Beach Ceremony', 'Floral Arrangements', 'Photographer (4hrs)', 'Reception Dinner', 'Wedding Cake']
              },
              {
                name: 'Elegant',
                guests: 'Up to 75 guests',
                price: '$12,999',
                features: ['Premium Venue', 'Full Decor', 'Photo & Video', 'DJ & Entertainment', 'Open Bar', 'Coordinator'],
                featured: true
              },
              {
                name: 'Luxury',
                guests: 'Up to 150 guests',
                price: '$25,999',
                features: ['Exclusive Resort', 'Designer Decor', 'Cinematic Video', 'Live Band', 'Premium Bar', 'Fireworks Show']
              },
            ].map((pkg, i) => (
              <Card key={i} className={`overflow-hidden ${pkg.featured ?  'border-4 border-rose-600 shadow-2xl scale-105' : 'shadow-lg'} transition-shadow`}>
                {pkg.featured && (
                  <div className="bg-rose-600 text-white text-center py-2 font-bold">
                    MOST POPULAR
                  </div>
                )}
                <CardContent className="p-8">
                  <h3 className="text-3xl font-bold mb-2">{pkg.name}</h3>
                  <p className="text-gray-600 mb-6">{pkg.guests}</p>
                  <div className="text-4xl font-bold text-rose-600 mb-8">{pkg.price}</div>
                  <ul className="space-y-3 mb-8">
                    {pkg.features.map((item, j) => (
                      <li key={j} className="flex items-start text-gray-700">
                        <CheckCircle className="w-5 h-5 text-green-600 mr-2 flex-shrink-0 mt-0.5" />
                        {item}
                      </li>
                    ))}
                  </ul>
                  <Button className="w-full" size="lg" variant={pkg.featured ? "default" : "outline"}>
                    Request Info
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 md:py-24 bg-gradient-to-r from-rose-900 to-rose-700 text-white">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl md:text-5xl font-bold mb-6">Say "I Do" in Paradise</h2>
          <p className="text-xl md:text-2xl mb-8 max-w-3xl mx-auto">
            Start planning your dream destination wedding today
          </p>
          <Button size="lg" className="text-lg px-8 py-6 bg-white text-rose-900 hover:bg-gray-100">
            <Mail className="mr-2" /> Schedule Consultation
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
export default Weddings;

