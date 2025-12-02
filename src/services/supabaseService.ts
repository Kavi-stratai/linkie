import { createClient } from '@supabase/supabase-js';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from '../constants';
import { PostRecord, UserSession, PostTrackingRecord, ReferencePost } from '../types';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// --- AUTH ---
export const getCurrentUser = async () => {
  const { data: { user } } = await supabase.auth.getUser();
  return user;
};

// --- SESSION MANAGEMENT (SIDEBAR TABS) ---
export const createSession = async (title: string): Promise<UserSession | null> => {
  const user = await getCurrentUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from('user_sessions')
    .insert([{ user_id: user.id, title }])
    .select()
    .single();

  if (error) {
    console.error('Error creating session:', error);
    return null;
  }
  return data;
};

export const getUserSessions = async (): Promise<UserSession[]> => {
  const { data, error } = await supabase
    .from('user_sessions')
    .select('*')
    .order('updated_at', { ascending: false });

  if (error) {
    console.error('Error fetching sessions:', error);
    return [];
  }
  return data || [];
};

export const updateSessionTitle = async (sessionId: string, newTitle: string) => {
  const { error } = await supabase
    .from('user_sessions')
    .update({ title: newTitle, updated_at: new Date().toISOString() })
    .eq('id', sessionId);
  
  if (error) console.error('Error updating session title:', error);
};

export const deleteSession = async (sessionId: string) => {
  const { error } = await supabase
    .from('user_sessions')
    .delete()
    .eq('id', sessionId);

  if (error) console.error('Error deleting session:', error);
};

// --- POSTS ---
export const createPost = async (sessionId: string, topic: string): Promise<PostRecord | null> => {
  const user = await getCurrentUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from('posts')
    .insert([{ 
      session_id: sessionId,
      user_id: user.id,
      topic,
      status: 'draft'
    }])
    .select()
    .single();

  if (error) {
    console.error('Error creating post:', error);
    return null;
  }
  return data;
};

export const updatePostStep = async (postId: string, updates: Partial<PostRecord>) => {
  const { data, error } = await supabase
    .from('posts')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', postId)
    .select()
    .single();
    
  if (error) console.error('Error updating post:', error);
  return data;
};

export const getPostBySession = async (sessionId: string): Promise<PostRecord | null> => {
  const { data, error } = await supabase
    .from('posts')
    .select('*')
    .eq('session_id', sessionId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle(); // Use maybeSingle to avoid PGRST116 error if no row exists

  if (error) { 
     console.error('Error getting post:', JSON.stringify(error));
  }
  return data;
};

export const getUpcomingScheduledPosts = async (userId: string): Promise<PostRecord[]> => {
  const now = new Date();
  const futureWindow = new Date(now.getTime() + 10 * 60 * 1000); // 10 minutes window

  const { data, error } = await supabase
    .from('posts')
    .select('*')
    .eq('user_id', userId)
    .eq('status', 'scheduled')
    .gt('scheduled_for', now.toISOString())
    .lt('scheduled_for', futureWindow.toISOString());

  if (error) {
    console.error('Error fetching upcoming posts:', error);
    return [];
  }
  return data || [];
};

// --- REFERENCE POSTS ---
export const addReferencePost = async (userId: string, content: string): Promise<ReferencePost | null> => {
  const { data, error } = await supabase
    .from('reference_posts')
    .insert([{ user_id: userId, content }])
    .select()
    .single();

  if (error) {
    console.error('Error adding ref post', error);
    return null;
  }
  return data;
};

export const getReferencePosts = async (userId: string): Promise<ReferencePost[]> => {
  const { data, error } = await supabase
    .from('reference_posts')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) return [];
  return data || [];
};

// --- POST TRACKING (ANALYTICS) ---
export const saveToTracking = async (post: PostRecord, linkedinUrl: string) => {
  const { error } = await supabase
    .from('post_tracking')
    .insert([{
      user_id: post.user_id,
      session_id: post.session_id,
      title: post.topic,
      content_preview: post.generated_post?.substring(0, 100) + '...',
      linkedin_post_url: linkedinUrl,
      posted_on: post.scheduled_for || new Date().toISOString()
    }]);

  if (error) console.error('Error saving tracking:', error);
};

export const getTrackingData = async (): Promise<PostTrackingRecord[]> => {
  const { data, error } = await supabase
    .from('post_tracking')
    .select('*')
    .order('posted_on', { ascending: false });

  if (error) return [];
  return data || [];
};

// --- IMAGE UPLOAD ---
export const uploadImage = async (file: File): Promise<string | null> => {
  const user = await getCurrentUser();
  if (!user) return null;

  const fileExt = file.name.split('.').pop();
  const fileName = `${user.id}/${Date.now()}.${fileExt}`;
  
  // Upload to Supabase Storage
  const { error: uploadError } = await supabase.storage
    .from('post_images')
    .upload(fileName, file);

  if (uploadError) {
    console.error('Upload error:', uploadError);
    return null;
  }

  // Get Public URL
  const { data } = supabase.storage.from('post_images').getPublicUrl(fileName);
  return data.publicUrl;
};