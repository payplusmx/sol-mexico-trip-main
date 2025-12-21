import { createClient } from '@supabase/supabase-js';
import { Content } from '@/types/orgazumfans';

const supabase = createClient(process.env. REACT_APP_SUPABASE_URL!, process.env. REACT_APP_SUPABASE_ANON_KEY! );

export const contentService = {
  async uploadContent(creatorId: string, file: File, metadata: Partial<Content>): Promise<Content> {
    const fileName = `${creatorId}/${metadata.type}/${Date.now()}_${file.name}`;
    const { data: uploadData, error: uploadError } = await supabase.storage.from('creator-content').upload(fileName, file);
    if (uploadError) throw uploadError;
    const contentUrl = supabase.storage. from('creator-content').getPublicUrl(uploadData.path). data.publicUrl;
    const { data: content, error } = await supabase.from('content').insert([{ creator_id: creatorId, title: metadata.title, description: metadata.description, content_type: metadata.type, content_url: contentUrl, access_level: metadata.accessLevel || 'subscribers_only', required_tier: metadata.requiredTier, price: metadata.price, file_size: file.size, tags: metadata.tags || [] }]).select().single();
    if (error) throw error;
    return content as Content;
  },
  async getCreatorContent(creatorId: string, limit = 20, offset = 0): Promise<Content[]> {
    const { data, error } = await supabase.from('content').select('*').eq('creator_id', creatorId).eq('is_published', true).order('published_at', { ascending: false }). range(offset, offset + limit - 1);
    if (error) throw error;
    return data as Content[];
  },
  async publishContent(contentId: string): Promise<Content> {
    const { data, error } = await supabase. from('content').update({ is_published: true, published_at: new Date(). toISOString() }).eq('id', contentId). select(). single();
    if (error) throw error;
    return data as Content;
  },
  async deleteContent(contentId: string): Promise<void> {
    const { error } = await supabase. from('content').delete().eq('id', contentId);
    if (error) throw error;
  },
  async incrementViews(contentId: string): Promise<void> {
    const { data: content, error: fetchError } = await supabase. from('content').select('views').eq('id', contentId). single();
    if (fetchError) throw fetchError;
    const { error: updateError } = await supabase.from('content').update({ views: (content?.views || 0) + 1 }).eq('id', contentId);
    if (updateError) throw updateError;
  },
  async likeContent(contentId: string): Promise<void> {
    const { data: content, error: fetchError } = await supabase. from('content').select('likes').eq('id', contentId). single();
    if (fetchError) throw fetchError;
    const { error: updateError } = await supabase.from('content'). update({ likes: (content?.likes || 0) + 1 }).eq('id', contentId);
    if (updateError) throw updateError;
  }
};
