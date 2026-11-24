'use client';

import { useState, useTransition } from 'react';
import {
  Check,
  Edit2,
  FolderTree,
  Plus,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import {
  approveTeacherApplicantAction,
  addTopicAction,
  updateTopicAction,
  deleteTopicAction,
  addSubTopicAction,
  updateSubTopicAction,
  deleteSubTopicAction,
} from './actions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface PendingApplicant {
  id: string;
  fullName: string;
  email: string;
  requestedSubjectId: string;
  requestedSubjectName: string;
}

interface SubTopicNode {
  id: string;
  name: string;
}

interface TopicNode {
  id: string;
  name: string;
  sub_topics: SubTopicNode[];
}

interface SubjectCurriculum {
  id: string;
  name: string;
  topics: TopicNode[];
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

  // New Topic inputs keyed by subjectId
  const [newTopicNames, setNewTopicNames] = useState<Record<string, string>>({});
  // New Subtopic inputs keyed by topicId
  const [newSubTopicNames, setNewSubTopicNames] = useState<Record<string, string>>({});

  // Inline Edit state for Topics and Subtopics
  const [editingTopicId, setEditingTopicId] = useState<string | null>(null);
  const [editingTopicName, setEditingTopicName] = useState('');
  const [editingSubId, setEditingSubId] = useState<string | null>(null);
  const [editingSubName, setEditingSubName] = useState('');

  const handleApprove = (userId: string, subjectId: string) => {
    setError(null);
    setSuccessMsg(null);
    startTransition(async () => {
      const res = await approveTeacherApplicantAction({ userId, subjectId });
      if (!res.success) setError(res.error);
      else setSuccessMsg(res.message || 'Teacher approved.');
    });
  };

  const handleCreateTopic = (subjectId: string) => {
    const name = (newTopicNames[subjectId] || '').trim();
    if (!name) return;

    setError(null);
    setSuccessMsg(null);
    startTransition(async () => {
      const res = await addTopicAction({ subjectId, name });
      if (!res.success) {
        setError(res.error);
      } else {
        setSuccessMsg(res.message || 'Topic added.');
        setNewTopicNames((prev) => ({ ...prev, [subjectId]: '' }));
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

  const handleCreateSubTopic = (topicId: string) => {
    const name = (newSubTopicNames[topicId] || '').trim();
    if (!name) return;

    setError(null);
    setSuccessMsg(null);
    startTransition(async () => {
      const res = await addSubTopicAction({ topicId, name });
      if (!res.success) {
        setError(res.error);
      } else {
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

      {/* SECTION 1: Pending Teacher Approvals */}
      <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <UserCheck className="h-5 w-5 text-indigo-600" />
            <h2 className="text-lg font-semibold text-gray-900">
              Pending Teacher Approvals ({applicants.length})
            </h2>
          </div>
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

      {/* SECTION 2: Department Curriculum (Topics & Subtopics) */}
      <section className="space-y-6">
        <div className="flex items-center gap-2">
          <FolderTree className="h-5 w-5 text-indigo-600" />
          <h2 className="text-xl font-semibold text-gray-900">
            Curriculum Structure (Topics & Subtopics)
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
              className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm"
            >
              <div className="mb-4 flex flex-wrap items-center justify-between gap-4 border-b border-gray-100 pb-4">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                    Department Subject
                  </span>
                  <h3 className="text-xl font-bold text-gray-900">{subject.name}</h3>
                </div>

                {/* Add Topic Form */}
                <div className="flex w-full max-w-md items-center gap-2">
                  <Input
                    placeholder={`New topic in ${subject.name}...`}
                    value={newTopicNames[subject.id] || ''}
                    onChange={(e) =>
                      setNewTopicNames((prev) => ({
                        ...prev,
                        [subject.id]: e.target.value,
                      }))
                    }
                    disabled={isPending}
                  />
                  <Button
                    size="sm"
                    disabled={isPending || !(newTopicNames[subject.id] || '').trim()}
                    onClick={() => handleCreateTopic(subject.id)}
                  >
                    <Plus className="mr-1 h-4 w-4" />
                    Add Topic
                  </Button>
                </div>
              </div>

              {/* Topics List */}
              {(!subject.topics || subject.topics.length === 0) ? (
                <p className="text-sm italic text-gray-400">
                  No topics created yet for {subject.name}.
                </p>
              ) : (
                <div className="space-y-4">
                  {subject.topics.map((topic) => (
                    <div
                      key={topic.id}
                      className="rounded-lg border border-gray-200 bg-gray-50/70 p-4"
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

                      {/* Subtopics List + Add Subtopic Input */}
                      <div className="mt-3 pl-4 border-l-2 border-indigo-200 space-y-2">
                        {(topic.sub_topics || []).map((sub) => (
                          <div
                            key={sub.id}
                            className="flex items-center justify-between rounded bg-white px-3 py-1.5 text-sm shadow-xs"
                          >
                            {editingSubId === sub.id ? (
                              <div className="flex flex-1 items-center gap-2">
                                <Input
                                  value={editingSubName}
                                  onChange={(e) => setEditingSubName(e.target.value)}
                                  className="h-7 text-xs"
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
                                <span className="text-gray-700">{sub.name}</span>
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
          ))
        )}
      </section>
    </div>
  );
}