'use client';

import { useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  ChevronDown,
  ChevronRight,
  Folder,
  FolderOpen,
  Hash,
  Layers,
  Search,
  UserCheck,
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

interface TagNode {
  id: string;
  name: string;
}

interface SubTopicNode {
  id: string;
  name: string;
  tags: TagNode[];
}

interface TopicNode {
  id: string;
  name: string;
  sub_topics: SubTopicNode[];
}

interface SectionNode {
  id: string;
  name: string;
  topics: TopicNode[];
}

interface HodInfo {
  id: string;
  fullName: string;
  email: string;
}

export interface SubjectOverallCurriculum {
  id: string;
  name: string;
  hods: HodInfo[];
  sections: SectionNode[];
}

type CurriculumStatusFilter = 'all' | 'populated' | 'empty';

export function OverallCurriculumViewer({
  subjects,
}: {
  subjects: SubjectOverallCurriculum[];
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<CurriculumStatusFilter>('all');
  const [expandedSubjects, setExpandedSubjects] = useState<Record<string, boolean>>(() => {
    // Auto-expand subjects that have curriculum content initially
    const initial: Record<string, boolean> = {};
    subjects.forEach((s) => {
      if (s.sections.length > 0) {
        initial[s.id] = true;
      }
    });
    return initial;
  });

  const toggleSubject = (subjectId: string) => {
    setExpandedSubjects((prev) => ({
      ...prev,
      [subjectId]: !prev[subjectId],
    }));
  };

  const expandAll = () => {
    const next: Record<string, boolean> = {};
    subjects.forEach((s) => {
      next[s.id] = true;
    });
    setExpandedSubjects(next);
  };

  const collapseAll = () => {
    setExpandedSubjects({});
  };

  const filteredSubjects = useMemo(() => {
    return subjects.filter((subject) => {
      const q = searchQuery.trim().toLowerCase();
      if (q) {
        const matchesSubject = subject.name.toLowerCase().includes(q);
        const matchesHod = subject.hods.some(
          (h) =>
            h.fullName.toLowerCase().includes(q) ||
            h.email.toLowerCase().includes(q)
        );
        const matchesSectionOrTopic = subject.sections.some(
          (sec) =>
            sec.name.toLowerCase().includes(q) ||
            sec.topics.some(
              (top) =>
                top.name.toLowerCase().includes(q) ||
                top.sub_topics.some((sub) => sub.name.toLowerCase().includes(q))
            )
        );

        if (!matchesSubject && !matchesHod && !matchesSectionOrTopic) {
          return false;
        }
      }

      const hasContent = subject.sections.length > 0;
      if (statusFilter === 'populated' && !hasContent) return false;
      if (statusFilter === 'empty' && hasContent) return false;

      return true;
    });
  }, [subjects, searchQuery, statusFilter]);

  const configuredCount = subjects.filter((s) => s.sections.length > 0).length;
  const emptyCount = subjects.length - configuredCount;

  return (
    <div className="space-y-6">
      {/* Top Summary Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wider text-gray-500">
            Total Subjects
          </p>
          <p className="mt-1 text-2xl font-bold text-gray-900">{subjects.length}</p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wider text-gray-500">
            Curriculum Configured
          </p>
          <p className="mt-1 text-2xl font-bold text-emerald-600">{configuredCount}</p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wider text-gray-500">
            Pending / Empty Curriculum
          </p>
          <p className="mt-1 text-2xl font-bold text-amber-600">{emptyCount}</p>
        </div>
      </div>

      {/* Search, Filter & Expand/Collapse Bar */}
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search subject, HOD, section, topic, or subtopic..."
            className="pl-9"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as CurriculumStatusFilter)
            }
            aria-label="Filter by curriculum status"
            className="h-9 rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-700 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            <option value="all">All Subjects ({subjects.length})</option>
            <option value="populated">Configured ({configuredCount})</option>
            <option value="empty">No Curriculum Yet ({emptyCount})</option>
          </select>

          <Button type="button" variant="outline" size="sm" onClick={expandAll}>
            Expand All
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={collapseAll}>
            Collapse All
          </Button>
        </div>
      </div>

      {/* Subject Curriculum List (Read-Only) */}
      {filteredSubjects.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 bg-white p-12 text-center text-sm text-gray-500">
          {subjects.length === 0
            ? 'No subjects exist in the system yet. Create subjects in the Subjects tab first.'
            : 'No subjects or curriculum entries match your search or filter.'}
        </div>
      ) : (
        <div className="space-y-4">
          {filteredSubjects.map((subject) => {
            const isExpanded = !!expandedSubjects[subject.id];
            const hasCurriculum = subject.sections.length > 0;
            const topicCount = subject.sections.reduce(
              (acc, sec) => acc + sec.topics.length,
              0
            );
            const subtopicCount = subject.sections.reduce(
              (acc, sec) =>
                acc +
                sec.topics.reduce((tAcc, top) => tAcc + top.sub_topics.length, 0),
              0
            );

            return (
              <div
                key={subject.id}
                className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm"
              >
                {/* Subject Accordion Header */}
                <button
                  type="button"
                  onClick={() => toggleSubject(subject.id)}
                  className="flex w-full flex-col justify-between gap-3 px-6 py-4 text-left transition-colors hover:bg-gray-50 sm:flex-row sm:items-center"
                >
                  <div className="flex items-start gap-3 sm:items-center">
                    <div
                      className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg sm:mt-0 ${
                        hasCurriculum
                          ? 'bg-blue-50 text-blue-600'
                          : 'bg-amber-50 text-amber-600'
                      }`}
                    >
                      <BookOpen className="h-5 w-5" />
                    </div>

                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-semibold text-gray-900">
                          {subject.name}
                        </h3>
                        <span className="rounded bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-gray-600">
                          Read-Only
                        </span>
                      </div>

                      {/* Assigned HOD Info */}
                      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-gray-500">
                        <UserCheck className="h-3.5 w-3.5 text-indigo-500" />
                        <span>HOD:</span>
                        {subject.hods.length > 0 ? (
                          subject.hods.map((hod, idx) => (
                            <span key={hod.id} className="font-medium text-gray-700">
                              {hod.fullName} ({hod.email})
                              {idx < subject.hods.length - 1 ? ', ' : ''}
                            </span>
                          ))
                        ) : (
                          <span className="italic text-gray-400">
                            No HOD assigned yet
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Right Status Pill & Chevron */}
                  <div className="flex items-center gap-3 self-end sm:self-center">
                    {hasCurriculum ? (
                      <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
                        {subject.sections.length} Section
                        {subject.sections.length === 1 ? '' : 's'} • {topicCount} Topic
                        {topicCount === 1 ? '' : 's'} • {subtopicCount} Subtopic
                        {subtopicCount === 1 ? '' : 's'}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-700">
                        <AlertCircle className="h-3.5 w-3.5" />
                        No Curriculum Yet
                      </span>
                    )}

                    {isExpanded ? (
                      <ChevronDown className="h-5 w-5 text-gray-400" />
                    ) : (
                      <ChevronRight className="h-5 w-5 text-gray-400" />
                    )}
                  </div>
                </button>

                {/* Expanded Read-Only Curriculum Body */}
                {isExpanded && (
                  <div className="border-t border-gray-200 bg-gray-50/50 px-6 py-5">
                    {!hasCurriculum ? (
                      <div className="flex items-center gap-3 rounded-lg border border-dashed border-amber-300 bg-amber-50/60 p-4 text-sm text-amber-800">
                        <AlertCircle className="h-5 w-5 shrink-0 text-amber-600" />
                        <div>
                          <p className="font-medium">
                            Curriculum not yet added for {subject.name}
                          </p>
                          <p className="text-xs text-amber-700">
                            {subject.hods.length > 0
                              ? `The assigned HOD (${subject.hods
                                  .map((h) => h.fullName)
                                  .join(', ')}) has not configured any sections, topics, or subtopics yet.`
                              : 'Assign an HOD to this subject so they can build its sections, topics, and subtopics.'}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {subject.sections.map((section) => (
                          <div
                            key={section.id}
                            className="rounded-lg border border-gray-200 bg-white p-4"
                          >
                            {/* Section Title */}
                            <div className="flex items-center gap-2 border-b border-gray-100 pb-2.5">
                              <Layers className="h-4 w-4 text-blue-600" />
                              <h4 className="font-semibold text-gray-900">
                                {section.name}
                              </h4>
                              <span className="ml-auto text-xs text-gray-400">
                                {section.topics.length} Topic
                                {section.topics.length === 1 ? '' : 's'}
                              </span>
                            </div>

                            {/* Topics under Section */}
                            {section.topics.length === 0 ? (
                              <p className="pt-3 text-xs italic text-gray-400">
                                No topics added under this section yet.
                              </p>
                            ) : (
                              <div className="mt-3 space-y-3 pl-2 sm:pl-4">
                                {section.topics.map((topic) => (
                                  <div
                                    key={topic.id}
                                    className="rounded-md border border-gray-100 bg-gray-50/70 p-3"
                                  >
                                    <div className="flex items-center gap-2">
                                      <FolderOpen className="h-4 w-4 text-indigo-600" />
                                      <span className="text-sm font-medium text-gray-800">
                                        {topic.name}
                                      </span>
                                    </div>

                                    {/* Subtopics under Topic */}
                                    {topic.sub_topics.length === 0 ? (
                                      <p className="mt-1.5 pl-6 text-xs italic text-gray-400">
                                        No subtopics added under this topic yet.
                                      </p>
                                    ) : (
                                      <div className="mt-2 space-y-2 pl-6">
                                        {topic.sub_topics.map((sub) => (
                                          <div
                                            key={sub.id}
                                            className="flex flex-wrap items-center justify-between gap-2 rounded border border-gray-100 bg-white px-3 py-2 text-xs"
                                          >
                                            <div className="flex items-center gap-1.5 font-medium text-gray-700">
                                              <Folder className="h-3.5 w-3.5 text-gray-400" />
                                              <span>{sub.name}</span>
                                            </div>

                                            {/* Linked #Tags */}
                                            {sub.tags.length > 0 && (
                                              <div className="flex flex-wrap items-center gap-1">
                                                {sub.tags.map((tag) => (
                                                  <span
                                                    key={tag.id}
                                                    className="inline-flex items-center gap-0.5 rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700"
                                                  >
                                                    <Hash className="h-2.5 w-2.5" />
                                                    {tag.name}
                                                  </span>
                                                ))}
                                              </div>
                                            )}
                                          </div>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}