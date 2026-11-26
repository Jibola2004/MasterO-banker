'use client';

import { useState, useTransition } from 'react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  Edit2,
  FolderTree,
  Hash,
  Layers,
  Plus,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import {
  approveTeacherApplicantAction,
  addSectionAction,
  updateSectionAction,
  deleteSectionAction,
  addTopicInSectionAction,
  updateTopicAction,
  deleteTopicAction,
  addSubTopicAction,
  updateSubTopicAction,
  deleteSubTopicAction,
  addSubTopicTagsAction,
  removeSubTopicTagAction,
} from './actions';
import { SyllabusUploader } from './syllabus-uploader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface PendingApplicant {
  id: string;
  fullName: string;
  email: string;
  requestedSubjectId: string;
  requestedSubjectName: string;
}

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

interface SubjectCurriculum {
  id: string;
  name: string;
  sections: SectionNode[];
}

export function HodWorkspace({
  applicants,
  curriculum,
}: {
  applicants: PendingApplicant[];
  curriculum: SubjectCurriculum[];
}) {
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  // Collapsible Sections state
  const [collapsedSections, setCollapsedSections] = useState<Record<string, boolean>>({});

  // Create inputs
  const [newSectionNames, setNewSectionNames] = useState<Record<string, string>>({});
  const [newTopicNames, setNewTopicNames] = useState<Record<string, string>>({});
  const [newSubTopicNames, setNewSubTopicNames] = useState<Record<string, string>>({});
  const [newTagInputs, setNewTagInputs] = useState<Record<string, string>>({});

  // Inline Edit states
  const [editingSectionId, setEditingSectionId] = useState<string | null>(null);
  const [editingSectionName, setEditingSectionName] = useState('');
  const [editingTopicId, setEditingTopicId] = useState<string | null>(null);
  const [editingTopicName, setEditingTopicName] = useState('');
  const [editingSubId, setEditingSubId] = useState<string | null>(null);
  const [editingSubName, setEditingSubName] = useState('');

  const toggleSection = (sectionId: string) => {
    setCollapsedSections((prev) => ({ ...prev, [sectionId]: !prev[sectionId] }));
  };

  const handleApprove = (userId: string, subjectId: string) => {
    setError(null);
    setSuccessMsg(null);
    startTransition(async () => {
      const res = await approveTeacherApplicantAction({ userId, subjectId });
      if (!res.success) setError(res.error);
      else setSuccessMsg(res.message || 'Teacher approved.');
    });
  };

  // --- SECTION HANDLERS ---
  const handleCreateSection = (subjectId: string) => {
    const name = (newSectionNames[subjectId] || '').trim();
    if (!name) return;
    setError(null);
    setSuccessMsg(null);
    startTransition(async () => {
      const res = await addSectionAction(subjectId, name);
      if (!res.success) setError(res.error);
      else {
        setSuccessMsg(res.message || 'Section created.');
        setNewSectionNames((prev) => ({ ...prev, [subjectId]: '' }));
      }
    });
  };

  const handleSaveSection = (id: string) => {
    setError(null);
    setSuccessMsg(null);
    startTransition(async () => {
      const res = await updateSectionAction(id, editingSectionName);
      if (!res.success) setError(res.error);
      else {
        setSuccessMsg(res.message || 'Section updated.');
        setEditingSectionId(null);
      }
    });
  };

  const handleDeleteSection = (id: string, name: string) => {
    if (!confirm(`Delete section "${name}" and all its topics and subtopics?`)) return;
    setError(null);
    setSuccessMsg(null);
    startTransition(async () => {
      const res = await deleteSectionAction(id);
      if (!res.success) setError(res.error);
      else setSuccessMsg(res.message || 'Section deleted.');
    });
  };

  // --- TOPIC HANDLERS ---
  const handleCreateTopic = (subjectId: string, sectionId: string) => {
    const name = (newTopicNames[sectionId] || '').trim();
    if (!name) return;
    setError(null);
    setSuccessMsg(null);
    startTransition(async () => {
      const res = await addTopicInSectionAction(subjectId, sectionId, name);
      if (!res.success) setError(res.error);
      else {
        setSuccessMsg(res.message || 'Topic added.');
        setNewTopicNames((prev) => ({ ...prev, [sectionId]: '' }));
      }
    });
  };

  const handleSaveTopic = (id: string) => {
    setError(null);
    setSuccessMsg(null);
    startTransition(async () => {
      const res = await updateTopicAction({ id, name: editingTopicName });
      if (!res.success) setError(res.error);
      else {
        setSuccessMsg(res.message || 'Topic updated.');
        setEditingTopicId(null);
      }
    });
  };

  const handleDeleteTopic = (id: string, name: string) => {
    if (!confirm(`Delete topic "${name}" and all its subtopics?`)) return;
    setError(null);
    setSuccessMsg(null);
    startTransition(async () => {
      const res = await deleteTopicAction(id);
      if (!res.success) setError(res.error);
      else setSuccessMsg(res.message || 'Topic deleted.');
    });
  };

  // --- SUBTOPIC & TAG HANDLERS ---
  const handleCreateSubTopic = (topicId: string) => {
    const name = (newSubTopicNames[topicId] || '').trim();
    if (!name) return;
    setError(null);
    setSuccessMsg(null);
    startTransition(async () => {
      const res = await addSubTopicAction({ topicId, name });
      if (!res.success) setError(res.error);
      else {
        setSuccessMsg(res.message || 'Subtopic added.');
        setNewSubTopicNames((prev) => ({ ...prev, [topicId]: '' }));
      }
    });
  };

  const handleSaveSubTopic = (id: string) => {
    setError(null);
    setSuccessMsg(null);
    startTransition(async () => {
      const res = await updateSubTopicAction({ id, name: editingSubName });
      if (!res.success) setError(res.error);
      else {
        setSuccessMsg(res.message || 'Subtopic updated.');
        setEditingSubId(null);
      }
    });
  };

  const handleDeleteSubTopic = (id: string, name: string) => {
    if (!confirm(`Delete subtopic "${name}"?`)) return;
    setError(null);
    setSuccessMsg(null);
    startTransition(async () => {
      const res = await deleteSubTopicAction(id);
      if (!res.success) setError(res.error);
      else setSuccessMsg(res.message || 'Subtopic deleted.');
    });
  };

  const handleAddTags = (subTopicId: string) => {
    const raw = (newTagInputs[subTopicId] || '').trim();
    if (!raw) return;
    setError(null);
    startTransition(async () => {
      const res = await addSubTopicTagsAction(subTopicId, raw);
      if (!res.success) setError(res.error);
      else setNewTagInputs((prev) => ({ ...prev, [subTopicId]: '' }));
    });
  };

  const handleRemoveTag = (subTopicId: string, tagId: string) => {
    setError(null);
    startTransition(async () => {
      const res = await removeSubTopicTagAction(subTopicId, tagId);
      if (!res.success) setError(res.error);
    });
  };

  return (
    <div className="space-y-8">
      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}
      {successMsg && (
        <div className="rounded-md border border-green-200 bg-green-50 p-3 text-sm text-green-700">
          {successMsg}
        </div>
      )}

      {/* 1. Bulk Syllabus Importer (Template Download + Preview + Confirm Save) */}
      <SyllabusUploader
        subjects={curriculum.map((s) => ({ id: s.id, name: s.name }))}
      />

      {/* 2. Pending Teacher Approvals */}
      <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="mb-4 flex items-center gap-2">
          <UserCheck className="h-5 w-5 text-indigo-600" />
          <h2 className="text-lg font-semibold text-gray-900">
            Pending Teacher Approvals ({applicants.length})
          </h2>
        </div>

        {applicants.length === 0 ? (
          <p className="rounded-lg border border-dashed border-gray-200 p-6 text-center text-sm text-gray-500">
            No pending teacher applications for your department right now.
          </p>
        ) : (
          <div className="divide-y divide-gray-100 rounded-lg border border-gray-200">
            {applicants.map((app) => (
              <div
                key={app.id}
                className="flex flex-wrap items-center justify-between gap-4 p-4 hover:bg-gray-50"
              >
                <div>
                  <div className="font-semibold text-gray-900">{app.fullName}</div>
                  <div className="text-xs text-gray-500">{app.email}</div>
                  <div className="mt-1 inline-flex rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800">
                    Requested Subject: {app.requestedSubjectName}
                  </div>
                </div>

                <Button
                  size="sm"
                  className="bg-indigo-600 text-white hover:bg-indigo-700"
                  disabled={isPending}
                  onClick={() => handleApprove(app.id, app.requestedSubjectId)}
                >
                  Approve as Teacher
                </Button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 3. Department Curriculum Tree (Sections -> Topics -> Subtopics -> Tags) */}
      <section className="space-y-6">
        <div className="flex items-center gap-2">
          <FolderTree className="h-5 w-5 text-indigo-600" />
          <h2 className="text-xl font-semibold text-gray-900">
            Curriculum Structure (Sections, Topics, Subtopics &amp; Tags)
          </h2>
        </div>

        {curriculum.length === 0 ? (
          <div className="rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center text-sm text-gray-500">
            You do not have any subjects assigned to your HOD account yet. Ask an Admin to assign your department subject.
          </div>
        ) : (
          curriculum.map((subject) => (
            <div
              key={subject.id}
              className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm space-y-6"
            >
              {/* Subject Header + Add Section Form */}
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-100 pb-4">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                    Department Subject
                  </span>
                  <h3 className="text-2xl font-bold text-gray-900">{subject.name}</h3>
                </div>

                <div className="flex w-full max-w-md items-center gap-2">
                  <Input
                    placeholder={`New section (e.g., Section I: Algebra)...`}
                    value={newSectionNames[subject.id] || ''}
                    onChange={(e) =>
                      setNewSectionNames((prev) => ({
                        ...prev,
                        [subject.id]: e.target.value,
                      }))
                    }
                    disabled={isPending}
                  />
                  <Button
                    size="sm"
                    disabled={isPending || !(newSectionNames[subject.id] || '').trim()}
                    onClick={() => handleCreateSection(subject.id)}
                  >
                    <Plus className="mr-1 h-4 w-4" />
                    Add Section
                  </Button>
                </div>
              </div>

              {/* Sections List */}
              {(!subject.sections || subject.sections.length === 0) ? (
                <p className="text-sm italic text-gray-400">
                  No sections created yet for {subject.name}. Upload a syllabus template above or add a section manually.
                </p>
              ) : (
                <div className="space-y-5">
                  {subject.sections.map((section) => {
                    const isCollapsed = Boolean(collapsedSections[section.id]);

                    return (
                      <div
                        key={section.id}
                        className="rounded-xl border border-indigo-100 bg-indigo-50/20 p-4"
                      >
                        {/* Section Header Bar */}
                        <div className="flex items-center justify-between gap-2">
                          {editingSectionId === section.id ? (
                            <div className="flex flex-1 items-center gap-2">
                              <Input
                                value={editingSectionName}
                                onChange={(e) => setEditingSectionName(e.target.value)}
                                className="h-8 bg-white text-sm font-semibold"
                                disabled={isPending}
                              />
                              <Button
                                size="icon"
                                variant="ghost"
                                className="h-8 w-8 text-green-600"
                                onClick={() => handleSaveSection(section.id)}
                              >
                                <Check className="h-4 w-4" />
                              </Button>
                              <Button
                                size="icon"
                                variant="ghost"
                                className="h-8 w-8 text-gray-500"
                                onClick={() => setEditingSectionId(null)}
                              >
                                <X className="h-4 w-4" />
                              </Button>
                            </div>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => toggleSection(section.id)}
                                className="flex items-center gap-2 text-left font-bold text-indigo-950 hover:text-indigo-700"
                              >
                                {isCollapsed ? (
                                  <ChevronRight className="h-4 w-4 text-indigo-600" />
                                ) : (
                                  <ChevronDown className="h-4 w-4 text-indigo-600" />
                                )}
                                <Layers className="h-4 w-4 text-indigo-600" />
                                <span>{section.name}</span>
                                <span className="ml-1 rounded-full bg-indigo-100 px-2 py-0.5 text-xs font-medium text-indigo-700">
                                  {section.topics?.length || 0} topics
                                </span>
                              </button>

                              <div className="flex items-center gap-1">
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  className="h-7 w-7 text-gray-500 hover:text-blue-600"
                                  onClick={() => {
                                    setEditingSectionId(section.id);
                                    setEditingSectionName(section.name);
                                  }}
                                  title="Rename Section"
                                >
                                  <Edit2 className="h-3.5 w-3.5" />
                                </Button>
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  className="h-7 w-7 text-gray-500 hover:text-red-600"
                                  onClick={() => handleDeleteSection(section.id, section.name)}
                                  title="Delete Section"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                              </div>
                            </>
                          )}
                        </div>

                        {/* Topics Inside Section */}
                        {!isCollapsed && (
                          <div className="mt-4 space-y-4 pl-4 border-l-2 border-indigo-200">
                            {/* Add Topic Bar */}
                            <div className="flex max-w-md items-center gap-2">
                              <Input
                                placeholder={`New topic in ${section.name}...`}
                                className="h-8 bg-white text-xs"
                                value={newTopicNames[section.id] || ''}
                                onChange={(e) =>
                                  setNewTopicNames((prev) => ({
                                    ...prev,
                                    [section.id]: e.target.value,
                                  }))
                                }
                                disabled={isPending}
                              />
                              <Button
                                size="sm"
                                variant="secondary"
                                className="h-8 text-xs"
                                disabled={isPending || !(newTopicNames[section.id] || '').trim()}
                                onClick={() => handleCreateTopic(subject.id, section.id)}
                              >
                                + Add Topic
                              </Button>
                            </div>

                            {(section.topics || []).map((topic) => (
                              <div
                                key={topic.id}
                                className="rounded-lg border border-gray-200 bg-white p-4 shadow-xs"
                              >
                                {/* Topic Header */}
                                <div className="flex items-center justify-between gap-2">
                                  {editingTopicId === topic.id ? (
                                    <div className="flex flex-1 items-center gap-2">
                                      <Input
                                        value={editingTopicName}
                                        onChange={(e) => setEditingTopicName(e.target.value)}
                                        className="h-8 bg-white text-sm"
                                        disabled={isPending}
                                      />
                                      <Button
                                        size="icon"
                                        variant="ghost"
                                        className="h-8 w-8 text-green-600"
                                        onClick={() => handleSaveTopic(topic.id)}
                                      >
                                        <Check className="h-4 w-4" />
                                      </Button>
                                      <Button
                                        size="icon"
                                        variant="ghost"
                                        className="h-8 w-8 text-gray-500"
                                        onClick={() => setEditingTopicId(null)}
                                      >
                                        <X className="h-4 w-4" />
                                      </Button>
                                    </div>
                                  ) : (
                                    <>
                                      <h4 className="font-semibold text-gray-900">{topic.name}</h4>
                                      <div className="flex items-center gap-1">
                                        <Button
                                          size="icon"
                                          variant="ghost"
                                          className="h-7 w-7 text-gray-500 hover:text-blue-600"
                                          onClick={() => {
                                            setEditingTopicId(topic.id);
                                            setEditingTopicName(topic.name);
                                          }}
                                          title="Edit Topic"
                                        >
                                          <Edit2 className="h-3.5 w-3.5" />
                                        </Button>
                                        <Button
                                          size="icon"
                                          variant="ghost"
                                          className="h-7 w-7 text-gray-500 hover:text-red-600"
                                          onClick={() => handleDeleteTopic(topic.id, topic.name)}
                                          title="Delete Topic"
                                        >
                                          <Trash2 className="h-3.5 w-3.5" />
                                        </Button>
                                      </div>
                                    </>
                                  )}
                                </div>

                                {/* Subtopics + Tags */}
                                <div className="mt-3 pl-4 border-l-2 border-blue-100 space-y-2.5">
                                  {(topic.sub_topics || []).map((sub) => (
                                    <div
                                      key={sub.id}
                                      className="rounded-md border border-gray-100 bg-gray-50/70 p-2.5 text-sm space-y-2"
                                    >
                                      <div className="flex items-center justify-between gap-2">
                                        {editingSubId === sub.id ? (
                                          <div className="flex flex-1 items-center gap-2">
                                            <Input
                                              value={editingSubName}
                                              onChange={(e) => setEditingSubName(e.target.value)}
                                              className="h-7 bg-white text-xs"
                                              disabled={isPending}
                                            />
                                            <Button
                                              size="icon"
                                              variant="ghost"
                                              className="h-7 w-7 text-green-600"
                                              onClick={() => handleSaveSubTopic(sub.id)}
                                            >
                                              <Check className="h-3.5 w-3.5" />
                                            </Button>
                                            <Button
                                              size="icon"
                                              variant="ghost"
                                              className="h-7 w-7 text-gray-500"
                                              onClick={() => setEditingSubId(null)}
                                            >
                                              <X className="h-3.5 w-3.5" />
                                            </Button>
                                          </div>
                                        ) : (
                                          <>
                                            <span className="font-medium text-gray-800">
                                              {sub.name}
                                            </span>
                                            <div className="flex items-center gap-1">
                                              <Button
                                                size="icon"
                                                variant="ghost"
                                                className="h-6 w-6 text-gray-400 hover:text-blue-600"
                                                onClick={() => {
                                                  setEditingSubId(sub.id);
                                                  setEditingSubName(sub.name);
                                                }}
                                              >
                                                <Edit2 className="h-3 w-3" />
                                              </Button>
                                              <Button
                                                size="icon"
                                                variant="ghost"
                                                className="h-6 w-6 text-gray-400 hover:text-red-600"
                                                onClick={() => handleDeleteSubTopic(sub.id, sub.name)}
                                              >
                                                <Trash2 className="h-3 w-3" />
                                              </Button>
                                            </div>
                                          </>
                                        )}
                                      </div>

                                      {/* Subtopic Tags Row */}
                                      <div className="flex flex-wrap items-center gap-1.5">
                                        {(sub.tags || []).map((tag) => (
                                          <span
                                            key={tag.id}
                                            className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700"
                                          >
                                            <Hash className="h-2.5 w-2.5" />
                                            {tag.name}
                                            <button
                                              type="button"
                                              onClick={() => handleRemoveTag(sub.id, tag.id)}
                                              className="ml-0.5 text-indigo-400 hover:text-red-600"
                                              title="Remove tag"
                                            >
                                              <X className="h-2.5 w-2.5" />
                                            </button>
                                          </span>
                                        ))}

                                        {/* Quick inline Add Tag input */}
                                        <div className="inline-flex items-center gap-1">
                                          <input
                                            type="text"
                                            placeholder="+ #tag"
                                            className="h-6 w-24 rounded border border-dashed border-gray-300 bg-white px-1.5 text-[11px] focus:border-indigo-400 focus:outline-none"
                                            value={newTagInputs[sub.id] || ''}
                                            onChange={(e) =>
                                              setNewTagInputs((prev) => ({
                                                ...prev,
                                                [sub.id]: e.target.value,
                                              }))
                                            }
                                            onKeyDown={(e) => {
                                              if (e.key === 'Enter') {
                                                e.preventDefault();
                                                handleAddTags(sub.id);
                                              }
                                            }}
                                            disabled={isPending}
                                          />
                                          {(newTagInputs[sub.id] || '').trim() && (
                                            <button
                                              type="button"
                                              onClick={() => handleAddTags(sub.id)}
                                              className="rounded bg-indigo-600 px-1.5 py-0.5 text-[10px] font-medium text-white hover:bg-indigo-700"
                                            >
                                              Add
                                            </button>
                                          )}
                                        </div>
                                      </div>
                                    </div>
                                  ))}

                                  {/* Add Subtopic inline bar */}
                                  <div className="flex max-w-sm items-center gap-2 pt-1">
                                    <Input
                                      placeholder="New subtopic..."
                                      className="h-8 bg-white text-xs"
                                      value={newSubTopicNames[topic.id] || ''}
                                      onChange={(e) =>
                                        setNewSubTopicNames((prev) => ({
                                          ...prev,
                                          [topic.id]: e.target.value,
                                        }))
                                      }
                                      disabled={isPending}
                                    />
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      className="h-8 text-xs"
                                      disabled={isPending || !(newSubTopicNames[topic.id] || '').trim()}
                                      onClick={() => handleCreateSubTopic(topic.id)}
                                    >
                                      + Subtopic
                                    </Button>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ))
        )}
      </section>
    </div>
  );
}