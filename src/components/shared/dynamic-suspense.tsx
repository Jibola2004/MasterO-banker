import { Suspense, type ReactNode } from 'react';

interface DynamicSuspenseProps {
  children: ReactNode;
  fallback?: ReactNode;
}

export function DynamicSuspense({
  children,
  fallback = (
    <div className="flex min-h-[200px] w-full items-center justify-center p-6 text-sm text-gray-500">
      Loading workspace...
    </div>
  ),
}: DynamicSuspenseProps) {
  return <Suspense fallback={fallback}>{children}</Suspense>;
}