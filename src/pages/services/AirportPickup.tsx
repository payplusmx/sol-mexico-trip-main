import React from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Car, Shield, Clock, Star, ArrowRight, Phone, Mail, CheckCircle } from 'lucide-react';

export const AirportPickup = () => {
  return (
    <div className="min-h-screen bg-white">
      {/* REMOVED <Navbar /> - MainLayout already provides it */}
      
      {/* Hero Section */}
      <section className="relative h-[70vh] md:h-[80vh] bg-gradient-to-br from-blue-900 to-blue-700">
        <div className="absolute inset-0 bg-black/30" />
        <div 
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage: 'url(https://images.unsplash.com/photo-1449965408869-eaa3f722e40d? w=1920&q=80)',
          }}
        />
        <div className="relative z-10 container mx-auto px-4 h-full flex items-center">
          <div className="max-w-3xl text-white">
            <h1 className="text-4xl md: text-6xl lg:text-7xl font-bold mb-6 leading-tight">
              Premium Airport Pickup & Transfer Service
            </h1>
            <p className="text-xl md:text-2xl mb-8 text-white/90">
              Private luxury transportation to and from all major Mexican airports
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <Button size="lg" className="text-lg px-8 py-6 bg-red-600 hover:bg-red-700">
                Book Transfer <ArrowRight className="ml-2" />
              </Button>
              <Button size="lg" variant="outline" className="text-lg px-8 py-6 bg-white text-black hover:bg-gray-100">
                <Phone className="mr-2" /> 24/7 Hotline
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-16 md:py-24 bg-gray-50">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-5xl font-bold mb-4">Why Choose Our Airport Service? </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Stress-free, reliable, and luxurious airport transfers for your Mexican vacation
            </p>
          </div>
          
          <div className="grid md:grid-cols-4 gap-8">
            {[
              { icon:  Clock, title: 'On-Time Guarantee', desc: 'Flight tracking & punctual service' },
              { icon: Shield, title: 'Licensed & Insured', desc: 'Fully certified drivers' },
              { icon:  Car, title: 'Luxury Vehicles', desc: 'Premium SUVs & sedans' },
              { icon: Star, title: 'VIP Treatment', desc: 'Red carpet service' },
            ].map((feature, i) => (
              <Card key={i} className="border-0 shadow-lg hover:shadow-xl transition-shadow">
                <CardContent className="p-8 text-center">
                  <feature.icon className="w-16 h-16 mx-auto mb-4 text-blue-600" />
                  <h3 className="text-2xl font-bold mb-2">{feature.title}</h3>
                  <p className="text-gray-600">{feature.desc}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section className="py-16 md:py-24">
        <div className="container mx-auto px-4">
          <h2 className="text-3xl md:text-5xl font-bold text-center mb-16">Transparent Pricing</h2>
          
          <div className="grid md: grid-cols-3 gap-8 max-w-5xl mx-auto">
            {[
              {
                title: 'Standard',
                price: '$49',
                vehicle: 'Sedan (1-3 pax)',
                features: ['Flight Tracking', 'Meet & Greet', 'Luggage Assistance', 'Bottled Water']
              },
              {
                title: 'Premium',
                price: '$79',
                vehicle: 'SUV (1-5 pax)',
                features: ['All Standard Features', 'WiFi Onboard', 'Phone Chargers', 'Refreshments'],
                popular: true
              },
              {
                title: 'VIP',
                price: '$129',
                vehicle: 'Executive Van (1-8 pax)',
                features: ['All Premium Features', 'Champagne Service', 'Red Carpet', 'Personal Concierge']
              },
            ].map((plan, i) => (
              <Card key={i} className={`relative overflow-hidden ${plan.popular ? 'border-4 border-blue-600 shadow-2xl scale-105' : 'shadow-lg'}`}>
                {plan.popular && (
                  <div className="absolute top-0 right-0 bg-blue-600 text-white px-4 py-1 text-sm font-bold">
                    MOST POPULAR
                  </div>
                )}
                <CardContent className="p-8">
                  <h3 className="text-2xl font-bold mb-2">{plan.title}</h3>
                  <p className="text-gray-600 mb-4">{plan.vehicle}</p>
                  <div className="text-4xl font-bold text-blue-600 mb-6">{plan.price}<span className="text-lg text-gray-500">/transfer</span></div>
                  <ul className="space-y-3 mb-8">
                    {plan.features.map((item, j) => (
                      <li key={j} className="flex items-center text-gray-700">
                        <CheckCircle className="w-5 h-5 text-green-600 mr-2 flex-shrink-0" />
                        {item}
                      </li>
                    ))}
                  </ul>
                  <Button className="w-full" size="lg" variant={plan.popular ? "default" : "outline"}>
                    Book Now
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-16 md: py-24 bg-gray-50">
        <div className="container mx-auto px-4">
          <h2 className="text-3xl md:text-5xl font-bold text-center mb-16">What Our Clients Say</h2>
          <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
            {[
              { name: 'Sarah Johnson', rating: 5, text: 'Driver was waiting for us with a sign.Super professional and the car was spotless!' },
              { name: 'Michael Chen', rating: 5, text: 'Best airport transfer I\'ve ever had.Worth every penny for the peace of mind.' },
              { name: 'Emma Rodriguez', rating: 5, text:  'On time, comfortable, and the driver spoke perfect English.Highly recommend!' },
            ].map((review, i) => (
              <Card key={i} className="shadow-lg">
                <CardContent className="p-6">
                  <div className="flex mb-4">
                    {[...Array(review.rating)].map((_, j) => (
                      <Star key={j} className="w-5 h-5 text-yellow-400 fill-current" />
                    ))}
                  </div>
                  <p className="text-gray-700 mb-4 italic">"{review.text}"</p>
                  <p className="font-semibold text-blue-600">{review.name}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 md: py-24 bg-gradient-to-r from-blue-900 to-blue-700 text-white">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl md:text-5xl font-bold mb-6">Start Your Vacation Right</h2>
          <p className="text-xl md:text-2xl mb-8 max-w-3xl mx-auto">
            Book your airport transfer now and enjoy a seamless arrival experience
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button size="lg" className="text-lg px-8 py-6 bg-white text-blue-900 hover:bg-gray-100">
              <Mail className="mr-2" /> Get Quote
            </Button>
            <Button size="lg" variant="outline" className="text-lg px-8 py-6 border-white text-white hover:bg-white/10">
              <Phone className="mr-2" /> Call Now
            </Button>
          </div>
        </div>
      </section>

      {/* Footer - ALSO REMOVE THIS, MainLayout has Footer */}
    </div>
  );
};
export default AirportPickup;
