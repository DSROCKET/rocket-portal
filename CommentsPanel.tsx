// src/components/comments/CommentsPanel.tsx
'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Comment, Profile } from '@/types'

type CommentWithAuthor = Comment & { author: Profile }

export default function CommentsPanel({ taskId }: { taskId: string }) {
  const [comments, setComments] = useState<CommentWithAuthor[]>([])
  const [body, setBody] = useState('')
  const [loading, setLoading] = useState(false)
  const [fetching, setFetching] = useState(true)

  const fetchComments = useCallback(async () => {
    const supabase = createClient()
    const { data } = await supabase
      .from('comments')
      .select('*, author:profiles(*)')
      .eq('project_task_id', taskId)
      .order('created_at', { ascending: true }) as { data: CommentWithAuthor[] | null }
    setComments(data ?? [])
    setFetching(false)
  }, [taskId])

  useEffect(() => {
    fetchComments()

    // Subscribe to real-time comment additions
    const supabase = createClient()
    const channel = supabase
      .channel(`comments:${taskId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'comments', filter: `project_task_id=eq.${taskId}` },
        () => fetchComments()
      )
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [taskId, fetchComments])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!body.trim()) return
    setLoading(true)

    const res = await fetch('/api/comments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ project_task_id: taskId, body }),
    })

    if (res.ok) {
      setBody('')
      fetchComments()
    }
    setLoading(false)
  }

  return (
    <div className="space-y-3">
      {fetching ? (
        <p className="text-xs text-gray-400">Loading comments…</p>
      ) : comments.length === 0 ? (
        <p className="text-xs text-gray-400">No comments yet.</p>
      ) : (
        <div className="space-y-2">
          {comments.map((c) => (
            <div key={c.id} className="text-sm">
              <span className="font-medium text-gray-700">
                {c.author?.full_name ?? c.author?.email}
              </span>
              <span className="text-gray-400 text-xs ml-2">
                {new Date(c.created_at).toLocaleString()}
              </span>
              <p className="text-gray-600 mt-0.5">{c.body}</p>
            </div>
          ))}
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Add a comment…"
          className="flex-1 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
        />
        <button
          type="submit"
          disabled={loading || !body.trim()}
          className="bg-blue-600 text-white px-3 py-1.5 rounded text-sm hover:bg-blue-700 disabled:opacity-50"
        >
          Post
        </button>
      </form>
    </div>
  )
}
