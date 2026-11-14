import { SupabaseClient } from '@supabase/supabase-js';

export class QuestionRepository {
  private supabase: SupabaseClient;

  constructor(supabaseClient: SupabaseClient) {
    this.supabase = supabaseClient;
  }

  /**
   * Inserts a new question with its QTI-ready JSONB metadata.
   */
  async createQuestion(payload: {
    subject_id: string;
    topic_id?: string;
    sub_topic_id?: string;
    author_id: string;
    type: string;
    status: string;
    qti_metadata: any;
  }) {
    const { data, error } = await this.supabase
      .from('questions')
      .insert([payload])
      .select()
      .single();

    if (error) {
      console.error('[QuestionRepository.createQuestion] Error:', error.message);
      throw new Error('Failed to save the question to the database.');
    }
    
    return data;
  }

  /**
   * Uploads an image to the 'question_media' bucket and returns the public URL.
   */
  async uploadInlineImage(file: File, uniqueFileName: string): Promise<string> {
    const { data, error } = await this.supabase
      .storage
      .from('question_media')
      .upload(`images/${uniqueFileName}`, file, {
        cacheControl: '3600',
        upsert: false,
      });

    if (error) {
      console.error('[QuestionRepository.uploadInlineImage] Error:', error.message);
      throw new Error('Image upload failed. Ensure the file is under 1MB.');
    }

    // Retrieve the public URL for TipTap to embed in the HTML
    const { data: urlData } = this.supabase
      .storage
      .from('question_media')
      .getPublicUrl(data.path);

    return urlData.publicUrl;
  }
}