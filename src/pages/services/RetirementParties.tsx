import React from 'react';
import { Navbar } from '@/components/Navbar';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Award, Users, Camera, Sparkles, ArrowRight, Phone, Mail, CheckCircle } from 'lucide-react';

export const RetirementParties = () => {
  return (
    <div className="min-h-screen bg-white">
     
      
      {/* Hero Section */}
      <section className="relative h-[70vh] md:h-[80vh] bg-gradient-to-br from-emerald-900 to-emerald-700">
        <div className="absolute inset-0 bg-black/40" />
        <div 
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage: 'url(https://images.unsplash.com/photo-1511795409834-ef04bbd61622?w=1920&q=80)',
          }}
        />
        <div className="relative z-10 container mx-auto px-4 h-full flex items-center">
          <div className="max-w-3xl text-white">
            <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold mb-6 leading-tight">
              Celebrate a Lifetime of Achievement
            </h1>
            <p className="text-xl md:text-2xl mb-8 text-white/90">
              Elegant retirement celebrations to honor your career and welcome a new chapter
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <Button size="lg" className="text-lg px-8 py-6 bg-red-600 hover:bg-red-700">
                Plan Event <ArrowRight className="ml-2" />
              </Button>
              <Button size="lg" variant="outline" className="text-lg px-8 py-6 bg-white text-black hover:bg-gray-100">
                <Phone className="mr-2" /> Event Specialist
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-16 md:py-24 bg-gray-50">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-5xl font-bold mb-4">Honor the Journey</h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Sophisticated celebrations tailored to your story
            </p>
          </div>
          
          <div className="grid md:grid-cols-4 gap-8">
            {[
              { icon: Award, title: 'Recognition', desc: 'Custom awards & tributes' },
              { icon: Users, title: 'Guest Management', desc: 'Invitations & coordination' },
              { icon: Camera, title: 'Memory Books', desc: 'Professional documentation' },
              { icon: Sparkles, title: 'Special Touches', desc: 'Personalized details' },
            ]. map((feature, i) => (
              <Card key={i} className="border-0 shadow-lg hover:shadow-xl transition-shadow">
                <CardContent className="p-8 text-center">
                  <feature.icon className="w-16 h-16 mx-auto mb-4 text-emerald-600" />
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
          <h2 className="text-3xl md:text-5xl font-bold text-center mb-16">Retirement Celebration Packages</h2>
          
          <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
            {[
              {
                name: 'Classic',
                guests: 'Up to 30 guests',
                price: '$1,999',
                features: ['Private Dining Room', 'Cocktail Reception', 'Plated Dinner', 'Tribute Video', 'Commemorative Gift']
              },
              {
                name: 'Executive',
                guests: 'Up to 60 guests',
                price: '$3,999',
                features: ['Premium Venue', 'Full Bar Service', 'Gourmet Menu', 'Live Entertainment', 'Professional Photography', 'Memory Book'],
                featured: true
              },
              {
                name: 'Presidential',
                guests: 'Up to 100 guests',
                price: '$7,999',
                features: ['Exclusive Resort', 'Champagne Welcome', 'Multi-Course Dinner', 'Band & Entertainment', 'Video Production', 'Luxury Gifts']
              },
            ].map((pkg, i) => (
              <Card key={i} className={`overflow-hidden ${pkg.featured ? 'border-4 border-emerald-600 shadow-2xl scale-105' : 'shadow-lg'} transition-shadow`}>
                {pkg.featured && (
                  <div className="bg-emerald-600 text-white text-center py-2 font-bold">
                    MOST ELEGANT
                  </div>
                )}
                <CardContent className="p-8">
                  <h3 className="text-3xl font-bold mb-2">{pkg.name}</h3>
                  <p className="text-gray-600 mb-6">{pkg.guests}</p>
                  <div className="text-4xl font-bold text-emerald-600 mb-8">{pkg.price}</div>
                  <ul className="space-y-3 mb-8">
                    {pkg.features.map((item, j) => (
                      <li key={j} className="flex items-start text-gray-700">
                        <CheckCircle className="w-5 h-5 text-green-600 mr-2 flex-shrink-0 mt-0.5" />
                        {item}
                      </li>
                    ))}
                  </ul>
                  <Button className="w-full" size="lg" variant={pkg.featured ? "default" : "outline"}>
                    Reserve Date
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Venue Ideas Section */}
      <section className="py-16 md:py-24 bg-gray-50">
        <div className="container mx-auto px-4">
          <h2 className="text-3xl md:text-5xl font-bold text-center mb-16">Celebration Venues</h2>
          
          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                venue: 'Beachfront Resort',
                image: 'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?w=800&q=80',
                description: 'Sunset celebration with ocean views'
              },
              {
                venue: 'Historic Hacienda',
                image: 'https://images.unsplash.com/photo-1625244724120-1fd1d34d00f6?w=800&q=80',
                description: 'Classic elegance in colonial setting'
              },
              {
                venue: 'Private Villa',
                image: 'https://images.unsplash.com/photo-1613490493576-7fde63acd811?w=800&q=80',
                description: 'Intimate gathering in luxury home'
              },
            ]. map((venue, i) => (
              <Card key={i} className="overflow-hidden shadow-lg hover:shadow-2xl transition-shadow">
                <div 
                  className="h-64 bg-cover bg-center"
                  style={{ backgroundImage: `url(${venue.image})` }}
                />
                <CardContent className="p-6">
                  <h3 className="text-2xl font-bold mb-2">{venue.venue}</h3>
                  <p className="text-gray-600 mb-4">{venue.description}</p>
                  <Button className="w-full" variant="outline">View Details</Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonial Section */}
      <section className="py-16 md:py-24">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto text-center">
            <div className="mb-8">
              <div className="flex justify-center mb-4">
                {[1,2,3,4,5]. map((star) => (
                  <Award key={star} className="w-8 h-8 text-yellow-400 fill-current" />
                ))}
              </div>
              <p className="text-2xl text-gray-700 italic mb-6">
                "The retirement party was absolutely perfect.Every detail was handled with care and professionalism.Our guests are still talking about it!"
              </p>
              <p className="text-lg font-semibold">- Robert & Margaret Thompson</p>
              <p className="text-gray-600">Executive Retirement Celebration, Cabo San Lucas</p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 md:py-24 bg-gradient-to-r from-emerald-900 to-emerald-700 text-white">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl md:text-5xl font-bold mb-6">Begin Your Next Chapter in Style</h2>
          <p className="text-xl md:text-2xl mb-8 max-w-3xl mx-auto">
            Let us create a celebration worthy of your achievements
          </p>
          <Button size="lg" className="text-lg px-8 py-6 bg-white text-emerald-900 hover:bg-gray-100">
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
export default RetirementParties;

