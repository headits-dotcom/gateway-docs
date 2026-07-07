import nodemailer, { Transporter } from 'nodemailer';
import { env } from '../config/env';
import { logger } from '../config/logger';

let transporter: Transporter | null = null;

function getTransporter(): Transporter | null {
  if (!env.EMAIL_NOTIFICATIONS_ENABLED || !env.SMTP_HOST) return null;

  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_SECURE,
      auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASSWORD } : undefined,
    });
  }
  return transporter;
}

interface SendEmailParams {
  to: string | string[];
  subject: string;
  html: string;
}

/**
 * Sends an email if EMAIL_NOTIFICATIONS_ENABLED and SMTP settings are configured.
 * Silently no-ops otherwise (in-app notifications always work regardless of this).
 * Never throws — a failed email must never break the calling request.
 */
export async function sendEmail(params: SendEmailParams): Promise<void> {
  const client = getTransporter();
  if (!client) return;

  try {
    await client.sendMail({
      from: `"${env.SMTP_FROM_NAME}" <${env.SMTP_FROM_EMAIL}>`,
      to: params.to,
      subject: params.subject,
      html: params.html,
    });
  } catch (err) {
    logger.error({ err }, 'Failed to send email notification');
  }
}

export function documentPublishedEmail(params: { title: string; url: string; departmentName?: string }) {
  return {
    subject: `New document published: ${params.title}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto;">
        <h2 style="color:#1f47e6;">Gateway Docs</h2>
        <p>A new document has been published${params.departmentName ? ` in <strong>${params.departmentName}</strong>` : ''}:</p>
        <p style="font-size:16px; font-weight:600;">${params.title}</p>
        <a href="${params.url}" style="display:inline-block; margin-top:12px; padding:10px 20px; background:#3366ff; color:#fff; text-decoration:none; border-radius:6px;">
          View Document
        </a>
        <p style="margin-top:24px; font-size:12px; color:#888;">
          Gateway Group of Institutions — Institutional Document Management System
        </p>
      </div>
    `,
  };
}
