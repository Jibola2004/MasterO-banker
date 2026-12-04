export const EXAM_COVER_PLACEHOLDERS = [
  '{{school_name}}',
  '{{school_logo}}',
  '{{school_address_line}}',
  '{{school_motto_line}}',
  '{{session_and_term}}',
  '{{exam_title}}',
  '{{variant_badge}}',
  '{{subject_name_upper}}',
  '{{class_level}}',
  '{{class_level_paren}}',
  '{{exam_date}}',
  '{{duration}}',
  '{{total_marks}}',
  '{{total_questions}}',
  '{{sections_table}}',
  '{{general_instructions_inline}}',
] as const;

export const DEFAULT_OMR_COVER_HTML = `<div class="omr-cover-page">
  <div>
    <!-- 1. School Header -->
    <div class="cover-school-header">
      {{school_logo}}
      <h1>{{school_name}}</h1>
      {{school_address_line}}
      {{school_motto_line}}
    </div>

    <!-- 2. Exam Title Banner -->
    <div class="cover-exam-banner">
      <div class="cover-session">{{session_and_term}}</div>
      <h2>{{exam_title}} {{variant_badge}}</h2>
      <div class="cover-subject-line">SUBJECT: {{subject_name_upper}}{{class_level_paren}} &nbsp;|&nbsp; TIME: {{duration}}</div>
    </div>

    <!-- 3. Candidate Info + Machine-Readable Vision Score Box -->
    <div class="cover-top-grid">
      <div class="cover-candidate-details">
        <div class="cover-field-line"><strong>Surname:</strong></div>
        <div class="cover-field-line"><strong>Other Names:</strong></div>
        <div class="cover-field-line"><strong>Class / Arm:</strong> {{class_level}} &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; <strong>Date:</strong> {{exam_date}}</div>
        <div class="cover-field-line"><strong>Candidate Signature:</strong></div>
      </div>

      <div class="cover-vision-score-box">
        <div class="cover-vision-score-title">Total Score (Vision Scan)</div>
        <div class="cover-score-digits-row">
          <span class="cover-digit-box"></span>
          <span class="cover-digit-box"></span>
          <span class="cover-digit-box"></span>
          <span class="cover-score-slash">/</span>
          <span class="cover-score-max">{{total_marks}}</span>
        </div>
        <div class="cover-vision-hint">Examiner: Write clearly inside boxes (e.g. 084)</div>
      </div>
    </div>

    <!-- 4. OMR Index Number Bubble Grid (8 Digits, 0-9) -->
    <div class="cover-omr-wrapper">
      <span class="cover-fiducial tl"></span>
      <span class="cover-fiducial tr"></span>
      <span class="cover-fiducial bl"></span>
      <span class="cover-fiducial br"></span>

      <div class="cover-omr-header">
        <strong>Student Index / ID Number (Write in top boxes &amp; shade matching bubbles)</strong>
        <span>Shade completely: ●</span>
      </div>

      <table class="cover-omr-grid">
        <thead>
          <tr>
            <th></th><th></th><th></th><th></th>
            <th></th><th></th><th></th><th></th>
          </tr>
        </thead>
        <tbody>
          <tr><td><span class="cover-bubble">0</span></td><td><span class="cover-bubble">0</span></td><td><span class="cover-bubble">0</span></td><td><span class="cover-bubble">0</span></td><td><span class="cover-bubble">0</span></td><td><span class="cover-bubble">0</span></td><td><span class="cover-bubble">0</span></td><td><span class="cover-bubble">0</span></td></tr>
          <tr><td><span class="cover-bubble">1</span></td><td><span class="cover-bubble">1</span></td><td><span class="cover-bubble">1</span></td><td><span class="cover-bubble">1</span></td><td><span class="cover-bubble">1</span></td><td><span class="cover-bubble">1</span></td><td><span class="cover-bubble">1</span></td><td><span class="cover-bubble">1</span></td></tr>
          <tr><td><span class="cover-bubble">2</span></td><td><span class="cover-bubble">2</span></td><td><span class="cover-bubble">2</span></td><td><span class="cover-bubble">2</span></td><td><span class="cover-bubble">2</span></td><td><span class="cover-bubble">2</span></td><td><span class="cover-bubble">2</span></td><td><span class="cover-bubble">2</span></td></tr>
          <tr><td><span class="cover-bubble">3</span></td><td><span class="cover-bubble">3</span></td><td><span class="cover-bubble">3</span></td><td><span class="cover-bubble">3</span></td><td><span class="cover-bubble">3</span></td><td><span class="cover-bubble">3</span></td><td><span class="cover-bubble">3</span></td><td><span class="cover-bubble">3</span></td></tr>
          <tr><td><span class="cover-bubble">4</span></td><td><span class="cover-bubble">4</span></td><td><span class="cover-bubble">4</span></td><td><span class="cover-bubble">4</span></td><td><span class="cover-bubble">4</span></td><td><span class="cover-bubble">4</span></td><td><span class="cover-bubble">4</span></td><td><span class="cover-bubble">4</span></td></tr>
          <tr><td><span class="cover-bubble">5</span></td><td><span class="cover-bubble">5</span></td><td><span class="cover-bubble">5</span></td><td><span class="cover-bubble">5</span></td><td><span class="cover-bubble">5</span></td><td><span class="cover-bubble">5</span></td><td><span class="cover-bubble">5</span></td><td><span class="cover-bubble">5</span></td></tr>
          <tr><td><span class="cover-bubble">6</span></td><td><span class="cover-bubble">6</span></td><td><span class="cover-bubble">6</span></td><td><span class="cover-bubble">6</span></td><td><span class="cover-bubble">6</span></td><td><span class="cover-bubble">6</span></td><td><span class="cover-bubble">6</span></td><td><span class="cover-bubble">6</span></td></tr>
          <tr><td><span class="cover-bubble">7</span></td><td><span class="cover-bubble">7</span></td><td><span class="cover-bubble">7</span></td><td><span class="cover-bubble">7</span></td><td><span class="cover-bubble">7</span></td><td><span class="cover-bubble">7</span></td><td><span class="cover-bubble">7</span></td><td><span class="cover-bubble">7</span></td></tr>
          <tr><td><span class="cover-bubble">8</span></td><td><span class="cover-bubble">8</span></td><td><span class="cover-bubble">8</span></td><td><span class="cover-bubble">8</span></td><td><span class="cover-bubble">8</span></td><td><span class="cover-bubble">8</span></td><td><span class="cover-bubble">8</span></td><td><span class="cover-bubble">8</span></td></tr>
          <tr><td><span class="cover-bubble">9</span></td><td><span class="cover-bubble">9</span></td><td><span class="cover-bubble">9</span></td><td><span class="cover-bubble">9</span></td><td><span class="cover-bubble">9</span></td><td><span class="cover-bubble">9</span></td><td><span class="cover-bubble">9</span></td><td><span class="cover-bubble">9</span></td></tr>
        </tbody>
      </table>
    </div>

    <!-- 5. Section Marks Breakdown -->
    {{sections_table}}

    <!-- 6. Shortened Instructions -->
    <div class="cover-compact-instructions">
      <strong>Instructions:</strong> Write and shade your 8-digit Index Number above. {{general_instructions_inline}}
    </div>
  </div>

  <!-- Sign-Off Footer -->
  <div class="cover-examiner-footer">
    <div><strong>Examiner:</strong> ________________________</div>
    <div><strong>HOD Approval:</strong> ____________________</div>
    <div><strong>Page 1</strong></div>
  </div>
</div>`;

