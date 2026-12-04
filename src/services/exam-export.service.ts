import katex from 'katex';
import {
  DEFAULT_OMR_COVER_HTML,
  wrapExamA4Html,
} from '@/core/config/exam-cover.config';

export interface ExportExamQuestionItem {
  exam_question_id?: string;
  id?: string;
  question_id: string;
  question_order: number;
  marks?: number;
  marks_override?: number | null;
  answer_space?: { style: 'lined' | 'blank' | 'grid' | 'none'; lines: number } | null;
  answer_space_override?: { style: 'lined' | 'blank' | 'grid' | 'none'; lines: number } | null;
  option_order?: string[] | null;
  type?: 'mcq' | 'theory' | 'short_answer' | 'true_false';
  qti_metadata?: Record<string, any>;
  questions?: {
    id: string;
    type: 'mcq' | 'theory' | 'short_answer' | 'true_false';
    default_marks?: number;
    default_answer_space?: { style: 'lined' | 'blank' | 'grid' | 'none'; lines: number } | null;
    qti_metadata: Record<string, any>;
  };
}

export interface ExportExamSection {
  id: string;
  section_order: number;
  section_label: string;
  title?: string | null;
  subtitle?: string | null;
  instructions?: string | null;
  question_type: string;
  layout_columns: 1 | 2;
  starts_on_new_page: boolean;
  questions_to_answer?: number | null;
  section_marks?: number | null;
  questions?: ExportExamQuestionItem[];
}

export interface ExportVariantConfig {
  version_code: string;
  question_permutation: Record<string, string[]>;
  option_permutations: Record<string, string[]>;
  answer_key?: Record<string, any>;
}

export interface ExportExamInput {
  exam: {
    id: string;
    title: string;
    exam_mode: 'standard' | 'waec_strict';
    academic_session?: string | null;
    term?: string | null;
    class_level?: string | null;
    exam_date?: string | null;
    duration_minutes?: number | null;
    status: string;
    header_template: 'standard_school' | 'minimal_quiz' | 'waec_style' | 'custom';
    header_config?: Record<string, any>;
    general_instructions?: string[];
    total_marks: number;
    finalized_snapshot?: any;
    schools?: {
      name: string;
      code?: string | null;
      logo_url?: string | null;
      address?: string | null;
      motto?: string | null;
      header_config?: Record<string, any>;
    } | null;
    subjects?: {
      name: string;
    } | null;
  };
  sections?: ExportExamSection[];
  examQuestions?: ExportExamQuestionItem[];
  variant?: ExportVariantConfig | null;
}

export interface RenderedExamBundle {
  studentPaperHtml: string;
  markingSchemeHtml: string;
  documentTitle: string;
  variantCode: string | null;
}

export class ExamExportService {
  renderExamDocuments(input: ExportExamInput): RenderedExamBundle {
    const resolved = this.resolveNormalizedExam(input);
    const variantCode = input.variant?.version_code ?? null;
    const docTitle = variantCode
      ? `${resolved.title} (${variantCode})`
      : resolved.title;

    const studentPaperHtml = this.buildStudentPaperHtml(resolved, input.variant ?? null);
    const markingSchemeHtml = this.buildMarkingSchemeHtml(resolved, input.variant ?? null);

    return {
      studentPaperHtml,
      markingSchemeHtml,
      documentTitle: docTitle,
      variantCode,
    };
  }

