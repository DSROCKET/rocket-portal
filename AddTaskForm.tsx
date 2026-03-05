// src/components/tasks/AddTaskForm.tsx
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import type { TaskOwner } from '@/types'

export default function AddTaskForm({ projectId }: { projectId: string }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [form, setForm] = useState({
    phase: '',
    task_name: '',
    owner: 'TEAM' as TaskOwner,
    due_date: '',
    completion_note_required: false,
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const res = await fetch('/api/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, project_id: projectId }),
    })

    if (!res.ok) {
      const d = await res.json()
      setError(d.error ?? 'Failed')
    } else {
      setOpen(false)
      router.refresh()
    }
    setLoading(false)
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="text-sm text-blue-600 hover:underline border border-dashed border-blue-300 rounded px-4 py-2 w-full text-center"
      >
        + Add custom task
      </button>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="border border-gray-200 rounded p-4 space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">Phase</label>
          <input
            required
            value={form.phase}
            onChange={(e) => setForm({ ...form, phase: e.target.value })}
            className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm"
            placeholder="Pre-Event"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">Task name</label>
          <input
            required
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
          <label className="block text-xs font-medium text-gray-700 mb-1">Due date</label>
          <input
            type="date"
            required
            value={form.due_date}
            onChange={(e) => setForm({ ...form, due_date: e.target.value })}
            className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm"
          />
        </div>
      </div>
      <div className="flex items-center gap-2">
        <input
          type="checkbox"
          id="note_req"
          checked={form.completion_note_required}
          onChange={(e) => setForm({ ...form, completion_note_required: e.target.checked })}
        />
        <label htmlFor="note_req" className="text-sm text-gray-700">Note required on completion</label>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={loading}
          className="bg-blue-600 text-white px-4 py-1.5 rounded text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
        >
          {loading ? 'Adding…' : 'Add task'}
        </button>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="px-4 py-1.5 rounded text-sm border border-gray-300 hover:bg-gray-50"
        >
          Cancel
        </button>
      </div>
    </form>
  )
}
