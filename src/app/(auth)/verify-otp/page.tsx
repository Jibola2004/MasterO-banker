'use client';

import { Suspense, useState, useTransition } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { VerifyOtpSchema, type VerifyOtpInput } from '@/core/schemas/auth.schema';
import { verifyOtpAction } from '../register/actions';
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

function VerifyOtpFormContent() {
  const searchParams = useSearchParams();
  const initialEmail = searchParams.get('email') || '';
  const rawType = searchParams.get('type');
  const initialType: 'signup' | 'recovery' | 'email' =
    rawType === 'recovery' || rawType === 'email' ? rawType : 'signup';

  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const form = useForm<VerifyOtpInput>({
    resolver: zodResolver(VerifyOtpSchema),
    defaultValues: {
      email: initialEmail,
      token: '',
      type: initialType,
    },
  });

  const onSubmit = (data: VerifyOtpInput) => {
    setError(null);
    startTransition(async () => {
      const result = await verifyOtpAction(data);
      if (result && !result.success) {
        setError(result.error);
      }
    });
  };

  return (
    <div className="w-full max-w-md space-y-6 rounded-xl bg-white p-8 shadow-md">
      <div className="text-center">
        <h2 className="text-2xl font-bold tracking-tight text-gray-900">
          Verify One-Time Passcode
        </h2>
        <p className="mt-2 text-sm text-gray-600">
          Enter the 6-digit verification code sent to your email
        </p>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
          {error && (
            <div className="rounded-md bg-red-50 p-3 text-sm text-red-600">
              {error}
            </div>
          )}

          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Email Address</FormLabel>
                <FormControl>
                  <Input
                    placeholder="educator@school.edu"
                    type="email"
                    disabled={isPending}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="token"
            render={({ field }) => (
              <FormItem>
                <FormLabel>6-Digit Verification Code</FormLabel>
                <FormControl>
                  <Input
                    placeholder="123456"
                    maxLength={8}
                    disabled={isPending}
                    className="text-center tracking-widest text-lg font-mono"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <Button type="submit" className="w-full" disabled={isPending}>
            {isPending ? 'Verifying...' : 'Verify Code'}
          </Button>
        </form>
      </Form>

      <p className="text-center text-sm text-gray-600">
        <Link href="/login" className="font-medium text-blue-600 hover:underline">
          Return to Sign in
        </Link>
      </p>
    </div>
  );
}

export default function VerifyOtpPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 p-4">
      <Suspense fallback={<div className="text-sm text-gray-500">Loading verification form...</div>}>
        <VerifyOtpFormContent />
      </Suspense>
    </div>
  );
}