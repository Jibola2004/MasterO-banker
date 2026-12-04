import { SupabaseClient } from '@supabase/supabase-js';

export interface CandidateQuestionRow {
  id: string;
  lineage_root_id: string;
  subject_id: string;
  section_id: string | null;
  topic_id: string | null;
  sub_topic_id: string | null;
  type: 'mcq' | 'theory' | 'short_answer' | 'true_false';
  difficulty: 'easy' | 'medium' | 'hard';
  default_marks: number;
  default_answer_space: Record<string, any> | null;
  qti_metadata: Record<string, any>;
}

export class ExamRepository {
  private supabase: SupabaseClient;

  constructor(supabaseClient: SupabaseClient) {
    this.supabase = supabaseClient;
  }

  // ==========================================================================
  // 1. SCHOOL & HEADER SETTINGS
  // ==========================================================================

  async getSchoolById(schoolId: string) {
    const { data, error } = await this.supabase
      .from('schools')
      .select('*')
      .eq('id', schoolId)
      .single();

    if (error) {
      console.error('[ExamRepository.getSchoolById] Error:', error.message);
      throw new Error('Failed to retrieve school exam settings.');
    }
    return data;
  }

  async updateSchoolHeader(
    schoolId: string,
    payload: {
      name: string;
      code?: string | null;
      logo_url?: string | null;
      address?: string | null;
      motto?: string | null;
      default_header_template: string;
      header_config: Record<string, any>;
    }
  ) {
    const { data, error } = await this.supabase
      .from('schools')
      .update({ ...payload, updated_at: new Date().toISOString() })
      .eq('id', schoolId)
      .select()
      .single();

    if (error) {
      console.error('[ExamRepository.updateSchoolHeader] Error:', error.message);
      throw new Error('Failed to update school header settings.');
    }
    return data;
  }

  // ==========================================================================
  // 2. EXAM BLUEPRINTS
  // ==========================================================================

  async getBlueprintsBySubject(schoolId: string, subjectId?: string) {
    let query = this.supabase
      .from('exam_blueprints')
      .select(`
        *,
        subjects ( id, name ),
        users ( id, full_name )
      `)
      .eq('school_id', schoolId)
      .order('created_at', { ascending: false });

    if (subjectId) {
      query = query.eq('subject_id', subjectId);
    }

    const { data, error } = await query;
    if (error) {
      console.error('[ExamRepository.getBlueprintsBySubject] Error:', error.message);
      throw new Error('Failed to load exam blueprints.');
    }
    return data || [];
  }

