'use client';

import { Button } from '@/components/ui/button';

export function SocialAuthButtons() {
  return (
    <div className="space-y-4">
      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <span className="w-full border-t border-gray-200" />
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-white px-2 text-gray-500">Or continue with</span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Button
          type="button"
          variant="outline"
          disabled
          title="Google SSO coming soon"
          className="w-full cursor-not-allowed opacity-60"
        >
          Google
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled
          title="Microsoft SSO coming soon"
          className="w-full cursor-not-allowed opacity-60"
        >
          Microsoft
        </Button>
      </div>
    </div>
  );
}