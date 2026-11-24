'use client';

import { useTransition } from 'react';
import { Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { bulkExportQuestionsAction } from './actions';

export function BulkExportButton() {
  const [isPending, startTransition] = useTransition();

  const handleExport = () => {
    startTransition(async () => {
      const res = await bulkExportQuestionsAction();

      // 1. Check failure first so TypeScript narrows `res` to `{ success: false; error: string }`
      if (!res.success) {
        alert(res.error || 'Failed to export questions.');
        return;
      }

      // 2. Now TypeScript knows `res` is `{ success: true; data?: string }`
      if (res.data) {
        const binaryString = window.atob(res.data);
        const bytes = new Uint8Array(binaryString.length);
        for (let i = 0; i < binaryString.length; i++) {
          bytes[i] = binaryString.charCodeAt(i);
        }

        const blob = new Blob([bytes], {
          type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        });
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `MasterO_Question_Bank_Export_${new Date().toISOString().split('T')[0]}.xlsx`;

        document.body.appendChild(link);
        link.click();

        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
      }
    });
  };

  return (
    <Button variant="outline" onClick={handleExport} disabled={isPending}>
      <Download className="mr-2 h-4 w-4" />
      {isPending ? 'Generating File...' : 'Export Data'}
    </Button>
  );
}