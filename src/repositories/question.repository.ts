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
    parent_id?: string;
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

  /**
   * Fetches questions with relational taxonomy, author details, and extracted QTI fields for the datagrid.
   */
  async getQuestionsForTable(assignedSubjectIds?: string[]) {
    let query = this.supabase
      .from('questions')
      .select(`
        id,
        subject_id,
        type,
        difficulty,
        status,
        is_flagged,
        qti_metadata,
        created_at,
        subjects ( name ),
        topics ( name ),
        sub_topics ( name ),
        users ( full_name )
      `)
      .order('created_at', { ascending: false });

    if (assignedSubjectIds && assignedSubjectIds.length > 0) {
      query = query.in('subject_id', assignedSubjectIds);
    }

    const { data, error } = await query;

    if (error) {
      console.error('[QuestionRepository.getQuestionsForTable] Error:', error.message);
      throw new Error('Failed to retrieve questions for the data table.');
    }

    const stripHtml = (html: string) =>
      String(html || '')
        .replace(/<[^>]*>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

    return (data || []).map((q: any) => {
      const meta =
        typeof q.qti_metadata === 'string'
          ? JSON.parse(q.qti_metadata)
          : q.qti_metadata || {};

      const subjectObj = Array.isArray(q.subjects) ? q.subjects[0] : q.subjects;
      const topicObj = Array.isArray(q.topics) ? q.topics[0] : q.topics;
      const subTopicObj = Array.isArray(q.sub_topics) ? q.sub_topics[0] : q.sub_topics;
      const userObj = Array.isArray(q.users) ? q.users[0] : q.users;

      // Derive clean human-readable correct answer across question types
      let answer = '—';
      if (q.type === 'mcq' && Array.isArray(meta.options)) {
        const correctOpts = meta.options
          .filter((o: any) => o.isCorrect)
          .map((o: any) => stripHtml(o.text));
        answer = correctOpts.length > 0 ? correctOpts.join(', ') : '—';
      } else if (q.type === 'true_false') {
        answer = meta.correctAnswer === true ? 'True' : meta.correctAnswer === false ? 'False' : '—';
      } else if (q.type === 'short_answer' && Array.isArray(meta.acceptableAnswers)) {
        answer = meta.acceptableAnswers.filter(Boolean).join(', ') || '—';
      }

      return {
        id: q.id,
        subjectId: q.subject_id,
        type: q.type,
        difficulty: meta.difficulty || q.difficulty || 'medium',
        status: q.status,
        isFlagged: q.is_flagged,
        createdAt: q.created_at,
        subjectName: subjectObj?.name || 'Unknown Subject',
        topicName: topicObj?.name || '—',
        subTopicName: subTopicObj?.name || '—',
        tags: Array.isArray(meta.tags) ? meta.tags : [],
        contentPreview: stripHtml(meta.content) || '—',
        answer,
        explanationPreview: stripHtml(meta.explanation) || '—',
        durationSeconds: meta.timeLimitSeconds ?? 60,
        authorName: userObj?.full_name || 'Unknown Author',
      };
    });
  }

/**
   * Deletes a question by ID.
   */
  async deleteQuestion(id: string) {
    const { error } = await this.supabase
      .from('questions')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('[QuestionRepository.deleteQuestion] Error:', error.message);
      throw new Error('Failed to delete the question.');
    }
  }

  /**
   * Updates a question's workflow status.
   */
  async updateQuestionStatus(id: string, status: 'draft' | 'pending' | 'approved' | 'rejected') {
    const { error } = await this.supabase
      .from('questions')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', id);

    if (error) {
      console.error('[QuestionRepository.updateQuestionStatus] Error:', error.message);
      throw new Error('Failed to update question status.');
    }
  }

  async getQuestionById(id: string) {
    const { data, error } = await this.supabase
      .from('questions')
      .select(`
        *,
        subjects ( name ),
        users ( full_name )
      `)
      .eq('id', id)
      .single();

    if (error) {
      console.error('[QuestionRepository.getQuestionById] Error:', error.message);
      throw new Error('Failed to fetch the question.');
    }
    
    return data;
  }

  async updateQuestion(id: string, payload: any) {
    const { data, error } = await this.supabase
      .from('questions')
      .update({ ...payload, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('[QuestionRepository.updateQuestion] Error:', error.message);
      throw new Error('Failed to update the question in the database.');
    }
    
    return data;
  }
  
  /**
   * Inserts multiple questions in a single batch operation using chunking to prevent payload limits.
   */
  async createQuestionsBatch(payloads: any[]) {
    const CHUNK_SIZE = 500;
    const results = [];

    for (let i = 0; i < payloads.length; i += CHUNK_SIZE) {
      const chunk = payloads.slice(i, i + CHUNK_SIZE);
      const { data, error } = await this.supabase
        .from('questions')
        .insert(chunk)
        .select();

      if (error) {
        console.error(`[QuestionRepository.createQuestionsBatch] Error at chunk ${i}:`, error.message);
        throw new Error(`Failed to insert batch at row ${i}.`);
      }
      
      if (data) results.push(...data);
    }
    return results;
  }

  /**
   * Fetches all questions with relational data formatted for bulk export.
   */
  async exportQuestions() {
    const { data, error } = await this.supabase
      .from('questions')
      .select(`
        *,
        subjects ( name ),
        users ( full_name )
      `)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('[QuestionRepository.exportQuestions] Error:', error.message);
      throw new Error('Failed to retrieve questions for export.');
    }

    return data;
  }


  /**
   * Toggles the is_flagged state of a question for quality review.
   */
  async toggleQuestionFlag(id: string, isFlagged: boolean) {
    const { error } = await this.supabase
      .from('questions')
      .update({ is_flagged: isFlagged, updated_at: new Date().toISOString() })
      .eq('id', id);

    if (error) {
      console.error('[QuestionRepository.toggleQuestionFlag] Error:', error.message);
      throw new Error('Failed to update question flag status.');
    }
  }

  /**
   * Records a governance event in the audit_logs table.
   */
  async logAuditEvent(payload: {
    question_id: string;
    actor_id: string;
    action: string;
    notes?: string;
  }) {
    const { error } = await this.supabase
      .from('audit_logs')
      .insert([payload]);

    if (error) {
      // Log non-fatally if audit_logs RLS or table isn't initialized yet
      console.warn('[QuestionRepository.logAuditEvent] Warning:', error.message);
    }
  }

}

