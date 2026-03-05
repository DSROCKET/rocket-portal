// src/app/(dashboard)/admin/projects/new/NewProjectForm.tsx
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import type { TaskTemplate } from '@/types'

interface Props {
  pms: { id: string; full_name: string | null; email: string }[]
  templates: TaskTemplate[]
}

export default function NewProjectForm({ pms, templates }: Props) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [form, setForm] = useState({
    project_name: '',
    client_company_name: '',
    event_date: '',
    project_manager_user_id: pms[0]?.id ?? '',
    client_notification_recipients: '',
    team_notification_recipients: '',
    apply_templates: true,
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const res = await fetch('/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...form,
        client_notification_recipients: form.client_notification_recipients
          .split(',').map((s) => s.trim()).filter(Boolean),
        team_notification_recipients: form.team_notification_recipients
          .split(',').map((s) => s.trim()).filter(Boolean),
      }),
    })

    const data = await res.json()
    if (!res.ok) {
      setError(data.error ?? 'Failed to create project')
    } else {
      router.push(`/projects/${data.id}`)
    }
    setLoading(false)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Project name</label>
        <input
          required
          value={form.project_name}
          onChange={(e) => setForm({ ...form, project_name: e.target.value })}
          className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Client company</label>
        <input
          required
          value={form.client_company_name}
          onChange={(e) => setForm({ ...form, client_company_name: e.target.value })}
          className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Event date</label>
        <input
          type="date"
          required
          value={form.event_date}
          onChange={(e) => setForm({ ...form, event_date: e.target.value })}
          className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Project manager</label>
        <select
          required
          value={form.project_manager_user_id}
          onChange={(e) => setForm({ ...form, project_manager_user_id: e.target.value })}
          className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          {pms.map((pm) => (
            <option key={pm.id} value={pm.id}>{pm.full_name ?? pm.email}</option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Client notification emails <span className="text-gray-400">(comma-separated)</span>
        </label>
        <input
          value={form.client_notification_recipients}
          onChange={(e) => setForm({ ...form, client_notification_recipients: e.target.value })}
          placeholder="client@company.com, another@company.com"
          className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Team notification emails <span className="text-gray-400">(comma-separated)</span>
        </label>
        <input
          value={form.team_notification_recipients}
          onChange={(e) => setForm({ ...form, team_notification_recipients: e.target.value })}
          placeholder="team@yourcompany.com"
          className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      <div className="flex items-center gap-2">
        <input
          type="checkbox"
          id="apply_templates"
          checked={form.apply_templates}
          onChange={(e) => setForm({ ...form, apply_templates: e.target.checked })}
          className="rounded border-gray-300"
        />
        <label htmlFor="apply_templates" className="text-sm text-gray-700">
          Auto-generate tasks from {templates.length} active templates
        </label>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="flex gap-3 pt-2">
        <button
          type="submit"
          disabled={loading}
          className="bg-blue-600 text-white px-5 py-2 rounded text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
        >
          {loading ? 'Creating…' : 'Create project'}
        </button>
        <button
          type="button"
          onClick={() => router.back()}
          className="px-5 py-2 rounded text-sm font-medium border border-gray-300 hover:bg-gray-50"
        >
          Cancel
        </button>
      </div>
    </form>
  )
}
