import { AuthService } from '../auth.service';

describe('AuthService Unit Tests', () => {
  let service: AuthService;
  let mockSupabase: any;
  let mockUserRepository: any;

  beforeEach(() => {
    // 1. Mock the Supabase Auth API
    mockSupabase = {
      auth: {
        signInWithPassword: jest.fn(),
        signOut: jest.fn(),
      },
    };
    
    // 2. Mock our custom Data Access Layer
    mockUserRepository = {
      getUserRole: jest.fn(),
    };
    
    // 3. Inject both into the service
    service = new AuthService(mockSupabase, mockUserRepository);
  });

  it('successfully logs in and retrieves the user role', async () => {
    // Arrange
    mockSupabase.auth.signInWithPassword.mockResolvedValue({
      data: { user: { id: 'user-123' } },
      error: null,
    });
    mockUserRepository.getUserRole.mockResolvedValue('Admin');

    // Act
    const result = await service.login({ email: 'teacher@school.edu', password: 'securepassword123' });

    // Assert
    expect(result).toEqual({ user: { id: 'user-123' }, role: 'Admin' });
    expect(mockSupabase.auth.signInWithPassword).toHaveBeenCalledTimes(1);
    expect(mockUserRepository.getUserRole).toHaveBeenCalledWith('user-123');
  });

  it('throws a Zod validation error for a malformed email before calling Supabase', async () => {
    // Act & Assert
    await expect(service.login({ email: 'not-an-email', password: 'securepassword123' }))
      .rejects
      .toThrow('Please enter a valid email address.');

    // Prove defense-in-depth: Supabase is never called if validation fails
    expect(mockSupabase.auth.signInWithPassword).not.toHaveBeenCalled();
  });

  it('forces a logout if the custom role fetch fails', async () => {
    // Arrange: Login succeeds, but database fails to return a role
    mockSupabase.auth.signInWithPassword.mockResolvedValue({
      data: { user: { id: 'user-123' } },
      error: null,
    });
    mockUserRepository.getUserRole.mockRejectedValue(new Error('Database timeout'));

    // Act & Assert
    await expect(service.login({ email: 'teacher@school.edu', password: 'securepassword123' }))
      .rejects
      .toThrow('Failed to retrieve user permissions.');

    // Verify it securely severed the session
    expect(mockSupabase.auth.signOut).toHaveBeenCalledTimes(1);
  });
});