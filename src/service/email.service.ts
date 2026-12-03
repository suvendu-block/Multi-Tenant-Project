import { Resend } from "resend";

interface EmailConfig {
  apiKey: string;
  from: string;
}

interface EmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

class EmailService {
  private resend: Resend | null = null;
  private config: EmailConfig | null = null;
  private initialized = false;

  initialize() {
    if (this.initialized) return;

    const apiKey = process.env.RESEND_API_KEY;
    const from = process.env.RESEND_FROM || "noreply@example.com";

    if (apiKey) {
      this.config = { apiKey, from };
      this.resend = new Resend(apiKey);
      this.initialized = true;
    }
  }

  async sendEmail(options: EmailOptions): Promise<boolean> {
    this.initialize();

    if (!this.resend || !this.config) {
      console.log("[Email] Resend not configured, skipping email send");
      console.log("[Email] Would send to:", options.to, "Subject:", options.subject);
      return false;
    }

    try {
      const result = await this.resend.emails.send({
        from: this.config.from,
        to: options.to,
        subject: options.subject,
        html: options.html,
        ...(options.text !== undefined ? { text: options.text } : {}),
      });
      console.log("[Email] Sent via Resend:", result.data?.id, "to:", options.to);
      return true;
    } catch (error) {
      console.error("[Email] Resend failed:", error);
      return false;
    }
  }

  async sendNotificationEmail(
    userEmail: string,
    userName: string,
    notificationType: string,
    title: string,
    message: string,
    actionUrl?: string
  ): Promise<boolean> {
    const html = this.buildNotificationEmail(userName, title, message, actionUrl);
    return this.sendEmail({
      to: userEmail,
      subject: title,
      html,
      text: message,
    });
  }

  private buildNotificationEmail(
    userName: string,
    title: string,
    message: string,
    actionUrl?: string
  ): string {
    return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
  <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; border-radius: 12px 12px 0 0;">
    <h1 style="color: white; margin: 0; font-size: 24px;">${title}</h1>
  </div>
  <div style="background: #f8f9fa; padding: 30px; border-radius: 0 0 12px 12px; border: 1px solid #e9ecef; border-top: none;">
    <p style="font-size: 16px;">Hi ${userName},</p>
    <p style="font-size: 15px; color: #495057;">${message}</p>
    ${actionUrl ? `
    <div style="text-align: center; margin: 30px 0;">
      <a href="${actionUrl}" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; display: inline-block;">View Details</a>
    </div>
    ` : ""}
    <hr style="border: none; border-top: 1px solid #e9ecef; margin: 30px 0;">
    <p style="font-size: 12px; color: #868e96;">If you didn't expect this notification, you can ignore this email.</p>
    <p style="font-size: 12px; color: #868e96;">&copy; ${new Date().getFullYear()} Your App. All rights reserved.</p>
  </div>
</body>
</html>
    `.trim();
  }

  isConfigured(): boolean {
    return !!this.resend;
  }
}

export const emailService = new EmailService();