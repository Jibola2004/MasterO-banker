import { SupabaseClient } from '@supabase/supabase-js';
import { LoginSchema, LoginInput } from '@/core/schemas/auth.schema';
import { UserRepository } from '@/repositories/user.repository';

export class AuthService {
  private supabase: SupabaseClient;
  private userRepository: UserRepository;

  // Dependency Injection: Pass the client and repository to keep the service testable
  constructor(supabaseClient: SupabaseClient, userRepository: UserRepository) {
    this.supabase = supabaseClient;
    this.userRepository = userRepository;
  }

  /**
   * Validates credentials and logs the user in.
   */
  async login(input: LoginInput) {
    // 1. Validate Input
    const validatedData = LoginSchema.safeParse(input);
    if (!validatedData.success) {
      throw new Error(validatedData.error.issues[0].message);
    }

    // 2. Authenticate with Supabase
    const { data: authData, error: authError } = await this.supabase.auth.signInWithPassword({
      email: validatedData.data.email,
      password: validatedData.data.password,
    });

    if (authError || !authData.user) {
      throw new Error('Invalid email or password.');
    }

    // 3. Fetch the custom role using the Repository layer
    try {
      const role = await this.userRepository.getUserRole(authData.user.id);
      
      return {
        user: authData.user,
        role: role,
      };
    } catch (error) {
      // If fetching the role fails, we should log them out to prevent a zombie session
      await this.supabase.auth.signOut();
      throw new Error('Failed to retrieve user permissions.');
    }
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