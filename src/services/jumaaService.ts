import { supabase, supabaseJumaa } from '@/integrations/supabase/client';

export interface Speaker {
  id: string;
  name: string;
  created_at?: string;
}

export interface Sermon {
  id: number;
  speaker_id: string | null;
  title: string;
  date: string;
  audio_url: string;
  duration?: number | null;
  created_at?: string;
  speakers?: Speaker | { name: string } | null;
}

// Helper to get schema instance
const getJumaaSchema = () => {
  return supabaseJumaa;
};

/**
 * Fetch all speakers from jumaa schema.
 */
export async function getSpeakers(): Promise<Speaker[]> {
  try {
    const { data, error } = await (getJumaaSchema().from('speakers' as any) as any)
      .select('*')
      .order('name', { ascending: true });

    if (error) throw error;
    return (data as Speaker[]) || [];
  } catch (err) {
    console.error('Error fetching speakers:', err);
    throw err;
  }
}

/**
 * Add new speaker to jumaa schema.
 */
export async function addSpeaker(name: string): Promise<Speaker> {
  const cleanName = name.trim();
  if (!cleanName) throw new Error('اسم الخطيب مطلوب');

  try {
    const { data, error } = await (getJumaaSchema().from('speakers' as any) as any)
      .insert([{ name: cleanName }])
      .select('*')
      .single();

    if (error) throw error;
    return data as Speaker;
  } catch (err) {
    console.error('Error adding speaker:', err);
    throw err;
  }
}

/**
 * Update speaker name in jumaa schema.
 */
export async function updateSpeaker(id: string, name: string): Promise<Speaker> {
  const cleanName = name.trim();
  if (!cleanName) throw new Error('اسم الخطيب مطلوب');

  try {
    const { data, error } = await (getJumaaSchema().from('speakers' as any) as any)
      .update({ name: cleanName })
      .eq('id', id)
      .select('*')
      .single();

    if (error) throw error;
    return data as Speaker;
  } catch (err) {
    console.error('Error updating speaker:', err);
    throw err;
  }
}

/**
 * Delete speaker from jumaa schema.
 */
export async function deleteSpeaker(id: string): Promise<boolean> {
  try {
    const { error } = await (getJumaaSchema().from('speakers' as any) as any).delete().eq('id', id);
    if (error) throw error;
    return true;
  } catch (err) {
    console.error('Error deleting speaker:', err);
    throw err;
  }
}

/**
 * Fetch sermons with pagination, search and speaker filter from jumaa schema.
 */
export async function getSermons(options?: {
  page?: number;
  pageSize?: number;
  search?: string;
  speakerId?: string;
}): Promise<{ data: Sermon[]; totalCount: number }> {
  try {
    let query = (getJumaaSchema().from('sermons' as any) as any)
      .select('*, speakers(id, name)', { count: 'exact' })
      .order('date', { ascending: false });

    if (options?.speakerId && options.speakerId !== 'all') {
      query = query.eq('speaker_id', options.speakerId);
    }

    if (options?.search && options.search.trim()) {
      query = query.ilike('title', `%${options.search.trim()}%`);
    }

    if (options?.page && options?.pageSize) {
      const from = (options.page - 1) * options.pageSize;
      const to = from + options.pageSize - 1;
      query = query.range(from, to);
    }

    const { data, count, error } = await query;

    if (error) throw error;
    return { data: (data as Sermon[]) || [], totalCount: count || 0 };
  } catch (err) {
    console.error('Error fetching sermons:', err);
    throw err;
  }
}

/**
 * Save / insert new sermon into jumaa schema.
 */
export async function saveSermon(sermonData: {
  title: string;
  date: string;
  speakerId: string | null;
  audioUrl: string;
  duration?: number | null;
}): Promise<Sermon> {
  const payload = {
    title: sermonData.title.trim(),
    date: sermonData.date,
    speaker_id: sermonData.speakerId,
    audio_url: sermonData.audioUrl,
    duration: sermonData.duration || 0,
    created_at: sermonData.date ? new Date(sermonData.date + 'T12:00:00Z').toISOString() : new Date().toISOString(),
  };

  try {
    const { data, error } = await (getJumaaSchema().from('sermons' as any) as any)
      .insert([payload])
      .select('*, speakers(id, name)')
      .single();

    if (error) throw error;
    return data as Sermon;
  } catch (err) {
    console.error('Error saving sermon:', err);
    throw err;
  }
}

/**
 * Update existing sermon in jumaa schema.
 */
export async function updateSermon(
  id: number,
  sermonData: {
    title: string;
    date: string;
    speakerId: string | null;
    audioUrl?: string;
    duration?: number | null;
  }
): Promise<Sermon> {
  const payload: Record<string, any> = {
    title: sermonData.title.trim(),
    date: sermonData.date,
    speaker_id: sermonData.speakerId,
  };

  if (sermonData.audioUrl) {
    payload.audio_url = sermonData.audioUrl;
  }
  if (typeof sermonData.duration === 'number') {
    payload.duration = sermonData.duration;
  }

  try {
    const { data, error } = await (getJumaaSchema().from('sermons' as any) as any)
      .update(payload)
      .eq('id', id)
      .select('*, speakers(id, name)')
      .single();

    if (error) throw error;
    return data as Sermon;
  } catch (err) {
    console.error('Error updating sermon:', err);
    throw err;
  }
}

/**
 * Delete sermon from jumaa schema.
 */
export async function deleteSermon(id: number): Promise<Sermon | null> {
  try {
    const jumaa = getJumaaSchema();
    const { data: existing } = await (jumaa.from('sermons' as any) as any).select('*').eq('id', id).single();
    const { error } = await (jumaa.from('sermons' as any) as any).delete().eq('id', id);

    if (error) throw error;
    return existing as Sermon;
  } catch (err) {
    console.error('Error deleting sermon:', err);
    throw err;
  }
}
