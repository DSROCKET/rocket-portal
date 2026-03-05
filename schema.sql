-- ============================================================
-- EXTENSIONS
-- ============================================================
create extension if not exists "uuid-ossp";
create extension if not exists "pg_cron";

-- ============================================================
-- ENUMS
-- ============================================================
create type task_owner as enum ('CLIENT', 'TEAM');
create type task_status as enum ('PENDING', 'COMPLETED', 'REVERTED');
create type user_role as enum ('ADMIN', 'PM', 'TEAM', 'CLIENT');
create type notification_type as enum (
  'TASK_COMPLETED', 'TASK_REVERTED', 'REMINDER_3D_BEFORE',
  'REMINDER_DUE', 'REMINDER_3D_OVERDUE', 'COMMENT_ADDED'
);
create type audit_action as enum (
  'TASK_COMPLETED', 'TASK_REVERTED', 'TASK_CREATED', 'TASK_UPDATED',
  'PROJECT_CREATED', 'PROJECT_UPDATED', 'REMINDER_SENT', 'COMMENT_ADDED'
);

-- ============================================================
-- PROFILES (extends auth.users)
-- ============================================================
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text,
  role user_role not null default 'TEAM',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============================================================
-- PROJECTS
-- ============================================================
create table projects (
  id uuid primary key default uuid_generate_v4(),
  client_company_name text not null,
  project_name text not null,
  event_date date not null,
  project_manager_user_id uuid not null references profiles(id),
  client_notification_recipients text[] not null default '{}',
  team_notification_recipients text[] not null default '{}',
  is_archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============================================================
-- TASK TEMPLATES (admin-managed blueprints)
-- ============================================================
create table task_templates (
  id uuid primary key default uuid_generate_v4(),
  phase text not null,
  task_name text not null,
  owner task_owner not null,
  default_days_before_event integer not null default 30,
  completion_note_required boolean not null default false,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============================================================
-- PROJECT TASKS
-- ============================================================
create table project_tasks (
  id uuid primary key default uuid_generate_v4(),
  project_id uuid not null references projects(id) on delete cascade,
  template_id uuid references task_templates(id),
  phase text not null,
  task_name text not null,
  owner task_owner not null,
  due_date date not null,
  status task_status not null default 'PENDING',
  completion_note_required boolean not null default false,
  completion_note text,
  evidence_urls text[] not null default '{}',
  completed_at timestamptz,
  completed_by_user_id uuid references profiles(id),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============================================================
-- COMMENTS
-- ============================================================
create table comments (
  id uuid primary key default uuid_generate_v4(),
  project_task_id uuid not null references project_tasks(id) on delete cascade,
  author_id uuid not null references profiles(id),
  body text not null,
  created_at timestamptz not null default now()
);

-- ============================================================
-- AUDIT LOG
-- ============================================================
create table audit_logs (
  id uuid primary key default uuid_generate_v4(),
  project_id uuid references projects(id),
  task_id uuid references project_tasks(id),
  actor_id uuid references profiles(id),
  action audit_action not null,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now()
);

-- ============================================================
-- NOTIFICATION LOG
-- ============================================================
create table notification_logs (
  id uuid primary key default uuid_generate_v4(),
  project_id uuid references projects(id),
  task_id uuid references project_tasks(id),
  notification_type notification_type not null,
  recipient_email text not null,
  sent_at timestamptz,
  error text,
  -- dedupe key: one notification per (task, type, recipient, day)
  dedupe_key text unique,
  created_at timestamptz not null default now()
);

-- ============================================================
-- PROJECT MEMBERSHIPS (links clients/team to projects)
-- ============================================================
create table project_memberships (
  id uuid primary key default uuid_generate_v4(),
  project_id uuid not null references projects(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  role user_role not null,
  unique (project_id, user_id)
);

-- ============================================================
-- INDEXES
-- ============================================================
create index idx_project_tasks_project_id on project_tasks(project_id);
create index idx_project_tasks_status on project_tasks(status);
create index idx_project_tasks_due_date on project_tasks(due_date);
create index idx_project_tasks_owner on project_tasks(owner);
create index idx_audit_logs_task_id on audit_logs(task_id);
create index idx_notification_logs_task_id on notification_logs(task_id);
create index idx_project_memberships_user on project_memberships(user_id);

-- ============================================================
-- UPDATED_AT TRIGGER
-- ============================================================
create or replace function set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger trg_profiles_updated_at before update on profiles
  for each row execute function set_updated_at();
create trigger trg_projects_updated_at before update on projects
  for each row execute function set_updated_at();
create trigger trg_tasks_updated_at before update on project_tasks
  for each row execute function set_updated_at();
create trigger trg_templates_updated_at before update on task_templates
  for each row execute function set_updated_at();

-- ============================================================
-- HELPER: is_admin()
-- ============================================================
create or replace function is_admin()
returns boolean language sql security definer as $$
  select exists (
    select 1 from profiles where id = auth.uid() and role = 'ADMIN'
  );
$$;

create or replace function is_pm_or_admin()
returns boolean language sql security definer as $$
  select exists (
    select 1 from profiles where id = auth.uid() and role in ('ADMIN', 'PM')
  );
$$;

create or replace function is_team_or_above()
returns boolean language sql security definer as $$
  select exists (
    select 1 from profiles where id = auth.uid() and role in ('ADMIN', 'PM', 'TEAM')
  );
$$;

create or replace function user_is_project_member(p_project_id uuid)
returns boolean language sql security definer as $$
  select exists (
    select 1 from project_memberships
    where project_id = p_project_id and user_id = auth.uid()
  );
$$;

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

-- PROFILES
alter table profiles enable row level security;
create policy "Users can read own profile" on profiles for select using (id = auth.uid());
create policy "Admins can read all profiles" on profiles for select using (is_admin());
create policy "Users can update own profile" on profiles for update using (id = auth.uid());
create policy "Service role insert" on profiles for insert with check (true);

-- PROJECTS
alter table projects enable row level security;
create policy "Admin/PM can manage projects" on projects for all using (is_pm_or_admin());
create policy "Members can view their projects" on projects for select
  using (user_is_project_member(id));

-- TASK TEMPLATES
alter table task_templates enable row level security;
create policy "Admin can manage templates" on task_templates for all using (is_admin());
create policy "Authenticated can view templates" on task_templates for select using (auth.uid() is not null);

-- PROJECT TASKS
alter table project_tasks enable row level security;
create policy "Admin/PM can manage all tasks" on project_tasks for all
  using (is_pm_or_admin());
create policy "Team members can view/complete team tasks" on project_tasks for select
  using (
    is_team_or_above() and
    user_is_project_member(project_id)
  );
create policy "Team can complete team-owned tasks" on project_tasks for update
  using (
    is_team_or_above() and
    owner = 'TEAM' and
    user_is_project_member(project_id)
  );
create policy "Clients can view tasks on their projects" on project_tasks for select
  using (user_is_project_member(project_id));
create policy "Clients can complete client-owned tasks" on project_tasks for update
  using (
    owner = 'CLIENT' and
    user_is_project_member(project_id) and
    -- Clients cannot undo (enforced in app layer too)
    status = 'PENDING'
  );

-- COMMENTS
alter table comments enable row level security;
create policy "Members can view task comments" on comments for select
  using (
    exists (
      select 1 from project_tasks pt
      where pt.id = project_task_id and user_is_project_member(pt.project_id)
    )
  );
create policy "Members can add comments" on comments for insert
  with check (
    auth.uid() = author_id and
    exists (
      select 1 from project_tasks pt
      where pt.id = project_task_id and user_is_project_member(pt.project_id)
    )
  );

-- AUDIT LOGS
alter table audit_logs enable row level security;
create policy "Admin/PM can view audit logs" on audit_logs for select using (is_pm_or_admin());
create policy "Service role can insert audit logs" on audit_logs for insert with check (true);

-- NOTIFICATION LOGS
alter table notification_logs enable row level security;
create policy "Admin/PM can view notification logs" on notification_logs for select using (is_pm_or_admin());
create policy "Service role can insert/update notification logs" on notification_logs for all with check (true);

-- PROJECT MEMBERSHIPS
alter table project_memberships enable row level security;
create policy "Admin/PM can manage memberships" on project_memberships for all using (is_pm_or_admin());
create policy "Users can view own memberships" on project_memberships for select using (user_id = auth.uid());

-- ============================================================
-- STORAGE BUCKET (run via Supabase dashboard or API)
-- ============================================================
-- insert into storage.buckets (id, name, public) values ('evidence', 'evidence', false);
-- Storage RLS: members of a project can upload/view evidence for that project's tasks

-- ============================================================
-- SEED: default task templates
-- ============================================================
insert into task_templates (phase, task_name, owner, default_days_before_event, completion_note_required, sort_order) values
  ('Pre-Event', 'Confirm event brief', 'CLIENT', 60, true, 1),
  ('Pre-Event', 'Sign contract and deposit', 'CLIENT', 55, true, 2),
  ('Pre-Event', 'Provide guest list', 'CLIENT', 45, false, 3),
  ('Pre-Event', 'Confirm AV requirements', 'TEAM', 50, false, 4),
  ('Pre-Event', 'Venue walkthrough scheduled', 'TEAM', 40, false, 5),
  ('Pre-Event', 'Finalise menu / catering', 'CLIENT', 30, true, 6),
  ('Logistics', 'Confirm transport arrangements', 'CLIENT', 21, false, 7),
  ('Logistics', 'Vendor confirmations sent', 'TEAM', 21, true, 8),
  ('Logistics', 'Run-of-show document shared', 'TEAM', 14, true, 9),
  ('Logistics', 'Final headcount confirmed', 'CLIENT', 10, true, 10),
  ('Final', 'Balance payment received', 'CLIENT', 7, true, 11),
  ('Final', 'Pre-event briefing completed', 'TEAM', 3, true, 12),
  ('Post-Event', 'Post-event survey sent to client', 'TEAM', -3, false, 13),
  ('Post-Event', 'Client feedback received', 'CLIENT', -7, false, 14);
