import { EmailService } from '../email.service';
import { Resend } from 'resend';

// Mock the Resend SDK
jest.mock('resend', () => {
  return {
    Resend: jest.fn(),
  };
});

describe('EmailService Unit Tests', () => {
  let mockSend: jest.Mock;
  const originalEnv = process.env;

  beforeEach(() => {
    jest.clearAllMocks();
    process.env = {
      ...originalEnv,
      RESEND_API_KEY: 're_test_123456789',
      RESEND_FROM_EMAIL: 'onboarding@resend.dev',
      NEXT_PUBLIC_APP_URL: 'http://localhost:3000',
    };

    mockSend = jest.fn().mockResolvedValue({ id: 'email-123' });
    (Resend as unknown as jest.Mock).mockImplementation(() => ({
      emails: {
        send: mockSend,
      },
    }));
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  it('sends an approval notification email to assigned HODs with applicant and subject details', async () => {
    const service = new EmailService();

    await service.sendHodApprovalNotification({
      hodEmails: ['hod.math@school.edu', 'hod2.math@school.edu'],
      applicantName: 'Jane Doe',
      applicantEmail: 'jane.doe@school.edu',
      subjectName: 'Mathematics',
    });

    expect(mockSend).toHaveBeenCalledTimes(1);
    expect(mockSend).toHaveBeenCalledWith(
      expect.objectContaining({
        from: 'MasterO Banker <onboarding@resend.dev>',
        to: ['hod.math@school.edu', 'hod2.math@school.edu'],
        subject: 'New Teacher Application for Mathematics – Action Required',
        html: expect.stringContaining('Jane Doe'),
      })
    );
    expect(mockSend.mock.calls[0][0].html).toContain('jane.doe@school.edu');
    expect(mockSend.mock.calls[0][0].html).toContain('Mathematics');
    expect(mockSend.mock.calls[0][0].html).toContain('http://localhost:3000/hod');
  });

  it('skips sending an email if no HOD is assigned to the subject', async () => {
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const service = new EmailService();

    await service.sendHodApprovalNotification({
      hodEmails: [],
      applicantName: 'Jane Doe',
      applicantEmail: 'jane.doe@school.edu',
      subjectName: 'Physics',
    });

    expect(mockSend).not.toHaveBeenCalled();
    expect(warnSpy).toHaveBeenCalledWith(
      expect.stringContaining('No HOD assigned to subject "Physics"')
    );
    warnSpy.mockRestore();
  });

  it('skips sending an email if RESEND_API_KEY is not configured', async () => {
    delete process.env.RESEND_API_KEY;
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const service = new EmailService();

    await service.sendHodApprovalNotification({
      hodEmails: ['hod@school.edu'],
      applicantName: 'Jane Doe',
      applicantEmail: 'jane.doe@school.edu',
      subjectName: 'Chemistry',
    });

    expect(mockSend).not.toHaveBeenCalled();
    expect(warnSpy).toHaveBeenCalledWith(
      expect.stringContaining('RESEND_API_KEY is missing')
    );
    warnSpy.mockRestore();
  });

  it('catches and logs Resend API errors without throwing so user registration is not blocked', async () => {
    mockSend.mockRejectedValueOnce(new Error('Resend rate limit exceeded'));
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    const service = new EmailService();

    await expect(
      service.sendHodApprovalNotification({
        hodEmails: ['hod@school.edu'],
        applicantName: 'Jane Doe',
        applicantEmail: 'jane.doe@school.edu',
        subjectName: 'Biology',
      })
    ).resolves.toBeUndefined();

    expect(errorSpy).toHaveBeenCalledWith(
      '[EmailService.sendHodApprovalNotification] Failed to send email:',
      expect.any(Error)
    );
    errorSpy.mockRestore();
  });
});