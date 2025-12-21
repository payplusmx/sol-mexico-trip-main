import React from 'react';
import { Navbar } from '@/components/Navbar';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Shield, Heart, Plane, AlertCircle, ArrowRight, Phone, Mail, CheckCircle } from 'lucide-react';

export const TravelInsurance = () => {
  return (
    <div className="min-h-screen bg-white">
   
      
      {/* Hero Section */}
      <section className="relative h-[70vh] md:h-[80vh] bg-gradient-to-br from-green-900 to-green-700">
        <div className="absolute inset-0 bg-black/40" />
        <div 
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage: 'url(https://images.unsplash.com/photo-1436491865332-7a61a109cc05?w=1920&q=80)',
          }}
        />
        <div className="relative z-10 container mx-auto px-4 h-full flex items-center">
          <div className="max-w-3xl text-white">
            <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold mb-6 leading-tight">
              Comprehensive Travel Insurance Coverage
            </h1>
            <p className="text-xl md:text-2xl mb-8 text-white/90">
              24/7 protection and peace of mind for your Mexican adventure
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <Button size="lg" className="text-lg px-8 py-6 bg-red-600 hover:bg-red-700">
                Get Covered <ArrowRight className="ml-2" />
              </Button>
              <Button size="lg" variant="outline" className="text-lg px-8 py-6 bg-white text-black hover:bg-gray-100">
                <Phone className="mr-2" /> Speak to Agent
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Coverage Section */}
      <section className="py-16 md:py-24 bg-gray-50">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-5xl font-bold mb-4">What's Covered? </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Complete protection for every aspect of your travel experience
            </p>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {[
              { icon: Heart, title: 'Medical Emergency', desc: 'Up to $100K coverage' },
              { icon: Plane, title: 'Trip Cancellation', desc: '100% refund guarantee' },
              { icon: Shield, title: 'Lost Baggage', desc: 'Up to $5K reimbursement' },
              { icon: AlertCircle, title: '24/7 Assistance', desc: 'Emergency hotline' },
            ]. map((feature, i) => (
              <Card key={i} className="border-0 shadow-lg hover:shadow-xl transition-shadow">
                <CardContent className="p-8 text-center">
                  <feature.icon className="w-16 h-16 mx-auto mb-4 text-green-600" />
                  <h3 className="text-2xl font-bold mb-2">{feature.title}</h3>
                  <p className="text-gray-600">{feature.desc}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Plans Section */}
      <section className="py-16 md:py-24">
        <div className="container mx-auto px-4">
          <h2 className="text-3xl md:text-5xl font-bold text-center mb-16">Choose Your Plan</h2>
          
          <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            {[
              {
                title: 'Basic',
                price: '$29',
                duration: 'per week',
                features: ['Medical: $50K', 'Baggage: $1K', 'Trip Cancellation', 'Email Support']
              },
              {
                title: 'Premium',
                price: '$59',
                duration: 'per week',
                features: ['Medical: $100K', 'Baggage: $5K', 'All Basic Features', '24/7 Phone Support'],
                popular: true
              },
              {
                title: 'Elite',
                price: '$99',
                duration: 'per week',
                features: ['Medical: $250K', 'Baggage: $10K', 'All Premium Features', 'Concierge Service']
              },
            ].map((plan, i) => (
              <Card key={i} className={`relative overflow-hidden ${plan.popular ? 'border-4 border-green-600 shadow-2xl scale-105' : 'shadow-lg'}`}>
                {plan.popular && (
                  <div className="absolute top-0 right-0 bg-green-600 text-white px-4 py-1 text-sm font-bold">
                    RECOMMENDED
                  </div>
                )}
                <CardContent className="p-8">
                  <h3 className="text-2xl font-bold mb-2">{plan.title}</h3>
                  <div className="text-4xl font-bold text-green-600 mb-2">{plan.price}</div>
                  <p className="text-gray-600 mb-6">{plan.duration}</p>
                  <ul className="space-y-3 mb-8">
                    {plan.features.map((item, j) => (
                      <li key={j} className="flex items-start text-gray-700">
                        <CheckCircle className="w-5 h-5 text-green-600 mr-2 flex-shrink-0 mt-0.5" />
                        {item}
                      </li>
                    ))}
                  </ul>
                  <Button className="w-full" size="lg" variant={plan.popular ? "default" : "outline"}>
                    Select Plan
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 md:py-24 bg-gradient-to-r from-green-900 to-green-700 text-white">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl md:text-5xl font-bold mb-6">Travel with Confidence</h2>
          <p className="text-xl md:text-2xl mb-8 max-w-3xl mx-auto">
            Protect your investment and enjoy worry-free travel
          </p>
          <Button size="lg" className="text-lg px-8 py-6 bg-white text-green-900 hover:bg-gray-100">
            <Mail className="mr-2" /> Get Free Quote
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
export default TravelInsurance;

