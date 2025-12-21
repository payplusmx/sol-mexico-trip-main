import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Sparkles,
  Star,
  Crown,
  Zap,
  TrendingUp,
  CheckCircle2,
  CreditCard,
  Gift,
  DollarSign,
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';

interface CandyPackage {
  id: string;
  name: string;
  candy_amount: number;
  price_usd: number;
  bonus_percentage: number;
  is_active: boolean;
}

// Bypass strict typed tables for candy_* and user_candy_balance
const sb = supabase as any;

export const CandyShop = () => {
  const { user } = useAuth();
  const [packages, setPackages] = useState<CandyPackage[]>([]);
  const [userBalance, setUserBalance] = useState(0);
  const [loading, setLoading] = useState(false);
  const [selectedPackage, setSelectedPackage] = useState<CandyPackage | null>(null);

  useEffect(() => {
    fetchPackages();
    if (user) {
      fetchUserBalance();
    }
  }, [user]);

  const fetchPackages = async () => {
    try {
      const { data, error } = await sb
        .from('candy_packages')
        .select('*')
        .eq('is_active', true)
        .order('price_usd', { ascending: true });

      if (error) throw error;
      setPackages((data as CandyPackage[]) || []);
    } catch (error) {
      console.error('Error fetching packages:', error);
    }
  };

  const fetchUserBalance = async () => {
    if (!user) return;
    try {
      const { data, error } = await sb
        .from('user_candy_balance')
        .select('candy_balance')
        .eq('user_id', user.id)
        .maybeSingle();

      if (error) throw error;
      setUserBalance(data?.candy_balance ?? 0);
    } catch (error) {
      console.error('Error fetching balance:', error);
    }
  };

  const handlePurchase = async (pkg: CandyPackage) => {
    if (!user) {
      toast.error('Please login to purchase candy');
      return;
    }

    setLoading(true);
    setSelectedPackage(pkg);

    try {
      const totalCandy = pkg.candy_amount + Math.floor(pkg.candy_amount * (pkg.bonus_percentage / 100));

      const { data: currentBalance, error: balErr } = await sb
        .from('user_candy_balance')
        .select('candy_balance, total_purchased')
        .eq('user_id', user.id)
        .maybeSingle();
      if (balErr) throw balErr;

      if (currentBalance) {
        await sb
          .from('user_candy_balance')
          .update({
            candy_balance: currentBalance.candy_balance + totalCandy,
            total_purchased: (currentBalance.total_purchased ?? 0) + totalCandy,
          })
          .eq('user_id', user.id);
      } else {
        await sb.from('user_candy_balance').insert({
          user_id: user.id,
          candy_balance: totalCandy,
          total_purchased: totalCandy,
          total_gifted: 0,
          total_received: 0,
          total_withdrawn: 0,
        });
      }

      await sb.from('candy_transactions').insert({
        from_user_id: user.id,
        amount: totalCandy,
        transaction_type: 'purchase',
        payment_id: `DEMO_${Date.now()}`,
        status: 'completed',
      });

      toast.success(`Successfully purchased ${totalCandy.toLocaleString()} candy!`);
      fetchUserBalance();
    } catch (error: any) {
      console.error('Error purchasing candy:', error);
      toast.error(error.message || 'Failed to purchase candy');
    } finally {
      setLoading(false);
      setSelectedPackage(null);
    }
  };

  const getPackageIcon = (index: number) => {
    const icons = [Sparkles, Star, Crown, Zap, TrendingUp];
    return icons[index % icons.length];
  };

  const getPackageColor = (index: number) => {
    const colors = [
      'from-[hsl(350,100%,80%)] to-[hsl(350,80%,70%)]',
      'from-[hsl(186,100%,80%)] to-[hsl(186,80%,70%)]',
      'from-[hsl(50,100%,80%)] to-[hsl(50,80%,70%)]',
      'from-[hsl(280,100%,80%)] to-[hsl(280,80%,70%)]',
      'from-[hsl(140,100%,80%)] to-[hsl(140,80%,70%)]',
    ];
    return colors[index % colors.length];
  };

  return (
    <div className="min-h-screen bg-background py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 bg-gradient-to-r from-[hsl(350,100%,90%)] to-[hsl(186,100%,90%)] px-4 py-2 rounded-full mb-6">
            <Sparkles className="w-5 h-5 text-[hsl(350,80%,60%)]" />
            <span className="text-sm font-semibold text-gray-900">Candy Shop</span>
          </div>
          <h1 className="text-4xl md:text-5xl font-bold mb-4 text-gray-900">
            Buy <span className="text-gradient-vip">Candy</span>
          </h1>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto mb-6">
            Support your favorite creators and unlock exclusive content with candy
          </p>

          {/* User Balance */}
          {user && (
            <Card className="inline-block bg-gradient-to-r from-[hsl(350,100%,95%)] to-[hsl(186,100%,95%)] px-8 py-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[hsl(350,100%,80%)] to-[hsl(350,80%,70%)] flex items-center justify-center">
                  <Sparkles className="w-6 h-6 text-gray-900" />
                </div>
                <div className="text-left">
                  <div className="text-sm text-gray-600">Your Balance</div>
                  <div className="text-2xl font-bold text-gray-900">{userBalance.toLocaleString()} 🍬</div>
                </div>
              </div>
            </Card>
          )}
        </div>

        {/* Candy Packages */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-16">
          {packages.map((pkg, index) => {
            const Icon = getPackageIcon(index);
            const colorGradient = getPackageColor(index);
            const totalCandy = pkg.candy_amount + Math.floor(pkg.candy_amount * (pkg.bonus_percentage / 100));
            const isPopular = index === 1;

            return (
              <Card
                key={pkg.id}
                className={`relative bg-white rounded-2xl shadow-card hover:shadow-elevated transition-all duration-300 overflow-hidden group cursor-pointer hover-lift ${
                  isPopular ? 'border-4 border-[hsl(350,80%,70%)]' : ''
                }`}
              >
                {isPopular && (
                  <div className="absolute top-4 right-4 z-10">
                    <Badge className="bg-[hsl(350,80%,60%)] text-white font-bold">🔥 Most Popular</Badge>
                  </div>
                )}

                <div className={`h-32 bg-gradient-to-br ${colorGradient} flex items-center justify-center relative overflow-hidden`}>
                  <Icon className="w-16 h-16 text-gray-900 group-hover:scale-110 transition-transform duration-300" />
                  <div className="absolute inset-0 bg-white/20 group-hover:bg-white/30 transition-colors" />
                </div>

                <div className="p-6">
                  <h3 className="text-2xl font-bold text-gray-900 mb-2">{pkg.name}</h3>

                  <div className="mb-4">
                    <div className="text-4xl font-bold text-gray-900 mb-1">
                      ${pkg.price_usd}
                      <span className="text-lg text-gray-500 font-normal"> USD</span>
                    </div>
                  </div>

                  <div className="bg-gradient-to-r from-[hsl(350,100%,95%)] to-[hsl(186,100%,95%)] rounded-xl p-4 mb-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-gray-700 font-semibold">Base Candy: </span>
                      <span className="text-xl font-bold text-gray-900">{pkg.candy_amount.toLocaleString()} 🍬</span>
                    </div>
                    {pkg.bonus_percentage > 0 && (
                      <>
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-green-600 font-semibold">+{pkg.bonus_percentage}% Bonus: </span>
                          <span className="text-xl font-bold text-green-600">
                            +{Math.floor(pkg.candy_amount * (pkg.bonus_percentage / 100)).toLocaleString()} 🍬
                          </span>
                        </div>
                        <div className="border-t-2 border-gray-200 pt-2 mt-2">
                          <div className="flex items-center justify-between">
                            <span className="text-gray-900 font-bold">Total: </span>
                            <span className="text-2xl font-bold text-gray-900">{totalCandy.toLocaleString()} 🍬</span>
                          </div>
                        </div>
                      </>
                    )}
                  </div>

                  <div className="space-y-2 mb-6">
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <CheckCircle2 className="w-4 h-4 text-green-600" />
                      Gift to any creator
                    </div>
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <CheckCircle2 className="w-4 h-4 text-green-600" />
                      Never expires
                    </div>
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <CheckCircle2 className="w-4 h-4 text-green-600" />
                      Instant delivery
                    </div>
                  </div>

                  <Button
                    onClick={() => handlePurchase(pkg)}
                    disabled={loading && selectedPackage?.id === pkg.id}
                    className={`w-full bg-gradient-to-r ${colorGradient} text-gray-900 font-semibold hover:shadow-lg transition-all border-0 py-6 text-lg`}
                  >
                    {loading && selectedPackage?.id === pkg.id ? (
                      'Processing...'
                    ) : (
                      <>
                        <CreditCard className="w-5 h-5 mr-2" />
                        Buy Now
                      </>
                    )}
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>

        {/* Info Section */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <Card className="bg-white rounded-2xl shadow-card p-6 text-center group hover-lift">
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[hsl(350,100%,80%)] to-[hsl(350,80%,70%)] flex items-center justify-center mx_auto mb-4 group-hover:scale-110 transition-transform duration-300">
              <Gift className="w-8 h-8 text-gray-900" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">Support Creators</h3>
            <p className="text-gray-600">Gift candy to posts and creators you love to show your appreciation</p>
          </Card>

          <Card className="bg-white rounded-2xl shadow-card p-6 text-center group hover-lift">
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[hsl(186,100%,80%)] to-[hsl(186,80%,70%)] flex items-center justify-center mx_auto mb-4 group-hover:scale-110 transition-transform duration-300">
              <Star className="w-8 h-8 text-gray-900" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">Earn Money</h3>
            <p className="text-gray-600">Creators can cash out after reaching 2000 candies from their fans</p>
          </Card>

          <Card className="bg-white rounded-2xl shadow-card p-6 text-center group hover-lift">
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[hsl(140,100%,80%)] to-[hsl(140,80%,70%)] flex items-center justify-center mx_auto mb-4 group-hover:scale-110 transition-transform duration-300">
              <DollarSign className="w-8 h-8 text-gray-900" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">Secure Payments</h3>
            <p className="text-gray-600">Industry-standard encryption and secure payment processing</p>
          </Card>
        </div>
      </div>
    </div>
  );
};