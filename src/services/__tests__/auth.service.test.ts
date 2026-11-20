import { AuthService } from '../auth.service';

describe('AuthService Unit Tests', () => {
  let service: AuthService;
  let mockSupabase: any;
  let mockUserRepository: any;
  let mockEmailService: any;

  beforeEach(() => {
    mockSupabase = {
      auth: {
        signInWithPassword: jest.fn(),
        signUp: jest.fn(),
        resetPasswordForEmail: jest.fn(),
        verifyOtp: jest.fn(),
        signOut: jest.fn(),
      },
    };

    mockUserRepository = {
      getUserRole: jest.fn(),
      createUnassignedUserProfile: jest.fn(),
      getHodContactsForSubject: jest.fn(),
    };

    mockEmailService = {
      sendHodApprovalNotification: jest.fn().mockResolvedValue(undefined),
    };

    service = new AuthService(mockSupabase, mockUserRepository, mockEmailService);
  });

  describe('login', () => {
    it('successfully logs in and retrieves the user role', async () => {
      mockSupabase.auth.signInWithPassword.mockResolvedValue({
        data: { user: { id: 'user-123' } },
        error: null,
      });
      mockUserRepository.getUserRole.mockResolvedValue('Admin');

      const result = await service.login({
        email: 'teacher@school.edu',
        password: 'securepassword123',
      });

      expect(result).toEqual({ user: { id: 'user-123' }, role: 'Admin' });
      expect(mockSupabase.auth.signInWithPassword).toHaveBeenCalledTimes(1);
      expect(mockUserRepository.getUserRole).toHaveBeenCalledWith('user-123');
    });

    it('defaults role to Unassigned if getUserRole returns null', async () => {
      mockSupabase.auth.signInWithPassword.mockResolvedValue({
        data: { user: { id: 'user-123' } },
        error: null,
      });
      mockUserRepository.getUserRole.mockResolvedValue(null);

      const result = await service.login({
        email: 'new@school.edu',
        password: 'securepassword123',
      });

      expect(result.role).toBe('Unassigned');
    });

    it('throws a Zod validation error for a malformed email before calling Supabase', async () => {
      await expect(
        service.login({ email: 'not-an-email', password: 'securepassword123' })
      ).rejects.toThrow('Please enter a valid email address.');

      expect(mockSupabase.auth.signInWithPassword).not.toHaveBeenCalled();
    });

    it('forces a logout if the custom role fetch fails', async () => {
      mockSupabase.auth.signInWithPassword.mockResolvedValue({
        data: { user: { id: 'user-123' } },
        error: null,
      });
      mockUserRepository.getUserRole.mockRejectedValue(new Error('Database timeout'));

      await expect(
        service.login({ email: 'teacher@school.edu', password: 'securepassword123' })
      ).rejects.toThrow('Failed to retrieve user permissions.');

      expect(mockSupabase.auth.signOut).toHaveBeenCalledTimes(1);
    });
  });

  describe('register', () => {
    const validRegisterInput = {
      fullName: 'Ada Lovelace',
      email: 'ada@school.edu',
      password: 'password123',
      requestedSubjectId: '123e4567-e89b-12d3-a456-426614174000',
    };

    it('registers user as Unassigned, stores requested subject, and notifies HOD via email', async () => {
      mockSupabase.auth.signUp.mockResolvedValue({
        data: { user: { id: 'new-user-1' }, session: null },
        error: null,
      });
      mockUserRepository.createUnassignedUserProfile.mockResolvedValue(undefined);
      mockUserRepository.getHodContactsForSubject.mockResolvedValue({
        subjectName: 'Computer Science',
        hodEmails: ['hod.cs@school.edu'],
      });

      const result = await service.register(validRegisterInput);

      expect(mockSupabase.auth.signUp).toHaveBeenCalledTimes(1);
      expect(mockUserRepository.createUnassignedUserProfile).toHaveBeenCalledWith({
        userId: 'new-user-1',
        fullName: 'Ada Lovelace',
        email: 'ada@school.edu',
        requestedSubjectId: validRegisterInput.requestedSubjectId,
      });
      expect(mockEmailService.sendHodApprovalNotification).toHaveBeenCalledWith({
        hodEmails: ['hod.cs@school.edu'],
        applicantName: 'Ada Lovelace',
        applicantEmail: 'ada@school.edu',
        subjectName: 'Computer Science',
      });
      expect(result).toEqual({
        user: { id: 'new-user-1' },
        requiresEmailVerification: true,
      });
    });

    it('rejects registration when subject ID is not a valid UUID', async () => {
      await expect(
        service.register({
          ...validRegisterInput,
          requestedSubjectId: 'invalid-uuid',
        })
      ).rejects.toThrow('Please select a valid subject of interest.');

      expect(mockSupabase.auth.signUp).not.toHaveBeenCalled();
    });
  });

  describe('requestPasswordReset', () => {
    it('sends password reset email for valid address', async () => {
      mockSupabase.auth.resetPasswordForEmail.mockResolvedValue({ error: null });

      await expect(
        service.requestPasswordReset({ email: 'ada@school.edu' })
      ).resolves.toBeUndefined();

      expect(mockSupabase.auth.resetPasswordForEmail).toHaveBeenCalledTimes(1);
    });
  });

  describe('verifyOtp', () => {
    it('verifies OTP token and returns user with role', async () => {
      mockSupabase.auth.verifyOtp.mockResolvedValue({
        data: { user: { id: 'user-123' } },
        error: null,
      });
      mockUserRepository.getUserRole.mockResolvedValue('Unassigned');

      const result = await service.verifyOtp({
        email: 'ada@school.edu',
        token: '123456',
        type: 'signup',
      });

      expect(result).toEqual({ user: { id: 'user-123' }, role: 'Unassigned' });
    });

    it('throws error when OTP verification fails', async () => {
      mockSupabase.auth.verifyOtp.mockResolvedValue({
        data: { user: null },
        error: { message: 'Token has expired' },
      });

      await expect(
        service.verifyOtp({
          email: 'ada@school.edu',
          token: '000000',
          type: 'signup',
        })
      ).rejects.toThrow('Token has expired');
    });
  });
});