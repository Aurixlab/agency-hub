'use client';

import { useFetch, apiCall } from '@/hooks/useFetch';
import { Project, Template } from '@/types';
import { Plus, FolderKanban, RefreshCw, Trash2, RotateCcw, Search, X, ChevronDown, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

export default function ProjectsPage() {
  const { data: projects, loading, refetch } = useFetch<Project[]>('/api/projects');
  const { data: archived, refetch: refetchArchived } = useFetch<Project[]>('/api/projects?archived=true');
  const { data: templates } = useFetch<Template[]>('/api/templates');
  const { data: me } = useFetch<any>('/api/auth/me', { pollInterval: false });
  const [archivedOpen, setArchivedOpen] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [newName, setNewName] = useState('');
  const [newClient, setNewClient] = useState('');
  const [newTemplate, setNewTemplate] = useState('');
  const [creating, setCreating] = useState(false);
  const [search, setSearch] = useState('');
  const [customStatuses, setCustomStatuses] = useState<string[]>([]);
  const [newStatusInput, setNewStatusInput] = useState('');

  const filteredProjects = projects?.filter(p =>
    !p.deletedAt &&
    (p.name.toLowerCase().includes(search.toLowerCase()) ||
     p.clientName?.toLowerCase().includes(search.toLowerCase()))
  ) || [];

  const addStatus = () => {
    const val = newStatusInput.trim();
    if (!val) return;
    if (customStatuses.length >= 10) {
      toast.error('Maximum 10 workflow stages allowed');
      return;
    }
    if (customStatuses.some(s => s.toLowerCase() === val.toLowerCase())) {
      toast.error('This workflow name already exists');
      return;
    }
    setCustomStatuses([...customStatuses, val]);
    setNewStatusInput('');
  };

  const removeStatus = (index: number) => {
    setCustomStatuses(customStatuses.filter((_, i) => i !== index));
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;

    // If no template and no custom statuses, warn user
    if (!newTemplate && customStatuses.length === 0) {
      toast.error('Add at least one workflow stage or select a template');
      return;
    }

    setCreating(true);

    const { data, error } = await apiCall('/api/projects', {
      method: 'POST',
      body: JSON.stringify({
        name: newName,
        clientName: newClient || null,
        templateId: newTemplate || null,
        customStatuses: !newTemplate ? customStatuses : undefined,
      }),
    });

    if (error) {
      toast.error(error);
    } else {
      toast.success('Project created!');
      setShowNew(false);
      setNewName('');
      setNewClient('');
      setNewTemplate('');
      setCustomStatuses([]);
      setNewStatusInput('');
      refetch();
    }
    setCreating(false);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Move this project to trash?')) return;
    const { error } = await apiCall(`/api/projects/${id}`, { method: 'DELETE' });
    if (error) toast.error(error);
    else { toast.success('Project moved to trash'); refetch(); }
  };

  const handleRestore = async (id: string) => {
    const { error } = await apiCall(`/api/projects/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'active' }),
    });
    if (error) toast.error(error);
    else { toast.success('Project restored'); refetch(); refetchArchived(); }
  };

  const closeModal = () => {
    setShowNew(false);
    setNewName('');
    setNewClient('');
    setNewTemplate('');
    setCustomStatuses([]);
    setNewStatusInput('');
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-full overflow-x-hidden">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-bold text-surface-900 dark:text-white">Projects</h1>
          <p className="text-surface-500 dark:text-surface-400 mt-1 text-sm">
            {filteredProjects.length} active project{filteredProjects.length !== 1 ? 's' : ''}
          </p>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button onClick={() => refetch()} className="btn-ghost btn-sm">
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
          <button onClick={() => setShowNew(true)} className="btn-primary btn-sm">
            <Plus className="w-4 h-4" />
            New Project
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-400" />
        <input
          type="text"
          placeholder="Search projects..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="input pl-10"
        />
      </div>

      {/* Create project modal */}
      {showNew && (
        <div className="fixed inset-0 bg-black/30 z-50 flex items-center justify-center p-4" onClick={closeModal}>
          <div className="card p-6 w-full max-w-lg animate-slide-up max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-surface-900 dark:text-white">Create Project</h2>
              <button onClick={closeModal} className="p-1 rounded hover:bg-surface-100 dark:hover:bg-surface-800">
                <X className="w-4 h-4 text-surface-500" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="label">Project Name *</label>
                <input
                  value={newName}
                  onChange={e => setNewName(e.target.value)}
                  className="input"
                  placeholder="e.g. Website Redesign"
                  autoFocus
                  required
                />
              </div>
              <div>
                <label className="label">Client Name</label>
                <input
                  value={newClient}
                  onChange={e => setNewClient(e.target.value)}
                  className="input"
                  placeholder="Optional"
                />
              </div>
              <div>
                <label className="label">Template</label>
                <select
                  value={newTemplate}
                  onChange={e => {
                    setNewTemplate(e.target.value);
                    if (e.target.value) setCustomStatuses([]);
                  }}
                  className="select"
                >
                  <option value="">No template (custom workflow)</option>
                  {templates?.map(t => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </select>
                <p className="text-xs text-surface-500 mt-1">
                  {newTemplate
                    ? 'Templates pre-fill statuses, tags, and sample tasks'
                    : 'Define your own workflow stages below'
                  }
                </p>
              </div>

              {/* Custom workflow stages — only shown when no template */}
              {!newTemplate && (
                <div>
                  <label className="label">Workflow Stages *</label>
                  <p className="text-xs text-surface-500 mb-2">
                    Add up to 10 stages. Tasks will move through these stages left to right on the board.
                  </p>

                  {/* Current stages */}
                  {customStatuses.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mb-3">
                      {customStatuses.map((status, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-surface-100 dark:bg-surface-800 text-sm text-surface-700 dark:text-surface-300"
                        >
                          <span className="text-[10px] text-surface-400 mr-0.5">{idx + 1}.</span>
                          {status}
                          <button
                            type="button"
                            onClick={() => removeStatus(idx)}
                            className="ml-0.5 p-0.5 rounded hover:bg-surface-200 dark:hover:bg-surface-700 text-surface-400 hover:text-red-500"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Add new stage */}
                  {customStatuses.length < 10 && (
                    <div className="flex gap-2">
                      <input
                        value={newStatusInput}
                        onChange={e => setNewStatusInput(e.target.value)}
                        onKeyDown={e => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            addStatus();
                          }
                        }}
                        className="input flex-1"
                        placeholder={customStatuses.length === 0 ? 'e.g. Backlog' : `Stage ${customStatuses.length + 1}`}
                      />
                      <button
                        type="button"
                        onClick={addStatus}
                        className="btn-secondary btn-sm"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Add
                      </button>
                    </div>
                  )}

                  {customStatuses.length >= 10 && (
                    <p className="text-xs text-surface-400 mt-1">Maximum 10 stages reached</p>
                  )}

                  {customStatuses.length === 0 && (
                    <p className="text-xs text-amber-600 dark:text-amber-400 mt-2">
                      Add at least one workflow stage to create the project
                    </p>
                  )}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={closeModal} className="btn-secondary">Cancel</button>
                <button type="submit" disabled={creating} className="btn-primary">
                  {creating ? 'Creating...' : 'Create Project'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Projects grid */}
      {loading ? (
        <div className="py-12 text-center text-surface-400">Loading projects...</div>
      ) : filteredProjects.length === 0 ? (
        <div className="card py-16 text-center">
          <FolderKanban className="w-12 h-12 mx-auto mb-3 text-surface-300 dark:text-surface-600" />
          <p className="text-surface-500 dark:text-surface-400">
            {search ? 'No projects match your search' : 'No projects yet'}
          </p>
          {!search && (
            <button onClick={() => setShowNew(true)} className="btn-primary btn-sm mt-4">
              <Plus className="w-4 h-4" />
              Create your first project
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredProjects.map(project => (
            <Link
              key={project.id}
              href={`/projects/${project.id}`}
              className="card-hover p-5 group"
            >
              <div className="flex items-start justify-between">
                <div className="min-w-0 flex-1">
                  <h3 className="font-semibold text-surface-900 dark:text-white truncate group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors">
                    {project.name}
                  </h3>
                  {project.clientName && (
                    <p className="text-sm text-surface-500 mt-0.5 truncate">{project.clientName}</p>
                  )}
                </div>
                <button
                  onClick={e => { e.preventDefault(); e.stopPropagation(); handleDelete(project.id); }}
                  className="p-1.5 rounded-lg text-surface-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 opacity-0 group-hover:opacity-100 transition-all"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <div className="flex items-center gap-3 mt-4 text-xs text-surface-500">
                <span>{project._count?.tasks || 0} tasks</span>
                <span>·</span>
                <span>Updated {format(new Date(project.updatedAt), 'MMM d')}</span>
              </div>
              {project.statuses && (
                <div className="flex gap-1 mt-3 flex-wrap">
                  {(project.statuses as string[]).slice(0, 5).map(s => (
                    <span key={s} className="px-2 py-0.5 rounded text-[10px] bg-surface-100 dark:bg-surface-800 text-surface-600 dark:text-surface-400">
                      {s}
                    </span>
                  ))}
                  {(project.statuses as string[]).length > 5 && (
                    <span className="text-[10px] text-surface-400">+{(project.statuses as string[]).length - 5}</span>
                  )}
                </div>
              )}
            </Link>
          ))}
        </div>
      )}

      {/* Archived: kept, but out of the way */}
      {archived && archived.length > 0 && (
        <section className="rounded-xl border border-surface-200/70 dark:border-surface-800/70">
          <button
            onClick={() => setArchivedOpen(o => !o)}
            aria-expanded={archivedOpen}
            className="flex w-full items-center gap-2 px-5 py-3.5 text-left text-sm text-surface-600 dark:text-surface-400 hover:text-surface-900 dark:hover:text-surface-100 transition-colors"
          >
            {archivedOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
            <span className="font-medium">Archived ({archived.length})</span>
          </button>
          {archivedOpen && (
            <ul className="divide-y divide-surface-100 dark:divide-surface-800/70 border-t border-surface-100 dark:border-surface-800/70">
              {archived.map(project => (
                <li key={project.id} className="flex items-center gap-3 px-5 py-3 hover:bg-surface-50 dark:hover:bg-surface-800/50 transition-colors">
                  <Link href={`/projects/${project.id}`} className="flex-1 min-w-0">
                    <p className="text-sm text-surface-600 dark:text-surface-400 truncate">{project.name}</p>
                    <p className="text-xs text-surface-500 mt-0.5 truncate">
                      {project.clientName ? `${project.clientName} · ` : ''}{project._count?.tasks || 0} tasks
                    </p>
                  </Link>
                  {me?.role === 'ADMIN' && (
                    <button onClick={() => handleRestore(project.id)} className="btn-ghost btn-sm flex-shrink-0">
                      <RotateCcw className="w-3.5 h-3.5" />
                      Restore
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
