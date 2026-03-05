// src/app/(dashboard)/admin/templates/TemplateManager.tsx
'use client'

import { useState } from 'react'
import type { TaskTemplate, TaskOwner } from '@/types'

interface Props {
  initialTemplates: TaskTemplate[]
}

const EMPTY_FORM = {
  phase: '',
  task_name: '',
  owner: 'TEAM' as TaskOwner,
  default_days_before_event: 30,
  completion_note_required: false,
  sort_order: 0,
}

export default function TemplateManager({ initialTemplates }: Props) {
  const [templates, setTemplates] = useState<TaskTemplate[]>(initialTemplates)
  const [editing, setEditing] = useState<TaskTemplate | null>(null)
  const [creating, setCreating] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const startCreate = () => {
    setEditing(null)
    setForm(EMPTY_FORM)
    setCreating(true)
  }

  const startEdit = (t: TaskTemplate) => {
    setCreating(false)
    setEditing(t)
    setForm({
      phase: t.phase,
      task_name: t.task_name,
      owner: t.owner,
      default_days_before_event: t.default_days_before_event,
      completion_note_required: t.completion_note_required,
      sort_order: t.sort_order,
    })
  }

  const cancel = () => {
    setCreating(false)
    setEditing(null)
    setError(null)
  }

  const save = async () => {
    setLoading(true)
    setError(null)
    const url = editing ? `/api/templates/${editing.id}` : '/api/templates'
    const method = editing ? 'PUT' : 'POST'
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    })
    const data = await res.json()
    if (!res.ok) {
      setError(data.error ?? 'Failed to save')
    } else {
      if (editing) {
        setTemplates((prev) => prev.map((t) => (t.id === data.id ? data : t)))
      } else {
        setTemplates((prev) => [...prev, data])
      }
      cancel()
    }
    setLoading(false)
  }

  const toggleActive = async (t: TaskTemplate) => {
    const res = await fetch(`/api/templates/${t.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...t, is_active: !t.is_active }),
    })
    if (res.ok) {
      const data = await res.json()
      setTemplates((prev) => prev.map((x) => (x.id === data.id ? data : x)))
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <button
          onClick={startCreate}
          className="bg-blue-600 text-white px-4 py-2 rounded text-sm font-medium hover:bg-blue-700"
        >
          New template
        </button>
      </div>

      {(creating || editing) && (
        <div className="border border-blue-200 bg-blue-50 rounded p-4 space-y-3">
          <h3 className="font-medium text-sm">{editing ? 'Edit template' : 'New template'}</h3>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Phase</label>
              <input
                value={form.phase}
                onChange={(e) => setForm({ ...form, phase: e.target.value })}
                className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm"
                placeholder="Pre-Event"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Task name</label>
              <input
                value={form.task_name}
                onChange={(e) => setForm({ ...form, task_name: e.target.value })}
                className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Owner</label>
              <select
                value={form.owner}
                onChange={(e) => setForm({ ...form, owner: e.target.value as TaskOwner })}
                className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm"
              >
                <option value="TEAM">TEAM</option>
                <option value="CLIENT">CLIENT</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Days before event</label>
              <input
                type="number"
                value={form.default_days_before_event}
                onChange={(e) => setForm({ ...form, default_days_before_event: parseInt(e.target.value) })}
                className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Sort order</label>
              <input
                type="number"
                value={form.sort_order}
                onChange={(e) => setForm({ ...form, sort_order: parseInt(e.target.value) })}
                className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm"
              />
            </div>
            <div className="flex items-center gap-2 pt-5">
              <input
                type="checkbox"
                id="note_required"
                checked={form.completion_note_required}
                onChange={(e) => setForm({ ...form, completion_note_required: e.target.checked })}
                className="rounded border-gray-300"
              />
              <label htmlFor="note_required" className="text-sm text-gray-700">Note required on completion</label>
            </div>
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <div className="flex gap-2">
            <button
              onClick={save}
              disabled={loading}
              className="bg-blue-600 text-white px-4 py-1.5 rounded text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
            >
              {loading ? 'Saving…' : 'Save'}
            </button>
            <button onClick={cancel} className="px-4 py-1.5 rounded text-sm border border-gray-300 hover:bg-gray-50">
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="border border-gray-200 rounded overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="px-4 py-2 text-left font-medium text-gray-600">Phase</th>
              <th className="px-4 py-2 text-left font-medium text-gray-600">Task</th>
              <th className="px-4 py-2 text-left font-medium text-gray-600">Owner</th>
              <th className="px-4 py-2 text-left font-medium text-gray-600">Days before</th>
              <th className="px-4 py-2 text-left font-medium text-gray-600">Note req.</th>
              <th className="px-4 py-2 text-left font-medium text-gray-600">Active</th>
              <th className="px-4 py-2 text-left font-medium text-gray-600">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {templates.map((t) => (
              <tr key={t.id} className={`hover:bg-gray-50 ${!t.is_active ? 'opacity-50' : ''}`}>
                <td className="px-4 py-2">{t.phase}</td>
                <td className="px-4 py-2">{t.task_name}</td>
                <td className="px-4 py-2">
                  <span className={`px-2 py-0.5 rounded text-xs font-medium ${t.owner === 'CLIENT' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'}`}>
                    {t.owner}
                  </span>
                </td>
                <td className="px-4 py-2">{t.default_days_before_event}d</td>
                <td className="px-4 py-2">{t.completion_note_required ? '✓' : '—'}</td>
                <td className="px-4 py-2">
                  <button
                    onClick={() => toggleActive(t)}
                    className={`text-xs px-2 py-0.5 rounded font-medium ${t.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}
                  >
                    {t.is_active ? 'Active' : 'Inactive'}
                  </button>
                </td>
                <td className="px-4 py-2">
                  <button onClick={() => startEdit(t)} className="text-blue-600 hover:underline text-xs">Edit</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
