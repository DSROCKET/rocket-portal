// src/components/tasks/RevertTaskModal.tsx
'use client'

import { useState } from 'react'
import type { ProjectTask } from '@/types'

interface Props {
  task: ProjectTask
  onClose: () => void
  onReverted: (updated: ProjectTask) => void
}

export default function RevertTaskModal({ task, onClose, onReverted }: Props) {
  const [reason, setReason] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!reason.trim()) {
      setError('A reason is required to revert a task.')
      return
    }

    setLoading(true)
    setError(null)

    const res = await fetch(`/api/tasks/${task.id}/revert`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason }),
    })

    const data = await res.json()
    if (!res.ok) {
      setError(data.error ?? 'Failed to revert task')
    } else {
      onReverted(data)
    }
    setLoading(false)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md mx-4 p-6">
        <h2 className="text-lg font-semibold mb-1 text-amber-700">Revert task</h2>
        <p className="text-sm text-gray-500 mb-1">{task.task_name}</p>
        <p className="text-xs text-gray-400 mb-4">This action is logged in the audit trail and cannot be hidden.</p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Reason for reverting <span className="text-red-500">*</span>
            </label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={3}
              placeholder="Why is this task being reverted?"
              className="w-full px-3 py-2 border border-gray-300 rounded text-sm resize-none focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <div className="flex gap-3 pt-1">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 bg-amber-500 text-white py-2 rounded text-sm font-medium hover:bg-amber-600 disabled:opacity-50"
            >
              {loading ? 'Reverting…' : 'Confirm revert'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex-1 border border-gray-300 py-2 rounded text-sm font-medium hover:bg-gray-50"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
