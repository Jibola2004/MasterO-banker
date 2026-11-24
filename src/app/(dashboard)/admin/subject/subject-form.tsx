'use client';

import { useState, useTransition } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { SubjectSchema, type SubjectInput } from '@/core/schemas/taxonomy.schema';
import { addSubjectAction } from './actions';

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

export function SubjectForm() {
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const form = useForm<SubjectInput>({
    resolver: zodResolver(SubjectSchema),
    defaultValues: {
      name: '',
    },
  });

  const onSubmit = (data: SubjectInput) => {
    setError(null);
    setSuccessMsg(null);
    
    startTransition(async () => {
      const result = await addSubjectAction(data);
      
      if (!result.success) {
        setError(result.error);
      } else if (result.success) {
        setSuccessMsg('Subject added successfully!');
        form.reset();
      }
    });
  };

  return (
    <div className="rounded-xl border bg-white p-6 shadow-sm">
      <h3 className="mb-4 text-lg font-semibold text-gray-900">Add New Subject</h3>
      
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          {error && (
            <div className="rounded-md bg-red-50 p-3 text-sm text-red-600">
              {error}
            </div>
          )}
          {successMsg && (
            <div className="rounded-md bg-green-50 p-3 text-sm text-green-600">
              {successMsg}
            </div>
          )}

          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Subject Name</FormLabel>
                <FormControl>
                  <Input 
                    placeholder="e.g., Advanced Mathematics" 
                    disabled={isPending} 
                    {...field} 
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <Button type="submit" disabled={isPending}>
            {isPending ? 'Adding...' : 'Add Subject'}
          </Button>
        </form>
      </Form>
    </div>
  );
}