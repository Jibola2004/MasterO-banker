'use server';

import { redirect } from 'next/navigation';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { UserRepository } from '@/repositories/user.repository';
import { AuthService } from '@/services/auth.service';
import { LoginInput, LoginSchema } from '@/core/schemas/auth.schema';

export async function loginUserAction(formData: LoginInput) {
  // 1. Initial schema validation (defense in depth)
  const validatedFields = LoginSchema.safeParse(formData);
  
  if (!validatedFields.success) {
    return { error: 'Invalid form data. Please check your inputs.' };
  }

  // 2. Instantiate Dependencies for the Service Layer
  let loginSuccess = false;
  
  try {
    const supabase = await createServerSupabaseClient();
    const userRepository = new UserRepository(supabase);
    const authService = new AuthService(supabase, userRepository);

    // 3. Execute Business Logic
    await authService.login(validatedFields.data);
    loginSuccess = true;
    
  } catch (error: any) {
    // 4. Handle Service Layer Errors
    return { error: error.message || 'An unexpected error occurred during login.' };
  }

  // 5. Redirect upon success (Must be outside the try/catch block)
  if (loginSuccess) {
    redirect('/questions');
  }
}