// src/lib/auth.ts
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import type { UserRole, Profile } from '@/types'

export async function getSession() {
  const supabase = await createClient()
  const { data: { session } } = await supabase.auth.getSession()
  return session
}

export async function getProfile(): Promise<Profile | null> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  return data
}

export async function requireAuth() {
  const profile = await getProfile()
  if (!profile) redirect('/login')
  return profile
}

export async function requireRole(roles: UserRole[]) {
  const profile = await requireAuth()
  if (!roles.includes(profile.role)) redirect('/dashboard')
  return profile
}

export function canCompleteTask(userRole: UserRole, taskOwner: 'CLIENT' | 'TEAM') {
  if (taskOwner === 'CLIENT') {
    return userRole === 'CLIENT'
  }
  return ['ADMIN', 'PM', 'TEAM'].includes(userRole)
}

export function canRevertTask(userRole: UserRole) {
  return userRole === 'ADMIN'
}

export function canManageProjects(userRole: UserRole) {
  return ['ADMIN', 'PM'].includes(userRole)
}

export function canManageTemplates(userRole: UserRole) {
  return userRole === 'ADMIN'
}
