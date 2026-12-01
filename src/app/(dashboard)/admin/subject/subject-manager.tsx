'use client';

import { useMemo, useState, useTransition } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  Edit2,
  Filter,
  LayoutGrid,
  List,
  Plus,
  Search,
  Trash2,
  Users,
  X,
} from 'lucide-react';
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

type StaffFilter = 'all' | 'has_hod' | 'missing_hod' | 'has_teachers' | 'unassigned';
type ViewMode = 'grid' | 'list';

export function SubjectManager({ subjects }: { subjects: SubjectWithStaff[] }) {
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  // Inline edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState<string>('');

  // Search, filter, view mode & accordion expansion state
  const [searchQuery, setSearchQuery] = useState('');
  const [staffFilter, setStaffFilter] = useState<StaffFilter>('all');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  const form = useForm<SubjectInput>({
    resolver: zodResolver(SubjectSchema),
    defaultValues: { name: '' },
  });

  const toggleAccordion = (subjectId: string) => {
    setExpandedIds((prev) => ({
      ...prev,
      [subjectId]: !prev[subjectId],
    }));
  };

  const filteredSubjects = useMemo(() => {
    return subjects.filter((subject) => {
      const matchesSearch = subject.name
        .toLowerCase()
        .includes(searchQuery.trim().toLowerCase());
      if (!matchesSearch) return false;

      const hasHod = subject.assignedStaff.some((s) => s.role === 'HOD');
      const hasTeacher = subject.assignedStaff.some((s) => s.role === 'Teacher');

      switch (staffFilter) {
        case 'has_hod':
          return hasHod;
        case 'missing_hod':
          return !hasHod;
        case 'has_teachers':
          return hasTeacher;
        case 'unassigned':
          return subject.assignedStaff.length === 0;
        default:
          return true;
      }
    });
  }, [subjects, searchQuery, staffFilter]);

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

  const renderStaffAccordion = (subject: SubjectWithStaff) => {
    const isExpanded = !!expandedIds[subject.id];
    const hodCount = subject.assignedStaff.filter((s) => s.role === 'HOD').length;
    const teacherCount = subject.assignedStaff.filter((s) => s.role === 'Teacher').length;

    return (
      <div className="mt-3 border-t border-gray-100 pt-3">
        <button
          type="button"
          onClick={() => toggleAccordion(subject.id)}
          className="flex w-full items-center justify-between rounded-md bg-gray-50 px-3 py-2 text-left text-xs font-medium text-gray-700 transition-colors hover:bg-gray-100"
        >
          <span className="flex items-center gap-2">
            <Users className="h-3.5 w-3.5 text-gray-500" />
            <span>
              Staff ({subject.assignedStaff.length})
              {subject.assignedStaff.length > 0 && (
                <span className="ml-1.5 text-[11px] text-gray-500">
                  • {hodCount} HOD, {teacherCount} Teacher{teacherCount === 1 ? '' : 's'}
                </span>
              )}
            </span>
          </span>
          {isExpanded ? (
            <ChevronDown className="h-4 w-4 text-gray-500" />
          ) : (
            <ChevronRight className="h-4 w-4 text-gray-500" />
          )}
        </button>

        {isExpanded && (
          <div className="mt-2 space-y-1.5 pl-1">
            {subject.assignedStaff.length === 0 ? (
              <p className="py-1.5 text-xs italic text-gray-400">
                No HOD or Teachers assigned to this subject yet.
              </p>
            ) : (
              subject.assignedStaff.map((staff) => (
                <div
                  key={staff.id}
                  className="flex items-center justify-between rounded-md border border-gray-100 bg-white px-3 py-2 text-xs"
                >
                  <div className="min-w-0 pr-2">
                    <div className="truncate font-medium text-gray-900">
                      {staff.fullName}
                    </div>
                    <div className="truncate text-[11px] text-gray-500">
                      {staff.email}
                    </div>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      staff.role === 'HOD'
                        ? 'bg-indigo-100 text-indigo-700'
                        : 'bg-blue-100 text-blue-700'
                    }`}
                  >
                    {staff.role}
                  </span>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    );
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

      {/* 1. Full-Width Top Create Subject Bar (Input + Button on Same Line) */}
      <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(handleCreate)}
            className="flex flex-col gap-3 sm:flex-row sm:items-start"
          >
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem className="flex-1">
                  <FormControl>
                    <Input
                      placeholder="Enter new subject name (e.g., Computer Science, Economics)..."
                      disabled={isPending}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <Button type="submit" disabled={isPending} className="shrink-0 gap-1.5">
              <Plus className="h-4 w-4" />
              {isPending ? 'Creating...' : 'Create Subject'}
            </Button>
          </form>
        </Form>
      </div>

      {/* 2. Search, Staff Coverage Filter & View Mode Toggle Toolbar */}
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center">
        {/* Search Input */}
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search subjects by name..."
            className="pl-9"
          />
        </div>

        {/* Filter Dropdown + View Toggle */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5">
            <Filter className="h-4 w-4 text-gray-400" />
            <select
              value={staffFilter}
              onChange={(e) => setStaffFilter(e.target.value as StaffFilter)}
              className="h-9 rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-700 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="all">All Subjects ({subjects.length})</option>
              <option value="has_hod">Has Assigned HOD</option>
              <option value="missing_hod">Missing HOD</option>
              <option value="has_teachers">Has Teachers</option>
              <option value="unassigned">No Staff Assigned</option>
            </select>
          </div>

          {/* Grid / List View Switcher */}
          <div className="inline-flex rounded-md border border-gray-200 bg-gray-50 p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                viewMode === 'grid'
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-500 hover:text-gray-800'
              }`}
              title="Card Grid View"
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Grid
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                viewMode === 'list'
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-500 hover:text-gray-800'
              }`}
              title="List View"
            >
              <List className="h-3.5 w-3.5" />
              List
            </button>
          </div>
        </div>
      </div>

      {/* 3. Uniform Subjects Grid or List View */}
      {filteredSubjects.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 bg-white p-12 text-center text-sm text-gray-500">
          {subjects.length === 0
            ? 'No subjects configured yet. Use the bar above to create your first subject.'
            : 'No subjects match your current search or filter criteria.'}
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredSubjects.map((subject) => {
            const isEditing = editingId === subject.id;

            return (
              <div
                key={subject.id}
                className="flex flex-col justify-between rounded-xl border border-gray-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md"
              >
                <div>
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
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                            <BookOpen className="h-4 w-4" />
                          </div>
                          <div>
                            <h3 className="font-semibold text-gray-900">
                              {subject.name}
                            </h3>
                            <p className="text-[11px] text-gray-400">
                              Added {new Date(subject.createdAt).toLocaleDateString()}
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

                  {renderStaffAccordion(subject)}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* List View */
        <div className="divide-y divide-gray-200 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
          {filteredSubjects.map((subject) => {
            const isEditing = editingId === subject.id;

            return (
              <div key={subject.id} className="p-4 transition-colors hover:bg-gray-50/60">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  {isEditing ? (
                    <div className="flex flex-1 max-w-md items-center gap-1.5">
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
                      >
                        <Check className="h-4 w-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8 text-gray-500 hover:bg-gray-100"
                        onClick={() => setEditingId(null)}
                        disabled={isPending}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-3">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                        <BookOpen className="h-4 w-4" />
                      </div>
                      <div>
                        <span className="font-semibold text-gray-900">
                          {subject.name}
                        </span>
                        <span className="ml-3 text-xs text-gray-400">
                          Added {new Date(subject.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  )}

                  {!isEditing && (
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
                  )}
                </div>

                {renderStaffAccordion(subject)}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}