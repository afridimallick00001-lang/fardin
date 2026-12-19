import React, { useMemo, useState } from 'react';
import { Check, Pencil, Pin, Plus, Search, Trash2, X } from 'lucide-react';
import type { TaskItem, TaskPriority } from '../types';

interface TasksViewProps {
  tasks: TaskItem[];
  activeTaskId: string | null;
  onAddTask: (task: {
    title: string;
    notes: string;
    priority: TaskPriority;
    estimatedSessions: number;
  }) => void;
  onUpdateTask: (
    taskId: string,
    updates: Partial<Pick<TaskItem, 'title' | 'notes' | 'priority' | 'estimatedSessions'>>
  ) => void;
  onToggleTaskComplete: (taskId: string) => void;
  onDeleteTask: (taskId: string) => void;
  onSelectActiveTask: (taskId: string | null) => void;
  onClearCompleted: () => void;
}

type TaskFilter = 'all' | 'active' | 'completed';

const PRIORITY_LABEL: Record<TaskPriority, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
};

const PRIORITY_TEXT_CLASS: Record<TaskPriority, string> = {
  low: 'text-[#6B7280] dark:text-[#9CA3AF]',
  medium: 'text-[#9A6700] dark:text-[#E2B455]',
  high: 'text-[#B91C1C] dark:text-[#F28482]',
};

