'use client';

import { useState, useTransition } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { BookOpen, Check, Edit2, Plus, Trash2, Users, X } from 'lucide-react';
import { SubjectSchema, type SubjectInput } from '@/core/schemas/taxonomy.schema';
import {
  addSubjectAction,
  updateSubjectAction,
  deleteSubjectAction,
} from './actions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';

interface AssignedStaff {
  id: string;
  fullName: string;
  email: string;
  role: string;
}

interface SubjectWithStaff {
  id: string;
  name: string;
  createdAt: string;
  assignedStaff: AssignedStaff[];
}

export function SubjectManager({ subjects }: { subjects: SubjectWithStaff[] }) {
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  // Inline edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState<string>('');

  const form = useForm<SubjectInput>({
    resolver: zodResolver(SubjectSchema),
    defaultValues: { name: '' },
  });

  const handleCreate = (data: SubjectInput) => {
    setError(null);
    setSuccessMsg(null);

    startTransition(async () => {
      const res = await addSubjectAction(data);
      if (!res.success) {
        setError(res.error);
      } else {
        setSuccessMsg(res.message || 'Subject added successfully.');
        form.reset();
      }
    });
  };

  const startEditing = (subject: SubjectWithStaff) => {
    setEditingId(subject.id);
    setEditingName(subject.name);
    setError(null);
    setSuccessMsg(null);
  };

  const handleUpdate = (id: string) => {
    setError(null);
    setSuccessMsg(null);

    startTransition(async () => {
      const res = await updateSubjectAction({ id, name: editingName });
      if (!res.success) {
        setError(res.error);
      } else {
        setSuccessMsg(res.message || 'Subject updated.');
        setEditingId(null);
      }
    });
  };

  const handleDelete = (id: string, name: string) => {
    if (!confirm(`Delete subject "${name}"? This cannot be undone.`)) return;

    setError(null);
    setSuccessMsg(null);

    startTransition(async () => {
      const res = await deleteSubjectAction(id);
      if (!res.success) {
        setError(res.error);
      } else {
        setSuccessMsg(res.message || 'Subject deleted.');
      }
    });
  };

  return (
    <div className="space-y-6">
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

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        {/* Left Column: Create Subject Form */}
        <div className="lg:col-span-1">
          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-gray-900">
              <Plus className="h-5 w-5 text-blue-600" />
              Add New Subject
            </h2>

            <Form {...form}>
              <form onSubmit={form.handleSubmit(handleCreate)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Subject Name</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="e.g., Computer Science"
                          disabled={isPending}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <Button type="submit" disabled={isPending} className="w-full">
                  {isPending ? 'Saving...' : 'Create Subject'}
                </Button>
              </form>
            </Form>
          </div>
        </div>

        {/* Right Column: Subject Cards with Assigned Teachers & CRUD */}
        <div className="lg:col-span-2">
          {subjects.length === 0 ? (
            <div className="rounded-xl border border-dashed border-gray-300 bg-white p-12 text-center text-sm text-gray-500">
              No subjects configured yet. Create your first subject on the left.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {subjects.map((subject) => {
                const isEditing = editingId === subject.id;

                return (
                  <div
                    key={subject.id}
                    className="flex flex-col justify-between rounded-xl border border-gray-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md"
                  >
                    <div>
                      {/* Card Header: Name + Edit/Delete Controls */}
                      <div className="flex items-start justify-between gap-2">
                        {isEditing ? (
                          <div className="flex flex-1 items-center gap-1.5">
                            <Input
                              value={editingName}
                              onChange={(e) => setEditingName(e.target.value)}
                              className="h-8 text-sm"
                              disabled={isPending}
                            />
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-8 w-8 text-green-600 hover:bg-green-50"
                              onClick={() => handleUpdate(subject.id)}
                              disabled={isPending}
                              title="Save"
                            >
                              <Check className="h-4 w-4" />
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-8 w-8 text-gray-500 hover:bg-gray-100"
                              onClick={() => setEditingId(null)}
                              disabled={isPending}
                              title="Cancel"
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                        ) : (
                          <>
                            <div className="flex items-center gap-2">
                              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                                <BookOpen className="h-4 w-4" />
                              </div>
                              <div>
                                <h3 className="font-semibold text-gray-900">
                                  {subject.name}
                                </h3>
                                <p className="text-[11px] text-gray-400">
  Added{' '}
  {new Date(subject.createdAt).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })}
</p>
                              </div>
                            </div>

                            <div className="flex items-center gap-1">
                              <Button
                                size="icon"
                                variant="ghost"
                                className="h-8 w-8 text-gray-500 hover:text-blue-600"
                                onClick={() => startEditing(subject)}
                                disabled={isPending}
                                title="Edit Subject"
                              >
                                <Edit2 className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                size="icon"
                                variant="ghost"
                                className="h-8 w-8 text-gray-500 hover:text-red-600"
                                onClick={() => handleDelete(subject.id, subject.name)}
                                disabled={isPending}
                                title="Delete Subject"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </>
                        )}
                      </div>

                      {/* Assigned Teachers & HODs Section */}
                      <div className="mt-4 border-t border-gray-100 pt-3">
                        <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-gray-500">
                          <Users className="h-3.5 w-3.5" />
                          <span>Assigned Educators ({subject.assignedStaff.length})</span>
                        </div>

                        {subject.assignedStaff.length === 0 ? (
                          <p className="text-xs italic text-gray-400">
                            No Teachers or HODs assigned yet.
                          </p>
                        ) : (
                          <ul className="space-y-1.5">
                            {subject.assignedStaff.map((staff) => (
                              <li
                                key={staff.id}
                                className="flex items-center justify-between rounded-md bg-gray-50 px-2.5 py-1.5 text-xs"
                              >
                                <span className="truncate font-medium text-gray-800">
                                  {staff.fullName}
                                </span>
                                <span
                                  className={`ml-2 shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                    staff.role === 'HOD'
                                      ? 'bg-indigo-100 text-indigo-700'
                                      : 'bg-blue-100 text-blue-700'
                                  }`}
                                >
                                  {staff.role}
                                </span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}