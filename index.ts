// src/types/index.ts

export type UserRole = 'ADMIN' | 'PM' | 'TEAM' | 'CLIENT'
export type TaskOwner = 'CLIENT' | 'TEAM'
export type TaskStatus = 'PENDING' | 'COMPLETED' | 'REVERTED'
export type NotificationType =
  | 'TASK_COMPLETED'
  | 'TASK_REVERTED'
  | 'REMINDER_3D_BEFORE'
  | 'REMINDER_DUE'
  | 'REMINDER_3D_OVERDUE'
  | 'COMMENT_ADDED'
export type AuditAction =
  | 'TASK_COMPLETED'
  | 'TASK_REVERTED'
  | 'TASK_CREATED'
  | 'TASK_UPDATED'
  | 'PROJECT_CREATED'
  | 'PROJECT_UPDATED'
  | 'REMINDER_SENT'
  | 'COMMENT_ADDED'

export interface Profile {
  id: string
  email: string
  full_name: string | null
  role: UserRole
  created_at: string
  updated_at: string
}

export interface Project {
  id: string
  client_company_name: string
  project_name: string
  event_date: string
  project_manager_user_id: string
  client_notification_recipients: string[]
  team_notification_recipients: string[]
  is_archived: boolean
  created_at: string
  updated_at: string
  // joined
  project_manager?: Profile
}

export interface TaskTemplate {
  id: string
  phase: string
  task_name: string
  owner: TaskOwner
  default_days_before_event: number
  completion_note_required: boolean
  sort_order: number
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface ProjectTask {
  id: string
  project_id: string
  template_id: string | null
  phase: string
  task_name: string
  owner: TaskOwner
  due_date: string
  status: TaskStatus
  completion_note_required: boolean
  completion_note: string | null
  evidence_urls: string[]
  completed_at: string | null
  completed_by_user_id: string | null
  sort_order: number
  created_at: string
  updated_at: string
  // joined
  completed_by?: Profile
}

export interface Comment {
  id: string
  project_task_id: string
  author_id: string
  body: string
  created_at: string
  // joined
  author?: Profile
}

export interface AuditLog {
  id: string
  project_id: string | null
  task_id: string | null
  actor_id: string | null
  action: AuditAction
  metadata: Record<string, unknown>
  created_at: string
  // joined
  actor?: Profile
}

export interface NotificationLog {
  id: string
  project_id: string | null
  task_id: string | null
  notification_type: NotificationType
  recipient_email: string
  sent_at: string | null
  error: string | null
  dedupe_key: string
  created_at: string
}

export interface ProjectMembership {
  id: string
  project_id: string
  user_id: string
  role: UserRole
}

// API request/response shapes
export interface CreateProjectInput {
  client_company_name: string
  project_name: string
  event_date: string
  project_manager_user_id: string
  client_notification_recipients: string[]
  team_notification_recipients: string[]
}

export interface CreateTaskInput {
  project_id: string
  template_id?: string
  phase: string
  task_name: string
  owner: TaskOwner
  due_date: string
  completion_note_required?: boolean
  sort_order?: number
}

export interface CompleteTaskInput {
  task_id: string
  completion_note?: string
  evidence_urls?: string[]
}

export interface RevertTaskInput {
  task_id: string
  reason: string
}

export interface TaskWithProject extends ProjectTask {
  project: Project
}