  private resolveNormalizedExam(input: ExportExamInput) {
    const { exam } = input;
    const useSnapshot = exam.status === 'finalized' && exam.finalized_snapshot;
    const source = useSnapshot ? exam.finalized_snapshot : exam;

    const sections: Array<ExportExamSection & { resolvedQuestions: ExportExamQuestionItem[] }> =
      useSnapshot
        ? (source.sections || []).map((sec: any) => ({
            ...sec,
            resolvedQuestions: (sec.questions || []).map((q: any) => ({
              ...q,
              id: q.exam_question_id || q.id,
              marks: Number(q.marks ?? 1),
            })),
          }))
        : (input.sections || [])
            .sort((a, b) => a.section_order - b.section_order)
            .map((sec) => {
              const secQs = (input.examQuestions || [])
                .filter((eq: any) => eq.exam_section_id === sec.id)
                .sort((a, b) => a.question_order - b.question_order)
                .map((eq) => {
                  const baseQ = eq.questions;
                  return {
                    ...eq,
                    id: eq.id || eq.exam_question_id,
                    type: eq.type || baseQ?.type || 'mcq',
                    marks: Number(eq.marks_override ?? eq.marks ?? baseQ?.default_marks ?? 1),
                    answer_space:
                      eq.answer_space_override ??
                      eq.answer_space ??
                      baseQ?.default_answer_space ??
                      null,
                    qti_metadata: eq.qti_metadata || baseQ?.qti_metadata || {},
                  };
                });

              return {
                ...sec,
                resolvedQuestions: secQs,
              };
            });

    const computedTotalMarks = sections.reduce((examSum, sec) => {
      const qMarks = sec.resolvedQuestions.map((q) => Number(q.marks ?? 1));
      if (sec.questions_to_answer && sec.questions_to_answer > 0) {
        const topMarks = [...qMarks]
          .sort((a, b) => b - a)
          .slice(0, sec.questions_to_answer);
        return examSum + topMarks.reduce((s, m) => s + m, 0);
      }
      return examSum + qMarks.reduce((s, m) => s + m, 0);
    }, 0);

    const mergedHeaderConfig = {
      ...(exam.schools?.header_config || {}),
      ...(source.header_config || exam.header_config || {}),
    };

    return {
      title: source.title || exam.title,
      exam_mode: source.exam_mode || exam.exam_mode,
      academic_session: source.academic_session ?? exam.academic_session,
      term: source.term ?? exam.term,
      class_level: source.class_level ?? exam.class_level,
      exam_date: exam.exam_date,
      duration_minutes: source.duration_minutes ?? exam.duration_minutes,
      header_template: source.header_template || exam.header_template,
      header_config: mergedHeaderConfig,
      general_instructions: source.general_instructions || exam.general_instructions || [],
      total_marks: computedTotalMarks,
      school: exam.schools || null,
      subjectName: exam.subjects?.name || 'Subject',
      sections,
    };
  }

