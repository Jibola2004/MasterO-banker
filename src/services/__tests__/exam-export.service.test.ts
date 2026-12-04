import { ExamExportService, type ExportExamInput } from '../exam-export.service';

describe('ExamExportService Unit Tests', () => {
  let exportService: ExamExportService;

  const baseInput: ExportExamInput = {
    exam: {
      id: 'exam-1',
      title: 'SS3 Mathematics Mock Examination',
      exam_mode: 'waec_strict',
      academic_session: '2026/2027',
      term: '2nd Term',
      class_level: 'SS3',
      exam_date: '2026-12-10',
      duration_minutes: 150,
      status: 'draft',
      header_template: 'waec_style',
      header_config: { show_logo: true, show_student_id_box: true },
      general_instructions: ['Attempt all questions in Section A and any five in Section B.'],
      total_marks: 11,
      schools: {
        name: 'MasterO International College',
        motto: 'Excellence in Knowledge',
        address: '12 Academic Way',
      },
      subjects: { name: 'Mathematics' },
    },
    sections: [
      {
        id: 'sec-a',
        section_order: 1,
        section_label: 'SECTION A',
        title: 'Objective Test',
        question_type: 'mcq',
        layout_columns: 2,
        starts_on_new_page: false,
      },
      {
        id: 'sec-b',
        section_order: 2,
        section_label: 'SECTION B',
        title: 'Theory',
        question_type: 'theory',
        layout_columns: 1,
        starts_on_new_page: true,
      },
    ],
    examQuestions: [
      {
        id: 'eq-1',
        exam_section_id: 'sec-a',
        question_id: 'q-1',
        question_order: 1,
        marks_override: null,
        option_order: ['A', 'B'],
        questions: {
          id: 'q-1',
          type: 'mcq',
          default_marks: 1,
          qti_metadata: {
            content: '<p>Solve for $x$: $2x = 10$</p>',
            options: [
              { id: 'A', text: '5', isCorrect: true },
              { id: 'B', text: '20', isCorrect: false },
            ],
            explanation: 'Divide both sides by 2.',
          },
        },
      } as any,
      {
        id: 'eq-2',
        exam_section_id: 'sec-b',
        question_id: 'q-2',
        question_order: 1,
        marks_override: 10,
        answer_space_override: { style: 'lined', lines: 6 },
        questions: {
          id: 'q-2',
          type: 'theory',
          default_marks: 10,
          qti_metadata: {
            content: '<p>Prove that $\\sin^2\\theta + \\cos^2\\theta = 1$.</p>',
            modelAnswer: 'Using Pythagoras theorem on a unit circle...',
            markingPoints: ['Draw right triangle (4 marks)', 'Apply Pythagoras (6 marks)'],
          },
        },
      } as any,
    ],
  };

  beforeEach(() => {
    exportService = new ExamExportService();
  });

  it('renders both Student Paper and Marking Scheme with KaTeX math and WAEC header', () => {
    const bundle = exportService.renderExamDocuments(baseInput);

    expect(bundle.documentTitle).toBe('SS3 Mathematics Mock Examination');
    expect(bundle.studentPaperHtml).toContain('MasterO International College');
    expect(bundle.studentPaperHtml).toContain('header-waec');
    expect(bundle.studentPaperHtml).toContain('two-column-grid');
    expect(bundle.studentPaperHtml).toContain('page-break-before');
    expect(bundle.studentPaperHtml).toContain('class="katex"');
    // 6 lined write-line divs for Theory answer space
    expect((bundle.studentPaperHtml.match(/class="write-line"/g) || []).length).toBe(6);

    // Marking scheme contains correct option letter and theory marking points
    expect(bundle.markingSchemeHtml).toContain('OFFICIAL MARKING SCHEME');
    expect(bundle.markingSchemeHtml).toContain('<strong>A</strong>');
    expect(bundle.markingSchemeHtml).toContain('Apply Pythagoras (6 marks)');
  });

  it('supports minimal_quiz header template and shuffled Type B variant option ordering', () => {
    const bundle = exportService.renderExamDocuments({
      ...baseInput,
      exam: {
        ...baseInput.exam,
        header_template: 'minimal_quiz',
      },
      variant: {
        version_code: 'Type B',
        question_permutation: { 'sec-a': ['eq-1'], 'sec-b': ['eq-2'] },
        option_permutations: { 'eq-1': ['B', 'A'] }, // Swapped B and A
      },
    });

    expect(bundle.variantCode).toBe('Type B');
    expect(bundle.studentPaperHtml).toContain('header-minimal');
    expect(bundle.studentPaperHtml).toContain('Type B');
    // Because 'A' (isCorrect: true) moved to index 1, Type B marking scheme marks 'B' correct
    expect(bundle.markingSchemeHtml).toContain('<strong>B</strong>');
  });

  it('renders from immutable finalized_snapshot when exam status is finalized', () => {
    const finalizedInput: ExportExamInput = {
      exam: {
        ...baseInput.exam,
        status: 'finalized',
        finalized_snapshot: {
          title: 'Locked Snapshot Exam Title',
          exam_mode: 'standard',
          header_template: 'standard_school',
          header_config: {},
          general_instructions: [],
          total_marks: 5,
          sections: [
            {
              id: 'sec-snap',
              section_order: 1,
              section_label: 'PART I',
              question_type: 'true_false',
              layout_columns: 1,
              starts_on_new_page: false,
              questions: [
                {
                  exam_question_id: 'eq-snap-1',
                  question_order: 1,
                  type: 'true_false',
                  marks: 5,
                  qti_metadata: {
                    content: '<p>Zero is an even integer.</p>',
                    correctAnswer: true,
                  },
                },
              ],
            },
          ],
        },
      },
    };

    const bundle = exportService.renderExamDocuments(finalizedInput);

    expect(bundle.studentPaperHtml).toContain('Locked Snapshot Exam Title');
    expect(bundle.studentPaperHtml).toContain('Zero is an even integer.');
    expect(bundle.markingSchemeHtml).toContain('<strong>True</strong>');
  });
});