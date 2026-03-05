// src/components/tasks/CompleteTaskModal.tsx
'use client'

import { useState, useRef } from 'react'
import type { ProjectTask } from '@/types'
import { createClient } from '@/lib/supabase/client'

interface Props {
  task: ProjectTask
  onClose: () => void
  onCompleted: (updated: ProjectTask) => void
}

export default function CompleteTaskModal({ task, onClose, onCompleted }: Props) {
  const [note, setNote] = useState('')
  const [files, setFiles] = useState<File[]>([])
  const [uploading, setUploading] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setFiles(Array.from(e.target.files))
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (task.completion_note_required && !note.trim()) {
      setError('A completion note is required for this task.')
      return
    }

    setLoading(true)
    setError(null)

    // Upload evidence files to Supabase Storage
    let evidenceUrls: string[] = []
    if (files.length > 0) {
      setUploading(true)
      const supabase = createClient()
      const uploads = await Promise.allSettled(
        files.map(async (file) => {
          const path = `${task.project_id}/${task.id}/${Date.now()}-${file.name}`
          const { error: uploadErr } = await supabase.storage
            .from('evidence')
            .upload(path, file)
          if (uploadErr) throw new Error(uploadErr.message)

          const { data: { publicUrl } } = supabase.storage
            .from('evidence')
            .getPublicUrl(path)
          return publicUrl
        })
      )
      setUploading(false)

      const failed = uploads.filter((r) => r.status === 'rejected')
      if (failed.length > 0) {
        setError(`${failed.length} file(s) failed to upload. Try again.`)
        setLoading(false)
        return
      }
      evidenceUrls = uploads
        .filter((r): r is PromiseFulfilledResult<string> => r.status === 'fulfilled')
        .map((r) => r.value)
    }

    const res = await fetch(`/api/tasks/${task.id}/complete`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ completion_note: note, evidence_urls: evidenceUrls }),
    })

    const data = await res.json()
    if (!res.ok) {
      setError(data.error ?? 'Failed to complete task')
    } else {
      onCompleted(data)
    }
    setLoading(false)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md mx-4 p-6">
        <h2 className="text-lg font-semibold mb-1">Complete task</h2>
        <p className="text-sm text-gray-500 mb-4">{task.task_name}</p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Completion note {task.completion_note_required && <span className="text-red-500">*</span>}
            </label>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={3}
              placeholder="Describe what was done…"
              className="w-full px-3 py-2 border border-gray-300 rounded text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Evidence files <span className="text-gray-400">(optional)</span>
            </label>
            <input
              ref={fileRef}
              type="file"
              multiple
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="text-sm border border-dashed border-gray-300 rounded px-4 py-2 text-gray-600 hover:border-gray-400 w-full text-center"
            >
              {files.length > 0 ? `${files.length} file(s) selected` : 'Click to upload files'}
            </button>
            {files.length > 0 && (
              <ul className="mt-2 space-y-1">
                {files.map((f, i) => (
                  <li key={i} className="text-xs text-gray-500 flex items-center justify-between">
                    <span>{f.name}</span>
                    <button
                      type="button"
                      onClick={() => setFiles((prev) => prev.filter((_, j) => j !== i))}
                      className="text-red-400 hover:text-red-600"
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <div className="flex gap-3 pt-1">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 bg-green-600 text-white py-2 rounded text-sm font-medium hover:bg-green-700 disabled:opacity-50"
            >
              {uploading ? 'Uploading…' : loading ? 'Completing…' : 'Mark as complete'}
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
