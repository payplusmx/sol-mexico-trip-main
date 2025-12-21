import { supabase } from '@/integrations/supabase/client';

// ============================================================================
// AUTH SERVICE
// ============================================================================
export const auth = {
  getUser: async () => {
    const { data:  { session }, error } = await supabase. auth.getSession();
    
    if (error || !session) {
      throw new Error('No active session');
    }
    
    return {
      id: session.user. id,
      email: session. user.email,
      ... session.user.user_metadata,
    };
  },

  signIn: async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    
    if (error) throw error;
    return data;
  },

  signUp: async (email: string, password: string, fullName: string) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
        },
      },
    });
    
    if (error) throw error;
    return data;
  },

  signOut: async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  },

  getSession: async () => {
    const { data: { session }, error } = await supabase.auth.getSession();
    if (error) throw error;
    return session;
  },
};

// ============================================================================
// PROFILE SERVICE
// ============================================================================
export const profile = {
  get: async () => {
    const { data:  { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single();

    if (error) throw error;
    return data;
  },

  update: async (profileData: any) => {
    const { data:  { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { error } = await supabase
      .from('profiles')
      .update({
        ...profileData,
        updated_at: new Date().toISOString(),
      })
      .eq('id', user. id);

    if (error) throw error;
  },
};

// ============================================================================
// DOCUMENTS SERVICE
// ============================================================================
export const documents = {
  upload: async (file: File, userId: string): Promise<string> => {
    const fileExt = file.name.split('.').pop();
    const fileName = `${userId}/${Date.now()}.${fileExt}`;
    
    const { error:  uploadError } = await supabase.storage
      .from('documents')
      .upload(fileName, file);
    
    if (uploadError) throw uploadError;
    
    const { data } = supabase.storage
      .from('documents')
      .getPublicUrl(fileName);
    
    return data.publicUrl;
  },

  uploadAvatar: async (file: File, userId: string): Promise<string> => {
    const fileExt = file.name.split('. ').pop();
    const fileName = `${userId}/avatar.${fileExt}`;
    
    const { error:  uploadError } = await supabase.storage
      .from('avatars')
      .upload(fileName, file, { upsert: true });
    
    if (uploadError) throw uploadError;
    
    const { data } = supabase. storage
      .from('avatars')
      .getPublicUrl(fileName);
    
    return data.publicUrl;
  },

  uploadCover: async (file: File, userId: string): Promise<string> => {
    const fileExt = file.name.split('. ').pop();
    const fileName = `${userId}/cover.${fileExt}`;
    
    const { error: uploadError } = await supabase.storage
      .from('covers')
      .upload(fileName, file, { upsert: true });
    
    if (uploadError) throw uploadError;
    
    const { data } = supabase.storage
      .from('covers')
      .getPublicUrl(fileName);
    
    return data. publicUrl;
  },

  getByUserId: async (userId: string) => {
    const { data, error } = await supabase
      .from('documents')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    return data || [];
  },

  delete: async (docId: string) => {
    const { error } = await supabase
      .from('documents')
      .delete()
      .eq('id', docId);
    
    if (error) throw error;
  },
};

// ============================================================================
// BOOKINGS SERVICE
// ============================================================================
export const bookings = {
  getByUserId: async (userId: string) => {
    const { data, error } = await supabase
      .from('bookings')
      .select(`
        *,
        packages (
          title,
          destinations (name, state)
        )
      `)
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  },

  cancel: async (bookingId: string) => {
    const { error } = await supabase
      .from('bookings')
      .update({ status: 'cancelled' })
      .eq('id', bookingId);

    if (error) throw error;
  },

  downloadInvoice: async (bookingId: string) => {
    window.open(`/invoices/${bookingId}`, '_blank');
  },

  create: async (bookingData: any) => {
    const { data, error } = await supabase
      .from('bookings')
      .insert(bookingData)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  getAll: async () => {
    const { data, error } = await supabase
      .from('bookings')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  },

  update: async (id: string, bookingData: any) => {
    const { error } = await supabase
      .from('bookings')
      .update(bookingData)
      .eq('id', id);

    if (error) throw error;
  },
};

// ============================================================================
// PACKAGES SERVICE
// ============================================================================
export const packages = {
  getAll: async (filters?:  any) => {
    let query = supabase. from('packages').select('*, destinations(*)');
    
    if (filters) {
      if (filters.destination_id) {
        query = query.eq('destination_id', filters.destination_id);
      }
      if (filters.min_price) {
        query = query.gte('base_price', filters.min_price);
      }
      if (filters.max_price) {
        query = query.lte('base_price', filters.max_price);
      }
    }

    const { data, error } = await query;
    if (error) throw error;
    return data || [];
  },

  getById: async (id: string) => {
    const { data, error } = await supabase
      .from('packages')
      .select('*, destinations(*)')
      .eq('id', id)
      .single();

    if (error) throw error;
    return data;
  },

  create: async (packageData: any) => {
    const { data, error } = await supabase
      .from('packages')
      .insert(packageData)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  update:  async (id: string, packageData: any) => {
    const { error } = await supabase
      .from('packages')
      .update(packageData)
      .eq('id', id);

    if (error) throw error;
  },

  delete:  async (id: string) => {
    const { error } = await supabase
      .from('packages')
      .delete()
      .eq('id', id);

    if (error) throw error;
  },
};

// ============================================================================
// DESTINATIONS SERVICE
// ============================================================================
export const destinations = {
  getAll: async () => {
    const { data, error } = await supabase
      .from('destinations')
      .select('*')
      .order('name');

    if (error) throw error;
    return data || [];
  },

  create: async (destinationData: any) => {
    const { data, error } = await supabase
      .from('destinations')
      .insert(destinationData)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  update: async (id: string, destinationData: any) => {
    const { error } = await supabase
      .from('destinations')
      .update(destinationData)
      .eq('id', id);

    if (error) throw error;
  },

  delete: async (id: string) => {
    const { error } = await supabase
      .from('destinations')
      .delete()
      .eq('id', id);

    if (error) throw error;
  },
};

// ============================================================================
// ANALYTICS SERVICE
// ============================================================================
export const analytics = {
  getMetrics: async (userId: string) => {
    try {
      // Use type assertion to bypass TypeScript checking for view
      const response = await supabase
        . from('user_metrics' as any)
        .select('*')
        .eq('user_id', userId)
        .maybeSingle();

      const { data, error } = response as { data: any; error: any };

      if (error) {
        console.warn('Metrics view not available, computing from bookings:', error);
        
        // Fallback:  compute metrics directly from bookings table
        const bookingsResponse = await supabase
          .from('bookings')
          .select('status, total_price, payment_status')
          .eq('user_id', userId);

        const bookingsData = bookingsResponse.data || [];
        
        const totalEarnings = bookingsData
          .filter((b: any) => b.payment_status === 'paid')
          .reduce((sum: number, b: any) => sum + (b.total_price || 0), 0);

        const bookingsConfirmed = bookingsData
          .filter((b: any) => b.status === 'confirmed')
          .length;

        return {
          subscribers: 0,
          total_earnings:  totalEarnings,
          bookings_confirmed: bookingsConfirmed,
        };
      }

      return data || {
        subscribers: 0,
        total_earnings: 0,
        bookings_confirmed: 0,
      };
    } catch (error) {
      console.error('Analytics error:', error);
      return {
        subscribers: 0,
        total_earnings: 0,
        bookings_confirmed: 0,
      };
    }
  },
};
export const extras = {
  getAll: async () => {
    const { data, error } = await supabase
      .from('extras')
      .select('*')
      .order('name');

    if (error) throw error;
    return data || [];
  },

  create: async (extraData: any) => {
    const { data, error } = await supabase
      .from('extras')
      .insert(extraData)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  update: async (id: string, extraData:  any) => {
    const { error } = await supabase
      .from('extras')
      .update(extraData)
      .eq('id', id);

    if (error) throw error;
  },

  delete: async (id: string) => {
    const { error } = await supabase
      .from('extras')
      .delete()
      .eq('id', id);

    if (error) throw error;
  },
};

// ============================================================================
// TAGS SERVICE
// ============================================================================
export const tags = {
  getAll: async () => {
    const { data, error } = await supabase
      .from('tags')
      .select('*')
      .order('name');

    if (error) throw error;
    return data || [];
  },

  create: async (tagData: any) => {
    const { data, error } = await supabase
      .from('tags')
      .insert(tagData)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  update: async (id: string, tagData: any) => {
    const { error } = await supabase
      .from('tags')
      .update(tagData)
      .eq('id', id);

    if (error) throw error;
  },

  delete: async (id: string) => {
    const { error } = await supabase
      .from('tags')
      .delete()
      .eq('id', id);

    if (error) throw error;
  },
};

// ============================================================================
// LISTINGS SERVICE
// ============================================================================
export const listings = {
  getAll: async () => {
    const { data, error } = await supabase
      .from('listings')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  },

  create: async (listingData: any) => {
    const { data, error } = await supabase
      .from('listings')
      .insert(listingData)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  update: async (id: string, listingData: any) => {
    const { error } = await supabase
      .from('listings')
      .update(listingData)
      .eq('id', id);

    if (error) throw error;
  },

  delete: async (id: string) => {
    const { error } = await supabase
      .from('listings')
      .delete()
      .eq('id', id);

    if (error) throw error;
  },

  toggleVisibility: async (id: string, visible: boolean) => {
    const { error } = await supabase
      .from('listings')
      .update({ visible })
      .eq('id', id);

    if (error) throw error;
  },
};

// ============================================================================
// PAGES (CMS) SERVICE
// ============================================================================
export const pages = {
  getAll: async () => {
    const { data, error } = await supabase
      .from('pages')
      .select('*')
      .order('title');

    if (error) throw error;
    return data || [];
  },

  getBySlug: async (slug: string) => {
    const { data, error } = await supabase
      .from('pages')
      .select('*')
      .eq('slug', slug)
      .single();

    if (error) throw error;
    return data;
  },

  create: async (pageData: any) => {
    const { data, error } = await supabase
      .from('pages')
      .insert(pageData)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  update: async (id: string, pageData: any) => {
    const { error } = await supabase
      . from('pages')
      .update(pageData)
      .eq('id', id);

    if (error) throw error;
  },

  delete: async (id: string) => {
    const { error } = await supabase
      .from('pages')
      .delete()
      .eq('id', id);

    if (error) throw error;
  },

  toggleVisibility: async (id: string, visible: boolean) => {
    const { error } = await supabase
      .from('pages')
      .update({ visible })
      .eq('id', id);

    if (error) throw error;
  },
};

// ============================================================================
// UPLOADS SERVICE
// ============================================================================
export const uploads = {
  uploadImage: async (file: File, bucket: string = 'packages') => {
    const fileExt = file.name.split('.').pop();
    const fileName = `${Date.now()}.${fileExt}`;
    
    const { error:  uploadError } = await supabase. storage
      .from(bucket)
      .upload(fileName, file);
    
    if (uploadError) throw uploadError;
    
    const { data } = supabase.storage
      .from(bucket)
      .getPublicUrl(fileName);
    
    return { url: data.publicUrl };
  },

  uploadDocument:  async (file: File, userId: string) => {
    const fileExt = file.name.split('.').pop();
    const fileName = `${userId}/${Date.now()}.${fileExt}`;
    
    const { error: uploadError } = await supabase.storage
      .from('documents')
      .upload(fileName, file);
    
    if (uploadError) throw uploadError;
    
    const { data } = supabase.storage
      .from('documents')
      .getPublicUrl(fileName);
    
    return { url: data.publicUrl };
  },
};

// ============================================================================
// AVAILABILITY SERVICE
// ============================================================================
export const availability = {
  getByPackageId: async (packageId: string) => {
    const { data, error } = await supabase
      .from('availability')
      .select('*')
      .eq('package_id', packageId)
      .order('date');

    if (error) throw error;
    return data || [];
  },

  update: async (packageId: string, date: string, availableSlots: number) => {
    const { data, error } = await supabase
      .from('availability')
      .upsert({
        package_id: packageId,
        date,
        available_slots: availableSlots,
        updated_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  },
};

// ============================================================================
// PAYMENT SERVICE
// ============================================================================
export const payment = {
  createCheckoutSession: async (bookingData: any) => {
    // This would integrate with Stripe or your payment provider
    // For now, return mock data
    console.warn('Payment integration not implemented');
    return {
      sessionId: 'mock_session_' + Date.now(),
      url: '/checkout/mock',
    };
  },

  verifyPayment: async (sessionId: string) => {
    // This would verify payment with your provider
    console.warn('Payment verification not implemented');
    return {
      verified: false,
      sessionId,
    };
  },
};