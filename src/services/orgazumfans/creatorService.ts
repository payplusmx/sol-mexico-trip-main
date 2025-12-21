import { supabase } from '@/integrations/supabase/client';
import { CreatorProfile, VerificationDocument, VerificationStatus } from '@/types/orgazumfans';

export const creatorService = {
  async createCreatorProfile(data: Partial<CreatorProfile>): Promise<CreatorProfile> {
    const { data: profile, error } = await supabase. from('creator_profiles').insert([{ user_id: data.userId, username: data.username, display_name: data.displayName, bio: data.bio, profile_image_url: data.profileImage, cover_image_url: data.coverImage, age: data.age, location: data.location, payout_method: data.payoutMethod || 'stripe' }]).select(). single();
    if (error) throw error;
    return profile as CreatorProfile;
  },
  async getCreatorProfile(creatorId: string): Promise<CreatorProfile | null> {
    const { data, error } = await supabase. from('creator_profiles').select('*').eq('id', creatorId).single();
    if (error) return null;
    return data as CreatorProfile;
  },
  async getCreatorByUsername(username: string): Promise<CreatorProfile | null> {
    const { data, error } = await supabase.from('creator_profiles').select('*').eq('username', username).single();
    if (error) return null;
    return data as CreatorProfile;
  },
  async updateCreatorProfile(creatorId: string, updates: Partial<CreatorProfile>): Promise<CreatorProfile> {
    const { data, error } = await supabase.from('creator_profiles').update({ display_name: updates.displayName, bio: updates.bio, profile_image_url: updates.profileImage, cover_image_url: updates.coverImage, location: updates.location, updated_at: new Date(). toISOString() }).eq('id', creatorId). select().single();
    if (error) throw error;
    return data as CreatorProfile;
  },
  async uploadVerificationDocument(creatorId: string, documentType: string, file: File): Promise<VerificationDocument> {
    const fileName = `${creatorId}/${documentType}/${Date.now()}_${file.name}`;
    const { data: uploadData, error: uploadError } = await supabase.storage.from('verification-documents').upload(fileName, file, { cacheControl: '3600', upsert: false });
    if (uploadError) throw uploadError;
    const documentUrl = supabase.storage.from('verification-documents').getPublicUrl(uploadData.path). data.publicUrl;
    const { data, error } = await supabase.from('verification_documents').insert([{ creator_id: creatorId, document_type: documentType, document_url: documentUrl, status: 'pending' }]).select().single();
    if (error) throw error;
    return data as VerificationDocument;
  },
  async getVerificationStatus(creatorId: string): Promise<VerificationStatus> {
    const { data, error } = await supabase.from('creator_profiles').select('verification_status').eq('id', creatorId).single();
    if (error) throw error;
    return data. verification_status;
  },
  async listCreators(limit = 50, offset = 0): Promise<CreatorProfile[]> {
    const { data, error } = await supabase.from('creator_profiles').select('*').order('created_at', { ascending: false }). range(offset, offset + limit - 1);
    if (error) throw error;
    return data as CreatorProfile[];
  },
  async searchCreators(query: string): Promise<CreatorProfile[]> {
    const { data, error } = await supabase.from('creator_profiles').select('*'). ilike('display_name', `%${query}%`).eq('is_active', true).eq('verification_status', 'verified').limit(20);
    if (error) throw error;
    return data as CreatorProfile[];
  },
  async getCreatorStats(creatorId: string) {
    const { data, error } = await supabase.from('creator_profiles').select('total_subscribers, total_earnings, rating'). eq('id', creatorId). single();
    if (error) throw error;
    return data;
  }
};
