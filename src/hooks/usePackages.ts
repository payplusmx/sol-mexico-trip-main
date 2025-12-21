import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from './use-toast';

export interface Package {
  id: string;
  title: string;
  description: string | null;
  destination_id: string | null;
  type: string | null;
  price: number;
  duration: number;
  image_url: string | null;
  itinerary: string | null;
  highlights: string | null;
  whats_included: string | null;
  whats_not_included: string | null;
  visible: boolean;
  created_at: string;
  updated_at: string;
  destinations?: {
    id: string;
    name: string;
    state: string;
  };
}

export const usePackages = () => {
  const [packages, setPackages] = useState<Package[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchPackages = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('packages')
        .select(`
          *,
          destinations (
            id,
            name,
            state
          )
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setPackages(data || []);
    } catch (error: any) {
      toast({
        title: 'Error loading packages',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPackages();

    // Real-time subscription
    const channel = supabase
      .channel('packages-changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'packages' },
        () => {
          fetchPackages();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const createPackage = async (packageData: any) => {
    const { data, error} = await supabase
      .from('packages')
      .insert([packageData])
      .select()
      .single();

    if (error) throw error;
    return data;
  };

  const updatePackage = async (id: string, packageData: Partial<Package>) => {
    const { data, error } = await supabase
      .from('packages')
      .update(packageData)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data;
  };

  const deletePackage = async (id: string) => {
    const { error } = await supabase
      .from('packages')
      .delete()
      .eq('id', id);

    if (error) throw error;
  };

  const toggleVisibility = async (id: string, visible: boolean) => {
    const { error } = await supabase
      .from('packages')
      .update({ visible })
      .eq('id', id);

    if (error) throw error;
  };

  return {
    packages,
    loading,
    fetchPackages,
    createPackage,
    updatePackage,
    deletePackage,
    toggleVisibility,
  };
};