  private escapeHtml(text: string): string {
    return String(text ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  renderMathInHtml(rawHtml: string): string {
    if (!rawHtml) return '';

    let output = rawHtml.replace(
      /<span[^>]*data-latex="([^"]*)"[^>]*>[\s\S]*?<\/span>/gi,
      (match, encodedLatex) => {
        const displayMode = /data-display="true"/i.test(match);
        const latex = encodedLatex
          .replace(/&quot;/g, '"')
          .replace(/&#39;/g, "'")
          .replace(/&lt;/g, '<')
          .replace(/&gt;/g, '>')
          .replace(/&amp;/g, '&');
        return katex.renderToString(latex, { throwOnError: false, displayMode });
      }
    );

    output = output.replace(/\$\$([\s\S]+?)\$\$/g, (_, expr) =>
      katex.renderToString(expr.trim(), { throwOnError: false, displayMode: true })
    );

    output = output.replace(/(?<!\$)\$(?!\$)([^$\n]+?)(?<!\$)\$(?!\$)/g, (_, expr) =>
      katex.renderToString(expr.trim(), { throwOnError: false, displayMode: false })
    );

    return output;
  }

  private applyVariantOrder(
    section: ExportExamSection & { resolvedQuestions: ExportExamQuestionItem[] },
    variant: ExportVariantConfig | null
  ): ExportExamQuestionItem[] {
    if (!variant || !variant.question_permutation?.[section.id]) {
      return section.resolvedQuestions;
    }

    const orderIds = variant.question_permutation[section.id];
    const qMap = new Map(
      section.resolvedQuestions.map((q) => [q.id || q.exam_question_id || '', q])
    );

    const ordered: ExportExamQuestionItem[] = [];
    for (const id of orderIds) {
      const found = qMap.get(id);
      if (found) {
        ordered.push(found);
        qMap.delete(id);
      }
    }
    qMap.forEach((remaining) => ordered.push(remaining));
    return ordered;
  }

  private getOrderedMcqOptions(
    question: ExportExamQuestionItem,
    variant: ExportVariantConfig | null
  ): Array<{ id: string; text: string; isCorrect?: boolean }> {
    const meta = question.qti_metadata || {};
    const rawOptions: Array<{ id: string; text: string; isCorrect?: boolean }> =
      Array.isArray(meta.options) ? meta.options : [];

    const eqId = question.id || question.exam_question_id || '';
    const customOrder =
      variant?.option_permutations?.[eqId] || question.option_order || null;

    if (!customOrder || customOrder.length === 0) {
      return rawOptions;
    }

    const optMap = new Map(rawOptions.map((o) => [o.id, o]));
    const ordered: Array<{ id: string; text: string; isCorrect?: boolean }> = [];
    for (const optId of customOrder) {
      const found = optMap.get(optId);
      if (found) {
        ordered.push(found);
        optMap.delete(optId);
      }
    }
    optMap.forEach((rem) => ordered.push(rem));
    return ordered;
  }

  private renderSectionsSummaryTable(
    sections: Array<ExportExamSection & { resolvedQuestions: ExportExamQuestionItem[] }>
  ): string {
    const rows = sections
      .map((sec) => {
        const qCount = sec.resolvedQuestions.length;
        const secMarks = sec.resolvedQuestions.reduce(
          (sum, q) => sum + Number(q.marks ?? 1),
          0
        );
        const answerRule = sec.questions_to_answer
          ? `Answer any ${sec.questions_to_answer} of ${qCount} questions`
          : `Answer all ${qCount} question${qCount === 1 ? '' : 's'}`;

        return `
          <tr>
            <td><strong>${this.escapeHtml(sec.section_label)}</strong></td>
            <td>${this.escapeHtml(sec.title || sec.question_type.toUpperCase())}</td>
            <td>${answerRule}</td>
            <td class="num">${secMarks}</td>
            <td class="num">______</td>
          </tr>
        `;
      })
      .join('');

    return `
      <table class="cover-breakdown-table">
        <thead>
          <tr>
            <th>Section</th>
            <th>Component</th>
            <th>Requirement</th>
            <th class="num">Max Marks</th>
            <th class="num">Section Score</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    `;
  }

  private renderCoverPage(
    resolved: ReturnType<ExamExportService['resolveNormalizedExam']>,
    variantCode: string | null
  ): string {
    const customHtml = resolved.header_config?.cover_page_html?.trim();
    const templateHtml = customHtml || DEFAULT_OMR_COVER_HTML;

    const totalQuestions = resolved.sections.reduce(
      (sum, s) => sum + s.resolvedQuestions.length,
      0
    );

    const logoTag = resolved.school?.logo_url
      ? `<img src="${this.escapeHtml(resolved.school.logo_url)}" alt="Logo" class="cover-school-logo" />`
      : `<div class="cover-crest-placeholder">LOGO</div>`;

    const addressLine = resolved.school?.address
      ? `<p class="cover-address">${this.escapeHtml(resolved.school.address)}</p>`
      : '';

    const mottoLine = resolved.school?.motto
      ? `<p class="cover-motto">"${this.escapeHtml(resolved.school.motto)}"</p>`
      : '';

    const sessionAndTerm = [
      resolved.academic_session ? `${resolved.academic_session} Session` : '',
      resolved.term || '',
    ]
      .filter(Boolean)
      .join(' • ');

    const variantBadge = variantCode
      ? `<span class="cover-variant-pill">${this.escapeHtml(variantCode)}</span>`
      : '';

    const instructionsInline =
      resolved.general_instructions && resolved.general_instructions.length > 0
        ? resolved.general_instructions.map((i: string) => this.escapeHtml(i)).join(' ')
        : 'Answer all questions carefully according to each section’s instructions and show all working clearly.';

    const instructionsList =
      resolved.general_instructions && resolved.general_instructions.length > 0
        ? `<ul>${resolved.general_instructions
            .map((i: string) => `<li>${this.escapeHtml(i)}</li>`)
            .join('')}</ul>`
        : `<p>${instructionsInline}</p>`;

    const replacements: Record<string, string> = {
      '{{school_name}}': this.escapeHtml(resolved.school?.name || 'SCHOOL NAME'),
      '{{school_address}}': this.escapeHtml(resolved.school?.address || ''),
      '{{school_address_line}}': addressLine,
      '{{school_motto}}': this.escapeHtml(resolved.school?.motto || ''),
      '{{school_motto_line}}': mottoLine,
      '{{school_logo}}': logoTag,
      '{{exam_title}}': this.escapeHtml(resolved.title),
      '{{subject_name}}': this.escapeHtml(resolved.subjectName),
      '{{subject_name_upper}}': this.escapeHtml(resolved.subjectName.toUpperCase()),
      '{{variant_code}}': variantCode ? `(${this.escapeHtml(variantCode)})` : '',
      '{{variant_badge}}': variantBadge,
      '{{academic_session}}': this.escapeHtml(resolved.academic_session || ''),
      '{{term}}': this.escapeHtml(resolved.term || ''),
      '{{session_and_term}}': this.escapeHtml(sessionAndTerm || 'EXAMINATION PAPER'),
      '{{class_level}}': this.escapeHtml(resolved.class_level || '________'),
      '{{class_level_paren}}': resolved.class_level
        ? ` (${this.escapeHtml(resolved.class_level)})`
        : '',
      '{{exam_date}}': this.escapeHtml(resolved.exam_date || '______________'),
      '{{duration}}': resolved.duration_minutes
        ? `${resolved.duration_minutes} Mins`
        : '________',
      '{{total_marks}}': String(resolved.total_marks),
      '{{total_questions}}': String(totalQuestions),
      '{{sections_table}}': this.renderSectionsSummaryTable(resolved.sections),
      '{{general_instructions}}': instructionsList,
      '{{general_instructions_inline}}': instructionsInline,
    };

    let compiled = templateHtml;
    for (const [token, value] of Object.entries(replacements)) {
      compiled = compiled.split(token).join(value);
    }

    return `<div class="cover-page-break-wrapper">${compiled}</div>`;
  }

  private renderCompactHeader(
    resolved: ReturnType<ExamExportService['resolveNormalizedExam']>,
    variantCode: string | null,
    isMarkingScheme: boolean
  ): string {
    const schoolName = this.escapeHtml(resolved.school?.name || 'EXAMINATION BOARD');
    const variantBadge = variantCode
      ? `<span class="variant-badge">${this.escapeHtml(variantCode)}</span>`
      : '';
    const schemeBanner = isMarkingScheme
      ? `<div class="marking-scheme-banner">OFFICIAL MARKING SCHEME &amp; ANSWER KEY</div>`
      : '';

    const metaParts = [
      resolved.academic_session ? `Session: ${this.escapeHtml(resolved.academic_session)}` : '',
      resolved.term ? `Term: ${this.escapeHtml(resolved.term)}` : '',
      resolved.class_level ? `Class: ${this.escapeHtml(resolved.class_level)}` : '',
      resolved.duration_minutes ? `Time: ${resolved.duration_minutes} mins` : '',
      `Total Marks: ${resolved.total_marks}`,
    ].filter(Boolean);

    return `
      <header class="exam-header header-minimal">
        ${schemeBanner}
        <div class="header-top-row">
          <div>
            <div class="school-name" style="font-size:11pt;">${schoolName}</div>
            <h1 class="exam-title">${this.escapeHtml(resolved.title)} ${variantBadge}</h1>
            <p class="exam-subtitle">${this.escapeHtml(resolved.subjectName)} • ${metaParts.join(' | ')}</p>
          </div>
          ${
            !isMarkingScheme
              ? `<div class="minimal-student-fields">
                  <div>Name: _______________________________</div>
                  <div>Index No: ____________ &nbsp; Score: ____ / ${resolved.total_marks}</div>
                </div>`
              : ''
          }
        </div>
      </header>
    `;
  }

  private renderAnswerSpace(
    question: ExportExamQuestionItem,
    headerConfig: Record<string, any>
  ): string {
    if (headerConfig.answer_mode === 'answer_booklet') return '';

    const space = question.answer_space;
    if (!space) {
      if (question.type === 'short_answer') {
        return `<div class="answer-space-lines"><div class="write-line"></div></div>`;
      }
      if (question.type === 'theory') {
        return `<div class="answer-space-lines">${Array.from({ length: 5 })
          .map(() => `<div class="write-line"></div>`)
          .join('')}</div>`;
      }
      return '';
    }

    if (space.style === 'none' || space.lines <= 0) return '';

    if (space.style === 'blank') {
      const heightPx = Math.max(24, space.lines * 24);
      return `<div class="answer-space-blank" style="height:${heightPx}px;"></div>`;
    }

    if (space.style === 'grid') {
      const heightPx = Math.max(48, space.lines * 24);
      return `<div class="answer-space-grid" style="height:${heightPx}px;"></div>`;
    }

    return `<div class="answer-space-lines">${Array.from({ length: space.lines })
      .map(() => `<div class="write-line"></div>`)
      .join('')}</div>`;
  }

  private renderStudentQuestion(
    question: ExportExamQuestionItem,
    displayNumber: number,
    variant: ExportVariantConfig | null,
    headerConfig: Record<string, any>
  ): string {
    const meta = question.qti_metadata || {};
    const stemHtml = this.renderMathInHtml(meta.content || '');
    const marksBadge =
      question.type === 'theory' || question.type === 'short_answer'
        ? `<span class="marks-tag">[${question.marks} ${question.marks === 1 ? 'mark' : 'marks'}]</span>`
        : '';

    let bodyHtml = '';

    if (question.type === 'mcq') {
      const options = this.getOrderedMcqOptions(question, variant);
      const labels = ['A', 'B', 'C', 'D', 'E', 'F'];
      bodyHtml = `
        <ol class="mcq-options" type="A">
          ${options
            .map(
              (opt, idx) => `
              <li>
                <span class="opt-label">${labels[idx] || idx + 1}.</span>
                <span class="opt-text">${this.renderMathInHtml(opt.text || '')}</span>
              </li>`
            )
            .join('')}
        </ol>
      `;
    } else if (question.type === 'true_false') {
      bodyHtml = `
        <div class="tf-options">
          <span>[ &nbsp; ] True</span>
          <span>[ &nbsp; ] False</span>
        </div>
      `;
    } else {
      bodyHtml = this.renderAnswerSpace(question, headerConfig);
    }

    return `
      <article class="question-item">
        <div class="question-stem-row">
          <span class="q-num">${displayNumber}.</span>
          <div class="q-stem">${stemHtml} ${marksBadge}</div>
        </div>
        ${bodyHtml}
      </article>
    `;
  }

  private renderMarkingSchemeQuestion(
    question: ExportExamQuestionItem,
    displayNumber: number,
    variant: ExportVariantConfig | null
  ): string {
    const meta = question.qti_metadata || {};
    let answerHtml = '';

    if (question.type === 'mcq') {
      const options = this.getOrderedMcqOptions(question, variant);
      const labels = ['A', 'B', 'C', 'D', 'E', 'F'];
      const correctIdx = options.findIndex((o) => Boolean(o.isCorrect));
      const correctOpt = correctIdx >= 0 ? options[correctIdx] : null;
      answerHtml = correctOpt
        ? `<strong>${labels[correctIdx]}</strong> (${this.renderMathInHtml(correctOpt.text)})`
        : '<em>No correct option marked</em>';
    } else if (question.type === 'true_false') {
      answerHtml = `<strong>${meta.correctAnswer ? 'True' : 'False'}</strong>`;
    } else if (question.type === 'short_answer') {
      const accepted = Array.isArray(meta.acceptableAnswers)
        ? meta.acceptableAnswers.map((a: string) => this.escapeHtml(a)).join(' &nbsp;|&nbsp; ')
        : '';
      answerHtml = `<strong>Accepted:</strong> ${accepted}`;
    } else if (question.type === 'theory') {
      const points: string[] = Array.isArray(meta.markingPoints) ? meta.markingPoints : [];
      const modelHtml = this.renderMathInHtml(meta.modelAnswer || meta.explanation || '');
      answerHtml = `
        ${
          points.length > 0
            ? `<ul class="marking-points">${points
                .map((p) => `<li>${this.renderMathInHtml(p)}</li>`)
                .join('')}</ul>`
            : ''
        }
        ${modelHtml ? `<div class="model-answer"><strong>Model Solution:</strong> ${modelHtml}</div>` : ''}
      `;
    }

    const explanationHtml =
      question.type !== 'theory' && meta.explanation
        ? `<div class="scheme-explanation"><em>Rationale:</em> ${this.renderMathInHtml(meta.explanation)}</div>`
        : '';

    return `
      <div class="scheme-item">
        <div class="scheme-header">
          <span class="q-num">${displayNumber}.</span>
          <span class="scheme-answer">${answerHtml}</span>
          <span class="marks-tag">[${question.marks} mk]</span>
        </div>
        ${explanationHtml}
      </div>
    `;
  }

  private buildStudentPaperHtml(
    resolved: ReturnType<ExamExportService['resolveNormalizedExam']>,
    variant: ExportVariantConfig | null
  ): string {
    const isMinimalQuiz = resolved.header_template === 'minimal_quiz';

    const topBlockHtml = isMinimalQuiz
      ? this.renderCompactHeader(resolved, variant?.version_code ?? null, false)
      : this.renderCoverPage(resolved, variant?.version_code ?? null);

    const sectionsHtml = resolved.sections
      .map((sec) => {
        const orderedQs = this.applyVariantOrder(sec, variant);
        const pageBreakClass = sec.starts_on_new_page ? 'page-break-before' : '';
        const colClass = sec.layout_columns === 2 ? 'two-column-grid' : 'single-column-list';

        return `
          <section class="exam-section ${pageBreakClass}">
            <div class="section-header">
              <h2>${this.escapeHtml(sec.section_label)}${sec.title ? `: ${this.escapeHtml(sec.title)}` : ''}</h2>
              ${sec.subtitle ? `<div class="section-subtitle">${this.escapeHtml(sec.subtitle)}</div>` : ''}
              ${sec.instructions ? `<p class="section-instructions">${this.escapeHtml(sec.instructions)}</p>` : ''}
            </div>
            <div class="${colClass}">
              ${orderedQs
                .map((q, idx) =>
                  this.renderStudentQuestion(q, idx + 1, variant, resolved.header_config)
                )
                .join('')}
            </div>
          </section>
        `;
      })
      .join('');

    return wrapExamA4Html(
      this.escapeHtml(`${resolved.title} - Student Paper`),
      `${topBlockHtml}${sectionsHtml}`
    );
  }

  private buildMarkingSchemeHtml(
    resolved: ReturnType<ExamExportService['resolveNormalizedExam']>,
    variant: ExportVariantConfig | null
  ): string {
    const headerHtml = this.renderCompactHeader(resolved, variant?.version_code ?? null, true);

    const sectionsHtml = resolved.sections
      .map((sec) => {
        const orderedQs = this.applyVariantOrder(sec, variant);
        return `
          <section class="exam-section">
            <div class="section-header">
              <h2>${this.escapeHtml(sec.section_label)}${sec.title ? `: ${this.escapeHtml(sec.title)}` : ''} — Marking Guide</h2>
            </div>
            <div class="scheme-list">
              ${orderedQs
                .map((q, idx) => this.renderMarkingSchemeQuestion(q, idx + 1, variant))
                .join('')}
            </div>
          </section>
        `;
      })
      .join('');

    return wrapExamA4Html(
      this.escapeHtml(`${resolved.title} - Marking Scheme`),
      `${headerHtml}${sectionsHtml}`
    );
  }
}