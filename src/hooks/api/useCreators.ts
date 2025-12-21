import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';

export type Creator = {
  id: string;
  user_id: string;
  username: string;
  display_name: string | null;
  bio: string | null;
  profile_image_url: string | null;
  cover_image_url: string | null;
  verification_status: string | null;
  age: number | null;
  location: string | null;
  is_active: boolean;
  rating: number | null;
  total_subscribers: number;
  total_earnings: number;
  created_at: string;
};

export function useCreators(category?: string, search?: string) {
  return useQuery({
    queryKey: ['creators', category, search],
    queryFn: async () => {
      let query = supabase
        .from('creator_profiles')
        .select('*')
        .eq('is_active', true)
        .order('total_subscribers', { ascending: false });

      if (search) {
        query = query. or(`username. ilike.%${search}%,display_name.ilike.%${search}%`);
      }

      const { data, error } = await query;
      if (error) throw error;

      return {
        creators: data || [],
        pagination: {
          page: 1,
          limit: 20,
          total: data?.length || 0,
          pages: 1,
        },
      };
    },
    staleTime: 5 * 60 * 1000,
  });
}

export function useCreator(username: string) {
  return useQuery({
    queryKey: ['creator', username],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('creator_profiles')
        .select('*')
        .eq('username', username)
        .single();

      if (error) throw error;
      return data as Creator;
    },
  });
}

export function useCreatorContent(creatorId: string) {
  return useQuery({
    queryKey: ['creator-content', creatorId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('content')
        .select('*')
        .eq('creator_id', creatorId)
        . order('created_at', { ascending: false });

      if (error) throw error;
      return data;
    },
  });
}