  async getBlueprintById(id: string) {
    const { data, error } = await this.supabase
      .from('exam_blueprints')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      console.error('[ExamRepository.getBlueprintById] Error:', error.message);
      throw new Error('Failed to load exam blueprint.');
    }
    return data;
  }

  async createBlueprint(payload: {
    school_id: string;
    subject_id: string;
    created_by: string;
    name: string;
    description?: string | null;
    exam_mode: string;
    header_template: string;
    header_config: Record<string, any>;
    no_repeat_days: number;
    section_rules: any[];
  }) {
    const { data, error } = await this.supabase
      .from('exam_blueprints')
      .insert([payload])
      .select()
      .single();

    if (error) {
      console.error('[ExamRepository.createBlueprint] Error:', error.message);
      throw new Error('Failed to create exam blueprint.');
    }
    return data;
  }

  async deleteBlueprint(id: string) {
    const { error } = await this.supabase
      .from('exam_blueprints')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('[ExamRepository.deleteBlueprint] Error:', error.message);
      throw new Error('Failed to delete exam blueprint.');
    }
  }

  // ==========================================================================
  // 3. READ-ONLY CANDIDATE QUESTION POOL & NO-REPEAT LINEAGE LOOKUPS
  // ==========================================================================

  /**
   * Fetches ONLY approved, unarchived, unflagged questions for a subject.
   */
  async getApprovedQuestionsForSubject(subjectId: string): Promise<CandidateQuestionRow[]> {
    const { data, error } = await this.supabase
      .from('questions')
      .select(`
        id,
        lineage_root_id,
        subject_id,
        section_id,
        topic_id,
        sub_topic_id,
        type,
        difficulty,
        default_marks,
        default_answer_space,
        qti_metadata
      `)
      .eq('subject_id', subjectId)
      .eq('status', 'approved')
      .eq('is_archived', false)
      .eq('is_flagged', false);

    if (error) {
      console.error('[ExamRepository.getApprovedQuestionsForSubject] Error:', error.message);
      throw new Error('Failed to fetch approved candidate questions.');
    }

    return (data || []).map((row: any) => ({
      ...row,
      lineage_root_id: row.lineage_root_id || row.id,
      default_marks: Number(row.default_marks ?? 1),
      qti_metadata:
        typeof row.qti_metadata === 'string'
          ? JSON.parse(row.qti_metadata)
          : row.qti_metadata || {},
    }));
  }

  /**
   * Returns all lineage_root_ids used in finalized or in-review exams for the same school
   * within the given lookback window (in days).
   */
  async getRecentlyUsedLineageIds(
    schoolId: string,
    subjectId: string,
    noRepeatDays: number
  ): Promise<Set<string>> {
    if (noRepeatDays <= 0) return new Set();

    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - noRepeatDays);

    const { data, error } = await this.supabase
      .from('exam_questions')
      .select(`
        lineage_root_id,
        exams!inner (
          school_id,
          subject_id,
          status,
          created_at
        )
      `)
      .eq('exams.school_id', schoolId)
      .eq('exams.subject_id', subjectId)
      .in('exams.status', ['in_review', 'finalized'])
      .gte('exams.created_at', cutoffDate.toISOString());

    if (error) {
      console.error('[ExamRepository.getRecentlyUsedLineageIds] Error:', error.message);
      throw new Error('Failed to check recent exam question history.');
    }

    return new Set((data || []).map((r: any) => r.lineage_root_id));
  }

  // ==========================================================================
  // 4. EXAMS, SECTIONS, EXAM_QUESTIONS & VERSIONS PERSISTENCE
  // ==========================================================================

  async createExamWithSectionsAndQuestions(params: {
    examPayload: Record<string, any>;
    sectionsPayload: Array<{
      sectionMeta: Record<string, any>;
      questions: Array<{
        question_id: string;
        lineage_root_id: string;
        question_order: number;
        marks_override: number | null;
        answer_space_override: Record<string, any> | null;
        option_order: string[] | null;
        is_pinned: boolean;
      }>;
    }>;
  }) {
    // 1. Insert parent exam
    const { data: exam, error: examError } = await this.supabase
      .from('exams')
      .insert([params.examPayload])
      .select()
      .single();

    if (examError || !exam) {
      console.error('[ExamRepository.createExam] Error:', examError?.message);
      throw new Error('Failed to create exam record.');
    }

    // 2. Insert sections and bridge questions sequentially so section IDs resolve cleanly
    for (const sec of params.sectionsPayload) {
      const { data: createdSection, error: secError } = await this.supabase
        .from('exam_sections')
        .insert([{ ...sec.sectionMeta, exam_id: exam.id }])
        .select()
        .single();

      if (secError || !createdSection) {
        console.error('[ExamRepository.createExamSection] Error:', secError?.message);
        throw new Error('Failed to create exam section.');
      }

      if (sec.questions.length > 0) {
        const bridgeRows = sec.questions.map((q) => ({
          ...q,
          exam_id: exam.id,
          exam_section_id: createdSection.id,
        }));

        const { error: qError } = await this.supabase
          .from('exam_questions')
          .insert(bridgeRows);

        if (qError) {
          console.error('[ExamRepository.insertExamQuestions] Error:', qError.message);
          throw new Error('Failed to attach questions to exam section.');
        }
      }
    }

    return exam;
  }

  async getExamsForSchool(schoolId: string, allowedSubjectIds?: string[]) {
    let query = this.supabase
      .from('exams')
      .select(`
        *,
        subjects ( id, name ),
        users ( id, full_name )
      `)
      .eq('school_id', schoolId)
      .order('created_at', { ascending: false });

    if (allowedSubjectIds && allowedSubjectIds.length > 0) {
      query = query.in('subject_id', allowedSubjectIds);
    }

    const { data, error } = await query;
    if (error) {
      console.error('[ExamRepository.getExamsForSchool] Error:', error.message);
      throw new Error('Failed to load exams.');
    }
    return data || [];
  }

  async getExamFullDetail(examId: string) {
    const { data: exam, error: examError } = await this.supabase
      .from('exams')
      .select(`
        *,
        schools ( * ),
        subjects ( id, name ),
        users ( id, full_name )
      `)
      .eq('id', examId)
      .single();

    if (examError || !exam) {
      console.error('[ExamRepository.getExamFullDetail] Error:', examError?.message);
      throw new Error('Exam not found.');
    }

    const { data: sections, error: secError } = await this.supabase
      .from('exam_sections')
      .select('*')
      .eq('exam_id', examId)
      .order('section_order', { ascending: true });

    if (secError) {
      console.error('[ExamRepository.getExamFullDetail] exam_sections error:', secError.message);
      throw new Error('Failed to load exam sections.');
    }

    const { data: examQuestions, error: eqError } = await this.supabase
      .from('exam_questions')
      .select(`
        *,
        questions!exam_questions_question_id_fkey (
          id,
          lineage_root_id,
          type,
          difficulty,
          default_marks,
          default_answer_space,
          qti_metadata,
          sections ( name ),
          topics ( name ),
          sub_topics ( name )
        )
      `)
      .eq('exam_id', examId)
      .order('question_order', { ascending: true });

    if (eqError) {
      console.error('[ExamRepository.getExamFullDetail] exam_questions error:', eqError.message);
      throw new Error('Failed to load exam questions.');
    }

    const { data: versions } = await this.supabase
      .from('exam_versions')
      .select('*')
      .eq('exam_id', examId)
      .order('version_code', { ascending: true });

    return {
      exam,
      sections: sections || [],
      examQuestions: examQuestions || [],
      versions: versions || [],
    };
  }

  async updateExamQuestion(
    examQuestionId: string,
    updates: Record<string, any>
  ) {
    const { data, error } = await this.supabase
      .from('exam_questions')
      .update(updates)
      .eq('id', examQuestionId)
      .select()
      .single();

    if (error) {
      console.error('[ExamRepository.updateExamQuestion] Error:', error.message);
      throw new Error('Failed to update exam question.');
    }
    return data;
  }

  async updateExam(examId: string, updates: Record<string, any>) {
    const { data, error } = await this.supabase
      .from('exams')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', examId)
      .select()
      .single();

    if (error) {
      console.error('[ExamRepository.updateExam] Error:', error.message);
      throw new Error('Failed to update exam.');
    }
    return data;
  }

  async upsertExamVersions(versionRows: Record<string, any>[]) {
    const { data, error } = await this.supabase
      .from('exam_versions')
      .upsert(versionRows, { onConflict: 'exam_id,version_code' })
      .select();

    if (error) {
      console.error('[ExamRepository.upsertExamVersions] Error:', error.message);
      throw new Error('Failed to save shuffled exam versions.');
    }
    return data || [];
  }

  async deleteExam(examId: string) {
    const { error } = await this.supabase.from('exams').delete().eq('id', examId);
    if (error) {
      console.error('[ExamRepository.deleteExam] Error:', error.message);
      throw new Error('Failed to delete exam.');
    }
  }

  async updateExamSection(sectionId: string, updates: Record<string, any>) {
  const { error } = await this.supabase
    .from('exam_sections')
    .update(updates)
    .eq('id', sectionId);

  if (error) {
    console.error('[ExamRepository.updateExamSection] Error:', error.message);
    throw new Error('Failed to update exam section marks.');
  }
}
}

