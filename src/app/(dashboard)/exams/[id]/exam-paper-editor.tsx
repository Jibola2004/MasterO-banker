'use client';

import React, { useState, useTransition, useRef } from 'react';
import {
  Lock,
  Shuffle,
  Printer,
  RefreshCw,
  Pin,
  PinOff,
  FileText,
  CheckSquare,
  SlidersHorizontal,
  Eye,
  UploadCloud,
  RotateCcw,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  DEFAULT_OMR_COVER_HTML,
  EXAM_COVER_PLACEHOLDERS,
} from '@/core/config/exam-cover.config';
import {
  updateExamQuestionOverrideAction,
  swapExamQuestionAction,
  finalizeExamAction,
  generateExamVariantsAction,
  renderExamPreviewAction,
  parseCoverTemplateFileAction,
  updateExamCoverHtmlAction,
} from '../actions';
import type { RenderedExamBundle } from '@/services/exam-export.service';

interface ExamPaperEditorProps {
  detail: {
    exam: any;
    sections: any[];
    examQuestions: any[];
    versions: any[];
  };
  initialBundle: RenderedExamBundle;
}

export function ExamPaperEditor({ detail, initialBundle }: ExamPaperEditorProps) {
  const { exam, sections, examQuestions, versions } = detail;
  const isFinalized = exam.status === 'finalized';

  const [isPending, startTransition] = useTransition();
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const [viewMode, setViewMode] = useState<'edit' | 'preview'>(
    isFinalized ? 'preview' : 'edit'
  );
  const [docType, setDocType] = useState<'student' | 'scheme'>('student');
  const [selectedVariant, setSelectedVariant] = useState<string>('');
  const [bundle, setBundle] = useState<RenderedExamBundle>(initialBundle);

  // Custom Cover Page Drawer State
  const [showCoverDrawer, setShowCoverDrawer] = useState(false);
  const [coverHtml, setCoverHtml] = useState<string>(
    exam.header_config?.cover_page_html ||
      exam.schools?.header_config?.cover_page_html ||
      DEFAULT_OMR_COVER_HTML
  );

  // Per-question inline override editing state
  const [editingEqId, setEditingEqId] = useState<string | null>(null);
  const [overrideMarks, setOverrideMarks] = useState<string>('');
  const [overrideSpaceStyle, setOverrideSpaceStyle] = useState<
    'lined' | 'blank' | 'grid' | 'none'
  >('lined');
  const [overrideSpaceLines, setOverrideSpaceLines] = useState<number>(4);

  // Variant generator state
  const [variantInput, setVariantInput] = useState('Type A, Type B');

  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  const refreshPreviewBundle = (variantCode?: string | null) => {
    startTransition(async () => {
      const res = await renderExamPreviewAction(exam.id, variantCode || null);

      if (!res.success) {
        setBanner({ type: 'error', text: res.error });
        return;
      }

      if (!res.data) {
        setBanner({ type: 'error', text: 'Failed to render A4 preview.' });
        return;
      }

      setBundle(res.data);
    });
  };

  const handleVariantChange = (code: string) => {
    setSelectedVariant(code);
    refreshPreviewBundle(code || null);
  };

  const handleOpenPreview = (targetDoc: 'student' | 'scheme') => {
    setDocType(targetDoc);
    setViewMode('preview');
    refreshPreviewBundle(selectedVariant || null);
  };

  const handlePrintIframe = () => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    win.focus();
    win.print();
  };

  const handleUploadCoverFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);
    setBanner(null);

    startTransition(async () => {
      const res = await parseCoverTemplateFileAction(formData);
      if (!res.success) {
        setBanner({ type: 'error', text: res.error });
        return;
      }
      if (res.data) {
        setCoverHtml(res.data.html);
        setBanner({
          type: 'success',
          text: `Loaded "${res.data.fileName}". Click "Apply Cover Page" to update this exam.`,
        });
      }
    });
  };

  const handleSaveCoverHtml = () => {
    setBanner(null);
    startTransition(async () => {
      const res = await updateExamCoverHtmlAction(exam.id, coverHtml);
      if (!res.success) {
        setBanner({ type: 'error', text: res.error });
        return;
      }
      setBanner({ type: 'success', text: res.message || 'Cover page updated.' });
      setShowCoverDrawer(false);
      setDocType('student');
      setViewMode('preview');
      refreshPreviewBundle(selectedVariant || null);
    });
  };

  const handleResetDefaultOmrCover = () => {
    setCoverHtml(DEFAULT_OMR_COVER_HTML);
    setBanner(null);
    startTransition(async () => {
      const res = await updateExamCoverHtmlAction(exam.id, null);
      if (!res.success) {
        setBanner({ type: 'error', text: res.error });
        return;
      }
      setBanner({
        type: 'success',
        text: res.message || 'Reverted to default OMR cover sheet.',
      });
      setDocType('student');
      setViewMode('preview');
      refreshPreviewBundle(selectedVariant || null);
    });
  };

  const handleTogglePin = (eq: any) => {
    setBanner(null);
    startTransition(async () => {
      const res = await updateExamQuestionOverrideAction(exam.id, {
        examQuestionId: eq.id,
        isPinned: !eq.is_pinned,
      });
      if (!res.success) {
        setBanner({ type: 'error', text: res.error });
      }
    });
  };

  const handleSwapQuestion = (eqId: string) => {
    setBanner(null);
    startTransition(async () => {
      const res = await swapExamQuestionAction({
        examId: exam.id,
        examQuestionId: eqId,
      });
      if (!res.success) {
        setBanner({ type: 'error', text: res.error });
      } else {
        setBanner({ type: 'success', text: res.message || 'Question swapped.' });
      }
    });
  };

  const startEditingOverrides = (eq: any) => {
    setEditingEqId(eq.id);
    setOverrideMarks(String(eq.marks_override ?? eq.questions?.default_marks ?? 1));
    const space =
      eq.answer_space_override || eq.questions?.default_answer_space || {
        style: 'lined',
        lines: 4,
      };
    setOverrideSpaceStyle(space.style || 'lined');
    setOverrideSpaceLines(Number(space.lines ?? 4));
  };

  const handleSaveOverrides = (eqId: string) => {
    setBanner(null);
    startTransition(async () => {
      const res = await updateExamQuestionOverrideAction(exam.id, {
        examQuestionId: eqId,
        marksOverride: overrideMarks ? Number(overrideMarks) : null,
        answerSpaceOverride: {
          style: overrideSpaceStyle,
          lines: overrideSpaceLines,
        },
      });
      if (!res.success) {
        setBanner({ type: 'error', text: res.error });
      } else {
        setEditingEqId(null);
        setBanner({ type: 'success', text: 'Question marks & answer space updated.' });
      }
    });
  };

  const handleGenerateVariants = (e: React.FormEvent) => {
    e.preventDefault();
    setBanner(null);
    const codes = variantInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    if (codes.length === 0) {
      setBanner({ type: 'error', text: 'Enter at least one variant label (e.g., Type A).' });
      return;
    }

    startTransition(async () => {
      const res = await generateExamVariantsAction({
        examId: exam.id,
        variantCodes: codes,
        shuffleQuestions: true,
        shuffleMcqOptions: true,
      });
      if (!res.success) {
        setBanner({ type: 'error', text: res.error });
      } else {
        setBanner({
          type: 'success',
          text: res.message || 'Shuffled variants generated.',
        });
      }
    });
  };

  const handleFinalize = () => {
    if (
      !window.confirm(
        'Finalizing locks this exam with an immutable snapshot so future edits to the Question Bank will never alter it. Continue?'
      )
    ) {
      return;
    }

    setBanner(null);
    startTransition(async () => {
      const res = await finalizeExamAction(exam.id);
      if (!res.success) {
        setBanner({ type: 'error', text: res.error });
      } else {
        setBanner({
          type: 'success',
          text: res.message || 'Exam finalized and locked.',
        });
        setViewMode('preview');
        refreshPreviewBundle(selectedVariant || null);
      }
    });
  };

  return (
    <div className="space-y-6">
      {banner && (
        <div
          className={`flex items-center justify-between rounded-lg border px-4 py-3 text-sm ${
            banner.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-red-200 bg-red-50 text-red-800'
          }`}
        >
          <span>{banner.text}</span>
          <button
            type="button"
            onClick={() => setBanner(null)}
            className="text-xs font-semibold underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Top Action Control Bar */}
      <div className="flex flex-col gap-4 rounded-xl border border-gray-200 bg-white p-4 shadow-sm lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setViewMode('edit')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium ${
              viewMode === 'edit'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" />
            {isFinalized ? 'Inspect Structure' : 'Edit & Swap Questions'}
          </button>

          <button
            type="button"
            onClick={() => handleOpenPreview('student')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium ${
              viewMode === 'preview' && docType === 'student'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            <Eye className="h-4 w-4" />
            Student Paper (A4)
          </button>

          <button
            type="button"
            onClick={() => handleOpenPreview('scheme')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium ${
              viewMode === 'preview' && docType === 'scheme'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            <CheckSquare className="h-4 w-4" />
            Marking Scheme
          </button>

          {!isFinalized && (
            <button
              type="button"
              onClick={() => setShowCoverDrawer((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-sm font-medium ${
                showCoverDrawer
                  ? 'border-indigo-300 bg-indigo-50 text-indigo-800'
                  : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
              }`}
            >
              <UploadCloud className="h-4 w-4 text-indigo-600" />
              Cover Page (.html / .docx)
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedVariant}
            onChange={(e) => handleVariantChange(e.target.value)}
            className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm"
            title="Select paper version"
          >
            <option value="">Master Paper (Unshuffled)</option>
            {versions.map((v: any) => (
              <option key={v.id} value={v.version_code}>
                Variant: {v.version_code}
              </option>
            ))}
          </select>

          {viewMode === 'preview' && (
            <Button
              type="button"
              onClick={handlePrintIframe}
              className="gap-1.5 bg-slate-900 text-white hover:bg-slate-800"
            >
              <Printer className="h-4 w-4" />
              Print / Save PDF
            </Button>
          )}

          {!isFinalized && (
            <Button
              type="button"
              disabled={isPending}
              onClick={handleFinalize}
              className="gap-1.5 bg-emerald-600 text-white hover:bg-emerald-700"
            >
              <Lock className="h-4 w-4" />
              Finalize &amp; Lock
            </Button>
          )}
        </div>
      </div>

      {/* Custom Cover Sheet Uploader & HTML Editor Drawer */}
      {showCoverDrawer && !isFinalized && (
        <div className="space-y-4 rounded-xl border border-indigo-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3">
            <div>
              <h3 className="text-base font-bold text-gray-900">
                Page 1 Cover Sheet Template (Default OMR Cover or Custom .html / .docx)
              </h3>
              <p className="text-xs text-gray-500">
                Upload a <code>.html</code> or <code>.docx</code> file to replace Page 1 for this exam, or edit the HTML directly below.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50">
                <UploadCloud className="h-3.5 w-3.5 text-indigo-600" />
                Upload .html / .docx
                <input
                  type="file"
                  accept=".html,.htm,.docx"
                  className="hidden"
                  onChange={handleUploadCoverFile}
                  disabled={isPending}
                />
              </label>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleResetDefaultOmrCover}
                disabled={isPending}
                className="gap-1.5 text-xs"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Use Default OMR Cover
              </Button>
            </div>
          </div>

          <textarea
            rows={10}
            value={coverHtml}
            onChange={(e) => setCoverHtml(e.target.value)}
            className="w-full rounded-md border border-gray-300 bg-slate-950 p-3 font-mono text-xs text-emerald-300"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5 text-[11px] text-gray-500">
              <span className="font-semibold text-gray-700">Merge tags:</span>
              {EXAM_COVER_PLACEHOLDERS.slice(0, 8).map((tag) => (
                <code key={tag} className="rounded bg-gray-100 px-1.5 py-0.5">
                  {tag}
                </code>
              ))}
            </div>

            <div className="flex gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setShowCoverDrawer(false)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={isPending}
                onClick={handleSaveCoverHtml}
                className="bg-indigo-600 text-white hover:bg-indigo-700"
              >
                {isPending ? 'Applying...' : 'Apply Cover Page'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Shuffled Variants Generator Strip */}
      <form
        onSubmit={handleGenerateVariants}
        className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-slate-50 p-4 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex items-center gap-2 text-sm text-slate-700">
          <Shuffle className="h-4 w-4 text-blue-600 shrink-0" />
          <span>
            <strong>Anti-Malpractice Variants:</strong> Generate shuffled question &amp; MCQ option orders with matching answer keys.
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Input
            value={variantInput}
            onChange={(e) => setVariantInput(e.target.value)}
            placeholder="Type A, Type B, Type C"
            className="w-52 bg-white text-sm"
          />
          <Button type="submit" variant="outline" size="sm" disabled={isPending}>
            Generate Variants
          </Button>
        </div>
      </form>

      {/* MODE 1: INTERACTIVE QUESTION EDITOR */}
      {viewMode === 'edit' && (
        <div className="space-y-6">
          {sections.map((sec: any) => {
            const secQuestions = examQuestions.filter(
              (eq: any) => eq.exam_section_id === sec.id
            );

            return (
              <div
                key={sec.id}
                className="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden"
              >
                <div className="border-b border-gray-200 bg-gray-50 px-6 py-4 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-bold text-gray-900">
                      {sec.section_label}
                      {sec.title ? `: ${sec.title}` : ''}
                    </h2>
                    <p className="text-xs text-gray-500">
                      {secQuestions.length} question(s) • {sec.layout_columns}-column print layout
                      {sec.starts_on_new_page ? ' • Starts on new A4 page' : ''}
                    </p>
                  </div>
                  <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-800">
                    {sec.section_marks ?? 0} marks
                  </span>
                </div>

                <div className="divide-y divide-gray-200">
                  {secQuestions.map((eq: any, idx: number) => {
                    const baseQ = eq.questions;
                    const effectiveMarks =
                      eq.marks_override ?? baseQ?.default_marks ?? 1;
                    const isEditingThis = editingEqId === eq.id;

                    return (
                      <div key={eq.id} className="p-5 space-y-3">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                          <div className="flex gap-3">
                            <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-800">
                              {idx + 1}
                            </span>
                            <div className="space-y-1.5">
                              <div className="flex flex-wrap items-center gap-2 text-xs">
                                <span className="rounded bg-gray-100 px-2 py-0.5 font-semibold uppercase text-gray-700">
                                  {baseQ?.type}
                                </span>
                                <span className="rounded bg-indigo-50 px-2 py-0.5 font-medium text-indigo-700 capitalize">
                                  {baseQ?.difficulty}
                                </span>
                                <span className="font-semibold text-gray-800">
                                  {effectiveMarks} mark(s)
                                </span>
                                {baseQ?.topics?.name && (
                                  <span className="text-gray-500">
                                    • {baseQ.topics.name}
                                  </span>
                                )}
                              </div>

                              <div
                                className="prose prose-sm max-w-none text-gray-900"
                                dangerouslySetInnerHTML={{
                                  __html: baseQ?.qti_metadata?.content || '',
                                }}
                              />
                            </div>
                          </div>

                          {!isFinalized && (
                            <div className="flex shrink-0 items-center gap-1.5">
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={isPending}
                                onClick={() => handleTogglePin(eq)}
                                title={eq.is_pinned ? 'Unpin question' : 'Pin question'}
                              >
                                {eq.is_pinned ? (
                                  <Pin className="h-3.5 w-3.5 text-amber-600" />
                                ) : (
                                  <PinOff className="h-3.5 w-3.5 text-gray-500" />
                                )}
                              </Button>

                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={isPending || eq.is_pinned}
                                onClick={() => handleSwapQuestion(eq.id)}
                                className="gap-1"
                              >
                                <RefreshCw className="h-3.5 w-3.5" />
                                Swap
                              </Button>

                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() =>
                                  isEditingThis
                                    ? setEditingEqId(null)
                                    : startEditingOverrides(eq)
                                }
                              >
                                Marks / Lines
                              </Button>
                            </div>
                          )}
                        </div>

                        {isEditingThis && !isFinalized && (
                          <div className="ml-10 flex flex-wrap items-end gap-3 rounded-lg border border-blue-200 bg-blue-50/60 p-3">
                            <div>
                              <label className="block text-xs font-medium text-gray-700 mb-1">
                                Marks
                              </label>
                              <Input
                                type="number"
                                step="0.5"
                                min={0.5}
                                value={overrideMarks}
                                onChange={(e) => setOverrideMarks(e.target.value)}
                                className="w-24 bg-white h-8 text-xs"
                              />
                            </div>

                            <div>
                              <label className="block text-xs font-medium text-gray-700 mb-1">
                                Answer Space Style
                              </label>
                              <select
                                value={overrideSpaceStyle}
                                onChange={(e) =>
                                  setOverrideSpaceStyle(e.target.value as any)
                                }
                                className="h-8 rounded-md border border-gray-300 bg-white px-2 text-xs"
                              >
                                <option value="lined">Lined Writing Space</option>
                                <option value="blank">Blank Box</option>
                                <option value="grid">Math / Graph Grid</option>
                                <option value="none">None</option>
                              </select>
                            </div>

                            <div>
                              <label className="block text-xs font-medium text-gray-700 mb-1">
                                Lines / Height
                              </label>
                              <Input
                                type="number"
                                min={0}
                                max={40}
                                value={overrideSpaceLines}
                                onChange={(e) =>
                                  setOverrideSpaceLines(Number(e.target.value))
                                }
                                className="w-20 bg-white h-8 text-xs"
                              />
                            </div>

                            <Button
                              type="button"
                              size="sm"
                              disabled={isPending}
                              onClick={() => handleSaveOverrides(eq.id)}
                              className="h-8 bg-blue-600 text-white hover:bg-blue-700 text-xs"
                            >
                              Save
                            </Button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* MODE 2: PRINT-ACCURATE A4 PREVIEW IFRAME */}
      {viewMode === 'preview' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs text-gray-500 px-1">
            <span className="inline-flex items-center gap-1.5 font-medium text-gray-700">
              <FileText className="h-4 w-4 text-blue-600" />
              Viewing:{' '}
              {docType === 'student'
                ? 'Student Examination Paper (with Page 1 Cover Sheet)'
                : 'Companion Marking Scheme & Answer Key'}
              {bundle.variantCode ? ` — ${bundle.variantCode}` : ''}
            </span>
            <span>
              Tip: Click &ldquo;Print / Save PDF&rdquo; and choose &ldquo;Save as PDF&rdquo; with A4 paper size.
            </span>
          </div>

          <div className="rounded-xl border border-gray-300 bg-gray-200 p-4 sm:p-8 shadow-inner">
            <iframe
              ref={iframeRef}
              title={bundle.documentTitle}
              srcDoc={
                docType === 'student'
                  ? bundle.studentPaperHtml
                  : bundle.markingSchemeHtml
              }
              className="mx-auto h-[1050px] w-full max-w-[820px] rounded bg-white shadow-lg"
            />
          </div>
        </div>
      )}
    </div>
  );
}