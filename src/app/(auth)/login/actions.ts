'use server';

import { redirect } from 'next/navigation';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { UserRepository } from '@/repositories/user.repository';
import { AuthService } from '@/services/auth.service';
import { LoginInput, LoginSchema } from '@/core/schemas/auth.schema';
import type { ActionResponse } from '@/core/types/action-response';

export async function loginUserAction(formData: LoginInput): Promise<ActionResponse> {
  const validatedFields = LoginSchema.safeParse(formData);

  if (!validatedFields.success) {
    return { success: false, error: validatedFields.error.issues[0].message };
  }

  let redirectPath = '/pending-approval';

  try {
    const supabase = await createServerSupabaseClient();
    const userRepository = new UserRepository(supabase);
    const authService = new AuthService(supabase, userRepository);

    const { role } = await authService.login(validatedFields.data);

    if (role === 'Superuser' || role === 'Admin') {
      redirectPath = '/admin';
    } else if (role === 'HOD') {
      redirectPath = '/hod';
    } else if (role === 'Teacher') {
      redirectPath = '/questions';
    } else {
      redirectPath = '/pending-approval';
    }
  } catch (error: any) {
    return { success: false, error: error.message || 'An unexpected error occurred during login.' };
  }

  redirect(redirectPath);
}

export async function logoutUserAction(): Promise<void> {
  const supabase = await createServerSupabaseClient();
  const userRepository = new UserRepository(supabase);
  const authService = new AuthService(supabase, userRepository);

  await authService.logout();
  redirect('/login');
}