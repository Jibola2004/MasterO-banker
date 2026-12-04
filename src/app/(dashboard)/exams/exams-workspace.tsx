'use client';

import React, { useState, useTransition } from 'react';
import Link from 'next/link';
import {
  FileText,
  Layers,
  Settings,
  Plus,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  Sparkles,
  ExternalLink,
  Printer,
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
  createBlueprintAction,
  deleteBlueprintAction,
  checkExamCoverageAction,
  generateExamAction,
  updateSchoolHeaderAction,
  parseCoverTemplateFileAction,
} from './actions';
import type { BlueprintSectionRuleInput } from '@/core/schemas/exam.schema';
import type { DeficitReport } from '@/services/exam-generator.service';

interface ExamsWorkspaceProps {
  school: any;
  subjects: any[];
  blueprints: any[];
  exams: any[];
  role: string;
}

export function ExamsWorkspace({
  school,
  subjects,
  blueprints,
  exams,
  role,
}: ExamsWorkspaceProps) {
  const [activeTab, setActiveTab] = useState<'exams' | 'blueprints' | 'settings'>('exams');
  const [isPending, startTransition] = useTransition();
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const isPrivilegedAdmin =
    role === 'Superuser' || role === 'Admin' || role === 'exam_officer';

  // ==========================================================================
  // GENERATE EXAM / BLUEPRINT BUILDER STATE
  // ==========================================================================
  const [showBuilder, setShowBuilder] = useState(false);
  const [builderMode, setBuilderMode] = useState<'exam' | 'blueprint'>('exam');
  const [selectedBlueprintId, setSelectedBlueprintId] = useState<string>('');
  const [subjectId, setSubjectId] = useState<string>(subjects[0]?.id || '');
  const [title, setTitle] = useState('');
  const [examMode, setExamMode] = useState<'standard' | 'waec_strict'>('standard');
  const [headerTemplate, setHeaderTemplate] = useState<
    'standard_school' | 'minimal_quiz' | 'waec_style' | 'custom'
  >(school?.default_header_template || 'standard_school');
  const [academicSession, setAcademicSession] = useState('2026/2027');
  const [term, setTerm] = useState('1st Term');
  const [classLevel, setClassLevel] = useState('SS2');
  const [durationMinutes, setDurationMinutes] = useState<number>(90);
  const [noRepeatDays, setNoRepeatDays] = useState<number>(180);

  const [sectionRules, setSectionRules] = useState<BlueprintSectionRuleInput[]>([
    {
      sectionOrder: 1,
      sectionLabel: 'SECTION A',
      title: 'Objective Test',
      subtitle: 'Answer all questions in this section.',
      questionType: 'mcq',
      layoutColumns: 2,
      startsOnNewPage: false,
      slots: [
        {
          questionType: 'mcq',
          tags: [],
          count: 10,
        },
      ],
    },
  ]);

  const [deficitReport, setDeficitReport] = useState<DeficitReport | null>(null);

  // ==========================================================================
  // SCHOOL HEADER & COVER PAGE SETTINGS STATE
  // ==========================================================================
  const [schoolName, setSchoolName] = useState(school?.name || '');
  const [schoolCode, setSchoolCode] = useState(school?.code || '');
  const [schoolAddress, setSchoolAddress] = useState(school?.address || '');
  const [schoolMotto, setSchoolMotto] = useState(school?.motto || '');
  const [schoolLogoUrl, setSchoolLogoUrl] = useState(school?.logo_url || '');
  const [defaultTemplate, setDefaultTemplate] = useState<
    'standard_school' | 'minimal_quiz' | 'waec_style' | 'custom'
  >(school?.default_header_template || 'standard_school');
  const [schoolCoverHtml, setSchoolCoverHtml] = useState<string>(
    school?.header_config?.cover_page_html || DEFAULT_OMR_COVER_HTML
  );

  // ==========================================================================
  // HANDLERS
  // ==========================================================================

  const handleLoadBlueprint = (bpId: string) => {
    setSelectedBlueprintId(bpId);
    setDeficitReport(null);
    const bp = blueprints.find((b) => b.id === bpId);
    if (!bp) return;

    setSubjectId(bp.subject_id);
    setTitle(`${bp.name}`);
    setExamMode(bp.exam_mode || 'standard');
    setHeaderTemplate(bp.header_template || 'standard_school');
    setNoRepeatDays(bp.no_repeat_days ?? 180);
    if (Array.isArray(bp.section_rules) && bp.section_rules.length > 0) {
      setSectionRules(bp.section_rules);
    }
  };

  const addSection = () => {
    const nextOrder = sectionRules.length + 1;
    const letter = String.fromCharCode(64 + nextOrder);
    setSectionRules([
      ...sectionRules,
      {
        sectionOrder: nextOrder,
        sectionLabel: `SECTION ${letter}`,
        title: 'Theory',
        subtitle: '',
        questionType: 'theory',
        layoutColumns: 1,
        startsOnNewPage: true,
        slots: [{ questionType: 'theory', tags: [], count: 2 }],
      },
    ]);
    setDeficitReport(null);
  };

  const removeSection = (idx: number) => {
    if (sectionRules.length <= 1) return;
    const updated = sectionRules
      .filter((_, i) => i !== idx)
      .map((s, i) => ({ ...s, sectionOrder: i + 1 }));
    setSectionRules(updated);
    setDeficitReport(null);
  };

  const updateSectionField = (
    idx: number,
    patch: Partial<BlueprintSectionRuleInput>
  ) => {
    setSectionRules((prev) =>
      prev.map((sec, i) => (i === idx ? { ...sec, ...patch } : sec))
    );
    setDeficitReport(null);
  };

  const updateFirstSlot = (
    secIdx: number,
    patch: Partial<BlueprintSectionRuleInput['slots'][0]>
  ) => {
    setSectionRules((prev) =>
      prev.map((sec, i) => {
        if (i !== secIdx) return sec;
        const firstSlot = sec.slots[0] || { count: 1, tags: [] };
        return {
          ...sec,
          slots: [{ ...firstSlot, ...patch }, ...sec.slots.slice(1)],
        };
      })
    );
    setDeficitReport(null);
  };

  const handleCheckCoverage = () => {
    setBanner(null);
    startTransition(async () => {
      const res = await checkExamCoverageAction({
        subjectId,
        noRepeatDays,
        sectionRules,
      });
      if (!res.success) {
        setBanner({ type: 'error', text: res.error });
        return;
      }
      setDeficitReport(res.data || null);
    });
  };

  const handleSubmitBuilder = (e: React.FormEvent) => {
    e.preventDefault();
    setBanner(null);

    startTransition(async () => {
      if (builderMode === 'blueprint') {
        const res = await createBlueprintAction({
          subjectId,
          name: title,
          examMode,
          headerTemplate,
          headerConfig: school?.header_config || {},
          noRepeatDays,
          sectionRules,
        });
        if (!res.success) {
          setBanner({ type: 'error', text: res.error });
          return;
        }
        setBanner({ type: 'success', text: res.message || 'Blueprint saved.' });
        setShowBuilder(false);
        setTitle('');
      } else {
        const res = await generateExamAction({
          subjectId,
          blueprintId: selectedBlueprintId || null,
          title,
          examMode,
          academicSession: academicSession || null,
          term: term || null,
          classLevel: classLevel || null,
          durationMinutes: durationMinutes || null,
          headerTemplate,
          headerConfig: school?.header_config || {},
          generalInstructions: [],
          noRepeatDays,
          sectionRules,
        });
        if (!res.success) {
          setBanner({ type: 'error', text: res.error });
          return;
        }
        setBanner({ type: 'success', text: res.message || 'Exam draft generated.' });
        setShowBuilder(false);
        setTitle('');
      }
    });
  };

  const handleDeleteBlueprint = (id: string) => {
    startTransition(async () => {
      const res = await deleteBlueprintAction(id);
      if (!res.success) {
        setBanner({ type: 'error', text: res.error });
      } else {
        setBanner({ type: 'success', text: 'Blueprint deleted.' });
      }
    });
  };

  const handleUploadSchoolCoverFile = (e: React.ChangeEvent<HTMLInputElement>) => {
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
        setSchoolCoverHtml(res.data.html);
        setBanner({
          type: 'success',
          text: `Loaded "${res.data.fileName}". Click "Save School Header Settings" to apply.`,
        });
      }
    });
  };

  const handleSaveSchoolSettings = (e: React.FormEvent) => {
    e.preventDefault();
    setBanner(null);
    const isCustomCover =
      schoolCoverHtml.trim() !== '' &&
      schoolCoverHtml.trim() !== DEFAULT_OMR_COVER_HTML.trim();

    startTransition(async () => {
      const res = await updateSchoolHeaderAction({
        name: schoolName,
        code: schoolCode || null,
        address: schoolAddress || null,
        motto: schoolMotto || null,
        logoUrl: schoolLogoUrl || null,
        defaultHeaderTemplate: defaultTemplate,
        headerConfig: {
          ...(school?.header_config || {}),
          cover_page_html: isCustomCover ? schoolCoverHtml : null,
        },
      });
      if (!res.success) {
        setBanner({ type: 'error', text: res.error });
      } else {
        setBanner({
          type: 'success',
          text: res.message || 'School header & cover sheet settings updated.',
        });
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

      {/* Top Toolbar & Navigation Tabs */}
      <div className="flex flex-col gap-4 border-b border-gray-200 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('exams')}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === 'exams'
                ? 'bg-blue-600 text-white'
                : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-200'
            }`}
          >
            <FileText className="h-4 w-4" />
            Generated Exams ({exams.length})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('blueprints')}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === 'blueprints'
                ? 'bg-blue-600 text-white'
                : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-200'
            }`}
          >
            <Layers className="h-4 w-4" />
            Blueprints ({blueprints.length})
          </button>

          {isPrivilegedAdmin && (
            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                activeTab === 'settings'
                  ? 'bg-blue-600 text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-200'
              }`}
            >
              <Settings className="h-4 w-4" />
              School Header &amp; Cover Sheet
            </button>
          )}
        </div>

        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => {
              setBuilderMode('blueprint');
              setDeficitReport(null);
              setShowBuilder(true);
            }}
            className="gap-1.5"
          >
            <Plus className="h-4 w-4" />
            New Blueprint
          </Button>
          <Button
            onClick={() => {
              setBuilderMode('exam');
              setDeficitReport(null);
              setShowBuilder(true);
            }}
            className="gap-1.5 bg-blue-600 text-white hover:bg-blue-700"
          >
            <Sparkles className="h-4 w-4" />
            Generate Exam / Quiz
          </Button>
        </div>
      </div>

      {/* ==================================================================== */}
      {/* EXAM / BLUEPRINT BUILDER DRAWER                                      */}
      {/* ==================================================================== */}
      {showBuilder && (
        <form
          onSubmit={handleSubmitBuilder}
          className="space-y-6 rounded-xl border border-blue-200 bg-white p-6 shadow-sm"
        >
          <div className="flex items-center justify-between border-b pb-4">
            <div>
              <h2 className="text-lg font-bold text-gray-900">
                {builderMode === 'exam'
                  ? 'Generate New Exam or Quiz Paper'
                  : 'Create Reusable Exam Blueprint'}
              </h2>
              <p className="text-xs text-gray-500">
                Selects only approved, unflagged questions while enforcing your school&apos;s no-repeat window.
              </p>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setShowBuilder(false)}
            >
              Cancel
            </Button>
          </div>

          {builderMode === 'exam' && blueprints.length > 0 && (
            <div className="rounded-lg bg-slate-50 p-4 border border-slate-200">
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1.5">
                Load From Saved Blueprint (Optional)
              </label>
              <select
                value={selectedBlueprintId}
                onChange={(e) => handleLoadBlueprint(e.target.value)}
                className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm"
              >
                <option value="">-- Custom Ad-Hoc Structure --</option>
                {blueprints.map((bp: any) => (
                  <option key={bp.id} value={bp.id}>
                    {bp.name} ({bp.subjects?.name})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Subject *
              </label>
              <select
                required
                value={subjectId}
                onChange={(e) => {
                  setSubjectId(e.target.value);
                  setDeficitReport(null);
                }}
                className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm"
              >
                {subjects.map((sub: any) => (
                  <option key={sub.id} value={sub.id}>
                    {sub.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-gray-700 mb-1">
                {builderMode === 'exam' ? 'Exam / Quiz Title *' : 'Blueprint Name *'}
              </label>
              <Input
                required
                placeholder={
                  builderMode === 'exam'
                    ? 'e.g., SS2 Mathematics 1st Term Examination'
                    : 'e.g., WAEC Objective + Theory Standard Template'
                }
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Selection Mode
              </label>
              <select
                value={examMode}
                onChange={(e) => setExamMode(e.target.value as 'standard' | 'waec_strict')}
                className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm"
              >
                <option value="standard">Standard (Random Selection)</option>
                <option value="waec_strict">WAEC Strict (Topic-Balanced Spread)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                First Page Layout
              </label>
              <select
                value={headerTemplate}
                onChange={(e) => setHeaderTemplate(e.target.value as any)}
                className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm"
              >
                <option value="standard_school">OMR Cover Sheet (Default Page 1)</option>
                <option value="minimal_quiz">Minimal Quiz (No Cover Page)</option>
                <option value="waec_style">WAEC / WASSCE OMR Cover Sheet</option>
                <option value="custom">Custom Uploaded Cover Sheet</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                No-Repeat Window (Days)
              </label>
              <Input
                type="number"
                min={0}
                max={3650}
                value={noRepeatDays}
                onChange={(e) => {
                  setNoRepeatDays(Number(e.target.value));
                  setDeficitReport(null);
                }}
              />
            </div>

            {builderMode === 'exam' && (
              <>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Academic Session
                  </label>
                  <Input
                    placeholder="2026/2027"
                    value={academicSession}
                    onChange={(e) => setAcademicSession(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Term &amp; Class Level
                  </label>
                  <div className="flex gap-2">
                    <Input
                      placeholder="1st Term"
                      value={term}
                      onChange={(e) => setTerm(e.target.value)}
                    />
                    <Input
                      placeholder="SS2"
                      value={classLevel}
                      onChange={(e) => setClassLevel(e.target.value)}
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Duration (Minutes)
                  </label>
                  <Input
                    type="number"
                    min={1}
                    max={600}
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(Number(e.target.value))}
                  />
                </div>
              </>
            )}
          </div>

          {/* Section Rules Builder */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-gray-900">
                Exam Sections &amp; Question Rules ({sectionRules.length})
              </h3>
              <Button type="button" variant="outline" size="sm" onClick={addSection}>
                + Add Section
              </Button>
            </div>

            {sectionRules.map((sec, idx) => {
              const firstSlot = sec.slots[0] || { count: 5, tags: [] };
              return (
                <div
                  key={idx}
                  className="space-y-3 rounded-lg border border-gray-200 bg-gray-50 p-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase text-blue-700">
                      Section #{sec.sectionOrder}
                    </span>
                    {sectionRules.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeSection(idx)}
                        className="text-xs text-red-600 hover:underline"
                      >
                        Remove Section
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                    <div>
                      <label className="block text-xs text-gray-600 mb-1">Label</label>
                      <Input
                        required
                        value={sec.sectionLabel}
                        onChange={(e) =>
                          updateSectionField(idx, { sectionLabel: e.target.value })
                        }
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-gray-600 mb-1">Title</label>
                      <Input
                        placeholder="Objective Test"
                        value={sec.title || ''}
                        onChange={(e) =>
                          updateSectionField(idx, { title: e.target.value })
                        }
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-gray-600 mb-1">Question Type</label>
                      <select
                        value={firstSlot.questionType || 'mcq'}
                        onChange={(e) => {
                          const qType = e.target.value as any;
                          updateSectionField(idx, { questionType: qType });
                          updateFirstSlot(idx, { questionType: qType });
                        }}
                        className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm"
                      >
                        <option value="mcq">Multiple Choice (MCQ)</option>
                        <option value="theory">Theory / Essay</option>
                        <option value="short_answer">Short Answer</option>
                        <option value="true_false">True / False</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs text-gray-600 mb-1">
                        Question Count
                      </label>
                      <Input
                        type="number"
                        min={1}
                        max={200}
                        required
                        value={firstSlot.count}
                        onChange={(e) =>
                          updateFirstSlot(idx, { count: Number(e.target.value) })
                        }
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-gray-600 mb-1">Difficulty</label>
                      <select
                        value={firstSlot.difficulty || ''}
                        onChange={(e) =>
                          updateFirstSlot(idx, {
                            difficulty: (e.target.value || undefined) as any,
                          })
                        }
                        className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm"
                      >
                        <option value="">Any Difficulty</option>
                        <option value="easy">Easy</option>
                        <option value="medium">Medium</option>
                        <option value="hard">Hard</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs text-gray-600 mb-1">
                        Marks / Question (Optional)
                      </label>
                      <Input
                        type="number"
                        step="0.5"
                        min={0.5}
                        placeholder="Default"
                        value={firstSlot.marksPerQuestion ?? ''}
                        onChange={(e) =>
                          updateFirstSlot(idx, {
                            marksPerQuestion: e.target.value
                              ? Number(e.target.value)
                              : undefined,
                          })
                        }
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-gray-600 mb-1">Print Columns</label>
                      <select
                        value={sec.layoutColumns}
                        onChange={(e) =>
                          updateSectionField(idx, {
                            layoutColumns: Number(e.target.value) as 1 | 2,
                          })
                        }
                        className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm"
                      >
                        <option value={1}>1 Column (Full Width)</option>
                        <option value={2}>2 Columns (WAEC Objective)</option>
                      </select>
                    </div>

                    <div className="flex items-end pb-2">
                      <label className="inline-flex items-center gap-2 text-xs text-gray-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={sec.startsOnNewPage}
                          onChange={(e) =>
                            updateSectionField(idx, {
                              startsOnNewPage: e.target.checked,
                            })
                          }
                        />
                        Start on new A4 page
                      </label>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {deficitReport && (
            <div
              className={`rounded-lg border p-4 text-sm ${
                deficitReport.isFulfillable
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                  : 'border-amber-300 bg-amber-50 text-amber-950'
              }`}
            >
              {deficitReport.isFulfillable ? (
                <div className="flex items-center gap-2 font-medium">
                  <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                  <span>
                    Ready to generate! All {deficitReport.totalRequested} requested questions are available in your approved bank.
                  </span>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 font-bold text-amber-900">
                    <AlertTriangle className="h-5 w-5 text-amber-600" />
                    <span>
                      Question Pool Deficit ({deficitReport.totalAvailable} of{' '}
                      {deficitReport.totalRequested} available)
                    </span>
                  </div>
                  <ul className="list-disc pl-6 text-xs space-y-1">
                    {deficitReport.deficits.map((d, i) => (
                      <li key={i}>
                        <strong>{d.sectionLabel}:</strong> requested {d.requested}, found{' '}
                        {d.available} (short by {d.shortfall}). Reduce question count, widen the no-repeat window, or approve more questions in the repository.
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-3 border-t pt-4">
            <Button
              type="button"
              variant="outline"
              disabled={isPending || !subjectId}
              onClick={handleCheckCoverage}
            >
              Check Question Availability
            </Button>
            <Button
              type="submit"
              disabled={isPending || !subjectId}
              className="bg-blue-600 text-white hover:bg-blue-700"
            >
              {isPending
                ? 'Processing...'
                : builderMode === 'exam'
                ? 'Generate Draft Exam'
                : 'Save Blueprint'}
            </Button>
          </div>
        </form>
      )}

      {/* ==================================================================== */}
      {/* TAB 1: GENERATED EXAMS LIST                                          */}
      {/* ==================================================================== */}
      {activeTab === 'exams' && (
        <div className="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden">
          {exams.length === 0 ? (
            <div className="p-12 text-center space-y-3">
              <FileText className="h-10 w-10 text-gray-400 mx-auto" />
              <h3 className="text-base font-semibold text-gray-900">
                No Exams or Quizzes Generated Yet
              </h3>
              <p className="text-sm text-gray-500 max-w-md mx-auto">
                Click &ldquo;Generate Exam / Quiz&rdquo; above to assemble a print-ready A4 paper and marking scheme from your approved question bank.
              </p>
            </div>
          ) : (
            <table className="min-w-full divide-y divide-gray-200 text-sm">
              <thead className="bg-gray-50 text-xs font-semibold uppercase text-gray-500">
                <tr>
                  <th className="px-6 py-3 text-left">Exam Title</th>
                  <th className="px-6 py-3 text-left">Subject</th>
                  <th className="px-6 py-3 text-left">Session / Class</th>
                  <th className="px-6 py-3 text-left">Marks</th>
                  <th className="px-6 py-3 text-left">Status</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {exams.map((exam: any) => (
                  <tr key={exam.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div className="font-semibold text-gray-900">{exam.title}</div>
                      <div className="text-xs text-gray-500 capitalize">
                        {exam.header_template?.replace('_', ' ')} • {exam.exam_mode}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-gray-700">
                      {exam.subjects?.name || '—'}
                    </td>
                    <td className="px-6 py-4 text-gray-600">
                      {[exam.academic_session, exam.term, exam.class_level]
                        .filter(Boolean)
                        .join(' • ') || 'Ad-hoc Quiz'}
                    </td>
                    <td className="px-6 py-4 font-medium text-gray-900">
                      {exam.total_marks} marks
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                          exam.status === 'finalized'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {exam.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Link href={`/exams/${exam.id}`}>
                        <Button variant="outline" size="sm" className="gap-1.5">
                          <Printer className="h-3.5 w-3.5" />
                          Open &amp; Print
                          <ExternalLink className="h-3 w-3" />
                        </Button>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 2: REUSABLE EXAM BLUEPRINTS                                      */}
      {/* ==================================================================== */}
      {activeTab === 'blueprints' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {blueprints.length === 0 ? (
            <div className="col-span-full rounded-xl border border-dashed border-gray-300 bg-white p-12 text-center text-sm text-gray-500">
              No saved blueprints yet. Create a blueprint to standardize term exams across your department.
            </div>
          ) : (
            blueprints.map((bp: any) => (
              <div
                key={bp.id}
                className="flex flex-col justify-between rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="inline-flex rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                      {bp.subjects?.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDeleteBlueprint(bp.id)}
                      className="text-gray-400 hover:text-red-600"
                      title="Delete blueprint"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <h3 className="mt-3 text-base font-bold text-gray-900">{bp.name}</h3>
                  <p className="mt-1 text-xs text-gray-500">
                    {Array.isArray(bp.section_rules) ? bp.section_rules.length : 0} section(s) •{' '}
                    {bp.no_repeat_days}-day no-repeat window
                  </p>
                </div>

                <div className="mt-5 pt-3 border-t border-gray-100">
                  <Button
                    size="sm"
                    variant="outline"
                    className="w-full gap-1.5"
                    onClick={() => {
                      setBuilderMode('exam');
                      handleLoadBlueprint(bp.id);
                      setShowBuilder(true);
                    }}
                  >
                    <Sparkles className="h-3.5 w-3.5 text-blue-600" />
                    Generate From Blueprint
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 3: SCHOOL HEADER & DEFAULT COVER SHEET SETTINGS                  */}
      {/* ==================================================================== */}
      {activeTab === 'settings' && isPrivilegedAdmin && (
        <form
          onSubmit={handleSaveSchoolSettings}
          className="max-w-4xl space-y-6 rounded-xl border border-gray-200 bg-white p-6 shadow-sm"
        >
          <div>
            <h2 className="text-lg font-bold text-gray-900">
              Institutional Exam Branding &amp; Page 1 Cover Sheet
            </h2>
            <p className="text-xs text-gray-500">
              Configure your school details and customize the Page 1 cover sheet (defaults to the OMR Index Bubble &amp; Vision Score Sheet, or upload a custom <code>.html</code> / <code>.docx</code> template).
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                School / Institution Name *
              </label>
              <Input
                required
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                School Code
              </label>
              <Input
                placeholder="e.g., MIC-001"
                value={schoolCode}
                onChange={(e) => setSchoolCode(e.target.value)}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-gray-700 mb-1">
                School Address
              </label>
              <Input
                placeholder="12 Academic Way, Lagos"
                value={schoolAddress}
                onChange={(e) => setSchoolAddress(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                School Motto
              </label>
              <Input
                placeholder="Excellence in Knowledge"
                value={schoolMotto}
                onChange={(e) => setSchoolMotto(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Default First Page Mode
              </label>
              <select
                value={defaultTemplate}
                onChange={(e) => setDefaultTemplate(e.target.value as any)}
                className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm"
              >
                <option value="standard_school">OMR Cover Sheet (Default Page 1)</option>
                <option value="minimal_quiz">Minimal Quiz (No Cover Page)</option>
                <option value="waec_style">WAEC / WASSCE OMR Cover Sheet</option>
                <option value="custom">Custom Uploaded Cover Sheet</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Logo Image URL (Supabase Storage or HTTPS URL)
              </label>
              <Input
                type="url"
                placeholder="https://..."
                value={schoolLogoUrl}
                onChange={(e) => setSchoolLogoUrl(e.target.value)}
              />
            </div>
          </div>

          {/* School-Wide Default Cover Page HTML / DOCX Uploader */}
          <div className="space-y-3 border-t pt-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-gray-900">
                  Page 1 Cover Sheet Template HTML
                </h3>
                <p className="text-xs text-gray-500">
                  Upload a <code>.html</code> or <code>.docx</code> file or edit the HTML below. Leave as default to use the built-in OMR Index Bubble &amp; Vision Score Sheet.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50">
                  <UploadCloud className="h-3.5 w-3.5 text-indigo-600" />
                  Upload .html / .docx
                  <input
                    type="file"
                    accept=".html,.htm,.docx"
                    className="hidden"
                    onChange={handleUploadSchoolCoverFile}
                    disabled={isPending}
                  />
                </label>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setSchoolCoverHtml(DEFAULT_OMR_COVER_HTML)}
                  className="gap-1.5 text-xs"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset to Default OMR
                </Button>
              </div>
            </div>

            <textarea
              rows={10}
              value={schoolCoverHtml}
              onChange={(e) => setSchoolCoverHtml(e.target.value)}
              className="w-full rounded-md border border-gray-300 bg-slate-950 p-3 font-mono text-xs text-emerald-300"
            />

            <div className="flex flex-wrap gap-1.5 text-[11px] text-gray-500">
              <span className="font-semibold text-gray-700">Supported placeholders:</span>
              {EXAM_COVER_PLACEHOLDERS.map((tag) => (
                <code key={tag} className="rounded bg-gray-100 px-1.5 py-0.5">
                  {tag}
                </code>
              ))}
            </div>
          </div>

          <div className="pt-2">
            <Button
              type="submit"
              disabled={isPending}
              className="bg-blue-600 text-white hover:bg-blue-700"
            >
              {isPending ? 'Saving...' : 'Save School Header & Cover Settings'}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}