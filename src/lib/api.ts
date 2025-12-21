import { supabase } from '@/integrations/supabase/client';

// Authentication API
export const authAPI = {
  signUp: async (email: string, password: string, fullName: string) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/`,
        data: {
          full_name: fullName,
        },
      },
    });
    return { data, error };
  },

  signIn: async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    return { data, error };
  },

  signOut: async () => {
    const { error } = await supabase.auth.signOut();
    return { error };
  },

  getSession: async () => {
    const { data, error } = await supabase.auth.getSession();
    return { session: data.session, error };
  },
};

// Packages API with destination join
export const packagesAPI = {
  getAll: async (filters?: any) => {
    let query = supabase
      .from('packages')
      .select(
        `
        *,
        destinations (
          id,
          name,
          state,
          description,
          image_url
        )
      `
      )
      .eq('visible', true)
      .order('created_at', { ascending: false });

    if (filters?.destination) query = query.eq('destination_id', filters.destination);
    if (filters?.type) query = query.eq('type', filters.type);
    if (filters?.minPrice) query = query.gte('price', filters.minPrice);
    if (filters?.maxPrice) query = query.lte('price', filters.maxPrice);

    const { data, error } = await query;
    if (error) throw error;
    return data || [];
  },

  getById: async (id: string) => {
    const { data, error } = await supabase
      .from('packages')
      .select(
        `
        *,
        destinations (
          id,
          name,
          state,
          description,
          image_url
        )
      `
      )
      .eq('id', id)
      .single();

    if (error) throw error;
    return data;
  },

  create: async (packageData: any) => {
    const { data, error } = await supabase.from('packages').insert(packageData).select().single();
    if (error) throw error;
    return data;
  },

  update: async (id: string, packageData: any) => {
    const { data, error } = await supabase.from('packages').update(packageData).eq('id', id).select().single();
    if (error) throw error;
    return data;
  },

  delete: async (id: string) => {
    const { error } = await supabase.from('packages').delete().eq('id', id);
    if (error) throw error;
    return { success: true };
  },
};

// Bookings API (per-user and simple list)
export const bookingsAPI = {
  create: async (bookingData: any) => {
    const { data, error } = await supabase.from('bookings').insert(bookingData).select().single();
    if (error) throw error;
    return data;
  },

  getByUserId: async (userId: string) => {
    const { data, error } = await supabase
      .from('bookings')
      .select(
        `
        *,
        packages (
          *,
          destinations (
            id,
            name,
            state
          )
        )
      `
      )
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  },

  getAll: async () => {
    const { data, error } = await supabase
      .from('bookings')
      .select(
        `
        *,
        packages (
          *,
          destinations (
            id,
            name,
            state
          )
        )
      `
      )
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  },

  update: async (id: string, bookingData: any) => {
    const { data, error } = await supabase.from('bookings').update(bookingData).eq('id', id).select().single();
    if (error) throw error;
    return data;
  },

  cancel: async (id: string) => {
    const { error } = await supabase.from('bookings').update({ status: 'cancelled' }).eq('id', id);
    if (error) throw error;
    return { success: true };
  },
};

// Bookings Admin API (full join)
export const bookingsAdminAPI = {
  getAll: async () => {
    const { data, error } = await supabase
      .from('bookings')
      .select('*, profiles(full_name), packages(title)')
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data || [];
  },
};

// Destinations API
export const destinationsAPI = {
  getAll: async () => {
    const { data, error } = await supabase.from('destinations').select('*').order('state', { ascending: true });
    if (error) throw error;
    return data || [];
  },

  create: async (destinationData: any) => {
    const { data, error } = await supabase.from('destinations').insert(destinationData).select().single();
    if (error) throw error;
    return data;
  },
};

// Extras API
export const extrasAPI = {
  getAll: async () => {
    const { data, error } = await supabase.from('extras').select('*').order('category', { ascending: true });
    if (error) throw error;
    return data || [];
  },

  create: async (extraData: any) => {
    const { data, error } = await supabase.from('extras').insert(extraData).select().single();
    if (error) throw error;
    return data;
  },
};

// File Uploads API
export const uploadAPI = {
  uploadImage: async (file: File, bucket: string = 'packages') => {
    const fileExt = file.name.split('.').pop();
    const fileName = `${Math.random()}.${fileExt}`;
    const filePath = `${fileName}`;

    const { error: uploadError } = await supabase.storage.from(bucket).upload(filePath, file);
    if (uploadError) throw uploadError;

    const {
      data: { publicUrl },
    } = supabase.storage.from(bucket).getPublicUrl(filePath);

    return { url: publicUrl };
  },

  uploadDocument: async (file: File, userId: string) => {
    const fileExt = file.name.split('.').pop();
    const fileName = `${userId}/${Math.random()}.${fileExt}`;

    const { error: uploadError } = await supabase.storage.from('documents').upload(fileName, file);
    if (uploadError) throw uploadError;

    const {
      data: { publicUrl },
    } = supabase.storage.from('documents').getPublicUrl(fileName);

    return { url: publicUrl };
  },
};

// Tags API
export const tagsAPI = {
  getAll: async () => {
    const { data, error } = await supabase.from('tags').select('*').order('name', { ascending: true });
    if (error) throw error;
    return data || [];
  },

  create: async (tagData: any) => {
    const { data, error } = await supabase.from('tags').insert(tagData).select().single();
    if (error) throw error;
    return data;
  },
};

// Pages API
export const pagesAPI = {
  getAll: async () => {
    const { data, error } = await supabase.from('pages').select('*').order('created_at', { ascending: false });
    if (error) throw error;
    return data || [];
  },

  getBySlug: async (slug: string) => {
    const { data, error } = await supabase.from('pages').select('*').eq('slug', slug).eq('visible', true).single();
    if (error) throw error;
    return data;
  },

  create: async (pageData: any) => {
    const { data, error } = await supabase.from('pages').insert(pageData).select().single();
    if (error) throw error;
    return data;
  },

  update: async (id: string, pageData: any) => {
    const { data, error } = await supabase.from('pages').update(pageData).eq('id', id).select().single();
    if (error) throw error;
    return data;
  },
};

// Candy Balance API (Supabase client; avoids REST 406)
export const candyAPI = {
  getBalance: async (userId: string) => {
    const { data, error } = await supabase
      .from('user_candy_balance')
      .select('candy_balance')
      .eq('user_id', userId)
      .single();
    if (error) throw error;
    return data?.candy_balance ?? 0;
  },
};

// Models API
export const modelsAPI = {
  getAll: async () => {
    const { data, error } = await supabase.from('models').select('*').order('created_at', { ascending: false });
    if (error) throw error;
    return data || [];
  },

  getById: async (id: string) => {
    const { data, error } = await supabase.from('models').select('*').eq('id', id).single();
    if (error) throw error;
    return data;
  },

  create: async (modelData: any) => {
    const { data, error } = await supabase.from('models').insert(modelData).select('*').single(); // return representation
    if (error) throw error;
    return data;
  },

  update: async (id: string, modelData: any) => {
    const { data, error } = await supabase.from('models').update(modelData).eq('id', id).select('*').single(); // return representation
    if (error) throw error;
    return data;
  },

  delete: async (id: string) => {
    const { error } = await supabase.from('models').update({ deleted_at: new Date().toISOString() }).eq('id', id);
    if (error) throw error;
    return { success: true };
  },

  toggleActive: async (id: string, isActive: boolean) => {
    const { data, error } = await supabase.from('models').update({ is_active: isActive }).eq('id', id).select('*').single();
    if (error) throw error;
    return data;
  },

  toggleVerified: async (id: string, isVerified: boolean) => {
    const { data, error } = await supabase.from('models').update({ is_verified: isVerified }).eq('id', id).select('*').single();
    if (error) throw error;
    return data;
  },

  toggleVIP: async (id: string, isVip: boolean) => {
    const { data, error } = await supabase.from('models').update({ is_vip: isVip }).eq('id', id).select('*').single();
    if (error) throw error;
    return data;
  },
};

// OrgazumFans Creators API (localStorage-based for mock data)
const CREATORS_STORAGE_KEY = 'orgazumfans_creators';

// Default mock creators data - ALL 36 CREATORS
const DEFAULT_CREATORS = [
  {
    id: '1',
    username: 'sofia_beach',
    display_name: 'Sofia Beach',
    bio: 'Bikini model & beach lover 👙 Swimwear content & tropical vibes.  Miami based 🌴',
    profile_image_url: 'https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?w=150&h=150&fit=crop&crop=face',
    cover_image_url: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=800&h=400&fit=crop',
    verification_status: 'verified',
    location: 'Miami, FL',
    total_subscribers: 24500,
    category: 'Bikini',
    price: '$9.99/mo',
    is_active: true,
    created_at: '2024-01-15T00:00:00Z',
  },
  {
    id: '2',
    username: 'tropical_tanya',
    display_name: 'Tropical Tanya',
    bio: 'Swimsuit model 🏝️ Beach photoshoots & resort wear. Living the island life ☀️',
    profile_image_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&h=150&fit=crop&crop=face',
    cover_image_url: 'https://images.unsplash.com/photo-1526510747491-27d6d1b9e586?w=800&h=400&fit=crop',
    verification_status: 'verified',
    location: 'Malibu, CA',
    total_subscribers: 31200,
    category: 'Bikini',
    price: '$12.99/mo',
    is_active: true,
    created_at: '2024-02-20T00:00:00Z',
  },
  {
    id: '3',
    username: 'wave_rider_wendy',
    display_name: 'Wendy Waves',
    bio: 'Surf girl & bikini babe 🏄‍♀️ Ocean is my runway. Exclusive beach content 🌊',
    profile_image_url: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=150&h=150&fit=crop&crop=face',
    cover_image_url: 'https://images.unsplash.com/photo-1516726817505-f5ed825624d8?w=800&h=400&fit=crop',
    verification_status: 'verified',
    location: 'San Diego, CA',
    total_subscribers: 18900,
    category: 'Bikini',
    price: '$8.99/mo',
    is_active: true,
    created_at: '2024-03-10T00:00:00Z',
  },
  {
    id: '4',
    username: 'isla_paradise',
    display_name: 'Isla Paradise',
    bio: 'Hawaiian bikini model 🌺 Tropical photoshoots & beachwear. Aloha vibes only 🤙',
    profile_image_url: 'https://images.unsplash.com/photo-1488426862026-3ee34a7d66df?w=150&h=150&fit=crop&crop=face',
    cover_image_url: 'https://images.unsplash.com/photo-1469460340997-2f854421e72f?w=800&h=400&fit=crop',
    verification_status: 'verified',
    location: 'Honolulu, HI',
    total_subscribers: 27600,
    category: 'Bikini',
    price: '$11.99/mo',
    is_active: true,
    created_at: '2024-03-15T00:00:00Z',
  },
  {
    id: '5',
    username: 'sandy_shores',
    display_name: 'Sandy Shores',
    bio: 'Swimwear influencer 👙 Brand collabs & exclusive content. Beach is my office 🏖️',
    profile_image_url: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&h=150&fit=crop&crop=face',
    cover_image_url: 'https://images.unsplash.com/photo-1508835277982-1c1b0e205603?w=800&h=400&fit=crop',
    verification_status: 'verified',
    location: 'Cancun, Mexico',
    total_subscribers: 35400,
    category: 'Bikini',
    price: '$10.99/mo',
    is_active: true,
    created_at: '2024-03-20T00:00:00Z',
  },
  {
    id: '6',
    username: 'coral_queen',
    display_name: 'Coral Queen',
    bio: 'Underwater & bikini model 🐚 Unique ocean photography.  Dive into my world 🧜‍♀️',
    profile_image_url: 'https://images.unsplash.com/photo-1502823403499-6ccfcf4fb453?w=150&h=150&fit=crop&crop=face',
    cover_image_url: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=800&h=400&fit=crop',
    verification_status: 'verified',
    location: 'Bali, Indonesia',
    total_subscribers: 22100,
    category: 'Bikini',
    price: '$13.99/mo',
    is_active: true,
    created_at: '2024-03-25T00:00:00Z',
  },
  {
    id: '7',
    username: 'lace_and_grace',
    display_name: 'Lace & Grace',
    bio: 'Lingerie model & boudoir queen 🖤 Elegant & sensual content. Classy never trashy ✨',
    profile_image_url: 'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?w=150&h=150&fit=crop&crop=face',
    cover_image_url: 'https://images.unsplash.com/photo-1496440737103-cd596325d314?w=800&h=400&fit=crop',
    verification_status: 'verified',
    location: 'New York, NY',
    total_subscribers: 45200,
    category: 'Lingerie',
    price: '$14.99/mo',
    is_active: true,
    created_at: '2024-04-01T00:00:00Z',
  },
  {
    id: '8',
    username: 'silk_dreams',
    display_name: 'Silk Dreams',
    bio: 'Luxury lingerie model 💎 High-end brands & boudoir. Sophistication meets sexy 🥂',
    profile_image_url: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&h=150&fit=crop&crop=face',
    cover_image_url: 'https://images.unsplash.com/photo-1504703395950-b89145a5425b?w=800&h=400&fit=crop',
    verification_status: 'verified',
    location: 'Paris, France',
    total_subscribers: 52800,
    category: 'Lingerie',
    price: '$19.99/mo',
    is_active: true,
    created_at: '2024-04-05T00:00:00Z',
  },
  {
    id: '9',
    username: 'velvet_vixen',
    display_name: 'Velvet Vixen',
    bio: "Boudoir photographer's muse 📸 Artistic lingerie content. Celebrating femininity 🌹",
    profile_image_url: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&h=150&fit=crop&crop=face',
    cover_image_url: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?w=800&h=400&fit=crop',
    verification_status: 'verified',
    location: 'Los Angeles, CA',
    total_subscribers: 38900,
    category: 'Lingerie',
    price: '$15.99/mo',
    is_active: true,
    created_at: '2024-04-10T00:00:00Z',
  },
  {
    id: '10',
    username: 'midnight_lace',
    display_name: 'Midnight Lace',
    bio: 'Dark & romantic lingerie 🖤 Moody boudoir vibes. Exclusive midnight drops 🌙',
    profile_image_url: 'https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?w=150&h=150&fit=crop&crop=face',
    cover_image_url: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=800&h=400&fit=crop',
    verification_status: 'verified',
    location: 'London, UK',
    total_subscribers: 41300,
    category: 'Lingerie',
    price: '$16.99/mo',
    is_active: true,
    created_at: '2024-04-15T00:00:00Z',
  },
  {
    id: '11',
    username: 'ruby_romance',
    display_name: 'Ruby Romance',
    bio: 'Vintage lingerie collector 🎀 Retro pin-up meets modern boudoir. Old Hollywood glam 💋',
    profile_image_url: 'https://images.unsplash.com/photo-1489424731084-a5d8b219a5bb?w=150&h=150&fit=crop&crop=face',
    cover_image_url: 'https://images.unsplash.com/photo-1502767089025-6572583495f9?w=800&h=400&fit=crop',
    verification_status: 'verified',
    location: 'Chicago, IL',
    total_subscribers: 29700,
    category: 'Lingerie',
    price: '$12.99/mo',
    is_active: true,
    created_at: '2024-04-20T00:00:00Z',
  },
  {
    id: '12',
    username: 'satin_serenity',
    display_name: 'Satin Serenity',
    bio: 'Sleepwear & lingerie model 💤 Cozy yet sexy content. Sweet dreams guaranteed 😴✨',
    profile_image_url: 'https://images.unsplash.com/photo-1464863979621-258859e62245?w=150&h=150&fit=crop&crop=face',
    cover_image_url: 'https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?w=800&h=400&fit=crop',
    verification_status: 'verified',
    location: 'Nashville, TN',
    total_subscribers: 33500,
    category: 'Lingerie',
    price: '$11.99/mo',
    is_active: true,
    created_at: '2024-04-25T00:00:00Z',
  },
  {
    id: '13',
    username: 'inked_iris',
    display_name: 'Inked Iris',
    bio: 'Heavily tattooed model 🖤 Full body artwork on display. Alt beauty queen 👑',
    profile_image_url: 'https://images.unsplash.com/photo-1496440737103-cd596325d314?w=150&h=150&fit=crop&crop=face',
    cover_image_url: 'https://images.unsplash.com/photo-1520350094754-f0fdcac35c1c?w=800&h=400&fit=crop',
    verification_status: 'verified',
    location: 'Austin, TX',
    total_subscribers: 48600,
    category: 'Tattoo',
    price: '$13.99/mo',
    is_active: true,
    created_at: '2024-05-01T00:00:00Z',
  },
  {
    id: '14',
    username: 'tattoo_temptress',
    display_name: 'Tattoo Temptress',
    bio: 'Ink addict & alternative model 💉 Showcasing body art.  Every tattoo tells a story 📖',
    profile_image_url: 'https://images.unsplash.com/photo-1504703395950-b89145a5425b?w=150&h=150&fit=crop&crop=face',
    cover_image_url: 'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?w=800&h=400&fit=crop',
    verification_status: 'verified',
    location: 'Portland, OR',
    total_subscribers: 37200,
    category: 'Tattoo',
    price: '$12.99/mo',
    is_active: true,
    created_at: '2024-05-05T00:00:00Z',
  },
  {
    id: '15',
    username: 'rebel_rose',
    display_name: 'Rebel Rose',
    bio: 'Tattooed pin-up girl 🌹 Classic style with modern ink. Bad girl with a sweet side 😈',
    profile_image_url: 'https://images.unsplash.com/photo-1485875437342-9b39470b3d95?w=150&h=150&fit=crop&crop=face',
    cover_image_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=800&h=400&fit=crop',
    verification_status: 'verified',
    location: 'Las Vegas, NV',
    total_subscribers: 42100,
    category: 'Tattoo',
    price: '$14.99/mo',
    is_active: true,
    created_at: '2024-05-10T00:00:00Z',
  },
  {
    id: '16',
    username: 'skull_candy',
    display_name: 'Skull Candy',
    bio: 'Horror & tattoo model 💀 Spooky vibes all year.  Dark art appreciation 🦇',
    profile_image_url: 'https://images.unsplash.com/photo-1508214751196-bcfd4ca60f91?w=150&h=150&fit=crop&crop=face',
    cover_image_url: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=800&h=400&fit=crop',
    verification_status: 'verified',
    location: 'New Orleans, LA',
    total_subscribers: 31800,
    category: 'Tattoo',
    price: '$11.99/mo',
    is_active: true,
    created_at: '2024-05-15T00:00:00Z',
  },
  {
    id: '17',
    username: 'neo_noir',
    display_name: 'Neo Noir',
    bio: 'Blackwork tattoo model 🖤 Minimalist ink aesthetic. Dark & artistic content 🎨',
    profile_image_url: 'https://images.unsplash.com/photo-1499557354967-2b2d8910bcca?w=150&h=150&fit=crop&crop=face',
    cover_image_url: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=800&h=400&fit=crop',
    verification_status: 'verified',
    location: 'Brooklyn, NY',
    total_subscribers: 28400,
    category: 'Tattoo',
    price: '$10.99/mo',
    is_active: true,
    created_at: '2024-05-20T00:00:00Z',
  },
  {
    id: '18',
    username: 'colorful_chaos',
    display_name: 'Colorful Chaos',
    bio: 'Vibrant tattoo collector 🌈 Color sleeve showcase. Walking art gallery ✨',
    profile_image_url: 'https://images.unsplash.com/photo-1492633423870-43d1cd2775eb?w=150&h=150&fit=crop&crop=face',
    cover_image_url: 'https://images.unsplash.com/photo-1488426862026-3ee34a7d66df?w=800&h=400&fit=crop',
    verification_status: 'verified',
    location: 'Denver, CO',
    total_subscribers: 25600,
    category: 'Tattoo',
    price: '$9.99/mo',
    is_active: true,
    created_at: '2024-05-25T00:00:00Z',
  },
  {
    id: '19',
    username: 'gothic_goddess',
    display_name: 'Gothic Goddess',
    bio: 'Dark queen of the night 🖤 Goth fashion & lifestyle. Embrace the darkness 🌑',
    profile_image_url: 'https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?w=150&h=150&fit=crop&crop=face',
    cover_image_url: 'https://images.unsplash.com/photo-1502823403499-6ccfcf4fb453?w=800&h=400&fit=crop',
    verification_status: 'verified',
    location: 'Seattle, WA',
    total_subscribers: 39800,
    category: 'Goth',
    price: '$12.99/mo',
    is_active: true,
    created_at: '2024-06-01T00:00:00Z',
  },
  {
    id: '20',
    username: 'vampira_vex',
    display_name: 'Vampira Vex',
    bio: 'Vampire aesthetic 🧛‍♀️ Dark romantic content. Eternal night vibes 🦇',
    profile_image_url: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=150&h=150&fit=crop&crop=face',
    cover_image_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=800&h=400&fit=crop',
    verification_status: 'verified',
    location: 'Salem, MA',
    total_subscribers: 44200,
    category: 'Goth',
    price: '$14.99/mo',
    is_active: true,
    created_at: '2024-06-05T00:00:00Z',
  },
  {
    id: '21',
    username: 'raven_midnight',
    display_name: 'Raven Midnight',
    bio: 'Trad goth model 🖤 Cemetery photoshoots & dark fashion. Born in the shadows 🌹',
    profile_image_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&h=150&fit=crop&crop=face',
    cover_image_url: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?w=800&h=400&fit=crop',
    verification_status: 'verified',
    location: 'London, UK',
    total_subscribers: 36500,
    category: 'Goth',
    price: '$13.99/mo',
    is_active: true,
    created_at: '2024-06-10T00:00:00Z',
  },
  {
    id: '22',
    username: 'witch_hazel',
    display_name: 'Witch Hazel',
    bio: 'Witchy goth vibes 🔮 Occult aesthetic & dark beauty. Magic in every post ✨',
    profile_image_url: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&h=150&fit=crop&crop=face',
    cover_image_url: 'https://images.unsplash.com/photo-1496440737103-cd596325d314?w=800&h=400&fit=crop',
    verification_status: 'verified',
    location: 'Portland, OR',
    total_subscribers: 32100,
    category: 'Goth',
    price: '$11.99/mo',
    is_active: true,
    created_at: '2024-06-15T00:00:00Z',
  },
  {
    id: '23',
    username: 'dark_dahlia',
    display_name: 'Dark Dahlia',
    bio: 'Victorian goth princess 👑 Corsets & elegance. Old world dark beauty 🖤',
    profile_image_url: 'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?w=150&h=150&fit=crop&crop=face',
    cover_image_url: 'https://images.unsplash.com/photo-1504703395950-b89145a5425b?w=800&h=400&fit=crop',
    verification_status: 'verified',
    location: 'Edinburgh, UK',
    total_subscribers: 29300,
    category: 'Goth',
    price: '$12.99/mo',
    is_active: true,
    created_at: '2024-06-20T00:00:00Z',
  },
  {
    id: '24',
    username: 'cyber_siren',
    display_name: 'Cyber Siren',
    bio: 'Cybergoth queen 💜 Neon meets darkness.  Futuristic dark content 🤖',
    profile_image_url: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&h=150&fit=crop&crop=face',
    cover_image_url: 'https://images.unsplash.com/photo-1520350094754-f0fdcac35c1c?w=800&h=400&fit=crop',
    verification_status: 'verified',
    location: 'Berlin, Germany',
    total_subscribers: 27800,
    category: 'Goth',
    price: '$10.99/mo',
    is_active: true,
    created_at: '2024-06-25T00:00:00Z',
  },
  {
    id: '25',
    username: 'diamond_diva',
    display_name: 'Diamond Diva',
    bio: 'Luxury glamour model 💎 High fashion & elegance. Living the glamorous life 👑',
    profile_image_url: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=150&h=150&fit=crop&crop=face',
    cover_image_url: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=800&h=400&fit=crop',
    verification_status: 'verified',
    location: 'Beverly Hills, CA',
    total_subscribers: 67500,
    category: 'Glamour',
    price: '$24.99/mo',
    is_active: true,
    created_at: '2024-07-01T00:00:00Z',
  },
  {
    id: '26',
    username: 'golden_girl',
    display_name: 'Golden Girl',
    bio: 'Red carpet glamour ✨ Award show looks & luxury lifestyle. Born to shine 🌟',
    profile_image_url: 'https://images.unsplash.com/photo-1488426862026-3ee34a7d66df?w=150&h=150&fit=crop&crop=face',
    cover_image_url: 'https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?w=800&h=400&fit=crop',
    verification_status: 'verified',
    location: 'Hollywood, CA',
    total_subscribers: 58200,
    category: 'Glamour',
    price: '$19.99/mo',
    is_active: true,
    created_at: '2024-07-05T00:00:00Z',
  },
  {
    id: '27',
    username: 'couture_queen',
    display_name: 'Couture Queen',
    bio: 'High fashion model 👗 Designer showcases & editorial content. Runway ready 💋',
    profile_image_url: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&h=150&fit=crop&crop=face',
    cover_image_url: 'https://images.unsplash.com/photo-1502767089025-6572583495f9?w=800&h=400&fit=crop',
    verification_status: 'verified',
    location: 'Milan, Italy',
    total_subscribers: 71300,
    category: 'Glamour',
    price: '$21.99/mo',
    is_active: true,
    created_at: '2024-07-10T00:00:00Z',
  },
  {
    id: '28',
    username: 'champagne_chic',
    display_name: 'Champagne Chic',
    bio: 'Luxury lifestyle model 🥂 Yachts, jets & designer everything. VIP access only ✈️',
    profile_image_url: 'https://images.unsplash.com/photo-1502823403499-6ccfcf4fb453?w=150&h=150&fit=crop&crop=face',
    cover_image_url: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?w=800&h=400&fit=crop',
    verification_status: 'verified',
    location: 'Monaco',
    total_subscribers: 82100,
    category: 'Glamour',
    price: '$29.99/mo',
    is_active: true,
    created_at: '2024-07-15T00:00:00Z',
  },
  {
    id: '29',
    username: 'starlet_stella',
    display_name: 'Starlet Stella',
    bio: 'Hollywood glamour 🎬 Movie premiere looks & behind the scenes. Silver screen dreams ⭐',
    profile_image_url: 'https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?w=150&h=150&fit=crop&crop=face',
    cover_image_url: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=800&h=400&fit=crop',
    verification_status: 'verified',
    location: 'Los Angeles, CA',
    total_subscribers: 54600,
    category: 'Glamour',
    price: '$17.99/mo',
    is_active: true,
    created_at: '2024-07-20T00:00:00Z',
  },
  {
    id: '30',
    username: 'pearl_elegance',
    display_name: 'Pearl Elegance',
    bio: 'Timeless beauty model 🤍 Classic glamour & sophistication. Grace personified 🦢',
    profile_image_url: 'https://images.unsplash.com/photo-1489424731084-a5d8b219a5bb?w=150&h=150&fit=crop&crop=face',
    cover_image_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=800&h=400&fit=crop',
    verification_status: 'verified',
    location: 'New York, NY',
    total_subscribers: 49800,
    category: 'Glamour',
    price: '$16.99/mo',
    is_active: true,
    created_at: '2024-07-25T00:00:00Z',
  },
  {
    id: '31',
    username: 'flex_queen',
    display_name: 'Flex Queen',
    bio: 'Fitness competitor & model 💪 Workout content & meal plans. Strong is beautiful 🏋️‍♀️',
    profile_image_url: 'https://images.unsplash.com/photo-1464863979621-258859e62245?w=150&h=150&fit=crop&crop=face',
    cover_image_url: 'https://images.unsplash.com/photo-1518310383802-640c2de311b2?w=800&h=400&fit=crop',
    verification_status: 'verified',
    location: 'Miami, FL',
    total_subscribers: 56700,
    category: 'Fitness',
    price: '$14.99/mo',
    is_active: true,
    created_at: '2024-08-01T00:00:00Z',
  },
  {
    id: '32',
    username: 'gym_goddess',
    display_name: 'Gym Goddess',
    bio: "Personal trainer & fitness model 🏃‍♀️ Transform your body with me.  Let's get fit!  💦",
    profile_image_url: 'https://images.unsplash.com/photo-1496440737103-cd596325d314?w=150&h=150&fit=crop&crop=face',
    cover_image_url: 'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=800&h=400&fit=crop',
    verification_status: 'verified',
    location: 'Los Angeles, CA',
    total_subscribers: 63400,
    category: 'Fitness',
    price: '$12.99/mo',
    is_active: true,
    created_at: '2024-08-05T00:00:00Z',
  },
  {
    id: '33',
    username: 'yoga_yara',
    display_name: 'Yoga Yara',
    bio: 'Yoga instructor & wellness model 🧘‍♀️ Flexibility & mindfulness. Namaste 🕉️',
    profile_image_url: 'https://images.unsplash.com/photo-1504703395950-b89145a5425b?w=150&h=150&fit=crop&crop=face',
    cover_image_url: 'https://images.unsplash.com/photo-1506126613408-eca07ce68773?w=800&h=400&fit=crop',
    verification_status: 'verified',
    location: 'Sedona, AZ',
    total_subscribers: 41200,
    category: 'Fitness',
    price: '$11.99/mo',
    is_active: true,
    created_at: '2024-08-10T00:00:00Z',
  },
  {
    id: '34',
    username: 'power_princess',
    display_name: 'Power Princess',
    bio: 'Powerlifter & model 🏋️‍♀️ Breaking barriers & stereotypes. Girls who lift 💪',
    profile_image_url: 'https://images.unsplash.com/photo-1485875437342-9b39470b3d95?w=150&h=150&fit=crop&crop=face',
    cover_image_url: 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=800&h=400&fit=crop',
    verification_status: 'verified',
    location: 'Houston, TX',
    total_subscribers: 38900,
    category: 'Fitness',
    price: '$10.99/mo',
    is_active: true,
    created_at: '2024-08-15T00:00:00Z',
  },
  {
    id: '35',
    username: 'athletic_angel',
    display_name: 'Athletic Angel',
    bio: 'Athlete & fitness influencer 🏅 Sports content & training tips. Sweat with me 💧',
    profile_image_url: 'https://images.unsplash.com/photo-1508214751196-bcfd4ca60f91?w=150&h=150&fit=crop&crop=face',
    cover_image_url: 'https://images.unsplash.com/photo-1518611012118-696072aa579a?w=800&h=400&fit=crop',
    verification_status: 'verified',
    location: 'Denver, CO',
    total_subscribers: 47300,
    category: 'Fitness',
    price: '$13.99/mo',
    is_active: true,
    created_at: '2024-08-20T00:00:00Z',
  },
  {
    id: '36',
    username: 'pilates_princess',
    display_name: 'Pilates Princess',
    bio: 'Pilates instructor & model 🩰 Core strength & elegance. Sculpt your body ✨',
    profile_image_url: 'https://images.unsplash.com/photo-1499557354967-2b2d8910bcca?w=150&h=150&fit=crop&crop=face',
    cover_image_url: 'https://images.unsplash.com/photo-1518310383802-640c2de311b2?w=800&h=400&fit=crop',
    verification_status: 'verified',
    location: 'San Francisco, CA',
    total_subscribers: 35600,
    category: 'Fitness',
    price: '$9.99/mo',
    is_active: true,
    created_at: '2024-08-25T00:00:00Z',
  },
];

// Helper to get creators from localStorage or use defaults
const getStoredCreators = (): any[] => {
  try {
    const stored = localStorage.getItem(CREATORS_STORAGE_KEY);
    if (stored) {
      return JSON.parse(stored);
    }
  } catch (e) {
    console.error('Error reading creators from localStorage:', e);
  }
  // Initialize with default data
  localStorage.setItem(CREATORS_STORAGE_KEY, JSON.stringify(DEFAULT_CREATORS));
  return DEFAULT_CREATORS;
};

// Helper to save creators to localStorage
const saveCreators = (creators: any[]) => {
  localStorage.setItem(CREATORS_STORAGE_KEY, JSON.stringify(creators));
};

export const creatorsAPI = {
  getAll: async () => {
    await new Promise((resolve) => setTimeout(resolve, 100));
    return getStoredCreators();
  },

  getById: async (id: string) => {
    await new Promise((resolve) => setTimeout(resolve, 100));
    const creators = getStoredCreators();
    const creator = creators.find((c) => c.id === id);
    if (!creator) throw new Error('Creator not found');
    return creator;
  },

  getByUsername: async (username: string) => {
    await new Promise((resolve) => setTimeout(resolve, 100));
    const creators = getStoredCreators();
    const creator = creators.find((c) => c.username === username);
    if (!creator) throw new Error('Creator not found');
    return creator;
  },

  create: async (creatorData: any) => {
    await new Promise((resolve) => setTimeout(resolve, 100));
    const creators = getStoredCreators();
    const newCreator = {
      ...creatorData,
      id: Date.now().toString(),
      created_at: new Date().toISOString(),
    };
    creators.unshift(newCreator);
    saveCreators(creators);
    return newCreator;
  },

  update: async (id: string, creatorData: any) => {
    await new Promise((resolve) => setTimeout(resolve, 100));
    const creators = getStoredCreators();
    const index = creators.findIndex((c) => c.id === id);
    if (index === -1) throw new Error('Creator not found');
    creators[index] = { ...creators[index], ...creatorData };
    saveCreators(creators);
    return creators[index];
  },

  delete: async (id: string) => {
    await new Promise((resolve) => setTimeout(resolve, 100));
    const creators = getStoredCreators();
    const filtered = creators.filter((c) => c.id !== id);
    saveCreators(filtered);
    return { success: true };
  },

  toggleActive: async (id: string, isActive: boolean) => {
    await new Promise((resolve) => setTimeout(resolve, 100));
    const creators = getStoredCreators();
    const index = creators.findIndex((c) => c.id === id);
    if (index === -1) throw new Error('Creator not found');
    creators[index].is_active = isActive;
    saveCreators(creators);
    return creators[index];
  },

  toggleVerified: async (id: string, status: string) => {
    await new Promise((resolve) => setTimeout(resolve, 100));
    const creators = getStoredCreators();
    const index = creators.findIndex((c) => c.id === id);
    if (index === -1) throw new Error('Creator not found');
    creators[index].verification_status = status;
    saveCreators(creators);
    return creators[index];
  },

  reset: async () => {
    localStorage.setItem(CREATORS_STORAGE_KEY, JSON.stringify(DEFAULT_CREATORS));
    return DEFAULT_CREATORS;
  },
};

// Export aliases for backward compatibility
export const auth = authAPI;
export const packages = packagesAPI;
export const bookings = bookingsAPI;
export const destinations = destinationsAPI;
export const extras = extrasAPI;