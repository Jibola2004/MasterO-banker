import { SupabaseClient } from '@supabase/supabase-js';
import {
  LoginSchema,
  RegisterSchema,
  ForgotPasswordSchema,
  VerifyOtpSchema,
  type LoginInput,
  type RegisterInput,
  type ForgotPasswordInput,
  type VerifyOtpInput,
} from '@/core/schemas/auth.schema';
import { UserRepository } from '@/repositories/user.repository';
import { EmailService } from '@/services/email.service';

export class AuthService {
  private supabase: SupabaseClient;
  private userRepository: UserRepository;
  private emailService: EmailService;

  constructor(
    supabaseClient: SupabaseClient,
    userRepository: UserRepository,
    emailService?: EmailService
  ) {
    this.supabase = supabaseClient;
    this.userRepository = userRepository;
    this.emailService = emailService || new EmailService();
  }

  /**
   * Validates credentials, authenticates via Supabase, and retrieves the user's role.
   */
  async login(input: LoginInput) {
    const validatedData = LoginSchema.safeParse(input);
    if (!validatedData.success) {
      throw new Error(validatedData.error.issues[0].message);
    }

    const { data: authData, error: authError } = await this.supabase.auth.signInWithPassword({
      email: validatedData.data.email,
      password: validatedData.data.password,
    });

    if (authError || !authData.user) {
      throw new Error('Invalid email or password.');
    }

    try {
      const role = await this.userRepository.getUserRole(authData.user.id);

      return {
        user: authData.user,
        role: role || 'Unassigned',
      };
    } catch {
      await this.supabase.auth.signOut();
      throw new Error('Failed to retrieve user permissions.');
    }
  }

  /**
   * Registers a new educator with the default 'Unassigned' role, records their
   * subject of interest, and notifies the HOD(s) of that subject via Resend.
   */
  async register(input: RegisterInput) {
    const validatedData = RegisterSchema.safeParse(input);
    if (!validatedData.success) {
      throw new Error(validatedData.error.issues[0].message);
    }

    const { fullName, email, password, requestedSubjectId } = validatedData.data;

    // 1. Create Supabase Auth user
    const { data: authData, error: signUpError } = await this.supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
        },
      },
    });

    if (signUpError || !authData.user) {
      throw new Error(signUpError?.message || 'Registration failed. Please try again.');
    }

    // 2. Create public profile & assign 'Unassigned' role
    await this.userRepository.createUnassignedUserProfile({
      userId: authData.user.id,
      fullName,
      email,
      requestedSubjectId,
    });

    // 3. Look up HOD(s) for the requested subject and send email notification
    const { subjectName, hodEmails } = await this.userRepository.getHodContactsForSubject(
      requestedSubjectId
    );

    await this.emailService.sendHodApprovalNotification({
      hodEmails,
      applicantName: fullName,
      applicantEmail: email,
      subjectName,
    });

    return {
      user: authData.user,
      requiresEmailVerification: !authData.session,
    };
  }

  /**
   * Sends a password reset OTP / recovery email via Supabase Auth.
   */
  async requestPasswordReset(input: ForgotPasswordInput) {
    const validatedData = ForgotPasswordSchema.safeParse(input);
    if (!validatedData.success) {
      throw new Error(validatedData.error.issues[0].message);
    }

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

    const { error } = await this.supabase.auth.resetPasswordForEmail(
      validatedData.data.email,
      {
        redirectTo: `${appUrl}/verify-otp?type=recovery&email=${encodeURIComponent(
          validatedData.data.email
        )}`,
      }
    );

    if (error) {
      throw new Error(error.message || 'Failed to send password reset email.');
    }
  }

  /**
   * Verifies a 6-digit OTP token for signup confirmation or password recovery.
   */
  async verifyOtp(input: VerifyOtpInput) {
    const validatedData = VerifyOtpSchema.safeParse(input);
    if (!validatedData.success) {
      throw new Error(validatedData.error.issues[0].message);
    }

    const { email, token, type } = validatedData.data;

    const { data, error } = await this.supabase.auth.verifyOtp({
      email,
      token,
      type,
    });

    if (error || !data.user) {
      throw new Error(error?.message || 'Invalid or expired OTP code.');
    }

    const role = await this.userRepository.getUserRole(data.user.id);

    return {
      user: data.user,
      role: role || 'Unassigned',
    };
  }

  /**
   * Logs the current user out.
   */
  async logout() {
    const { error } = await this.supabase.auth.signOut();
    if (error) {
      throw new Error('Failed to log out.');
    }
  }
}