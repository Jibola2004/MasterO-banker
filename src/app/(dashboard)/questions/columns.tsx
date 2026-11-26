'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { ColumnDef } from '@tanstack/react-table';
import {
  MoreHorizontal,
  Trash,
  Edit,
  CheckCircle,
  XCircle,
  Flag,
  Eye,
  Send,
  Clock,
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuGroup,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  deleteQuestionAction,
  updateQuestionStatusAction,
  reviewQuestionAction,
  toggleFlagQuestionAction,
} from './actions';

export type QuestionTableRow = {
  id: string;
  subjectId?: string;
  type: string;
  difficulty: string;
  status: string;
  isFlagged: boolean;
  createdAt: string;
  subjectName: string;
  topicName: string;
  subTopicName: string;
  tags: string[];
  contentPreview: string;
  answer: string;
  explanationPreview: string;
  durationSeconds: number;
  authorName: string;
};

const ActionCell = ({ question }: { question: QuestionTableRow }) => {
  const router = useRouter();
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [isPending, startTransition] = useTransition();

  const handleDelete = () => {
    setShowDeleteDialog(false);
    startTransition(async () => {
      const res = await deleteQuestionAction(question.id);
      if (!res.success) alert(res.error);
    });
  };

  const handleSubmitForReview = () => {
    startTransition(async () => {
      const res = await updateQuestionStatusAction(question.id, 'pending');
      if (!res.success) alert(res.error);
    });
  };

  const handleReview = (decision: 'approved' | 'rejected') => {
    startTransition(async () => {
      const res = await reviewQuestionAction(question.id, decision);
      if (!res.success) alert(res.error);
    });
  };

  const handleToggleFlag = () => {
    startTransition(async () => {
      const res = await toggleFlagQuestionAction(question.id, !question.isFlagged);
      if (!res.success) alert(res.error);
    });
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger className="flex h-8 w-8 items-center justify-center rounded-md border border-gray-200 bg-white text-gray-600 hover:bg-gray-100 focus:outline-none">
          <span className="sr-only">Open menu</span>
          <MoreHorizontal className="h-4 w-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuGroup>
            <DropdownMenuLabel>Actions</DropdownMenuLabel>
            <DropdownMenuItem onClick={() => navigator.clipboard.writeText(question.id)}>
              Copy Question ID
            </DropdownMenuItem>
          </DropdownMenuGroup>

          <DropdownMenuSeparator />

          <DropdownMenuItem
            className="cursor-pointer"
            onClick={() => router.push(`/questions/${question.id}`)}
          >
            <Eye className="mr-2 h-4 w-4" /> View Content
          </DropdownMenuItem>

          <DropdownMenuItem
            className="cursor-pointer"
            onClick={() => router.push(`/questions/editor?id=${question.id}`)}
          >
            <Edit className="mr-2 h-4 w-4" /> Edit Content
          </DropdownMenuItem>

          {question.status === 'draft' && (
            <DropdownMenuItem
              className="cursor-pointer text-blue-600"
              onClick={handleSubmitForReview}
              disabled={isPending}
            >
              <Send className="mr-2 h-4 w-4" /> Submit for Review
            </DropdownMenuItem>
          )}

          {question.status !== 'approved' && (
            <DropdownMenuItem
              className="cursor-pointer text-emerald-700"
              onClick={() => handleReview('approved')}
              disabled={isPending}
            >
              <CheckCircle className="mr-2 h-4 w-4" /> Approve Question
            </DropdownMenuItem>
          )}

          {question.status !== 'rejected' && (
            <DropdownMenuItem
              className="cursor-pointer text-amber-700"
              onClick={() => handleReview('rejected')}
              disabled={isPending}
            >
              <XCircle className="mr-2 h-4 w-4" /> Reject Question
            </DropdownMenuItem>
          )}

          <DropdownMenuItem
            className="cursor-pointer text-orange-600"
            onClick={handleToggleFlag}
            disabled={isPending}
          >
            <Flag className="mr-2 h-4 w-4" />
            {question.isFlagged ? 'Clear Review Flag' : 'Flag for Review'}
          </DropdownMenuItem>

          <DropdownMenuSeparator />

          <DropdownMenuItem
            className="cursor-pointer text-red-600 focus:bg-red-50 focus:text-red-700"
            onSelect={(e) => {
              e.preventDefault();
              setShowDeleteDialog(true);
            }}
          >
            <Trash className="mr-2 h-4 w-4" /> Delete Question
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action will permanently delete the question from the database. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                handleDelete();
              }}
              className="bg-red-600 hover:bg-red-700"
              disabled={isPending}
            >
              {isPending ? 'Deleting...' : 'Delete'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

export const columns: ColumnDef<QuestionTableRow>[] = [
  {
    accessorKey: 'subjectName',
    header: 'Subject',
  },
  {
    accessorKey: 'topicName',
    header: 'Topic',
    cell: ({ row }) => (
      <span className="text-sm text-gray-700">{row.getValue('topicName')}</span>
    ),
  },
  {
    accessorKey: 'subTopicName',
    header: 'Subtopic',
    cell: ({ row }) => (
      <span className="text-sm text-gray-600">{row.getValue('subTopicName')}</span>
    ),
  },
  {
    accessorKey: 'contentPreview',
    header: 'Question Content',
    cell: ({ row }) => {
      const text = row.getValue('contentPreview') as string;
      return (
        <div className="max-w-[260px] truncate text-sm text-gray-900" title={text}>
          {text}
        </div>
      );
    },
  },
  {
    accessorKey: 'type',
    header: 'Type',
    cell: ({ row }) => {
      const type = row.getValue('type') as string;
      const formatted =
        type === 'mcq'
          ? 'Multiple Choice'
          : type === 'true_false'
            ? 'True/False'
            : type === 'short_answer'
              ? 'Short Answer':
              type === 'theory'?
              'Theory / Essay'
              : type;
      return <span className="font-medium">{formatted}</span>;
    },
  },
  {
    accessorKey: 'answer',
    header: 'Answer',
    cell: ({ row }) => {
      const ans = row.getValue('answer') as string;
      return (
        <div
          className="max-w-[180px] truncate text-sm font-medium text-emerald-700"
          title={ans}
        >
          {ans}
        </div>
      );
    },
  },
  {
    accessorKey: 'explanationPreview',
    header: 'Explanation',
    cell: ({ row }) => {
      const exp = row.getValue('explanationPreview') as string;
      return (
        <div className="max-w-[220px] truncate text-xs text-gray-600" title={exp}>
          {exp}
        </div>
      );
    },
  },
  {
    accessorKey: 'durationSeconds',
    header: 'Duration',
    cell: ({ row }) => {
      const seconds = row.getValue('durationSeconds') as number;
      return (
        <span className="inline-flex items-center gap-1 rounded bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700">
          <Clock className="h-3 w-3" />
          {seconds}s
        </span>
      );
    },
  },
  {
    accessorKey: 'tags',
    header: 'Tags',
    cell: ({ row }) => {
      const tags = (row.getValue('tags') as string[]) || [];
      if (tags.length === 0) return <span className="text-xs text-gray-400">—</span>;
      return (
        <div className="flex max-w-[180px] flex-wrap gap-1">
          {tags.map((tag, idx) => (
            <span
              key={`${tag}-${idx}`}
              className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-700"
            >
              {tag}
            </span>
          ))}
        </div>
      );
    },
  },
  {
    accessorKey: 'difficulty',
    header: 'Difficulty',
    cell: ({ row }) => {
      const difficulty = row.getValue('difficulty') as string;
      const colors: Record<string, string> = {
        easy: 'bg-green-100 text-green-800',
        medium: 'bg-yellow-100 text-yellow-800',
        hard: 'bg-red-100 text-red-800',
      };
      return (
        <span
          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
            colors[difficulty] || 'bg-gray-100 text-gray-800'
          }`}
        >
          {difficulty}
        </span>
      );
    },
  },
  {
    accessorKey: 'status',
    header: 'Status',
    cell: ({ row }) => {
      const status = row.getValue('status') as string;
      const isFlagged = row.original.isFlagged;

      const statusBadge: Record<string, string> = {
        approved: 'bg-emerald-100 text-emerald-800',
        pending: 'bg-amber-100 text-amber-800',
        rejected: 'bg-rose-100 text-rose-800',
        draft: 'bg-slate-100 text-slate-700',
      };

      return (
        <div className="flex items-center space-x-2">
          <span
            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
              statusBadge[status] || 'bg-gray-100 text-gray-700'
            }`}
          >
            {status}
          </span>
          {isFlagged && (
            <span className="inline-flex rounded bg-red-100 px-2 py-0.5 text-xs font-medium text-red-800">
              Flagged
            </span>
          )}
        </div>
      );
    },
  },
  {
    accessorKey: 'authorName',
    header: 'Author',
  },
  {
    accessorKey: 'createdAt',
    header: 'Date Created',
    cell: ({ row }) => {
      return new Date(row.getValue('createdAt')).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });
    },
  },
  {
    id: 'actions',
    cell: ({ row }) => <ActionCell question={row.original} />,
  },
];