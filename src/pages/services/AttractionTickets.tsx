import React from 'react';
import { Navbar } from '@/components/Navbar';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Ticket, Landmark, Waves, Mountain, ArrowRight, Phone, Mail, CheckCircle } from 'lucide-react';

export const AttractionTickets = () => {
  return (
    <div className="min-h-screen bg-white">
     
      
      {/* Hero Section */}
      <section className="relative h-[70vh] md:h-[80vh] bg-gradient-to-br from-pink-900 to-pink-700">
        <div className="absolute inset-0 bg-black/40" />
        <div 
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage: 'url(https://images.unsplash.com/photo-1464207687429-7505649dae38?w=1920&q=80)',
          }}
        />
        <div className="relative z-10 container mx-auto px-4 h-full flex items-center">
          <div className="max-w-3xl text-white">
            <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold mb-6 leading-tight">
              Skip the Lines - Pre-Book Your Tickets
            </h1>
            <p className="text-xl md:text-2xl mb-8 text-white/90">
              Access to museums, parks, and Mexico's top attractions
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <Button size="lg" className="text-lg px-8 py-6 bg-red-600 hover:bg-red-700">
                Browse Tickets <ArrowRight className="ml-2" />
              </Button>
              <Button size="lg" variant="outline" className="text-lg px-8 py-6 bg-white text-black hover:bg-gray-100">
                <Phone className="mr-2" /> Book Now
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-16 md:py-24 bg-gray-50">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-5xl font-bold mb-4">Why Pre-Book?</h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Save time, money, and guarantee your entry
            </p>
          </div>
          
          <div className="grid md:grid-cols-4 gap-8">
            {[
              { icon: Ticket, title: 'Skip Lines', desc: 'Fast-track entry guaranteed' },
              { icon: Landmark, title: 'Best Price', desc: 'Lowest rates guaranteed' },
              { icon: Waves, title: 'Instant Delivery', desc: 'Mobile tickets via email' },
              { icon: Mountain, title: 'Flexible Dates', desc: 'Change dates easily' },
            ].map((feature, i) => (
              <Card key={i} className="border-0 shadow-lg hover:shadow-xl transition-shadow">
                <CardContent className="p-8 text-center">
                  <feature.icon className="w-16 h-16 mx-auto mb-4 text-pink-600" />
                  <h3 className="text-2xl font-bold mb-2">{feature.title}</h3>
                  <p className="text-gray-600">{feature.desc}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Attractions Section */}
      <section className="py-16 md:py-24">
        <div className="container mx-auto px-4">
          <h2 className="text-3xl md:text-5xl font-bold text-center mb-16">Popular Attractions</h2>
          
          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                name: 'Chichen Itza',
                type: 'Archaeological Site',
                image: 'https://images.unsplash.com/photo-1518638150340-f706e86654de?w=800&q=80',
                price: '$89',
                includes: ['Skip-the-line', 'Audio Guide', 'Round-trip Transfer']
              },
              {
                name: 'Xcaret Park',
                type: 'Eco-Archaeological Park',
                image: 'https://images.unsplash.com/photo-1544551763-46a013bb70d5?w=800&q=80',
                price: '$119',
                includes: ['All-inclusive', 'Shows', 'Snorkeling'],
                popular: true
              },
              {
                name: 'Tulum Ruins',
                type: 'Mayan Ruins & Beach',
                image: 'https://images.unsplash.com/photo-1518509562904-e7ef99cdcc86?w=800&q=80',
                price: '$69',
                includes: ['Entry', 'Guide', 'Beach Access']
              },
            ].map((attraction, i) => (
              <Card key={i} className={`overflow-hidden ${attraction.popular ? 'border-4 border-pink-600 shadow-2xl' : 'shadow-lg hover:shadow-xl'} transition-shadow`}>
                {attraction.popular && (
                  <div className="bg-pink-600 text-white text-center py-2 font-bold">
                    BEST SELLER
                  </div>
                )}
                <div 
                  className="h-64 bg-cover bg-center"
                  style={{ backgroundImage: `url(${attraction.image})` }}
                />
                <CardContent className="p-6">
                  <div className="text-sm text-pink-600 font-semibold mb-1">{attraction.type}</div>
                  <h3 className="text-2xl font-bold mb-4">{attraction.name}</h3>
                  <div className="text-3xl font-bold text-pink-600 mb-4">{attraction.price}<span className="text-lg text-gray-500">/person</span></div>
                  <ul className="space-y-2 mb-6">
                    {attraction.includes.map((item, j) => (
                      <li key={j} className="flex items-center text-gray-700">
                        <CheckCircle className="w-5 h-5 text-green-600 mr-2" />
                        {item}
                      </li>
                    ))}
                  </ul>
                  <Button className="w-full" size="lg">Buy Tickets</Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="py-16 md:py-24 bg-gray-50">
        <div className="container mx-auto px-4">
          <h2 className="text-3xl md:text-5xl font-bold text-center mb-16">Attraction Categories</h2>
          <div className="grid md:grid-cols-3 lg:grid-cols-4 gap-6 max-w-6xl mx-auto">
            {[
              'Archaeological Sites',
              'Water Parks',
              'Museums',
              'Theme Parks',
              'Eco Parks',
              'Cenotes',
              'Wildlife Reserves',
              'Adventure Parks'
            ].map((category, i) => (
              <Card key={i} className="shadow-lg hover:shadow-xl transition-shadow cursor-pointer">
                <CardContent className="p-6 text-center">
                  <Landmark className="w-12 h-12 mx-auto mb-4 text-pink-600" />
                  <h3 className="text-lg font-bold">{category}</h3>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 md:py-24 bg-gradient-to-r from-pink-900 to-pink-700 text-white">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl md:text-5xl font-bold mb-6">Don't Miss Out!</h2>
          <p className="text-xl md:text-2xl mb-8 max-w-3xl mx-auto">
            Secure your tickets now and experience Mexico's wonders
          </p>
          <Button size="lg" className="text-lg px-8 py-6 bg-white text-pink-900 hover:bg-gray-100">
            <Mail className="mr-2" /> View All Tickets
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
export default AttractionTickets;

