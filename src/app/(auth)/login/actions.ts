'use server';

import { redirect } from 'next/navigation';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { UserRepository } from '@/repositories/user.repository';
import { AuthService } from '@/services/auth.service';
import { LoginInput, LoginSchema } from '@/core/schemas/auth.schema';
import type { ActionResponse } from '@/core/types/action-response';

export async function loginUserAction(formData: LoginInput): Promise<ActionResponse> {
  // 1. Initial schema validation (defense in depth)
  const validatedFields = LoginSchema.safeParse(formData);
  
  if (!validatedFields.success) {
    return { success: false, error: 'Invalid form data. Please check your inputs.' };
  }
  
  try {
    // 2. Instantiate Dependencies
    const supabase = await createServerSupabaseClient();
    const userRepository = new UserRepository(supabase);
    const authService = new AuthService(supabase, userRepository);

    // 3. Execute Business Logic
    await authService.login(validatedFields.data);
    
  } catch (error: any) {
    // 4. Handle Service Layer Errors (Exits the function on failure)
    return { success: false, error: error.message || 'An unexpected error occurred during login.' };
  }

  // 5. Redirect upon success
  // We only reach this line if the try block succeeds. 
  // 'redirect' throws an internal Next.js error, which satisfies TypeScript's return requirement.
  redirect('/questions');
}