import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from './use-toast';

export interface Destination {
  id: string;
  name: string;
  state: string;
  description: string | null;
  image_url: string | null;
  created_at: string;
}

export const useDestinations = () => {
  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchDestinations = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('destinations')
        .select('*')
        .order('state', { ascending: true })
        .order('name', { ascending: true });

      if (error) throw error;
      setDestinations(data || []);
    } catch (error: any) {
      toast({
        title: 'Error loading destinations',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDestinations();

    // Real-time subscription
    const channel = supabase
      .channel('destinations-changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'destinations' },
        () => {
          fetchDestinations();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const createDestination = async (destinationData: any) => {
    const { data, error } = await supabase
      .from('destinations')
      .insert([destinationData])
      .select()
      .single();

    if (error) throw error;
    return data;
  };

  const bulkCreateDestinations = async (destinations: any[]) => {
    const { data, error } = await supabase
      .from('destinations')
      .insert(destinations)
      .select();

    if (error) throw error;
    return data;
  };

  const updateDestination = async (id: string, destinationData: Partial<Destination>) => {
    const { data, error } = await supabase
      .from('destinations')
      .update(destinationData)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data;
  };

  const deleteDestination = async (id: string) => {
    const { error } = await supabase
      .from('destinations')
      .delete()
      .eq('id', id);

    if (error) throw error;
  };

  return {
    destinations,
    loading,
    fetchDestinations,
    createDestination,
    bulkCreateDestinations,
    updateDestination,
    deleteDestination,
  };
};
