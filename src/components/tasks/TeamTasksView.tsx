'use client';

import React, { useState } from 'react';
import { 
  CheckSquare, 
  Plus, 
  Calendar, 
  User, 
  AlertCircle, 
  Kanban, 
  List, 
  Trash2
} from 'lucide-react';
import { useAgency } from '@/context/AgencyContext';
import { formatDate } from '@/lib/utils';
import { Task, TaskStatus, TaskPriority } from '@/types';

export const TeamTasksView: React.FC = () => {
  const { tasks, updateTaskStatus, deleteTask, requestDelete, setActiveModal } = useAgency();
  const [viewMode, setViewMode] = useState<'kanban' | 'list'>('kanban');

  const handleDeleteTask = (t: Task) => {
    requestDelete({
      recordType: 'Operational Task',
      recordName: t.title,
      recordSubtitle: `Assignee: ${t.assignee} • Priority: ${t.priority} • Due: ${formatDate(t.dueDate)}`,
      recordId: t.id,
      impactDetails: [
        'Task will be removed from the active kanban and sprint board.',
        'Safely held in the Recycle Bin for 10 days with full restoration capability.'
      ],
      confirmLabel: 'Move Task to Recycle Bin',
      onConfirm: () => {
        deleteTask(t.id);
      }
    });
  };

  const KANBAN_COLUMNS: TaskStatus[] = ['To Do', 'In Progress', 'Under Review', 'Blocked', 'Completed'];

  const getPriorityBadge = (priority: TaskPriority) => {
    switch (priority) {
      case 'Urgent':
        return 'bg-rose-100 text-rose-700 border-rose-200';
      case 'High':
        return 'bg-amber-100 text-amber-700 border-amber-200';
      case 'Medium':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      default:
        return 'bg-[#F4F4F5] text-[#737373] border-[#E5E5E5]';
    }
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="bg-white border border-[#E5E5E5] rounded p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-[#171717] tracking-tight">
            Team Operations & Priority Task Board
          </h2>
          <p className="text-xs text-[#737373] mt-0.5">
            Pending deliverable tracking, V Beyond poster delivery, and Radiant Herb Luxe milestones
          </p>
        </div>
        <div className="flex items-center gap-2">
          {/* View switcher */}
          <div className="flex bg-[#F4F4F5] p-0.5 rounded border border-[#E5E5E5]">
            <button
              onClick={() => setViewMode('kanban')}
              className={`p-1.5 rounded transition-colors ${viewMode === 'kanban' ? 'bg-white shadow-sm text-[#171717]' : 'text-[#737373]'}`}
              title="Kanban Board"
            >
              <Kanban size={13} />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-1.5 rounded transition-colors ${viewMode === 'list' ? 'bg-white shadow-sm text-[#171717]' : 'text-[#737373]'}`}
              title="List View"
            >
              <List size={13} />
            </button>
          </div>

          <button
            onClick={() => setActiveModal('new-task')}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-[#171717] hover:bg-black text-white rounded text-xs font-medium transition-colors"
          >
            <Plus size={13} />
            <span>New Task</span>
          </button>
        </div>
      </div>

      {/* Kanban View */}
      {viewMode === 'kanban' ? (
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-3">
          {KANBAN_COLUMNS.map((colStatus) => {
            const columnTasks = tasks.filter(t => t.status === colStatus);

            return (
              <div key={colStatus} className="bg-white border border-[#E5E5E5] rounded flex flex-col min-h-[450px]">
                {/* Column Header */}
                <div className="p-2.5 border-b border-[#E5E5E5] bg-[#FAFAFA] flex items-center justify-between">
                  <span className="font-semibold text-xs text-[#171717]">{colStatus}</span>
                  <span className="text-[10px] font-bold bg-[#E5E5E5] px-1.5 py-0.2 rounded text-[#171717]">
                    {columnTasks.length}
                  </span>
                </div>

                {/* Task Cards */}
                <div className="p-2 space-y-2 flex-1 overflow-y-auto">
                  {columnTasks.map((t) => (
                    <div 
                      key={t.id}
                      className="p-2.5 bg-white border border-[#E5E5E5] rounded hover:border-[#171717] transition-all space-y-2 text-xs"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className={`text-[9px] font-semibold uppercase px-1.5 py-0.2 rounded border ${getPriorityBadge(t.priority)}`}>
                          {t.priority}
                        </span>
                        {t.clientName && (
                          <span className="text-[10px] text-[#737373] truncate max-w-[110px] font-medium">
                            {t.clientName}
                          </span>
                        )}
                      </div>

                      <div className="font-medium text-[#171717] leading-snug">
                        {t.title}
                      </div>

                      {t.description && (
                        <p className="text-[11px] text-[#737373] line-clamp-2">
                          {t.description}
                        </p>
                      )}

                      <div className="flex items-center justify-between text-[10px] text-[#737373] pt-1.5 border-t border-[#F4F4F5]">
                        <div className="flex items-center gap-1">
                          <User size={11} className="text-[#A3A3A3]" />
                          <span className="font-medium text-[#171717]">{t.assignee}</span>
                        </div>
                        <span>Due {formatDate(t.dueDate)}</span>
                      </div>

                      {/* Move status dropdown */}
                      <div className="pt-1 flex items-center justify-between text-[10px]">
                        <select
                          value={t.status}
                          onChange={(e) => updateTaskStatus(t.id, e.target.value as TaskStatus)}
                          className="bg-[#F4F4F5] border border-[#E5E5E5] rounded px-1.5 py-0.5 text-[10px] text-[#525252]"
                        >
                          {KANBAN_COLUMNS.map(s => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                        <button
                          onClick={() => handleDeleteTask(t)}
                          title="Delete task"
                          className="text-[#A3A3A3] hover:text-[#DC2626]"
                        >
                          <Trash2 size={11} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* List View */
        <div className="bg-white border border-[#E5E5E5] rounded overflow-hidden">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-[#E5E5E5] text-[10px] uppercase text-[#A3A3A3] font-semibold bg-[#FAFAFA]">
                <th className="py-2.5 px-3">Task Title</th>
                <th className="py-2.5 px-3">Client</th>
                <th className="py-2.5 px-3">Assignee</th>
                <th className="py-2.5 px-3">Priority</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3">Due Date</th>
                <th className="py-2.5 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F4F4F5]">
              {tasks.map(t => (
                <tr key={t.id} className="hover:bg-[#FAFAFA]">
                  <td className="py-2.5 px-3 font-medium text-[#171717]">{t.title}</td>
                  <td className="py-2.5 px-3 text-[#737373]">{t.clientName || 'General Agency'}</td>
                  <td className="py-2.5 px-3 font-medium text-[#171717]">{t.assignee}</td>
                  <td className="py-2.5 px-3">
                    <span className={`text-[10px] font-semibold uppercase px-1.5 py-0.2 rounded border ${getPriorityBadge(t.priority)}`}>
                      {t.priority}
                    </span>
                  </td>
                  <td className="py-2.5 px-3">
                    <select
                      value={t.status}
                      onChange={(e) => updateTaskStatus(t.id, e.target.value as TaskStatus)}
                      className="bg-[#F4F4F5] border border-[#E5E5E5] rounded px-1.5 py-0.5 text-xs text-[#171717]"
                    >
                      {KANBAN_COLUMNS.map(s => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </td>
                  <td className="py-2.5 px-3 text-[#737373] tabular-nums">{formatDate(t.dueDate)}</td>
                  <td className="py-2.5 px-3 text-right">
                    <button
                      onClick={() => handleDeleteTask(t)}
                      className="text-[#A3A3A3] hover:text-[#DC2626] p-1"
                    >
                      <Trash2 size={13} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
