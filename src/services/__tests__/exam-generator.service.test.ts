import { ExamGeneratorService } from '../exam-generator.service';
import type { BlueprintActor } from '../exam-blueprint.service';
import type { CandidateQuestionRow } from '@/repositories/exam.repository';
import type { GenerateExamInput } from '@/core/schemas/exam.schema';

describe('ExamGeneratorService Unit Tests', () => {
  let service: ExamGeneratorService;
  let mockRepository: any;

  const SCHOOL_ID = '11111111-1111-4111-8111-111111111111';
  const MATH_SUBJECT_ID = '33333333-3333-4333-8333-333333333333';
  const PHYSICS_SUBJECT_ID = '44444444-4444-4444-8444-444444444444';
  const TOPIC_ALGEBRA_ID = '55555555-5555-4555-8555-555555555555';
  const TOPIC_GEOMETRY_ID = '66666666-6666-4666-8666-666666666666';
  const EXAM_ID = '77777777-7777-4777-8777-777777777777';
  const SECTION_A_ID = '88888888-8888-4888-8888-888888888888';
  const EXAM_Q1_ID = '99999999-9999-4999-8999-999999999999';
  const EXAM_Q2_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

  const teacherMathActor: BlueprintActor = {
    id: 'user-teacher-1',
    role: 'Teacher',
    schoolId: SCHOOL_ID,
    assignedSubjectIds: [MATH_SUBJECT_ID],
  };

  const adminActor: BlueprintActor = {
    id: 'user-admin-1',
    role: 'Admin',
    schoolId: SCHOOL_ID,
    assignedSubjectIds: [],
  };

  const samplePool: CandidateQuestionRow[] = [
    {
      id: 'q-1',
      lineage_root_id: 'root-1',
      subject_id: MATH_SUBJECT_ID,
      section_id: null,
      topic_id: TOPIC_ALGEBRA_ID,
      sub_topic_id: null,
      type: 'mcq',
      difficulty: 'easy',
      default_marks: 1,
      default_answer_space: null,
      qti_metadata: {
        tags: ['algebra'],
        options: [
          { id: 'A', text: '5', isCorrect: true },
          { id: 'B', text: '10', isCorrect: false },
        ],
      },
    },
    {
      id: 'q-2',
      lineage_root_id: 'root-2',
      subject_id: MATH_SUBJECT_ID,
      section_id: null,
      topic_id: TOPIC_GEOMETRY_ID,
      sub_topic_id: null,
      type: 'mcq',
      difficulty: 'easy',
      default_marks: 1,
      default_answer_space: null,
      qti_metadata: {
        tags: ['geometry'],
        options: [
          { id: 'A', text: '90', isCorrect: false },
          { id: 'B', text: '180', isCorrect: true },
        ],
      },
    },
    {
      id: 'q-3',
      lineage_root_id: 'root-3',
      subject_id: MATH_SUBJECT_ID,
      section_id: null,
      topic_id: TOPIC_ALGEBRA_ID,
      sub_topic_id: null,
      type: 'theory',
      difficulty: 'hard',
      default_marks: 10,
      default_answer_space: { style: 'lined', lines: 8 },
      qti_metadata: {
        tags: ['proofs'],
        modelAnswer: 'Full proof steps...',
        markingPoints: ['Step 1 (5 marks)', 'Step 2 (5 marks)'],
      },
    },
  ];

  const validGenerateInput: GenerateExamInput = {
    schoolId: SCHOOL_ID,
    subjectId: MATH_SUBJECT_ID,
    title: 'SS2 Mathematics First Term Exam',
    examMode: 'waec_strict',
    academicSession: '2026/2027',
    term: '1st Term',
    classLevel: 'SS2',
    durationMinutes: 120,
    headerTemplate: 'waec_style',
    headerConfig: {},
    generalInstructions: ['Answer all questions in Section A.'],
    noRepeatDays: 180,
    randomSeed: 0.42,
    sectionRules: [
      {
        sectionOrder: 1,
        sectionLabel: 'SECTION A',
        title: 'Objective Test',
        questionType: 'mcq',
        layoutColumns: 2,
        startsOnNewPage: false,
        slots: [{ questionType: 'mcq', difficulty: 'easy', tags: [], count: 2 }],
      },
      {
        sectionOrder: 2,
        sectionLabel: 'SECTION B',
        title: 'Theory',
        questionType: 'theory',
        layoutColumns: 1,
        startsOnNewPage: true,
        slots: [{ questionType: 'theory', difficulty: 'hard', tags: [], count: 1 }],
      },
    ],
  };

  beforeEach(() => {
    mockRepository = {
      getApprovedQuestionsForSubject: jest.fn(),
      getRecentlyUsedLineageIds: jest.fn(),
      createExamWithSectionsAndQuestions: jest.fn(),
      getExamsForSchool: jest.fn(),
      getExamFullDetail: jest.fn(),
      updateExamQuestion: jest.fn(),
      updateExam: jest.fn(),
      upsertExamVersions: jest.fn(),
      deleteExam: jest.fn(),
    };

    service = new ExamGeneratorService(mockRepository);
  });

  // ==========================================================================
  // 1. COVERAGE & DEFICIT CHECKER
  // ==========================================================================

  describe('checkCoverage', () => {
    it('reports isFulfillable = true when approved fresh pool satisfies all slots', async () => {
      mockRepository.getApprovedQuestionsForSubject.mockResolvedValue(samplePool);
      mockRepository.getRecentlyUsedLineageIds.mockResolvedValue(new Set());

      const report = await service.checkCoverage(
        {
          schoolId: SCHOOL_ID,
          subjectId: MATH_SUBJECT_ID,
          noRepeatDays: 180,
          sectionRules: validGenerateInput.sectionRules,
        },
        teacherMathActor
      );

      expect(report.isFulfillable).toBe(true);
      expect(report.totalRequested).toBe(3);
      expect(report.totalAvailable).toBe(3);
      expect(report.deficits).toHaveLength(0);
    });

    it('excludes recently used lineage_root_ids and reports exact slot deficits', async () => {
      mockRepository.getApprovedQuestionsForSubject.mockResolvedValue(samplePool);
      // Mark 'root-1' as recently used in another school exam
      mockRepository.getRecentlyUsedLineageIds.mockResolvedValue(new Set(['root-1']));

      const report = await service.checkCoverage(
        {
          schoolId: SCHOOL_ID,
          subjectId: MATH_SUBJECT_ID,
          noRepeatDays: 180,
          sectionRules: validGenerateInput.sectionRules,
        },
        teacherMathActor
      );

      expect(report.isFulfillable).toBe(false);
      expect(report.deficits).toHaveLength(1);
      expect(report.deficits[0]).toMatchObject({
        sectionLabel: 'SECTION A',
        requested: 2,
        available: 1,
        shortfall: 1,
      });
    });
  });

  // ==========================================================================
  // 2. EXAM GENERATION
  // ==========================================================================

  describe('generateExam', () => {
    it('generates an exam deterministically, computes total marks, and persists sections & questions', async () => {
      mockRepository.getApprovedQuestionsForSubject.mockResolvedValue(samplePool);
      mockRepository.getRecentlyUsedLineageIds.mockResolvedValue(new Set());
      mockRepository.createExamWithSectionsAndQuestions.mockResolvedValue({
        id: EXAM_ID,
        title: validGenerateInput.title,
        total_marks: 12,
      });

      const result = await service.generateExam(validGenerateInput, teacherMathActor);

      expect(mockRepository.createExamWithSectionsAndQuestions).toHaveBeenCalledTimes(1);
      const callArg = mockRepository.createExamWithSectionsAndQuestions.mock.calls[0][0];

      // 2 MCQs (1 mark each) + 1 Theory (10 marks) = 12 total marks
      expect(callArg.examPayload.total_marks).toBe(12);
      expect(callArg.examPayload.status).toBe('draft');
      expect(callArg.sectionsPayload).toHaveLength(2);
      expect(callArg.sectionsPayload[0].questions).toHaveLength(2);
      expect(callArg.sectionsPayload[1].questions).toHaveLength(1);
      expect(result.id).toBe(EXAM_ID);
    });

    it('blocks exam generation for an unassigned subject', async () => {
      await expect(
        service.generateExam(
          { ...validGenerateInput, subjectId: PHYSICS_SUBJECT_ID },
          teacherMathActor
        )
      ).rejects.toThrow('You are not authorized to generate or manage exams for this subject.');

      expect(mockRepository.createExamWithSectionsAndQuestions).not.toHaveBeenCalled();
    });

    it('throws an insufficient questions error when pool cannot fulfill slots', async () => {
      mockRepository.getApprovedQuestionsForSubject.mockResolvedValue([samplePool[0]]);
      mockRepository.getRecentlyUsedLineageIds.mockResolvedValue(new Set());

      await expect(
        service.generateExam(validGenerateInput, teacherMathActor)
      ).rejects.toThrow('Insufficient approved questions to generate exam');

      expect(mockRepository.createExamWithSectionsAndQuestions).not.toHaveBeenCalled();
    });
  });

  // ==========================================================================
  // 3. QUESTION SWAP, OVERRIDES, FINALIZATION & VARIANTS
  // ==========================================================================

  describe('swapExamQuestion', () => {
    it('blocks swapping a pinned question', async () => {
      mockRepository.getExamFullDetail.mockResolvedValue({
        exam: {
          id: EXAM_ID,
          school_id: SCHOOL_ID,
          subject_id: MATH_SUBJECT_ID,
          status: 'draft',
        },
        sections: [],
        examQuestions: [
          {
            id: EXAM_Q1_ID,
            question_id: 'q-1',
            lineage_root_id: 'root-1',
            is_pinned: true,
            questions: { type: 'mcq' },
          },
        ],
        versions: [],
      });

      await expect(
        service.swapExamQuestion(
          { examId: EXAM_ID, examQuestionId: EXAM_Q1_ID },
          teacherMathActor
        )
      ).rejects.toThrow('Unpin this question before swapping it.');
    });

    it('swaps an unpinned question with a fresh approved question of the same type', async () => {
      mockRepository.getExamFullDetail.mockResolvedValue({
        exam: {
          id: EXAM_ID,
          school_id: SCHOOL_ID,
          subject_id: MATH_SUBJECT_ID,
          status: 'draft',
        },
        sections: [],
        examQuestions: [
          {
            id: EXAM_Q1_ID,
            question_id: 'q-1',
            lineage_root_id: 'root-1',
            is_pinned: false,
            questions: { type: 'mcq' },
          },
        ],
        versions: [],
      });
      mockRepository.getApprovedQuestionsForSubject.mockResolvedValue(samplePool);
      mockRepository.updateExamQuestion.mockResolvedValue({
        id: EXAM_Q1_ID,
        question_id: 'q-2',
      });

      await service.swapExamQuestion(
        { examId: EXAM_ID, examQuestionId: EXAM_Q1_ID },
        teacherMathActor
      );

      expect(mockRepository.updateExamQuestion).toHaveBeenCalledWith(
        EXAM_Q1_ID,
        expect.objectContaining({
          question_id: 'q-2',
          lineage_root_id: 'root-2',
        })
      );
    });
  });

  describe('finalizeExam & generateExamVariants', () => {
    const draftExamDetail = {
      exam: {
        id: EXAM_ID,
        school_id: SCHOOL_ID,
        subject_id: MATH_SUBJECT_ID,
        title: 'SS2 Math Exam',
        exam_mode: 'waec_strict',
        status: 'draft',
        total_marks: 2,
        random_seed: 0.42,
        header_template: 'waec_style',
        header_config: {},
        general_instructions: [],
      },
      sections: [
        {
          id: SECTION_A_ID,
          section_order: 1,
          section_label: 'SECTION A',
        },
      ],
      examQuestions: [
        {
          id: EXAM_Q1_ID,
          exam_section_id: SECTION_A_ID,
          question_id: 'q-1',
          lineage_root_id: 'root-1',
          question_order: 1,
          marks_override: null,
          answer_space_override: null,
          option_order: ['A', 'B'],
          questions: samplePool[0],
        },
        {
          id: EXAM_Q2_ID,
          exam_section_id: SECTION_A_ID,
          question_id: 'q-2',
          lineage_root_id: 'root-2',
          question_order: 2,
          marks_override: null,
          answer_space_override: null,
          option_order: ['A', 'B'],
          questions: samplePool[1],
        },
      ],
      versions: [],
    };

    it('locks an exam into finalized status with an immutable snapshot', async () => {
      mockRepository.getExamFullDetail.mockResolvedValue(draftExamDetail);
      mockRepository.updateExam.mockResolvedValue({
        id: EXAM_ID,
        status: 'finalized',
      });

      const res = await service.finalizeExam(EXAM_ID, adminActor);

      expect(mockRepository.updateExam).toHaveBeenCalledWith(
        EXAM_ID,
        expect.objectContaining({
          status: 'finalized',
          finalized_snapshot: expect.objectContaining({
            title: 'SS2 Math Exam',
            total_marks: 2,
          }),
        })
      );
      expect(res.status).toBe('finalized');
    });

    it('generates shuffled Type A and Type B variants with computed answer keys', async () => {
      mockRepository.getExamFullDetail.mockResolvedValue(draftExamDetail);
      mockRepository.upsertExamVersions.mockImplementation((rows: any[]) =>
        Promise.resolve(rows)
      );

      const variants = await service.generateExamVariants(
        {
          examId: EXAM_ID,
          variantCodes: ['Type A', 'Type B'],
          shuffleQuestions: true,
          shuffleMcqOptions: true,
        },
        adminActor
      );

      expect(mockRepository.upsertExamVersions).toHaveBeenCalledTimes(1);
      expect(variants).toHaveLength(2);
      expect(variants[0].version_code).toBe('Type A');
      expect(variants[1].version_code).toBe('Type B');
      expect(variants[0].question_permutation[SECTION_A_ID]).toHaveLength(2);
      expect(variants[0].answer_key['SECTION A:1']).toHaveProperty('correctLabel');
    });
  });
});