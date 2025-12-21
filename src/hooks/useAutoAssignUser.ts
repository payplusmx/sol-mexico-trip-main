import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

export const useAutoAssignUser = () => {
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const getCurrentUser = async () => {
      try {
        const { data: { user }, error } = await supabase.auth.getUser();
        if (error) throw error;
        setCurrentUserId(user?.id || null);
      } catch (error) {
        console.error('Error fetching current user:', error);
        setCurrentUserId(null);
      } finally {
        setLoading(false);
      }
    };

    getCurrentUser();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      setCurrentUserId(session?.user?.id || null);
    });

    return () => subscription.unsubscribe();
  }, []);

  const assignCreator = <T extends Record<string, any>>(data: T): T & { created_by: string | null } => {
    return {
      ...data,
      created_by: currentUserId,
    };
  };

  return {
    currentUserId,
    loading,
    assignCreator,
  };
};
