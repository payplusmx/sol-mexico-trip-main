import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import {
  Menu,
  X,
  User,
  MessageCircle,
  Users,
  Upload,
  LayoutDashboard,
  Settings,
  LogOut,
  Plane,
  Camera,
  Mail,
  Globe,
  Package,
  Info,
  Sparkles,
  TrendingUp,
  Plus,
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { supabase } from '@/integrations/supabase/client';

// Logo with Heart inside O (fixed path)
const LogoIcon = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="50" cy="50" r="48" fill="white" />
    <circle cx="50" cy="50" r="35" fill="#FF92B8" />
    <circle cx="50" cy="50" r="22" fill="white" />
    <path
      d="M50 65C50 65 35 55 35 45C35 38 40 35 45 35C47.5 35 50 37 50 37C50 37 52.5 35 55 35C60 35 65 38 65 45C65 55 50 65 50 65Z"
      fill="#FF92B8"
    />
  </svg>
);

type CandyBalanceRow = { candy_balance: number | null };

export const Navbar = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [candyBalance, setCandyBalance] = useState(0);
  const { user, signOut, isAdmin } = useAuth();
  const navigate = useNavigate();

  // Fetch user's candy balance
  useEffect(() => {
    const fetchCandyBalance = async () => {
      if (!user) return;
      try {
        const { data, error } = await (supabase as any)
          .from('user_candy_balance')
          .select('candy_balance')
          .eq('user_id', user.id)
          .single();
        if (error && error.code !== 'PGRST116') throw error;
        const balance = (data as CandyBalanceRow | null)?.candy_balance ?? 0;
        setCandyBalance(balance);
      } catch (error) {
        console.error('Error fetching candy balance:', error);
      }
    };

    fetchCandyBalance();

    if (user) {
      const channel = supabase
        .channel('candy-balance-changes')
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'user_candy_balance',
            filter: `user_id=eq.${user.id}`,
          },
          (payload) => {
            if (payload.new && 'candy_balance' in payload.new) {
              setCandyBalance((payload.new as any).candy_balance);
            }
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    }
  }, [user]);

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  const navItems = [
    { label: 'About', href: '/about', icon: Info },
    { label: 'Services', href: '/services', icon: Plane },
    { label: 'Packages', href: '/packages', icon: Package },
    { label: 'Destinations', href: '/destinations', icon: Globe },
    { label: 'Models', href: '/models', icon: User },
    { label: 'Creators', href: '/orgazumfans/browse', icon: Camera },
    { label: 'Communities', href: '/communities', icon: Users, badge: 'New', badgeColor: 'from-pink-500 to-purple-500' },
    { label: 'Contact', href: '/contact', icon: Mail },
  ];

  return (
    <nav className="bg-gradient-to-r from-pink-300 via-pink-200 to-cyan-200 text-gray-800 shadow-md sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl shadow-md overflow-hidden">
              <LogoIcon className="w-full h-full" />
            </div>
            <div className="hidden sm:block">
              <div className="font-bold text-lg bg-gradient-to-r from-pink-600 to-cyan-600 bg-clip-text text-transparent">
                Orgazum911
              </div>
              <div className="text-xs text-gray-600 font-medium">Travel</div>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden lg:flex items-center gap-1">
            {navItems.map((item) => (
              <Link
                key={item.label}
                to={item.href}
                className="px-3 py-2 text-sm font-medium text-gray-700 hover:bg-white/50 hover:text-pink-600 rounded-md transition-colors flex items-center gap-1.5 relative"
              >
                <item.icon className="w-4 h-4" />
                {item.label}
                {item.badge && (
                  <span className={`absolute -top-1 -right-1 text-[10px] font-bold text-white px-1.5 py-0.5 rounded-full bg-gradient-to-r ${item.badgeColor} shadow-sm`}>
                    {item.badge}
                  </span>
                )}
              </Link>
            ))}
          </div>

          {/* Right Side Actions */}
          <div className="flex items-center gap-3">
            {/* Candy Balance (Desktop - Authenticated Users Only) */}
            {user && (
              <Button
                onClick={() => navigate('/candy/shop')}
                className="hidden md:flex items-center gap-2 bg-gradient-to-r from-yellow-400 to-orange-400 hover:from-yellow-500 hover:to-orange-500 text-gray-900 font-semibold border-0 shadow-md"
                size="sm"
              >
                <Sparkles className="w-4 h-4" />
                {candyBalance.toLocaleString()} 🍬
              </Button>
            )}

            {/* Upload Button */}
            {user && (
              <Button
                onClick={() => navigate('/user/dashboard')}
                className="hidden md:flex items-center gap-2 bg-gradient-to-r from-pink-400 to-cyan-400 hover:from-pink-500 hover:to-cyan-500 text-white border-0"
                size="sm"
              >
                <Upload className="w-4 h-4" />
                Upload
              </Button>
            )}

            {/* Message Icons */}
            <div className="flex gap-2">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => (user ? navigate('/messages') : navigate('/auth'))}
                className="text-gray-700 hover:bg-white/50 hover:text-pink-600"
                title="Travel Agency Chat"
              >
                <MessageCircle className="w-5 h-5" />
              </Button>

              <Button
                variant="ghost"
                size="icon"
                onClick={() => (user ? navigate('/orgazumfans/messages') : navigate('/auth'))}
                className="text-gray-700 hover:bg-white/50 hover:text-cyan-600 relative"
                title="Creator Messages"
              >
                <Users className="w-5 h-5" />
                {user && (
                  <span className="absolute -top-1 -right-1 bg-gradient-to-r from-pink-500 to-cyan-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                    3
                  </span>
                )}
              </Button>
            </div>

            <div className="h-6 w-px bg-pink-300 hidden md:block" />

            {/* User Menu or Auth Buttons */}
            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="sm" className="text-gray-700 hover:bg-white/50 hover:text-pink-600">
                    <User className="w-4 h-4 mr-2" />
                    Account
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-64 border-pink-200">
                  <div className="px-2 py-1.5 text-sm font-semibold text-gray-700">{user.email}</div>

                  {/* Candy Balance in Dropdown */}
                  <div className="px-2 py-2 bg-gradient-to-r from-yellow-50 to-orange-50 rounded-md mx-2 my-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-gray-600 font-medium">Candy Balance</span>
                      <span className="text-lg font-bold text-gray-900 flex items-center gap-1">
                        {candyBalance.toLocaleString()} 🍬
                      </span>
                    </div>
                    <Button
                      onClick={() => {
                        navigate('/candy/shop');
                      }}
                      size="sm"
                      className="w-full mt-2 bg-gradient-to-r from-yellow-400 to-orange-400 hover:from-yellow-500 hover:to-orange-500 text-gray-900 border-0 text-xs"
                    >
                      <Sparkles className="w-3 h-3 mr-1" />
                      Buy Candy
                    </Button>
                  </div>

                  <DropdownMenuSeparator className="bg-pink-100" />

                  <DropdownMenuItem onClick={() => navigate('/dashboard')} className="hover:bg-pink-50">
                    <LayoutDashboard className="w-4 h-4 mr-2 text-pink-500" />
                    My Dashboard
                  </DropdownMenuItem>

                  <DropdownMenuItem onClick={() => navigate('/orgazumfans/dashboard')} className="hover:bg-cyan-50">
                    <LayoutDashboard className="w-4 h-4 mr-2 text-cyan-500" />
                    Creator Dashboard
                  </DropdownMenuItem>

                  <DropdownMenuItem onClick={() => navigate('/orgazumfans/dashboard')} className="hover:bg-pink-50">
                    <Upload className="w-4 h-4 mr-2 text-pink-500" />
                    Upload Content
                  </DropdownMenuItem>

                  <DropdownMenuSeparator className="bg-pink-100" />

                  {/* Communities Section */}
                  <div className="px-2 py-1 text-xs font-semibold text-gray-500 uppercase">Communities</div>

                  <DropdownMenuItem onClick={() => navigate('/communities')} className="hover:bg-purple-50">
                    <TrendingUp className="w-4 h-4 mr-2 text-purple-500" />
                    Browse Communities
                  </DropdownMenuItem>

                  <DropdownMenuItem onClick={() => navigate('/communities/create')} className="hover:bg-purple-50">
                    <Plus className="w-4 h-4 mr-2 text-purple-500" />
                    Create Community
                  </DropdownMenuItem>

                  <DropdownMenuSeparator className="bg-pink-100" />

                  <DropdownMenuItem onClick={() => navigate('/messages')} className="hover:bg-pink-50">
                    <MessageCircle className="w-4 h-4 mr-2 text-pink-500" />
                    Travel Agency Chat
                  </DropdownMenuItem>

                  <DropdownMenuItem onClick={() => navigate('/orgazumfans/messages')} className="hover:bg-cyan-50">
                    <Users className="w-4 h-4 mr-2 text-cyan-500" />
                    Creator Messages
                  </DropdownMenuItem>

                  <DropdownMenuSeparator className="bg-pink-100" />

                  {isAdmin && (
                    <>
                      <DropdownMenuItem onClick={() => navigate('/admin')} className="hover:bg-cyan-50">
                        <Settings className="w-4 h-4 mr-2 text-cyan-500" />
                        Admin Dashboard
                      </DropdownMenuItem>
                      <DropdownMenuSeparator className="bg-pink-100" />
                    </>
                  )}

                  <DropdownMenuItem onClick={handleSignOut} className="text-pink-600 hover:bg-pink-50">
                    <LogOut className="w-4 h-4 mr-2" />
                    Sign Out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <div className="hidden sm:flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => navigate('/auth?mode=login')}
                  className="text-gray-700 hover:bg-white/50 hover:text-pink-600"
                >
                  Login
                </Button>
                <Button
                  size="sm"
                  onClick={() => navigate('/auth?mode=register')}
                  className="bg-gradient-to-r from-pink-400 to-cyan-400 hover:from-pink-500 hover:to-cyan-500 text-white border-0"
                >
                  Register
                </Button>
              </div>
            )}

            {/* Mobile Menu Toggle */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 rounded-md hover:bg-white/50 text-gray-700"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden py-4 border-t border-pink-200">
            <div className="flex flex-col gap-2">
              {/* Candy Balance - Mobile */}
              {user && (
                <div className="px-4 py-3 bg-gradient-to-r from-yellow-50 to-orange-50 rounded-lg mx-2 mb-2">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-semibold text-gray-700">Candy Balance</span>
                    <span className="text-xl font-bold text-gray-900">{candyBalance.toLocaleString()} 🍬</span>
                  </div>
                  <Button
                    onClick={() => {
                      navigate('/candy/shop');
                      setMobileMenuOpen(false);
                    }}
                    size="sm"
                    className="w-full bg-gradient-to-r from-yellow-400 to-orange-400 hover:from-yellow-500 hover:to-orange-500 text-gray-900 border-0"
                  >
                    <Sparkles className="w-4 h-4 mr-2" />
                    Buy Candy
                  </Button>
                </div>
              )}

              {navItems.map((item) => (
                <Link
                  key={item.label}
                  to={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-4 py-2 text-gray-700 hover:bg-white/50 hover:text-pink-600 rounded-md transition-colors flex items-center gap-2 relative"
                >
                  <item.icon className="w-4 h-4" />
                  {item.label}
                  {item.badge && (
                    <span className={`ml-auto text-[10px] font-bold text-white px-2 py-0.5 rounded-full bg-gradient-to-r ${item.badgeColor}`}>
                      {item.badge}
                    </span>
                  )}
                </Link>
              ))}

              {!user && (
                <div className="flex gap-2 px-4 pt-4 border-t border-pink-200 mt-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      navigate('/auth?mode=login');
                      setMobileMenuOpen(false);
                    }}
                    className="flex-1 border-pink-300 text-gray-700 hover:bg-pink-50"
                  >
                    Login
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => {
                      navigate('/auth?mode=register');
                      setMobileMenuOpen(false);
                    }}
                    className="flex-1 bg-gradient-to-r from-pink-400 to-cyan-400 hover:from-pink-500 hover:to-cyan-500 text-white border-0"
                  >
                    Register
                  </Button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </nav>
  );
};