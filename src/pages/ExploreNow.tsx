import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { 
  MessageCircle, 
  Users, 
  Heart, 
  DollarSign, 
  Calendar,
  Sparkles,
  Crown,
  Star,
  Zap,
  Gift,
  Shield,
  TrendingUp,
  Camera,
  Video,
  Lock,
  Globe,
  ArrowRight,
  CheckCircle2
} from 'lucide-react';
import { Language } from '@/lib/i18n';

// Import images from assets
// Change the imports to match your actual filenames: 
import modelImage1 from '@/assets/orgazum-model-1.jpg';
import modelImage2 from '@/assets/orgazum-model-2.jpg';
import modelImage3 from '@/assets/orgazum-model-3.jpg';
import modelImage4 from '@/assets/orgazum-model-4.jpg';

interface ExploreNowProps {
  language?: Language;
}

export const ExploreNow = ({ language = 'en' }: ExploreNowProps) => {
  const [activeFeature, setActiveFeature] = useState<number | null>(null);

  const features = [
    {
      id: 1,
      icon: MessageCircle,
      title: 'OrgazumChat',
      subtitle: 'Connect Instantly',
      description: 'Real-time encrypted messaging with our verified models.Send texts, voice messages, and connect in a secure environment designed for adults.',
      color: 'from-[hsl(350,100%,80%)] to-[hsl(350,80%,70%)]',
      benefits: ['End-to-end encryption', 'Real-time messaging', 'Voice & video calls', 'Media sharing'],
      link: '/messages',
    },
    {
      id:  2,
      icon: Users,
      title: 'OrgazumModels',
      subtitle: 'Discover Talent',
      description: 'Browse our exclusive collection of verified models.Each profile features authentic photos, videos, and detailed information.',
      color: 'from-[hsl(186,100%,80%)] to-[hsl(186,80%,70%)]',
      benefits: ['Verified profiles', 'Authentic content', 'Advanced search filters', 'Favorite models'],
      link: '/models',
    },
    {
      id: 3,
      icon: Heart,
      title:  'OrgazumCommunities',
      subtitle: 'Join the Movement',
      description: 'Connect with like-minded adults in our exclusive communities.Share experiences, join discussions, and be part of something special.',
      color: 'from-[hsl(280,100%,85%)] to-[hsl(280,80%,75%)]',
      benefits: ['Private groups', 'Exclusive events', 'Member forums', 'VIP access'],
      link: '#communities',
      comingSoon: true,
    },
    {
      id:  4,
      icon: DollarSign,
      title:  'OrgazumCash',
      subtitle: 'Earn With Us',
      description: 'Multiple revenue streams for creators and affiliates.Earn through content, referrals, tips, and premium subscriptions.',
      color: 'from-[hsl(140,100%,85%)] to-[hsl(140,80%,75%)]',
      benefits: ['Creator payouts', 'Affiliate program', 'Tip system', 'Revenue sharing'],
      link: '#cash',
    },
    {
      id:  5,
      icon: Calendar,
      title: 'OrgazumAgency',
      subtitle: 'Book Premium Services',
      description: 'Professional booking management for premium experiences.Schedule meet-and-greets, events, and exclusive services with verified models.',
      color: 'from-[hsl(50,100%,85%)] to-[hsl(50,80%,75%)]',
      benefits: ['Verified bookings', 'Secure payments', 'Calendar management', 'Premium support'],
      link: '#agency',
    },
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section with Gradient */}
      <section className="relative bg-gradient-to-br from-[hsl(350,100%,88%)] via-[hsl(280,100%,90%)] to-[hsl(186,100%,88%)] py-20 md:py-28 overflow-hidden">
        <div className="absolute inset-0 opacity-10"></div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center mb-12">
            <div className="inline-flex items-center gap-2 bg-white/90 backdrop-blur-sm px-4 py-2 rounded-full mb-6 shadow-md">
              <Sparkles className="w-5 h-5 text-[hsl(350,80%,60%)]" />
              <span className="text-sm font-semibold text-gray-900">Explore Premium Features</span>
            </div>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold mb-6 text-gray-900">
              Welcome to <span className="text-gradient-vip">Orgazum</span>
            </h1>
            <p className="text-lg md:text-xl text-gray-700 max-w-3xl mx-auto mb-8">
              Your premium platform for adult entertainment, connections, and exclusive experiences.Discover features designed for the modern adult lifestyle.</p>
            <div className="flex flex-wrap justify-center gap-4">
              <Link to="/auth">
                <Button
                  size="lg"
                  className="bg-gradient-to-r from-[hsl(350,100%,80%)] to-[hsl(350,80%,70%)] text-gray-900 font-semibold hover:from-[hsl(350,100%,75%)] hover:to-[hsl(350,80%,65%)] shadow-lg hover:shadow-xl transition-all border-0"
                >
                  Get Started
                  <ArrowRight className="ml-2 w-5 h-5" />
                </Button>
              </Link>
              <Button
                size="lg"
                variant="outline"
                className="bg-white/90 backdrop-blur-sm border-2 border-gray-900 text-gray-900 font-semibold hover:bg-white shadow-md"
              >
                Watch Demo
                <Video className="ml-2 w-5 h-5" />
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Image Gallery Section */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Experience the <span className="text-gradient-vip">Orgazum</span> Lifestyle
            </h2>
            <p className="text-base md:text-lg text-gray-600 max-w-2xl mx-auto">
              Premium content, verified models, and exclusive experiences
            </p>
          </div>

          <div className="grid grid-cols-1 md: grid-cols-2 lg: grid-cols-4 gap-6">
            {/* Image 1 - Three models in colorful bikinis (pink/blue/yellow) */}
            <div className="lg:row-span-2 group relative overflow-hidden rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300">
              <img 
                src={modelImage1}
                alt="Orgazum Models Collection" 
                className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                <div className="absolute bottom-0 left-0 right-0 p-6">
                  <h3 className="text-white font-bold text-xl mb-2">Premium Collection</h3>
                  <p className="text-white/90 text-sm">Exclusive content from verified models</p>
                </div>
              </div>
            </div>

            {/* Image 2 - Three models in pink bikinis */}
            <div className="group relative overflow-hidden rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300">
              <img 
                src={modelImage2}
                alt="Verified Orgazum Models" 
                className="w-full h-64 md:h-72 object-cover group-hover: scale-110 transition-transform duration-500"
              />
              <div className="absolute top-4 right-4">
                <div className="bg-[hsl(350,100%,80%)] text-gray-900 px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1 shadow-lg">
                  <Shield className="w-3 h-3" />
                  Verified
                </div>
              </div>
            </div>

            {/* Image 3 - Single model in pastel bikini */}
            <div className="group relative overflow-hidden rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300">
              <img 
                src={modelImage3}
                alt="Exclusive Orgazum Content" 
                className="w-full h-64 md:h-72 object-cover group-hover:scale-110 transition-transform duration-500"
              />
              <div className="absolute top-4 right-4">
                <div className="bg-[hsl(186,100%,80%)] text-gray-900 px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1 shadow-lg">
                  <Star className="w-3 h-3" />
                  Featured
                </div>
              </div>
            </div>

            {/* Image 4 - Single model in pastel bikini full body */}
            <div className="md:col-span-2 lg:col-span-2 group relative overflow-hidden rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300">
              <img 
                src={modelImage4}
                alt="Orgazum Premium Experience" 
                className="w-full h-64 md: h-80 object-cover group-hover: scale-110 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-black/60 via-transparent to-transparent flex items-center">
                <div className="p-8">
                  <Crown className="w-12 h-12 text-[hsl(50,100%,80%)] mb-4" />
                  <h3 className="text-white font-bold text-2xl md:text-3xl mb-2">VIP Experience</h3>
                  <p className="text-white/90 text-base md:text-lg max-w-md">
                    Unlock exclusive access to premium features
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-16 bg-gradient-to-br from-[hsl(350,50%,97%)] to-[hsl(186,50%,97%)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Platform Features
            </h2>
            <p className="text-base md:text-lg text-gray-600 max-w-2xl mx-auto">
              Everything you need for premium adult entertainment and connections
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <div
                  key={feature.id}
                  className="bg-white rounded-2xl shadow-card hover:shadow-elevated transition-all duration-300 overflow-hidden group cursor-pointer hover-lift relative"
                  onMouseEnter={() => setActiveFeature(feature.id)}
                  onMouseLeave={() => setActiveFeature(null)}
                >
                  {feature.comingSoon && (
                    <div className="absolute top-4 right-4 z-10">
                      <div className="bg-[hsl(50,100%,80%)] text-gray-900 px-3 py-1 rounded-full text-xs font-bold shadow-lg">
                        Coming Soon
                      </div>
                    </div>
                  )}

                  <div className={`h-2 bg-gradient-to-r ${feature.color}`}></div>
                  
                  <div className="p-8">
                    <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${feature.color} flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300 shadow-md`}>
                      <Icon className="w-8 h-8 text-gray-900" />
                    </div>

                    <h3 className="text-2xl font-bold text-gray-900 mb-2">
                      {feature.title}
                    </h3>
                    <p className="text-sm font-semibold text-[hsl(350,80%,60%)] mb-4">
                      {feature.subtitle}
                    </p>
                    <p className="text-gray-600 mb-6 leading-relaxed">
                      {feature.description}
                    </p>

                    <div className="space-y-3 mb-6">
                      {feature.benefits.map((benefit, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <CheckCircle2 className="w-5 h-5 text-[hsl(140,80%,60%)] flex-shrink-0" />
                          <span className="text-sm text-gray-700">{benefit}</span>
                        </div>
                      ))}
                    </div>

                    {!feature.comingSoon ?  (
                      <Link to={feature.link}>
                        <Button
                          className={`w-full bg-gradient-to-r ${feature.color} text-gray-900 font-semibold hover:shadow-lg transition-all border-0`}
                        >
                          Explore Now
                          <ArrowRight className="ml-2 w-4 h-4" />
                        </Button>
                      </Link>
                    ) : (
                      <Button
                        disabled
                        className="w-full bg-gray-200 text-gray-500 cursor-not-allowed"
                      >
                        Coming Soon
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md: grid-cols-4 gap-8">
            <div className="text-center group hover-lift">
              <div className="flex justify-center mb-4">
                <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[hsl(350,100%,90%)] to-[hsl(350,80%,85%)] flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                  <Users className="w-8 h-8 text-[hsl(350,80%,60%)]" />
                </div>
              </div>
              <div className="text-4xl font-bold text-gray-900 mb-2">50K+</div>
              <div className="text-sm text-gray-600">Active Members</div>
            </div>
            <div className="text-center group hover-lift">
              <div className="flex justify-center mb-4">
                <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[hsl(186,100%,90%)] to-[hsl(186,80%,85%)] flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                  <Star className="w-8 h-8 text-[hsl(186,80%,60%)]" />
                </div>
              </div>
              <div className="text-4xl font-bold text-gray-900 mb-2">500+</div>
              <div className="text-sm text-gray-600">Verified Models</div>
            </div>
            <div className="text-center group hover-lift">
              <div className="flex justify-center mb-4">
                <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[hsl(50,100%,90%)] to-[hsl(50,80%,85%)] flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                  <Zap className="w-8 h-8 text-[hsl(50,100%,50%)]" />
                </div>
              </div>
              <div className="text-4xl font-bold text-gray-900 mb-2">24/7</div>
              <div className="text-sm text-gray-600">Live Support</div>
            </div>
            <div className="text-center group hover-lift">
              <div className="flex justify-center mb-4">
                <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[hsl(140,100%,90%)] to-[hsl(140,80%,85%)] flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                  <Shield className="w-8 h-8 text-[hsl(140,80%,60%)]" />
                </div>
              </div>
              <div className="text-4xl font-bold text-gray-900 mb-2">100%</div>
              <div className="text-sm text-gray-600">Secure & Private</div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-gradient-to-r from-[hsl(350,100%,88%)] via-[hsl(280,100%,90%)] to-[hsl(186,100%,88%)]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg: px-8 text-center">
          <Crown className="w-16 h-16 text-gray-900 mx-auto mb-6" />
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-6">
            Ready to Experience Premium?
          </h2>
          <p className="text-lg text-gray-700 mb-8 max-w-2xl mx-auto">
            Join thousands of members enjoying exclusive content, verified connections, and premium features.</p>
          <div className="flex flex-wrap justify-center gap-4">
            <Link to="/auth">
              <Button
                size="lg"
                className="bg-gray-900 text-white font-semibold hover:bg-gray-800 shadow-lg hover:shadow-xl transition-all"
              >
                Create Free Account
                <ArrowRight className="ml-2 w-5 h-5" />
              </Button>
            </Link>
            <Link to="/models">
              <Button
                size="lg"
                variant="outline"
                className="bg-white/90 backdrop-blur-sm border-2 border-gray-900 text-gray-900 font-semibold hover:bg-white shadow-md"
              >
                Browse Models
                <Users className="ml-2 w-5 h-5" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Trust & Security Section */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <Shield className="w-16 h-16 text-[hsl(350,80%,60%)] mx-auto mb-6" />
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Your Privacy & Security Matter
            </h2>
            <p className="text-base md:text-lg text-gray-600 max-w-2xl mx-auto">
              Enterprise-grade security protecting your data and privacy
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="text-center p-6 group hover-lift">
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[hsl(350,100%,80%)] to-[hsl(350,80%,70%)] flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform duration-300 shadow-md">
                <Lock className="w-8 h-8 text-gray-900" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">End-to-End Encryption</h3>
              <p className="text-gray-600">
                All messages and content are fully encrypted for maximum privacy
              </p>
            </div>
            <div className="text-center p-6 group hover-lift">
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[hsl(186,100%,80%)] to-[hsl(186,80%,70%)] flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform duration-300 shadow-md">
                <Shield className="w-8 h-8 text-gray-900" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">Verified Profiles</h3>
              <p className="text-gray-600">
                Every model is verified to ensure authenticity and safety
              </p>
            </div>
            <div className="text-center p-6 group hover-lift">
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[hsl(140,100%,80%)] to-[hsl(140,80%,70%)] flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform duration-300 shadow-md">
                <Globe className="w-8 h-8 text-gray-900" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">Secure Payments</h3>
              <p className="text-gray-600">
                Industry-standard payment processing with full buyer protection
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
