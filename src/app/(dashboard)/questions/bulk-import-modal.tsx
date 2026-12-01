'use client';

import { useState, useTransition } from 'react';
import * as xlsx from 'xlsx';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  UploadCloud,
  XCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  BULK_IMPORT_CONFIG,
  BULK_IMPORT_HEADERS,
  QUESTION_IMPORT_RULES,
} from '@/core/config/bulk-import.config';
import type { BulkImportPreviewResult } from '@/services/question.service';
import {
  commitBulkImportQuestionsAction,
  previewBulkImportQuestionsAction,
} from './actions';

export function BulkImportModal() {
  const [isOpen, setIsOpen] = useState(false);
  const [showRules, setShowRules] = useState(false);
  const [filterMode, setFilterMode] = useState<'all' | 'valid' | 'invalid'>('all');
  const [preview, setPreview] = useState<BulkImportPreviewResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  // Generates a 2-sheet .xlsx template (Sample Questions + Formatting Rules)
  const handleDownloadTemplate = () => {
    const workbook = xlsx.utils.book_new();

    const sampleSheet = xlsx.utils.json_to_sheet(
      [...BULK_IMPORT_CONFIG.sampleRows],
      { header: [...BULK_IMPORT_HEADERS] }
    );
    xlsx.utils.book_append_sheet(workbook, sampleSheet, 'Questions');

    const rulesRows = QUESTION_IMPORT_RULES.map((rule, idx) => ({
      'Rule #': idx + 1,
      'Formatting Guideline': rule,
    }));
    const rulesSheet = xlsx.utils.json_to_sheet(rulesRows);
    xlsx.utils.book_append_sheet(workbook, rulesSheet, 'Formatting Rules');

    xlsx.writeFile(workbook, 'MasterO_Question_Import_Template.xlsx');
  };

  // Step 1: Parse & validate spreadsheet into row-by-row preview
  const handleGeneratePreview = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    const formData = new FormData(e.currentTarget);
    const file = formData.get('file') as File;

    if (!file || file.size === 0) {
      setError('Please select a valid .xlsx or .csv file.');
      return;
    }

    startTransition(async () => {
      const res = await previewBulkImportQuestionsAction(formData);

      // Narrow the discriminated union to the error branch first
      if (!res.success) {
        setError(res.error);
        setPreview(null);
        return;
      }

      if (!res.data) {
        setError('Could not parse spreadsheet.');
        setPreview(null);
        return;
      }

      setPreview(res.data);
      setFilterMode(res.data.stats.invalidCount > 0 ? 'all' : 'valid');
    });
  };

  // Step 2: Save all valid previewed rows to the database
  const handleSaveValidQuestions = () => {
    if (!preview) return;
    const validPayloads = preview.items
      .filter((item) => item.isValid && item.payload)
      .map((item) => item.payload!);

    if (validPayloads.length === 0) {
      setError('No valid rows to save. Fix the errors in your spreadsheet and re-upload.');
      return;
    }

    setError(null);
    startTransition(async () => {
      const res = await commitBulkImportQuestionsAction(validPayloads);
      if (!res.success) {
        setError(res.error || 'Failed to save imported questions.');
      } else {
        setSuccessMsg(res.message || 'Questions imported successfully.');
        setPreview(null);
      }
    });
  };

  const filteredItems =
    preview?.items.filter((item) => {
      if (filterMode === 'valid') return item.isValid;
      if (filterMode === 'invalid') return !item.isValid;
      return true;
    }) || [];

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        setIsOpen(open);
        if (!open) {
          setPreview(null);
          setError(null);
          setSuccessMsg(null);
        }
      }}
    >
      <DialogTrigger className="inline-flex h-9 items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium shadow-xs transition-colors hover:bg-accent hover:text-accent-foreground">
        <UploadCloud className="mr-2 h-4 w-4" /> Import CSV / Excel
      </DialogTrigger>

      <DialogContent
        className={`flex flex-col overflow-hidden transition-all duration-200 ${
          preview
            ? 'h-[92vh] max-h-[92vh] w-[96vw] max-w-[96vw] sm:max-w-[96vw]'
            : 'max-h-[90vh] w-full max-w-3xl sm:max-w-3xl'
        }`}
      >
        <DialogHeader className="shrink-0">
          <div className="flex flex-wrap items-center justify-between gap-3 pr-6">
            <div>
              <DialogTitle className="flex items-center gap-2 text-xl">
                <FileSpreadsheet className="h-5 w-5 text-indigo-600" />
                Bulk Question Importer
              </DialogTitle>
              <DialogDescription className="mt-1">
                Upload an <code>.xlsx</code> or <code>.csv</code> question sheet to validate and
                preview every row before saving as Drafts.
              </DialogDescription>
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setShowRules((prev) => !prev)}
                className="gap-1.5 text-indigo-700"
              >
                <BookOpen className="h-4 w-4" />
                {showRules ? 'Hide Rules' : 'Formatting Rules'}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleDownloadTemplate}
                className="gap-1.5"
              >
                <Download className="h-4 w-4" />
                Download Template (.xlsx)
              </Button>
            </div>
          </div>
        </DialogHeader>

        {/* Scrollable Body */}
        <div className="flex flex-1 flex-col space-y-4 overflow-y-auto pr-1">
          {/* Formatting Rules Panel */}
          {showRules && (
            <div className="shrink-0 space-y-2 rounded-lg border border-indigo-100 bg-indigo-50/50 p-4 text-xs text-gray-700">
              <p className="font-semibold text-indigo-950">
                Rules for Arranging Questions in Excel / CSV:
              </p>
              <ol className="list-decimal space-y-1 pl-5">
                {QUESTION_IMPORT_RULES.map((rule, idx) => (
                  <li key={idx}>{rule}</li>
                ))}
              </ol>
            </div>
          )}

          {error && (
            <div className="flex shrink-0 items-start gap-2 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <div className="flex shrink-0 items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Step 1: File Picker & Preview Trigger */}
          <form
            onSubmit={handleGeneratePreview}
            className="flex shrink-0 flex-col gap-3 sm:flex-row sm:items-center"
          >
            <Input
              type="file"
              name="file"
              accept=".xlsx,.csv"
              disabled={isPending}
              className="flex-1"
            />
            <Button type="submit" variant="secondary" disabled={isPending}>
              {isPending ? 'Validating Rows...' : 'Validate & Preview'}
            </Button>
          </form>

          {/* Step 2: Row-by-Row Validation Preview */}
          {preview && (
            <div className="flex min-h-0 flex-1 flex-col space-y-4 rounded-xl border border-gray-200 bg-gray-50/60 p-4">
              <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-gray-200 pb-3">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => setFilterMode('all')}
                    className={`rounded-full px-3 py-1 font-semibold transition ${
                      filterMode === 'all'
                        ? 'bg-gray-900 text-white'
                        : 'border bg-white text-gray-700'
                    }`}
                  >
                    All Rows ({preview.stats.total})
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilterMode('valid')}
                    className={`rounded-full px-3 py-1 font-semibold transition ${
                      filterMode === 'valid'
                        ? 'bg-emerald-600 text-white'
                        : 'border border-emerald-200 bg-emerald-50 text-emerald-800'
                    }`}
                  >
                    Valid / Ready ({preview.stats.validCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilterMode('invalid')}
                    className={`rounded-full px-3 py-1 font-semibold transition ${
                      filterMode === 'invalid'
                        ? 'bg-red-600 text-white'
                        : 'border border-red-200 bg-red-50 text-red-800'
                    }`}
                  >
                    Errors / Needs Fix ({preview.stats.invalidCount})
                  </button>
                </div>

                {preview.stats.invalidCount > 0 && preview.stats.validCount > 0 && (
                  <span className="text-xs font-medium text-amber-700">
                    Only the {preview.stats.validCount} valid row(s) will be saved; error rows will be skipped.
                  </span>
                )}
              </div>

              <div className="min-h-0 flex-1 overflow-auto rounded-lg border border-gray-200 bg-white">
                <table className="w-full text-left text-xs">
                  <thead className="sticky top-0 bg-gray-100 uppercase text-gray-700">
                    <tr>
                      <th className="px-3 py-2">Row</th>
                      <th className="px-3 py-2">Status</th>
                      <th className="px-3 py-2">Subject / Curriculum</th>
                      <th className="px-3 py-2">Type</th>
                      <th className="px-3 py-2">Question &amp; Answer Preview</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {filteredItems.map((item) => (
                      <tr
                        key={item.rowNumber}
                        className={item.isValid ? 'bg-white' : 'bg-red-50/50'}
                      >
                        <td className="px-3 py-2.5 font-mono font-semibold text-gray-600">
                          #{item.rowNumber}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5">
                          {item.isValid ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 font-semibold text-emerald-800">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Valid
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2 py-0.5 font-semibold text-red-800">
                              <XCircle className="h-3.5 w-3.5" />
                              Invalid
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="font-semibold text-gray-900">
                            {item.summary.subjectName}
                          </div>
                          {(item.summary.sectionName ||
                            item.summary.topicName ||
                            item.summary.subtopicName) && (
                            <div className="mt-0.5 text-[11px] text-gray-500">
                              {[
                                item.summary.sectionName,
                                item.summary.topicName,
                                item.summary.subtopicName,
                              ]
                                .filter(Boolean)
                                .join(' → ')}
                            </div>
                          )}
                        </td>
                        <td className="px-3 py-2.5 font-medium uppercase text-gray-700">
                          {item.summary.type}
                          <div className="text-[10px] text-gray-400">
                            {item.summary.difficulty} • {item.summary.timeLimitSeconds}s
                          </div>
                        </td>
                        <td className="max-w-2xl px-3 py-2.5">
                          <p className="line-clamp-2 text-gray-800">
                            {item.summary.content}
                          </p>
                          {item.summary.answerPreview && (
                            <p className="mt-0.5 text-[11px] text-indigo-700">
                              <strong>Answer:</strong> {item.summary.answerPreview}
                            </p>
                          )}
                          {!item.isValid && (
                            <ul className="mt-1.5 space-y-0.5 text-[11px] font-medium text-red-700">
                              {item.errors.map((err, i) => (
                                <li key={i}>• {err}</li>
                              ))}
                            </ul>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="shrink-0 gap-2 border-t pt-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => setIsOpen(false)}
            disabled={isPending}
          >
            Close
          </Button>

          {preview && preview.stats.validCount > 0 && (
            <Button
              type="button"
              onClick={handleSaveValidQuestions}
              disabled={isPending}
              className="bg-indigo-600 text-white hover:bg-indigo-700"
            >
              <CheckCircle2 className="mr-1.5 h-4 w-4" />
              {isPending
                ? 'Saving Drafts...'
                : `Save ${preview.stats.validCount} Valid Question${
                    preview.stats.validCount === 1 ? '' : 's'
                  }`}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}