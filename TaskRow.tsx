// src/components/tasks/TaskRow.tsx
'use client'

import { useState } from 'react'
import type { ProjectTask, Profile, UserRole } from '@/types'
import { canCompleteTask, canRevertTask } from '@/lib/auth'
import CompleteTaskModal from './CompleteTaskModal'
import RevertTaskModal from './RevertTaskModal'
import CommentsPanel from '../comments/CommentsPanel'

interface Props {
  task: ProjectTask & { completed_by?: Profile | null }
  userRole: UserRole
  today: string
  projectId: string
}

export default function TaskRow({ task, userRole, today, projectId }: Props) {
  const [currentTask, setCurrentTask] = useState(task)
  const [showComplete, setShowComplete] = useState(false)
  const [showRevert, setShowRevert] = useState(false)
  const [showComments, setShowComments] = useState(false)

  const isOverdue = currentTask.due_date < today && currentTask.status === 'PENDING'
  const isDueSoon =
    currentTask.due_date >= today &&
    currentTask.due_date <= new Date(Date.now() + 3 * 86400000).toISOString().split('T')[0] &&
    currentTask.status === 'PENDING'

  const statusColors: Record<string, string> = {
    PENDING: isOverdue ? 'bg-red-100 text-red-700' : isDueSoon ? 'bg-amber-100 text-amber-700' : 'bg-gray-100 text-gray-600',
    COMPLETED: 'bg-green-100 text-green-700',
    REVERTED: 'bg-yellow-100 text-yellow-700',
  }

  const handleCompleted = (updated: ProjectTask) => {
    setCurrentTask(updated)
    setShowComplete(false)
  }

  const handleReverted = (updated: ProjectTask) => {
    setCurrentTask(updated)
    setShowRevert(false)
  }

  return (
    <>
      <div className={`bg-white border rounded px-4 py-3 ${currentTask.status === 'COMPLETED' ? 'border-green-200' : 'border-gray-200'}`}>
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className={`font-medium text-sm ${currentTask.status === 'COMPLETED' ? 'line-through text-gray-400' : 'text-gray-900'}`}>
                {currentTask.task_name}
              </span>
              <span className={`px-2 py-0.5 rounded text-xs font-medium ${currentTask.owner === 'CLIENT' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'}`}>
                {currentTask.owner}
              </span>
              <span className={`px-2 py-0.5 rounded text-xs font-medium ${statusColors[currentTask.status]}`}>
                {currentTask.status}
              </span>
            </div>

            <div className="flex items-center gap-3 mt-1 text-xs text-gray-500">
              <span>Due: {currentTask.due_date}</span>
              {currentTask.status === 'COMPLETED' && currentTask.completed_by && (
                <span>
                  Completed by {(currentTask.completed_by as any).full_name ?? (currentTask.completed_by as any).email}
                  {currentTask.completed_at && ` on ${new Date(currentTask.completed_at).toLocaleDateString()}`}
                </span>
              )}
              {currentTask.completion_note && (
                <span className="text-gray-600 italic">Note: {currentTask.completion_note}</span>
              )}
              {currentTask.evidence_urls.length > 0 && (
                <span>{currentTask.evidence_urls.length} file(s)</span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              onClick={() => setShowComments(!showComments)}
              className="text-xs text-gray-500 hover:text-gray-700 px-2 py-1 border border-gray-200 rounded"
            >
              Comments
            </button>

            {currentTask.status === 'PENDING' && canCompleteTask(userRole, currentTask.owner) && (
              <button
                onClick={() => setShowComplete(true)}
                className="text-xs bg-green-600 text-white px-3 py-1 rounded hover:bg-green-700"
              >
                Complete
              </button>
            )}

            {currentTask.status === 'COMPLETED' && canRevertTask(userRole) && (
              <button
                onClick={() => setShowRevert(true)}
                className="text-xs bg-amber-500 text-white px-3 py-1 rounded hover:bg-amber-600"
              >
                Revert
              </button>
            )}
          </div>
        </div>

        {showComments && (
          <div className="mt-3 pt-3 border-t border-gray-100">
            <CommentsPanel taskId={currentTask.id} />
          </div>
        )}
      </div>

      {showComplete && (
        <CompleteTaskModal
          task={currentTask}
          onClose={() => setShowComplete(false)}
          onCompleted={handleCompleted}
        />
      )}

      {showRevert && (
        <RevertTaskModal
          task={currentTask}
          onClose={() => setShowRevert(false)}
          onReverted={handleReverted}
        />
      )}
    </>
  )
}
