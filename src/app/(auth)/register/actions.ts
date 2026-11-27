'use server';

import { redirect } from 'next/navigation';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { UserRepository } from '@/repositories/user.repository';
import { AuthService } from '@/services/auth.service';
import {
  RegisterSchema,
  ForgotPasswordSchema,
  VerifyOtpSchema,
  ResetPasswordSchema,
  type RegisterInput,
  type ForgotPasswordInput,
  type VerifyOtpInput,
  type ResetPasswordInput,
} from '@/core/schemas/auth.schema';
import type { ActionResponse } from '@/core/types/action-response';

export async function registerEducatorAction(
  formData: RegisterInput
): Promise<ActionResponse> {
  const validatedFields = RegisterSchema.safeParse(formData);

  if (!validatedFields.success) {
    return { success: false, error: validatedFields.error.issues[0].message };
  }

  let requiresVerification = false;
  const email = validatedFields.data.email;

  try {
    const supabase = await createServerSupabaseClient();
    const userRepository = new UserRepository(supabase);
    const authService = new AuthService(supabase, userRepository);

    const result = await authService.register(validatedFields.data);
    requiresVerification = result.requiresEmailVerification;
  } catch (error: any) {
    return {
      success: false,
      error: error.message || 'Registration failed. Please try again.',
    };
  }

  if (requiresVerification) {
    redirect(`/verify-otp?type=signup&email=${encodeURIComponent(email)}`);
  }

  redirect('/pending-approval?registered=true');
}

export async function requestPasswordResetAction(
  formData: ForgotPasswordInput
): Promise<ActionResponse> {
  const validatedFields = ForgotPasswordSchema.safeParse(formData);

  if (!validatedFields.success) {
    return { success: false, error: validatedFields.error.issues[0].message };
  }

  try {
    const supabase = await createServerSupabaseClient();
    const userRepository = new UserRepository(supabase);
    const authService = new AuthService(supabase, userRepository);

    await authService.requestPasswordReset(validatedFields.data);

    return {
      success: true,
      message: 'Verification code sent. Please check your email inbox.',
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || 'Failed to send reset instructions.',
    };
  }
}

export async function verifyOtpAction(
  formData: VerifyOtpInput
): Promise<ActionResponse> {
  const validatedFields = VerifyOtpSchema.safeParse(formData);

  if (!validatedFields.success) {
    return { success: false, error: validatedFields.error.issues[0].message };
  }

  let redirectPath = '/pending-approval';

  try {
    const supabase = await createServerSupabaseClient();
    const userRepository = new UserRepository(supabase);
    const authService = new AuthService(supabase, userRepository);

    const { role } = await authService.verifyOtp(validatedFields.data);

    if (validatedFields.data.type === 'recovery') {
      redirectPath = '/reset-password';
    } else if (role === 'Superuser' || role === 'Admin') {
      redirectPath = '/admin';
    } else if (role === 'HOD') {
      redirectPath = '/hod';
    } else if (role === 'Teacher') {
      redirectPath = '/questions';
    } else {
      redirectPath = '/pending-approval';
    }
  } catch (error: any) {
    return {
      success: false,
      error: error.message || 'OTP verification failed.',
    };
  }

  redirect(redirectPath);
}

export async function resetPasswordAction(
  formData: ResetPasswordInput
): Promise<ActionResponse> {
  const validatedFields = ResetPasswordSchema.safeParse(formData);

  if (!validatedFields.success) {
    return { success: false, error: validatedFields.error.issues[0].message };
  }

  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return {
        success: false,
        error: 'Your recovery session has expired. Please request a new code.',
      };
    }

    const { error } = await supabase.auth.updateUser({
      password: validatedFields.data.password,
    });

    if (error) {
      return { success: false, error: error.message };
    }

    await supabase.auth.signOut();
  } catch (error: any) {
    return {
      success: false,
      error: error.message || 'Failed to update password.',
    };
  }

  redirect('/login');
}