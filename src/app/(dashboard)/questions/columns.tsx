'use client';

import { ColumnDef } from '@tanstack/react-table';

// This matches the flat structure returned by QuestionRepository.getQuestionsForTable()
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
      // Forcing a specific locale ('en-US') prevents server/client mismatches
      return new Date(row.getValue('createdAt')).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    },
  },
];