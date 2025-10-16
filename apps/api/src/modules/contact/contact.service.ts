import {
  Injectable,
  InternalServerErrorException,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SES } from '@aws-sdk/client-ses';
import { ContactDto } from './dto/contact.dto';

@Injectable()
export class ContactService {
  private readonly logger = new Logger(ContactService.name);
  private sesClient: SES;
  private supportEmail: string;
  private senderEmail: string;
  private submissionCache = new Map<string, number[]>(); // email -> timestamps[]

  constructor(private configService: ConfigService) {
    const region = this.configService.get<string>(
      'AWS_SES_REGION',
      'us-east-1',
    );
    this.sesClient = new SES({ region });

    this.supportEmail = this.configService.get<string>(
      'SUPPORT_EMAIL',
      'support@asistente-ejecutivo.com',
    );
    this.senderEmail = this.configService.get<string>(
      'SENDER_EMAIL',
      'noreply@asistente-ejecutivo.com',
    );

    // Validate required configuration
    if (!this.supportEmail) {
      this.logger.error('SUPPORT_EMAIL environment variable is required');
      throw new Error('SUPPORT_EMAIL environment variable is required');
    }
  }

  checkRateLimit(email: string): {
    allowed: boolean;
    retryAfterMinutes?: number;
  } {
    const now = Date.now();
    const oneHourAgo = now - 60 * 60 * 1000;

    // Get submissions in last hour
    const submissions = this.submissionCache.get(email) || [];
    const recentSubmissions = submissions.filter((ts) => ts > oneHourAgo);

    if (recentSubmissions.length >= 3) {
      const oldestSubmission = Math.min(...recentSubmissions);
      const retryAfter = Math.ceil(
        (oldestSubmission + 60 * 60 * 1000 - now) / 60000,
      );
      this.logger.warn(
        `Rate limit exceeded for email: ${email}, retry after: ${retryAfter} minutes`,
      );
      return { allowed: false, retryAfterMinutes: retryAfter };
    }

    // Update cache
    recentSubmissions.push(now);
    this.submissionCache.set(email, recentSubmissions);

    // Clean up old entries to prevent memory leaks
    this.cleanupRateLimitCache();

    return { allowed: true };
  }

  private cleanupRateLimitCache(): void {
    const now = Date.now();
    const oneHourAgo = now - 60 * 60 * 1000;

    for (const [email, submissions] of this.submissionCache.entries()) {
      const recentSubmissions = submissions.filter((ts) => ts > oneHourAgo);
      if (recentSubmissions.length === 0) {
        this.submissionCache.delete(email);
      } else {
        this.submissionCache.set(email, recentSubmissions);
      }
    }
  }

  async sendContactEmail(
    contactDto: ContactDto,
  ): Promise<{ success: boolean; message: string }> {
    const { name, email, subject, message, tenant_id } = contactDto;

    // Check rate limiting
    const rateLimitResult = this.checkRateLimit(email);
    if (!rateLimitResult.allowed) {
      throw new HttpException(
        {
          code: 'RATE_LIMIT_EXCEEDED',
          message: `You've reached the maximum number of contact form submissions. Please try again in ${rateLimitResult.retryAfterMinutes} minutes.`,
          details: {
            retry_after_minutes: rateLimitResult.retryAfterMinutes,
          },
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    try {
      const emailSubject = `[Asistente IA] ${subject} - ${email}`;

      const emailHtml = this.generateEmailTemplate({
        name,
        email,
        subject,
        message,
        tenant_id: tenant_id || 'N/A (Unauthenticated)',
        timestamp: new Date().toISOString(),
      });

      const sendEmailCommand = {
        Source: this.senderEmail,
        Destination: {
          ToAddresses: [this.supportEmail],
        },
        Message: {
          Subject: {
            Data: emailSubject,
            Charset: 'UTF-8',
          },
          Body: {
            Html: {
              Data: emailHtml,
              Charset: 'UTF-8',
            },
            Text: {
              Data: this.generatePlainTextEmail({
                name,
                email,
                subject,
                message,
                tenant_id: tenant_id || 'N/A (Unauthenticated)',
                timestamp: new Date().toISOString(),
              }),
              Charset: 'UTF-8',
            },
          },
        },
        ReplyToAddresses: [email],
      };

      // Retry logic: up to 3 attempts with exponential backoff
      for (let attempt = 1; attempt <= 3; attempt++) {
        try {
          const result = await this.sesClient.sendEmail(sendEmailCommand);
          this.logger.log(
            `Email sent successfully for ${email}: ${result.MessageId}`,
          );
          return {
            success: true,
            message: 'Message sent successfully',
          };
        } catch (error: any) {
          this.logger.error(
            `Email send attempt ${attempt} failed for ${email}:`,
            error,
          );

          if (attempt === 3) {
            // Final attempt failed
            this.logger.error(
              `All email send attempts failed for ${email}:`,
              error,
            );
            throw new InternalServerErrorException({
              code: 'EMAIL_SEND_FAILED',
              message:
                'Failed to send message. Please email us directly at: ' +
                this.supportEmail,
            });
          }

          // Exponential backoff: wait 1s, 2s, 4s between retries
          const delay = Math.pow(2, attempt - 1) * 1000;
          await new Promise((resolve) => setTimeout(resolve, delay));
        }
      }

      // This should never be reached, but TypeScript needs it
      throw new InternalServerErrorException(
        'Unexpected error in email sending',
      );
    } catch (error: any) {
      this.logger.error('Contact form submission error:', error);

      // Re-throw HttpException (like rate limit errors) as-is
      if (error instanceof HttpException) {
        throw error;
      }

      // Wrap other errors in InternalServerErrorException
      throw new InternalServerErrorException({
        code: 'EMAIL_SEND_FAILED',
        message:
          'Failed to send message. Please email us directly at: ' +
          this.supportEmail,
      });
    }
  }

  private generateEmailTemplate(data: {
    name: string;
    email: string;
    subject: string;
    message: string;
    tenant_id: string;
    timestamp: string;
  }): string {
    return `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Contact Form Submission</title>
</head>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
  <div style="max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #ddd; border-radius: 8px;">
    <h2 style="color: #4f46e5;">New Contact Form Submission</h2>

    <p><strong>Subject:</strong> ${data.subject}</p>
    <p><strong>From:</strong> ${data.name} (${data.email})</p>
    <p><strong>Tenant ID:</strong> ${data.tenant_id}</p>
    <p><strong>Timestamp:</strong> ${data.timestamp}</p>

    <hr style="border: 1px solid #ddd; margin: 20px 0;">

    <h3>Message:</h3>
    <p style="white-space: pre-wrap;">${data.message}</p>

    <hr style="border: 1px solid #ddd; margin: 20px 0;">

    <p style="font-size: 12px; color: #666;">
      This email was sent from the Asistente Ejecutivo IA contact form.
      Reply directly to ${data.email} to respond to the user.
    </p>
  </div>
</body>
</html>`;
  }

  private generatePlainTextEmail(data: {
    name: string;
    email: string;
    subject: string;
    message: string;
    tenant_id: string;
    timestamp: string;
  }): string {
    return `New Contact Form Submission

Subject: ${data.subject}
From: ${data.name} (${data.email})
Tenant ID: ${data.tenant_id}
Timestamp: ${data.timestamp}

Message:
${data.message}

---
This email was sent from the Asistente Ejecutivo IA contact form.
Reply directly to ${data.email} to respond to the user.`;
  }
}
