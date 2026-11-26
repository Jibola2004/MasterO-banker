'use client';

import { useState, useTransition } from 'react';
import {
  CheckCircle2,
  Download,
  FileText,
  FolderTree,
  Hash,
  Layers,
  UploadCloud,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  SYLLABUS_TEMPLATE_CONTENT,
  SYLLABUS_TEMPLATE_RULES,
} from '@/core/config/syllabus-template.config';
import type { PreviewSection } from '@/services/taxonomy.service';
import {
  previewSyllabusUploadAction,
  saveSyllabusPreviewAction,
} from './actions';

interface SubjectOption {
  id: string;
  name: string;
}

export function SyllabusUploader({ subjects }: { subjects: SubjectOption[] }) {
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(
    subjects[0]?.id || ''
  );
  const [previewData, setPreviewData] = useState<{
    sections: PreviewSection[];
    stats: {
      totalSections: number;
      newSections: number;
      totalTopics: number;
      newTopics: number;
      totalSubtopics: number;
      newSubtopics: number;
      uniqueTags: number;
    };
  } | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  // Download starter template file for future HODs/Admins
  const handleDownloadTemplate = () => {
    const guideHeader = [
      '=== MASTERO BANKER SYLLABUS TEMPLATE GUIDE ===',
      ...SYLLABUS_TEMPLATE_RULES.map((r, i) => `${i + 1}. ${r}`),
      '==============================================',
      '',
      SYLLABUS_TEMPLATE_CONTENT,
    ].join('\n');

    const blob = new Blob([guideHeader], { type: 'text/plain;charset=utf-8' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'MasterO_Syllabus_Template.txt';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  };

  // Step 1: Parse file and render preview before touching the DB
  // Step 1: Parse file and render preview before touching the DB
  const handleGeneratePreview = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    const formData = new FormData(e.currentTarget);
    formData.set('subjectId', selectedSubjectId);

    startTransition(async () => {
      const res = await previewSyllabusUploadAction(formData);

      // Narrow the discriminated union to the error branch first
      if (!res.success) {
        setError(res.error);
        setPreviewData(null);
        return;
      }

      if (!res.data) {
        setError('Could not parse document.');
        setPreviewData(null);
        return;
      }

      setPreviewData(res.data);
    });
  };

  // Step 2: Persist the reviewed preview into Sections, Topics, Subtopics & Tags
  const handleConfirmSave = () => {
    if (!previewData || !selectedSubjectId) return;
    setError(null);

    startTransition(async () => {
      const res = await saveSyllabusPreviewAction(
        selectedSubjectId,
        previewData.sections
      );
      if (!res.success) {
        setError(res.error || 'Failed to save syllabus.');
      } else {
        setSuccessMsg(res.message || 'Syllabus imported successfully.');
        setPreviewData(null);
      }
    });
  };

  return (
    <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm space-y-6">
      {/* Header + Download Template Button */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-gray-100 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <UploadCloud className="h-5 w-5 text-indigo-600" />
            <h2 className="text-lg font-semibold text-gray-900">
              Bulk Curriculum Importer (Sections, Topics, Subtopics &amp; Tags)
            </h2>
          </div>
          <p className="mt-1 text-sm text-gray-500">
            Upload a structured <code className="rounded bg-gray-100 px-1">.docx</code> or{' '}
            <code className="rounded bg-gray-100 px-1">.txt</code> syllabus to preview the
            hierarchy before saving. Duplicate sections, topics, and subtopics are automatically skipped.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleDownloadTemplate}
          className="gap-1.5"
        >
          <Download className="h-4 w-4" />
          Download Template
        </Button>
      </div>

      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}
      {successMsg && (
        <div className="flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          {successMsg}
        </div>
      )}

      {/* Upload Form (Step 1) */}
      <form
        onSubmit={handleGeneratePreview}
        className="grid grid-cols-1 gap-4 sm:grid-cols-12 sm:items-end"
      >
        <div className="sm:col-span-4">
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-gray-600">
            Target Subject
          </label>
          <select
            value={selectedSubjectId}
            onChange={(e) => {
              setSelectedSubjectId(e.target.value);
              setPreviewData(null);
            }}
            className="h-10 w-full rounded-md border border-gray-300 bg-white px-3 text-sm focus:border-indigo-500 focus:outline-none"
            disabled={isPending || subjects.length === 0}
          >
            {subjects.map((sub) => (
              <option key={sub.id} value={sub.id}>
                {sub.name}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-5">
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-gray-600">
            Syllabus Document (.docx or .txt)
          </label>
          <Input
            type="file"
            name="file"
            accept=".docx,.txt,.md"
            disabled={isPending}
          />
        </div>

        <div className="sm:col-span-3">
          <Button
            type="submit"
            variant="secondary"
            className="w-full gap-1.5"
            disabled={isPending || !selectedSubjectId}
          >
            <FileText className="h-4 w-4" />
            {isPending ? 'Parsing...' : 'Process & Preview'}
          </Button>
        </div>
      </form>

      {/* Step 2: Interactive Preview Panel before Saving */}
      {previewData && (
        <div className="space-y-4 rounded-xl border-2 border-indigo-200 bg-indigo-50/30 p-5">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-indigo-100 pb-4">
            <div>
              <h3 className="text-base font-bold text-gray-900">
                Import Preview — Review Before Saving
              </h3>
              <div className="mt-1 flex flex-wrap gap-3 text-xs text-gray-600">
                <span>
                  <strong>Sections:</strong> {previewData.stats.totalSections} (
                  <span className="text-emerald-700 font-semibold">
                    +{previewData.stats.newSections} new
                  </span>
                  )
                </span>
                <span>
                  <strong>Topics:</strong> {previewData.stats.totalTopics} (
                  <span className="text-emerald-700 font-semibold">
                    +{previewData.stats.newTopics} new
                  </span>
                  )
                </span>
                <span>
                  <strong>Subtopics:</strong> {previewData.stats.totalSubtopics} (
                  <span className="text-emerald-700 font-semibold">
                    +{previewData.stats.newSubtopics} new
                  </span>
                  )
                </span>
                <span>
                  <strong>Unique Tags:</strong> {previewData.stats.uniqueTags}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setPreviewData(null)}
                disabled={isPending}
              >
                <X className="mr-1 h-4 w-4" /> Discard
              </Button>
              <Button
                type="button"
                size="sm"
                className="bg-indigo-600 text-white hover:bg-indigo-700"
                onClick={handleConfirmSave}
                disabled={isPending}
              >
                <CheckCircle2 className="mr-1.5 h-4 w-4" />
                {isPending ? 'Saving to Database...' : 'Confirm & Save to Database'}
              </Button>
            </div>
          </div>

          {/* Hierarchical Preview Tree */}
          <div className="max-h-[480px] space-y-4 overflow-y-auto pr-2">
            {previewData.sections.map((section, sIdx) => (
              <div
                key={`sec-${sIdx}`}
                className="rounded-lg border border-gray-200 bg-white p-4 shadow-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-bold text-gray-900">
                    <Layers className="h-4 w-4 text-indigo-600" />
                    <span>{section.name}</span>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      section.exists
                        ? 'bg-gray-100 text-gray-600'
                        : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    {section.exists ? 'Exists (Will Reuse)' : 'New Section'}
                  </span>
                </div>

                <div className="mt-3 space-y-3 pl-4 border-l-2 border-indigo-100">
                  {section.topics.map((topic, tIdx) => (
                    <div key={`top-${sIdx}-${tIdx}`} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 text-sm font-semibold text-gray-800">
                          <FolderTree className="h-3.5 w-3.5 text-blue-600" />
                          <span>{topic.name}</span>
                        </div>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            topic.exists
                              ? 'bg-gray-100 text-gray-600'
                              : 'bg-blue-100 text-blue-800'
                          }`}
                        >
                          {topic.exists ? 'Exists' : 'New Topic'}
                        </span>
                      </div>

                      {/* Subtopics & Tags */}
                      <ul className="space-y-1.5 pl-5">
                        {topic.subtopics.map((sub, subIdx) => (
                          <li
                            key={`sub-${sIdx}-${tIdx}-${subIdx}`}
                            className="flex flex-wrap items-center justify-between gap-2 rounded bg-gray-50 px-2.5 py-1.5 text-xs"
                          >
                            <div className="flex items-center gap-2">
                              <span className="text-gray-700">{sub.name}</span>
                              <span
                                className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                                  sub.exists
                                    ? 'bg-gray-200 text-gray-600'
                                    : 'bg-emerald-100 text-emerald-700'
                                }`}
                              >
                                {sub.exists ? 'Exists' : 'New'}
                              </span>
                            </div>

                            {/* Tag Badges */}
                            <div className="flex flex-wrap gap-1">
                              {sub.tags.map((tag) => (
                                <span
                                  key={tag}
                                  className="inline-flex items-center gap-0.5 rounded bg-indigo-50 px-1.5 py-0.5 text-[11px] font-medium text-indigo-700"
                                >
                                  <Hash className="h-2.5 w-2.5" />
                                  {tag}
                                </span>
                              ))}
                            </div>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}