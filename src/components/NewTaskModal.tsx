'use client';

import { apiCall } from '@/hooks/useFetch';
import { User } from '@/types';
import { X } from 'lucide-react';
import { useState } from 'react';
import toast from 'react-hot-toast';

export const STATUSES = ['Backlog', 'In Progress', 'Done'] as const;
export type Status = typeof STATUSES[number];

// ================== ASSIGNEE PICKER (shared) ==================
export function AssigneePicker({ users, selected, onChange }: {
  users: User[];
  selected: string[];
  onChange: (ids: string[]) => void;
}) {
  const toggle = (id: string) =>
    onChange(selected.includes(id) ? selected.filter(x => x !== id) : [...selected, id]);

  return (
    <div>
      <label className="label">Assignees</label>
      <div className="flex flex-wrap gap-1.5 p-2 rounded-lg border border-surface-300 dark:border-surface-700 min-h-[40px]">
        {selected.length === 0 && (
          <span className="text-xs text-surface-400 py-0.5">No one assigned</span>
        )}
        {selected.map(id => {
          const u = users.find(u => u.id === id);
          return u ? (
            <span
              key={id}
              onClick={() => toggle(id)}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-brand-100 dark:bg-brand-900/40 text-brand-800 dark:text-brand-200 text-xs cursor-pointer hover:bg-brand-200 dark:hover:bg-brand-800/40"
            >
              {u.name} <X className="w-3 h-3" />
            </span>
          ) : null;
        })}
      </div>
      <div className="flex flex-wrap gap-1 mt-1.5">
        {users.filter(u => !selected.includes(u.id)).map(u => (
          <button
            key={u.id}
            type="button"
            onClick={() => toggle(u.id)}
            className="px-2 py-0.5 rounded text-xs bg-surface-100 dark:bg-surface-800 text-surface-600 dark:text-surface-400 hover:bg-surface-200 dark:hover:bg-surface-700 transition-colors"
          >
            + {u.name}
          </button>
        ))}
      </div>
    </div>
  );
}

// ================== NEW TASK MODAL ==================
export interface ProjectChoice {
  id: string;
  name: string;
  clientName?: string | null;
  statuses: string[];
}

export default function NewTaskModal({ users, defaultAssigneeId, projects, onClose, onCreated }: {
  users: User[];
  /** Preselected assignee, read when the modal opens. Pass it only once it is known. */
  defaultAssigneeId?: string;
  /** When given, the modal first asks which project the task belongs to, then shows the other fields. */
  projects?: ProjectChoice[];
  onClose: () => void;
  onCreated: () => void;
}) {
  // Without a project list there is nothing to ask: the task is standalone. null = standalone, undefined = not chosen yet.
  const [project, setProject] = useState<ProjectChoice | null | undefined>(projects ? undefined : null);
  const statusOptions: string[] = project?.statuses?.length ? project.statuses : [...STATUSES];
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<string>('Backlog');
  const [priority, setPriority] = useState('NONE');
  const [dueDate, setDueDate] = useState('');
  const [doneDate, setDoneDate] = useState('');
  const [assigneeIds, setAssigneeIds] = useState<string[]>(defaultAssigneeId ? [defaultAssigneeId] : []);
  const [creating, setCreating] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    if (!dueDate) { toast.error('Due date is required'); return; }
    setCreating(true);
    const { error } = await apiCall('/api/tasks', {
      method: 'POST',
      body: JSON.stringify({
        projectId: project?.id,
        title, description, status, priority,
        assigneeIds,
        dueDate: dueDate || null,
        doneDate: doneDate || null,
      }),
    });
    if (error) toast.error(error);
    else { toast.success('Task created!'); onCreated(); }
    setCreating(false);
  };

  return (
    // !mt-0: the pages' space-y spacing would otherwise push the overlay down and leave an undimmed strip.
    <div className="!mt-0 fixed inset-0 bg-black/30 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="card p-6 w-full max-w-md max-h-[90vh] overflow-y-auto animate-slide-up" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-surface-900 dark:text-white">New Task</h2>
          <button onClick={onClose} className="p-1 rounded hover:bg-surface-100 dark:hover:bg-surface-800">
            <X className="w-4 h-4 text-surface-500" />
          </button>
        </div>
        {project === undefined ? (
          <div>
            <p className="label">Which project is this task for?</p>
            <div className="space-y-1.5 max-h-[55vh] overflow-y-auto">
              {(projects ?? []).map(p => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => { setProject(p); setStatus(p.statuses?.[0] || 'Backlog'); }}
                  className="w-full text-left px-3 py-2.5 rounded-lg border border-surface-300 dark:border-surface-700 hover:bg-surface-100 dark:hover:bg-surface-800 transition-colors"
                >
                  <span className="block text-sm font-medium text-surface-900 dark:text-white">{p.name}</span>
                  {p.clientName && <span className="block text-xs text-surface-500">{p.clientName}</span>}
                </button>
              ))}
              <button
                type="button"
                onClick={() => { setProject(null); setStatus('Backlog'); }}
                className="w-full text-left px-3 py-2.5 rounded-lg border border-dashed border-surface-300 dark:border-surface-700 hover:bg-surface-100 dark:hover:bg-surface-800 transition-colors"
              >
                <span className="block text-sm font-medium text-surface-900 dark:text-white">No project (Personal)</span>
              </button>
            </div>
            <div className="flex justify-end pt-3">
              <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
            </div>
          </div>
        ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {projects && (
            <div className="flex items-center justify-between gap-3 px-3 py-2 rounded-lg bg-surface-100 dark:bg-surface-800 text-sm">
              <span className="text-surface-600 dark:text-surface-300 truncate">
                Project: <strong className="text-surface-900 dark:text-white">{project ? project.name : 'Personal'}</strong>
              </span>
              <button type="button" onClick={() => setProject(undefined)} className="text-xs text-brand-400 hover:underline flex-shrink-0">Change</button>
            </div>
          )}
          <div>
            <label className="label">Title *</label>
            <input
              value={title}
              onChange={e => setTitle(e.target.value)}
              className="input"
              placeholder="What needs to be done?"
              autoFocus
              required
            />
          </div>
          <div>
            <label className="label">Description</label>
            <textarea
              value={description}
              onChange={e => setDescription(e.target.value)}
              className="input min-h-[72px]"
              placeholder="Optional details..."
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="label">Status</label>
              <select value={status} onChange={e => setStatus(e.target.value)} className="select">
                {statusOptions.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Priority</label>
              <select value={priority} onChange={e => setPriority(e.target.value)} className="select">
                <option value="NONE">None</option>
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="URGENT">Urgent</option>
              </select>
            </div>
          </div>
          <AssigneePicker users={users} selected={assigneeIds} onChange={setAssigneeIds} />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="label">Due Date *</label>
              <input
                type="date"
                value={dueDate}
                onChange={e => setDueDate(e.target.value)}
                className="input"
                required
              />
            </div>
            <div>
              <label className="label">Done Date</label>
              <input
                type="date"
                value={doneDate}
                onChange={e => setDoneDate(e.target.value)}
                className="input"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={creating} className="btn-primary">
              {creating ? 'Creating...' : 'Create Task'}
            </button>
          </div>
        </form>
        )}
      </div>
    </div>
  );
}
