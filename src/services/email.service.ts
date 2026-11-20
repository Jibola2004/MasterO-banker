import { Resend } from 'resend';

export class EmailService {
  private resend: Resend | null;
  private fromEmail: string;
  private appUrl: string;

  constructor() {
    const apiKey = process.env.RESEND_API_KEY;
    this.resend = apiKey ? new Resend(apiKey) : null;
    this.fromEmail = process.env.RESEND_FROM_EMAIL || 'onboarding@resend.dev';
    this.appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
  }

  /**
   * Notifies the HOD(s) of a subject when a new Unassigned user registers with interest in that subject.
   */
  async sendHodApprovalNotification(params: {
    hodEmails: string[];
    applicantName: string;
    applicantEmail: string;
    subjectName: string;
  }): Promise<void> {
    const { hodEmails, applicantName, applicantEmail, subjectName } = params;

    if (!hodEmails || hodEmails.length === 0) {
      console.warn(`[EmailService] No HOD assigned to subject "${subjectName}". Skipping email notification.`);
      return;
    }

    if (!this.resend) {
      console.warn('[EmailService] RESEND_API_KEY is missing. Skipping email delivery.');
      return;
    }

    try {
      await this.resend.emails.send({
        from: `MasterO Banker <${this.fromEmail}>`,
        to: hodEmails,
        subject: `New Teacher Application for ${subjectName} – Action Required`,
        html: `
          <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; color: #1e293b;">
            <h2 style="color: #0f172a;">New Educator Registration Pending Approval</h2>
            <p>A new user has registered on <strong>MasterO Banker</strong> and requested to join your department.</p>
            <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; margin: 20px 0;">
              <p style="margin: 4px 0;"><strong>Applicant Name:</strong> ${applicantName}</p>
              <p style="margin: 4px 0;"><strong>Email:</strong> ${applicantEmail}</p>
              <p style="margin: 4px 0;"><strong>Subject of Interest:</strong> ${subjectName}</p>
              <p style="margin: 4px 0;"><strong>Current Status:</strong> Unassigned (Pending Approval)</p>
            </div>
            <p>Please review and approve this educator in your HOD Panel to grant them Teacher access:</p>
            <a href="${this.appUrl}/hod" style="display: inline-block; background-color: #2563eb; color: #ffffff; text-decoration: none; padding: 10px 20px; border-radius: 6px; font-weight: 600;">
              Open HOD Panel
            </a>
          </div>
        `,
      });
    } catch (error) {
      // Log without crashing registration if email delivery fails
      console.error('[EmailService.sendHodApprovalNotification] Failed to send email:', error);
    }
  }
}