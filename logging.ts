// src/lib/logging.ts
import { createAdminClient } from '@/lib/supabase/server'
import type { AuditAction, NotificationType } from '@/types'

export async function logAudit(opts: {
  project_id?: string
  task_id?: string
  actor_id?: string
  action: AuditAction
  metadata?: Record<string, unknown>
}) {
  const supabase = await createAdminClient()
  await supabase.from('audit_logs').insert({
    project_id: opts.project_id ?? null,
    task_id: opts.task_id ?? null,
    actor_id: opts.actor_id ?? null,
    action: opts.action,
    metadata: opts.metadata ?? {},
  })
}

export async function logNotification(opts: {
  project_id?: string
  task_id?: string
  notification_type: NotificationType
  recipient_email: string
  sent_at?: string
  error?: string
}) {
  const supabase = await createAdminClient()
  // dedupe_key: task_id + type + email + date
  const today = new Date().toISOString().split('T')[0]
  const dedupe_key = `${opts.task_id ?? 'noop'}:${opts.notification_type}:${opts.recipient_email}:${today}`

  // Upsert so duplicate sends are idempotent
  const { error } = await supabase.from('notification_logs').upsert(
    {
      project_id: opts.project_id ?? null,
      task_id: opts.task_id ?? null,
      notification_type: opts.notification_type,
      recipient_email: opts.recipient_email,
      sent_at: opts.sent_at ?? null,
      error: opts.error ?? null,
      dedupe_key,
    },
    { onConflict: 'dedupe_key', ignoreDuplicates: true }
  )

  return error
}

export async function hasNotificationBeenSent(opts: {
  task_id: string
  notification_type: NotificationType
  recipient_email: string
}): Promise<boolean> {
  const supabase = await createAdminClient()
  const today = new Date().toISOString().split('T')[0]
  const dedupe_key = `${opts.task_id}:${opts.notification_type}:${opts.recipient_email}:${today}`

  const { data } = await supabase
    .from('notification_logs')
    .select('id')
    .eq('dedupe_key', dedupe_key)
    .not('sent_at', 'is', null)
    .single()

  return !!data
}
