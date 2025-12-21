import { Language } from '@/lib/i18n';
import { Users, Award, Globe, Heart, Shield, Star } from 'lucide-react';

interface AboutProps {
  language: Language;
}

export const About = ({ language }: AboutProps) => {
  const isSpanish = language === 'es';

  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section - Pastel Pink to Cyan Gradient */}
      <section className="bg-gradient-to-r from-[hsl(350,100%,85%)] via-[hsl(350,80%,88%)] to-[hsl(186,100%,85%)] py-20">
        <div className="container mx-auto px-4 max-w-6xl">
          <h1 className="text-5xl md:text-6xl font-bold mb-6 text-center text-gray-900">
            About Our Agency
          </h1>
          <p className="text-xl text-center max-w-3xl mx-auto text-gray-700">
            Your premier destination for luxury travel experiences and professional companion services in Mexico
          </p>
        </div>
      </section>

      {/* Main Content */}
      <section className="py-16 bg-white">
        <div className="container mx-auto px-4 max-w-6xl">
          {/* Our Story */}
          <div className="mb-16">
            <h2 className="text-4xl font-bold mb-6 text-foreground">
              Our Story
            </h2>
            <p className="text-lg text-foreground leading-relaxed mb-4">
              Founded with a vision to redefine luxury travel experiences, we've been connecting discerning clients with exceptional professional companions across Mexico's most beautiful destinations.Our commitment to excellence and discretion has made us the trusted choice for travelers seeking premium services.</p>
            <p className="text-lg text-foreground leading-relaxed">
              With over a decade of experience, we've built a reputation for professionalism, safety, and unforgettable experiences.Every interaction is tailored to meet the highest standards of quality and client satisfaction.</p>
          </div>

          {/* What We Offer */}
          <div className="mb-16">
            <h3 className="text-3xl font-bold mb-8 text-foreground">
              What We Offer
            </h3>
            
            <div className="grid md:grid-cols-3 gap-8 mb-12">
              <div className="bg-white border border-[hsl(350,40%,90%)] rounded-lg p-6 shadow-sm hover:shadow-md transition-shadow hover:border-[hsl(186,60%,80%)]">
                <Users className="w-12 h-12 text-[hsl(350,80%,65%)] mb-4" />
                <h4 className="text-xl font-semibold mb-3 text-foreground">
                  Professional Models
                </h4>
                <p className="text-foreground/80">
                  Carefully selected and verified professional companions who excel in providing exceptional experiences.</p>
              </div>

              <div className="bg-white border border-[hsl(350,40%,90%)] rounded-lg p-6 shadow-sm hover:shadow-md transition-shadow hover:border-[hsl(186,60%,80%)]">
                <Globe className="w-12 h-12 text-[hsl(186,80%,45%)] mb-4" />
                <h5 className="text-xl font-semibold mb-3 text-foreground">
                  Nationwide Coverage
                </h5>
                <p className="text-foreground/80">
                  Services available across all major cities and resort destinations throughout Mexico.</p>
              </div>

              <div className="bg-white border border-[hsl(350,40%,90%)] rounded-lg p-6 shadow-sm hover:shadow-md transition-shadow hover:border-[hsl(186,60%,80%)]">
                <Shield className="w-12 h-12 text-[hsl(350,80%,65%)] mb-4" />
                <h6 className="text-xl font-semibold mb-3 text-foreground">
                  Complete Discretion
                </h6>
                <p className="text-foreground/80">
                  Your privacy and security are our top priorities.All bookings are handled with complete confidentiality.</p>
              </div>
            </div>
          </div>

          {/* Our Values */}
          <div className="mb-16 bg-gradient-to-br from-[hsl(350,50%,97%)] to-[hsl(186,50%,97%)] rounded-xl p-8">
            <h3 className="text-3xl font-bold mb-8 text-foreground">
              Our Core Values
            </h3>
            
            <div className="grid md:grid-cols-2 gap-6">
              <div className="flex gap-4">
                <Award className="w-8 h-8 text-[hsl(350,80%,65%)] flex-shrink-0 mt-1" />
                <div>
                  <h4 className="text-xl font-semibold mb-2 text-foreground">Excellence</h4>
                  <p className="text-foreground/80">We maintain the highest standards in every aspect of our service, from model selection to client care.</p>
                </div>
              </div>

              <div className="flex gap-4">
                <Heart className="w-8 h-8 text-[hsl(350,80%,65%)] flex-shrink-0 mt-1" />
                <div>
                  <h5 className="text-xl font-semibold mb-2 text-foreground">Authenticity</h5>
                  <p className="text-foreground/80">All profiles are verified and authentic.What you see is what you get - no surprises, just genuine connections.</p>
                </div>
              </div>

              <div className="flex gap-4">
                <Shield className="w-8 h-8 text-[hsl(186,80%,45%)] flex-shrink-0 mt-1" />
                <div>
                  <h6 className="text-xl font-semibold mb-2 text-foreground">Safety First</h6>
                  <p className="text-foreground/80">Comprehensive screening and safety protocols ensure a secure experience for both clients and models.</p>
                </div>
              </div>

              <div className="flex gap-4">
                <Star className="w-8 h-8 text-[hsl(186,80%,45%)] flex-shrink-0 mt-1" />
                <div>
                  <h6 className="text-xl font-semibold mb-2 text-foreground">Client Satisfaction</h6>
                  <p className="text-foreground/80">Your satisfaction is our measure of success.We go above and beyond to exceed expectations.</p>
                </div>
              </div>
            </div>
          </div>

          {/* Why Choose Us */}
          <div className="mb-16">
            <h3 className="text-3xl font-bold mb-8 text-foreground">
              Why Choose Our Agency
            </h3>
            
            <div className="space-y-4">
              <div className="bg-white border-l-4 border-[hsl(350,100%,80%)] p-6 rounded-r-lg shadow-sm">
                <h4 className="text-xl font-semibold mb-2 text-foreground">Verified Professionals</h4>
                <p className="text-foreground/80">Every model on our platform is thoroughly vetted and verified for your peace of mind.</p>
              </div>

              <div className="bg-white border-l-4 border-[hsl(186,100%,70%)] p-6 rounded-r-lg shadow-sm">
                <h5 className="text-xl font-semibold mb-2 text-foreground">24/7 Support</h5>
                <p className="text-foreground/80">Our dedicated support team is available around the clock to assist with bookings and inquiries.</p>
              </div>

              <div className="bg-white border-l-4 border-[hsl(350,100%,80%)] p-6 rounded-r-lg shadow-sm">
                <h6 className="text-xl font-semibold mb-2 text-foreground">Transparent Pricing</h6>
                <p className="text-foreground/80">No hidden fees or surprises.All rates are clearly displayed upfront with no additional charges.</p>
              </div>
            </div>
          </div>

          {/* Contact CTA - Pastel Gradient */}
          <div className="bg-gradient-to-r from-[hsl(350,100%,85%)] to-[hsl(186,100%,85%)] rounded-xl p-12 text-center">
            <h3 className="text-3xl font-bold mb-4 text-gray-900">
              Ready to Experience Excellence? 
            </h3>
            <p className="text-xl mb-8 text-gray-700">
              Join thousands of satisfied clients who trust us for their travel companionship needs
            </p>
            <a 
              href="/models" 
              className="inline-block bg-white text-gray-800 px-8 py-3 rounded-lg font-semibold hover:shadow-lg transition-all border border-[hsl(350,40%,85%)] hover:border-[hsl(186,60%,75%)]"
            >
              Browse Our Models
            </a>
          </div>
        </div>
      </section>
    </div>
  );
};
