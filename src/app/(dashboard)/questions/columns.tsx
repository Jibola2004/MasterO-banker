'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { ColumnDef } from '@tanstack/react-table';
import { MoreHorizontal, Trash, Edit, CheckCircle, Eye } from 'lucide-react';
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
import { deleteQuestionAction, updateQuestionStatusAction } from './actions';

export type QuestionTableRow = {
  id: string;
  type: string;
  difficulty: string;
  status: string;
  isFlagged: boolean;
  createdAt: string;
  subjectName: string;
  authorName: string;
};

// 1. Extract the Action Cell to manage modal state and routing
const ActionCell = ({ question }: { question: QuestionTableRow }) => {
  const router = useRouter();
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [isPending, startTransition] = useTransition();

  const handleDelete = () => {
    // FIX: Close dialog immediately to prevent Radix UI portal unmount bugs (body lock)
    setShowDeleteDialog(false);
    startTransition(async () => {
      const res = await deleteQuestionAction(question.id);
      if (!res.success) alert(res.error);
    });
  };

  const handleStatusUpdate = (e: React.MouseEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await updateQuestionStatusAction(question.id, 'pending');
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
        <DropdownMenuContent align="end">
          <DropdownMenuGroup>
            <DropdownMenuLabel>Actions</DropdownMenuLabel>
            <DropdownMenuItem onClick={() => navigator.clipboard.writeText(question.id)}>
              Copy Question ID
            </DropdownMenuItem>
          </DropdownMenuGroup>
          
          <DropdownMenuSeparator />
          
          {/* View Content Route */}
          <DropdownMenuItem 
            className="cursor-pointer" 
            onClick={() => router.push(`/questions/${question.id}`)}
          >
            <Eye className="mr-2 h-4 w-4" /> View Content
          </DropdownMenuItem>
          
          {/* Edit Content Redirect */}
          <DropdownMenuItem 
            className="cursor-pointer" 
            onClick={() => router.push(`/questions/editor?id=${question.id}`)}
          >
            <Edit className="mr-2 h-4 w-4" /> Edit Content
          </DropdownMenuItem>
          
          {question.status === 'draft' && (
            <DropdownMenuItem 
              className="cursor-pointer text-blue-600"
              onClick={handleStatusUpdate}
              disabled={isPending}
            >
              <CheckCircle className="mr-2 h-4 w-4" /> Submit for Review
            </DropdownMenuItem>
          )}

          <DropdownMenuSeparator />
          
          <DropdownMenuItem 
            className="cursor-pointer text-red-600 focus:bg-red-50 focus:text-red-700"
            onSelect={(e) => {
              e.preventDefault(); // Prevents dropdown from closing prematurely
              setShowDeleteDialog(true);
            }}
          >
            <Trash className="mr-2 h-4 w-4" /> Delete Question
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Custom Delete Modal */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action will permanently delete the question and its associated media from the database. This cannot be undone.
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
    accessorKey: 'type',
    header: 'Type',
    cell: ({ row }) => {
      const type = row.getValue('type') as string;
      const formatted = type === 'mcq' ? 'Multiple Choice' 
                      : type === 'true_false' ? 'True/False' 
                      : type === 'short_answer' ? 'Short Answer' 
                      : type;
      return <span className="font-medium">{formatted}</span>;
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
        <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${colors[difficulty] || 'bg-gray-100 text-gray-800'}`}>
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
      
      return (
        <div className="flex items-center space-x-2">
          <span className="capitalize text-gray-600">{status}</span>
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
        day: 'numeric'
      });
    },
  },
  {
    id: 'actions',
    cell: ({ row }) => <ActionCell question={row.original} />,
  },
];