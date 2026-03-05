// src/lib/email.ts
import type { NotificationType } from '@/types'

interface SendEmailOptions {
  to: string | string[]
  subject: string
  htmlBody: string
  textBody?: string
}

export async function sendEmail({ to, subject, htmlBody, textBody }: SendEmailOptions) {
  const recipients = Array.isArray(to) ? to : [to]

  const results = await Promise.allSettled(
    recipients.map(async (email) => {
      const res = await fetch('https://api.postmarkapp.com/email', {
        method: 'POST',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json',
          'X-Postmark-Server-Token': process.env.POSTMARK_API_TOKEN!,
        },
        body: JSON.stringify({
          From: process.env.EMAIL_FROM!,
          To: email,
          Subject: subject,
          HtmlBody: htmlBody,
          TextBody: textBody ?? subject,
          MessageStream: 'outbound',
        }),
      })
      if (!res.ok) {
        const err = await res.text()
        throw new Error(`Postmark error for ${email}: ${err}`)
      }
      return email
    })
  )

  return results
}

// ── Email templates ────────────────────────────────────────

export function taskCompletedEmail(opts: {
  taskName: string
  projectName: string
  clientCompany: string
  completedBy: string
  completionNote?: string
  evidenceCount: number
  viewUrl: string
}) {
  const subject = `Task completed: ${opts.taskName} — ${opts.projectName}`
  const htmlBody = `
    <h2>Task Completed</h2>
    <p><strong>Project:</strong> ${opts.clientCompany} — ${opts.projectName}</p>
    <p><strong>Task:</strong> ${opts.taskName}</p>
    <p><strong>Completed by:</strong> ${opts.completedBy}</p>
    ${opts.completionNote ? `<p><strong>Note:</strong> ${opts.completionNote}</p>` : ''}
    ${opts.evidenceCount > 0 ? `<p><strong>Evidence files:</strong> ${opts.evidenceCount} attached</p>` : ''}
    <p><a href="${opts.viewUrl}">View project timeline →</a></p>
  `
  return { subject, htmlBody }
}

export function taskRevertedEmail(opts: {
  taskName: string
  projectName: string
  clientCompany: string
  revertedBy: string
  reason: string
  viewUrl: string
}) {
  const subject = `Task reverted: ${opts.taskName} — ${opts.projectName}`
  const htmlBody = `
    <h2>Task Reverted</h2>
    <p><strong>Project:</strong> ${opts.clientCompany} — ${opts.projectName}</p>
    <p><strong>Task:</strong> ${opts.taskName}</p>
    <p><strong>Reverted by:</strong> ${opts.revertedBy}</p>
    <p><strong>Reason:</strong> ${opts.reason}</p>
    <p><a href="${opts.viewUrl}">View project timeline →</a></p>
  `
  return { subject, htmlBody }
}

export function reminderEmail(opts: {
  type: NotificationType
  taskName: string
  projectName: string
  clientCompany: string
  dueDate: string
  viewUrl: string
  pmName?: string
}) {
  const labels: Record<string, string> = {
    REMINDER_3D_BEFORE: '⏰ Upcoming task due in 3 days',
    REMINDER_DUE: '📅 Task due today',
    REMINDER_3D_OVERDUE: '🚨 Task overdue by 3 days',
  }
  const label = labels[opts.type] ?? 'Task reminder'
  const subject = `${label}: ${opts.taskName} — ${opts.projectName}`
  const htmlBody = `
    <h2>${label}</h2>
    <p><strong>Project:</strong> ${opts.clientCompany} — ${opts.projectName}</p>
    <p><strong>Task:</strong> ${opts.taskName}</p>
    <p><strong>Due date:</strong> ${opts.dueDate}</p>
    ${opts.pmName ? `<p><strong>Project Manager:</strong> ${opts.pmName}</p>` : ''}
    <p><a href="${opts.viewUrl}">Complete this task →</a></p>
  `
  return { subject, htmlBody }
}
