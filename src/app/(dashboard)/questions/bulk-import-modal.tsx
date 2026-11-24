'use client';

import { useState, useTransition } from 'react';
import { UploadCloud } from 'lucide-react';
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
import { bulkImportQuestionsAction } from './actions';

export function BulkImportModal() {
  const [isOpen, setIsOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleUpload = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    
    const formData = new FormData(e.currentTarget);
    const file = formData.get('file') as File;
    
    if (!file || file.size === 0) {
      setError('Please select a valid Excel or CSV file.');
      return;
    }

    startTransition(async () => {
      const res = await bulkImportQuestionsAction(formData);
      if (!res.success) {
        setError(res.error || 'Import failed.');
      } else {
        setIsOpen(false);
        alert(res.message); // In production, replace with a toast notification
      }
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
     <DialogTrigger className="inline-flex h-9 items-center justify-center rounded-md border border-gray-200 bg-white px-4 py-2 text-sm font-medium shadow-sm hover:bg-gray-100 hover:text-gray-900 focus:outline-none">
        <UploadCloud className="mr-2 h-4 w-4" /> Import CSV / Excel
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Bulk Import Questions</DialogTitle>
          <DialogDescription>
            Upload your <code>.xlsx</code> or <code>.csv</code> file. Required headers:{' '}
            <strong>
              Subject Name, Type, Difficulty, Content, Option A-D, Correct Answer
            </strong>
            . Optional headers:{' '}
            <strong>Explanation, Time Limit (s), Tags</strong>.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleUpload} className="space-y-4">
          {error && <div className="rounded bg-red-50 p-3 text-sm text-red-600">{error}</div>}
          <Input type="file" name="file" accept=".xlsx, .csv" disabled={isPending} />
          
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setIsOpen(false)} disabled={isPending}>
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? 'Validating & Importing...' : 'Upload & Import'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}