export function TasksView({
  tasks,
  activeTaskId,
  onAddTask,
  onUpdateTask,
  onToggleTaskComplete,
  onDeleteTask,
  onSelectActiveTask,
  onClearCompleted,
}: TasksViewProps) {
  const [filter, setFilter] = useState<TaskFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Create form state
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [estimatedSessions, setEstimatedSessions] = useState(1);

  // Editing state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [editPriority, setEditPriority] = useState<TaskPriority>('medium');
  const [editEstimate, setEditEstimate] = useState(1);

  const counts = useMemo(() => {
    const active = tasks.filter((t) => !t.completed).length;
    const completed = tasks.length - active;
    return { all: tasks.length, active, completed };
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tasks.filter((t) => {
      if (filter === 'active' && t.completed) return false;
      if (filter === 'completed' && !t.completed) return false;
      if (q) {
        return (
          t.title.toLowerCase().includes(q) ||
          t.notes.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [tasks, filter, searchQuery]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    onAddTask({
      title: trimmed,
      notes: notes.trim(),
      priority,
      estimatedSessions,
    });
    setTitle('');
    setNotes('');
    setPriority('medium');
    setEstimatedSessions(1);
  };

  const beginEdit = (task: TaskItem) => {
    setEditingId(task.id);
    setEditTitle(task.title);
    setEditNotes(task.notes);
    setEditPriority(task.priority);
    setEditEstimate(task.estimatedSessions);
  };

  const saveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingId || !editTitle.trim()) return;
    onUpdateTask(editingId, {
      title: editTitle.trim(),
      notes: editNotes.trim(),
      priority: editPriority,
      estimatedSessions: editEstimate,
    });
    setEditingId(null);
  };

  return (
    <div className="space-y-8">
      {/* Heading */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#111827] dark:text-[#F3F4F6]">
            Tasks
          </h1>
          <p className="text-sm text-[#4B5563] dark:text-[#9CA3AF] mt-1 tabular-nums">
            {counts.active} open
            <span className="mx-1.5" aria-hidden="true">·</span>
            {counts.completed} completed
          </p>
        </div>

        {counts.completed > 0 && (
          <button
            type="button"
            onClick={onClearCompleted}
            className="self-start sm:self-auto px-3.5 py-2 text-xs font-medium rounded-lg border border-[#E5E7EB] dark:border-[#2A3340] text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F3F4F6] hover:bg-white dark:hover:bg-[#1C222B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Clear completed
          </button>
        )}
      </div>

      {/* Add task panel */}
      <form
        onSubmit={handleCreate}
        className="bg-white dark:bg-[#141921] border border-[#E5E7EB] dark:border-[#242C38] rounded-2xl p-6 space-y-4"
      >
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-6">
            <label
              htmlFor="task-title"
              className="block text-xs font-medium text-[#4B5563] dark:text-[#9CA3AF] mb-1.5"
            >
              Task title
            </label>
            <input
              id="task-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Write project brief, review PR, study chapter 4..."
              className="w-full h-10 px-3 rounded-lg bg-[#F6F7F8] dark:bg-[#0D1116] border border-[#E5E7EB] dark:border-[#262E3B] text-sm text-[#111827] dark:text-[#F3F4F6] placeholder:text-[#6B7280] focus:outline-none focus:border-[#1B4D3E] dark:focus:border-[#4C9C80]"
            />
          </div>

          <div className="md:col-span-3">
            <label
              htmlFor="task-priority"
              className="block text-xs font-medium text-[#4B5563] dark:text-[#9CA3AF] mb-1.5"
            >
              Priority
            </label>
            <select
              id="task-priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value as TaskPriority)}
              className="w-full h-10 px-3 rounded-lg bg-[#F6F7F8] dark:bg-[#0D1116] border border-[#E5E7EB] dark:border-[#262E3B] text-sm text-[#111827] dark:text-[#F3F4F6] focus:outline-none focus:border-[#1B4D3E] dark:focus:border-[#4C9C80]"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>

          <div className="md:col-span-3">
            <label
              htmlFor="task-estimate"
              className="block text-xs font-medium text-[#4B5563] dark:text-[#9CA3AF] mb-1.5"
            >
              Estimated sessions
            </label>
            <input
              id="task-estimate"
              type="number"
              min={1}
              max={12}
              value={estimatedSessions}
              onChange={(e) =>
                setEstimatedSessions(Math.max(1, Math.min(12, Number(e.target.value) || 1)))
              }
              className="w-full h-10 px-3 rounded-lg bg-[#F6F7F8] dark:bg-[#0D1116] border border-[#E5E7EB] dark:border-[#262E3B] text-sm font-mono tabular-nums text-[#111827] dark:text-[#F3F4F6] focus:outline-none focus:border-[#1B4D3E] dark:focus:border-[#4C9C80]"
            />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-end gap-4">
          <div className="flex-1">
            <label
              htmlFor="task-notes"
              className="block text-xs font-medium text-[#4B5563] dark:text-[#9CA3AF] mb-1.5"
            >
              Notes (optional)
            </label>
            <input
              id="task-notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Any context, links, or definition of done"
              className="w-full h-10 px-3 rounded-lg bg-[#F6F7F8] dark:bg-[#0D1116] border border-[#E5E7EB] dark:border-[#262E3B] text-sm text-[#111827] dark:text-[#F3F4F6] placeholder:text-[#6B7280] focus:outline-none focus:border-[#1B4D3E] dark:focus:border-[#4C9C80]"
            />
          </div>

          <button
            type="submit"
            disabled={!title.trim()}
            className="h-10 px-5 rounded-lg bg-[#1B4D3E] hover:bg-[#153E32] dark:bg-[#2F7D63] dark:hover:bg-[#3A9174] text-white text-sm font-medium disabled:opacity-40 disabled:cursor-not-allowed transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Task
          </button>
        </div>
      </form>

      {/* Filter & list surface */}
      <section className="bg-white dark:bg-[#141921] border border-[#E5E7EB] dark:border-[#242C38] rounded-2xl overflow-hidden">
        <div className="p-4 sm:px-6 border-b border-[#ECEEF1] dark:border-[#222933] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="inline-flex items-center gap-1 p-1 bg-[#F1F3F5] dark:bg-[#0D1116] rounded-lg self-start">
            {(['all', 'active', 'completed'] as TaskFilter[]).map((key) => {
              const selected = filter === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFilter(key)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    selected
                      ? 'bg-white dark:bg-[#1E2530] text-[#111827] dark:text-[#F3F4F6] shadow-xs'
                      : 'text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F3F4F6]'
                  }`}
                >
                  {key.charAt(0).toUpperCase() + key.slice(1)} ({counts[key]})
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search tasks..."
              aria-label="Search tasks"
              className="w-full h-9 pl-9 pr-3 rounded-lg bg-[#F6F7F8] dark:bg-[#0D1116] border border-[#E5E7EB] dark:border-[#262E3B] text-sm text-[#111827] dark:text-[#F3F4F6] placeholder:text-[#6B7280] focus:outline-none focus:border-[#1B4D3E] dark:focus:border-[#4C9C80]"
            />
          </div>
        </div>

        {filteredTasks.length === 0 ? (
          <div className="py-16 px-6 text-center">
            <p className="text-sm font-medium text-[#374151] dark:text-[#D1D5DB]">
              {tasks.length === 0
                ? 'No tasks added yet'
                : 'No tasks match your current filter'}
            </p>
            <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-1">
              {tasks.length === 0
                ? 'Use the form above to plan what you want to work through today.'
                : 'Try clearing the search or switching filter tabs.'}
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-[#ECEEF1] dark:divide-[#222933]">
            {filteredTasks.map((task) => {
              const isPinned = activeTaskId === task.id && !task.completed;
              const isEditing = editingId === task.id;

              if (isEditing) {
                return (
                  <li key={task.id} className="p-4 sm:px-6 bg-[#F9FAFB] dark:bg-[#10151C]">
                    <form onSubmit={saveEdit} className="space-y-3">
                      <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                        <input
                          type="text"
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          aria-label="Edit task title"
                          className="md:col-span-6 h-9 px-3 rounded-lg bg-white dark:bg-[#0D1116] border border-[#CBD2D9] dark:border-[#323C4A] text-sm text-[#111827] dark:text-[#F3F4F6] focus:outline-none focus:border-[#1B4D3E]"
                        />
                        <select
                          value={editPriority}
                          onChange={(e) => setEditPriority(e.target.value as TaskPriority)}
                          aria-label="Edit task priority"
                          className="md:col-span-3 h-9 px-3 rounded-lg bg-white dark:bg-[#0D1116] border border-[#CBD2D9] dark:border-[#323C4A] text-sm text-[#111827] dark:text-[#F3F4F6] focus:outline-none focus:border-[#1B4D3E]"
                        >
                          <option value="low">Low</option>
                          <option value="medium">Medium</option>
                          <option value="high">High</option>
                        </select>
                        <input
                          type="number"
                          min={1}
                          max={12}
                          value={editEstimate}
                          onChange={(e) =>
                            setEditEstimate(Math.max(1, Math.min(12, Number(e.target.value) || 1)))
                          }
                          aria-label="Edit estimated sessions"
                          className="md:col-span-3 h-9 px-3 rounded-lg bg-white dark:bg-[#0D1116] border border-[#CBD2D9] dark:border-[#323C4A] text-sm font-mono tabular-nums text-[#111827] dark:text-[#F3F4F6] focus:outline-none focus:border-[#1B4D3E]"
                        />
                      </div>
                      <input
                        type="text"
                        value={editNotes}
                        onChange={(e) => setEditNotes(e.target.value)}
                        placeholder="Notes"
                        aria-label="Edit task notes"
                        className="w-full h-9 px-3 rounded-lg bg-white dark:bg-[#0D1116] border border-[#CBD2D9] dark:border-[#323C4A] text-sm text-[#111827] dark:text-[#F3F4F6] focus:outline-none focus:border-[#1B4D3E]"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="submit"
                          className="px-3.5 py-1.5 rounded-lg bg-[#1B4D3E] dark:bg-[#2F7D63] text-white text-xs font-medium cursor-pointer"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="px-3.5 py-1.5 rounded-lg text-xs font-medium text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F3F4F6] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                          Cancel
                        </button>
                      </div>
                    </form>
                  </li>
                );
              }

              return (
                <li
                  key={task.id}
                  className="px-4 sm:px-6 py-4 flex items-start gap-3.5 hover:bg-[#FAFBFB] dark:hover:bg-[#171D26] transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => onToggleTaskComplete(task.id)}
                    aria-label={
                      task.completed
                        ? `Mark "${task.title}" active`
                        : `Mark "${task.title}" complete`
                    }
                    className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                      task.completed
                        ? 'bg-[#1B4D3E] border-[#1B4D3E] dark:bg-[#2F7D63] dark:border-[#2F7D63] text-white'
                        : 'border-[#CBD2D9] dark:border-[#394454] hover:border-[#1B4D3E] dark:hover:border-[#4C9C80]'
                    }`}
                  >
                    {task.completed && <Check className="w-3 h-3" />}
                  </button>

                  <div className="flex-1 min-w-0">
                    <p
                      className={`text-sm font-medium ${
                        task.completed
                          ? 'line-through text-[#6B7280] dark:text-[#6B7280]'
                          : 'text-[#111827] dark:text-[#F3F4F6]'
                      }`}
                    >
                      {task.title}
                    </p>
                    {task.notes && (
                      <p className="text-xs text-[#4B5563] dark:text-[#9CA3AF] mt-0.5 max-w-2xl">
                        {task.notes}
                      </p>
                    )}
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#6B7280] dark:text-[#9CA3AF] tabular-nums">
                      <span className={PRIORITY_TEXT_CLASS[task.priority]}>
                        {PRIORITY_LABEL[task.priority]} priority
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {task.completedSessions} of {task.estimatedSessions} sessions
                      </span>
                      {isPinned && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-medium text-[#1B4D3E] dark:text-[#6EC2A4]">
                            Pinned to timer
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {!task.completed && (
                      <button
                        type="button"
                        onClick={() => onSelectActiveTask(isPinned ? null : task.id)}
                        aria-label={isPinned ? 'Unpin from timer' : 'Pin to timer'}
                        title={isPinned ? 'Unpin from timer' : 'Pin to timer'}
                        className={`p-2 rounded-lg transition-colors cursor-pointer ${
                          isPinned
                            ? 'text-[#1B4D3E] dark:text-[#6EC2A4] bg-[#EFF6F3] dark:bg-[#182E26]'
                            : 'text-[#6B7280] dark:text-[#9CA3AF] hover:bg-[#F3F4F6] dark:hover:bg-[#222933] hover:text-[#111827] dark:hover:text-[#F3F4F6]'
                        }`}
                      >
                        <Pin className="w-4 h-4" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => beginEdit(task)}
                      aria-label={`Edit "${task.title}"`}
                      className="p-2 rounded-lg text-[#6B7280] dark:text-[#9CA3AF] hover:bg-[#F3F4F6] dark:hover:bg-[#222933] hover:text-[#111827] dark:hover:text-[#F3F4F6] transition-colors cursor-pointer"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteTask(task.id)}
                      aria-label={`Delete "${task.title}"`}
                      className="p-2 rounded-lg text-[#6B7280] dark:text-[#9CA3AF] hover:bg-[#FEF2F2] dark:hover:bg-[#2D1A1C] hover:text-[#DC2626] dark:hover:text-[#F87171] transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
