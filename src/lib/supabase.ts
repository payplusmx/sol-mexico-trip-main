import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || '';

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true,
    storage: localStorage,
  },
});

export const getAuthHeaders = async () => {
  const { data: { session } } = await supabase. auth.getSession();
  return {
    Authorization: `Bearer ${session?.access_token}`,
  };
};

// Types matching YOUR existing database
export type Profile = {
  id: string;
  user_id: string;
  full_name: string | null;
  phone: string | null;
  avatar_url: string | null;
  language: string | null;
  role: string | null;
  is_admin: boolean | null;
  created_at: string;
  updated_at: string;
};

export type CreatorProfile = {
  id: string;
  user_id: string;
  stage_name: string;
  bio: string | null;
  category: string | null;
  subscription_price: number;
  is_verified: boolean;
  subscriber_count: number;
  avatar_url: string | null;
  cover_url: string | null;
  created_at: string;
};

export type Content = {
  id: string;
  creator_id: string;
  title: string | null;
  description: string | null;
  type: string;
  url: string;
  thumbnail_url: string | null;
  likes: number;
  views: number;
  created_at: string;
};