export const EXAM_A4_BASE_CSS = `
  @page { size: A4; margin: 14mm; }
  * { box-sizing: border-box; }
  body {
    font-family: "Times New Roman", Times, Georgia, serif;
    font-size: 11pt;
    line-height: 1.42;
    color: #111827;
    margin: 0;
    padding: 0;
    background: #fff;
  }
  .a4-sheet { max-width: 210mm; margin: 0 auto; }

  /* OMR & Custom Cover Sheet Styles */
  .cover-page-break-wrapper {
    page-break-after: always;
    break-after: page;
  }
  .omr-cover-page {
    min-height: 268mm;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }
  .cover-school-header {
    text-align: center;
    border-bottom: 3px double #111827;
    padding-bottom: 10px;
    margin-bottom: 14px;
  }
  .cover-school-logo {
    height: 54px;
    width: auto;
    object-fit: contain;
    margin: 0 auto 6px auto;
    display: block;
  }
  .cover-crest-placeholder {
    width: 54px;
    height: 54px;
    margin: 0 auto 6px auto;
    border: 2px solid #111827;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    font-weight: bold;
    font-size: 9.5pt;
    background: #f9fafb;
  }
  .cover-school-header h1 {
    font-size: 18pt;
    margin: 2px 0;
    text-transform: uppercase;
  }
  .cover-address {
    margin: 2px 0;
    font-size: 9.5pt;
    color: #374151;
  }
  .cover-motto {
    margin: 2px 0 0 0;
    font-style: italic;
    font-size: 9.5pt;
    color: #1f2937;
  }
  .cover-exam-banner {
    text-align: center;
    margin: 12px 0 14px 0;
  }
  .cover-session {
    font-size: 10.5pt;
    font-weight: bold;
    letter-spacing: 0.8px;
    text-transform: uppercase;
  }
  .cover-exam-banner h2 {
    font-size: 15pt;
    margin: 5px 0;
    text-transform: uppercase;
  }
  .cover-variant-pill {
    display: inline-block;
    border: 1.5px solid #111827;
    padding: 1px 8px;
    font-size: 10pt;
    vertical-align: middle;
    margin-left: 6px;
  }
  .cover-subject-line {
    font-size: 12.5pt;
    font-weight: bold;
  }
  .cover-top-grid {
    display: flex;
    gap: 14px;
    align-items: stretch;
    margin-bottom: 14px;
  }
  .cover-candidate-details {
    flex: 1;
    border: 1.5px solid #111827;
    padding: 10px 12px;
    font-size: 10pt;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 9px;
  }
  .cover-field-line {
    border-bottom: 1px solid #4b5563;
    padding-bottom: 3px;
  }
  .cover-vision-score-box {
    width: 215px;
    border: 2px solid #111827;
    padding: 8px 10px;
    background: #f9fafb;
    font-family: system-ui, -apple-system, sans-serif;
    text-align: center;
    display: flex;
    flex-direction: column;
    justify-content: center;
  }
  .cover-vision-score-title {
    font-size: 8.5pt;
    font-weight: 800;
    letter-spacing: 0.6px;
    text-transform: uppercase;
    background: #111827;
    color: #ffffff;
    padding: 4px;
    margin: -8px -10px auto -10px;
  }
  .cover-score-digits-row {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
    margin: 10px 0 6px 0;
  }
  .cover-digit-box {
    width: 34px;
    height: 44px;
    border: 2px solid #111827;
    background: #ffffff;
    display: inline-block;
  }
  .cover-score-slash {
    font-size: 18pt;
    font-weight: 700;
    margin: 0 2px;
  }
  .cover-score-max {
    font-size: 15pt;
    font-weight: 800;
  }
  .cover-vision-hint {
    font-size: 7.5pt;
    color: #4b5563;
    margin-bottom: auto;
  }
  .cover-omr-wrapper {
    border: 1.5px solid #111827;
    padding: 12px 14px;
    margin-bottom: 14px;
    position: relative;
    font-family: system-ui, -apple-system, sans-serif;
  }
  .cover-fiducial {
    position: absolute;
    width: 10px;
    height: 10px;
    background: #000000;
  }
  .cover-fiducial.tl { top: 5px; left: 5px; }
  .cover-fiducial.tr { top: 5px; right: 5px; }
  .cover-fiducial.bl { bottom: 5px; left: 5px; }
  .cover-fiducial.br { bottom: 5px; right: 5px; }
  .cover-omr-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 8px;
    padding: 0 10px;
  }
  .cover-omr-header strong {
    font-size: 9.5pt;
    text-transform: uppercase;
    letter-spacing: 0.5px;
  }
  .cover-omr-header span {
    font-size: 8pt;
    color: #374151;
  }
  .cover-omr-grid {
    width: 100%;
    border-collapse: collapse;
    table-layout: fixed;
  }
  .cover-omr-grid th {
    border: 1.5px solid #111827;
    height: 28px;
    background: #ffffff;
    font-size: 11pt;
    text-align: center;
  }
  .cover-omr-grid td {
    border-left: 1px solid #d1d5db;
    border-right: 1px solid #d1d5db;
    padding: 2.5px 0;
    text-align: center;
  }
  .cover-omr-grid tr:last-child td {
    border-bottom: 1.5px solid #111827;
    padding-bottom: 5px;
  }
  .cover-bubble {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 19px;
    height: 19px;
    border: 1.4px solid #111827;
    border-radius: 50%;
    font-size: 8pt;
    font-weight: 700;
    color: #111827;
  }
  .cover-breakdown-table,
  .cover-page-break-wrapper table {
    width: 100%;
    border-collapse: collapse;
    font-size: 9.5pt;
    margin-bottom: 12px;
  }
  .cover-breakdown-table th,
  .cover-breakdown-table td {
    border: 1px solid #111827;
    padding: 5px 8px;
  }
  .cover-breakdown-table th {
    background: #f3f4f6;
    text-align: left;
    text-transform: uppercase;
    font-size: 8.5pt;
  }
  .cover-breakdown-table td.num,
  .cover-breakdown-table th.num {
    text-align: right;
  }
  .cover-compact-instructions {
    border-left: 3px solid #111827;
    background: #f9fafb;
    padding: 7px 12px;
    font-size: 9pt;
    color: #1f2937;
  }
  .cover-examiner-footer {
    margin-top: 14px;
    padding-top: 8px;
    border-top: 1px solid #9ca3af;
    display: flex;
    justify-content: space-between;
    font-size: 9pt;
    color: #374151;
  }

  /* Compact / Marking Scheme Header */
  .exam-header { border-bottom: 2px solid #111827; padding-bottom: 10px; margin-bottom: 14px; }
  .marking-scheme-banner {
    background: #111827; color: #fff; text-align: center;
    font-weight: bold; letter-spacing: 1px; padding: 4px 8px; margin-bottom: 8px; font-size: 10pt;
  }
  .variant-badge {
    display: inline-block; border: 1.5px solid #111827; padding: 1px 8px;
    font-size: 10pt; margin-left: 8px; vertical-align: middle;
  }
  .school-name { font-weight: bold; text-transform: uppercase; }
  .exam-title { font-size: 13pt; margin: 4px 0 2px; text-transform: uppercase; }
  .exam-subtitle { font-size: 9.5pt; margin: 0; color: #374151; }
  .header-minimal .header-top-row { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; }
  .minimal-student-fields { font-size: 10pt; line-height: 1.8; }

  /* Sections & Questions */
  .exam-section { margin-top: 14px; }
  .page-break-before { page-break-before: always; break-before: page; }
  .section-header { border-bottom: 1px solid #374151; margin-bottom: 10px; padding-bottom: 4px; }
  .section-header h2 { font-size: 11.5pt; margin: 0; text-transform: uppercase; }
  .section-subtitle { font-weight: bold; font-size: 10pt; }
  .section-instructions { font-style: italic; font-size: 10pt; margin: 2px 0 0; }
  .two-column-grid { column-count: 2; column-gap: 22px; }
  .question-item { break-inside: avoid; page-break-inside: avoid; margin-bottom: 12px; }
  .question-stem-row { display: flex; gap: 6px; align-items: baseline; }
  .q-num { font-weight: bold; min-width: 20px; }
  .q-stem { flex: 1; }
  .q-stem p { margin: 0 0 4px; }
  .q-stem img { max-width: 100%; height: auto; margin: 4px 0; }
  .marks-tag { font-weight: bold; font-size: 9.5pt; color: #374151; margin-left: 6px; }
  .mcq-options { list-style: none; padding-left: 24px; margin: 4px 0 0; }
  .mcq-options li { display: flex; gap: 6px; margin-bottom: 2px; }
  .opt-label { font-weight: bold; }
  .tf-options { padding-left: 24px; display: flex; gap: 24px; margin-top: 4px; font-size: 10pt; }
  .answer-space-lines { padding-left: 24px; margin-top: 6px; }
  .write-line { border-bottom: 1px dotted #6b7280; height: 22px; }
  .answer-space-blank { margin-left: 24px; margin-top: 6px; border: 1px dashed #d1d5db; }
  .answer-space-grid {
    margin-left: 24px; margin-top: 6px; border: 1px solid #9ca3af;
    background-image: linear-gradient(to right, #e5e7eb 1px, transparent 1px),
                      linear-gradient(to bottom, #e5e7eb 1px, transparent 1px);
    background-size: 16px 16px;
  }
  .scheme-item { break-inside: avoid; padding: 6px 0; border-bottom: 1px solid #e5e7eb; }
  .scheme-header { display: flex; gap: 8px; align-items: baseline; }
  .scheme-answer { flex: 1; }
  .marking-points { margin: 4px 0; padding-left: 20px; }
  .model-answer, .scheme-explanation { margin-top: 4px; padding-left: 26px; font-size: 10pt; color: #374151; }
  @media print {
    body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  }
`;

export function wrapExamA4Html(escapedTitle: string, bodyContent: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${escapedTitle}</title>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css" />
  <style>${EXAM_A4_BASE_CSS}</style>
</head>
<body>
  <main class="a4-sheet">
    ${bodyContent}
  </main>
</body>
</html>`;
}