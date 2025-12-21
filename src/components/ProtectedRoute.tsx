import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requireAdmin?: boolean;
}

export const ProtectedRoute = ({ children, requireAdmin = false }: ProtectedRouteProps) => {
  const { user, loading } = useAuth();
  const location = useLocation();
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [checkingAdmin, setCheckingAdmin] = useState(true);

  useEffect(() => {
    const checkAdminStatus = async () => {
      if (! user) {
        setCheckingAdmin(false);
        return;
      }

      if (!requireAdmin) {
        setCheckingAdmin(false);
        return;
      }

      try {
        const { data: profile } = await supabase
          .from('profiles')
          . select('is_admin')
          .eq('user_id', user.id)
          .single();

        setIsAdmin((profile as any)?.is_admin === true);
      } catch (error) {
        console.error('Error checking admin status:', error);
        setIsAdmin(false);
      } finally {
        setCheckingAdmin(false);
      }
    };

    checkAdminStatus();
  }, [user, requireAdmin]);

  // Show loading spinner while checking auth or admin status
  if (loading || (requireAdmin && checkingAdmin)) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  // Not logged in
  if (!user) {
    // If trying to access admin, send to admin login
    if (requireAdmin) {
      return <Navigate to="/admin/login" replace />;
    }
    // Otherwise send to regular auth
    return <Navigate to="/auth" replace />;
  }

  // Logged in but not admin, trying to access admin route
  if (requireAdmin && isAdmin === false) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900">
        <div className="text-center text-white p-8">
          <h1 className="text-4xl font-bold mb-4">Access Denied</h1>
          <p className="text-xl mb-6">You do not have administrator privileges.</p>
          <a href="/" className="text-red-500 underline">Return to Home</a>
        </div>
      </div>
    );
  }

  // All checks passed
  return <>{children}</>;
};
