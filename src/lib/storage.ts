import {
  DEFAULT_PREFERENCES,
  type AppPreferences,
  type SessionRecord,
  type TaskItem,
} from '../types';

const KEYS = {
  tasks: 'cadence_tasks_v1',
  sessions: 'cadence_sessions_v1',
  preferences: 'cadence_preferences_v1',
  activeTaskId: 'cadence_active_task_v1',
} as const;

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private mode failures
  }
}

export function loadTasks(): TaskItem[] {
  return readJson<TaskItem[]>(KEYS.tasks, []);
}

export function saveTasks(tasks: TaskItem[]): void {
  writeJson(KEYS.tasks, tasks);
}

export function loadSessions(): SessionRecord[] {
  return readJson<SessionRecord[]>(KEYS.sessions, []);
}

export function saveSessions(sessions: SessionRecord[]): void {
  writeJson(KEYS.sessions, sessions);
}

export function loadPreferences(): AppPreferences {
  const stored = readJson<Partial<AppPreferences>>(KEYS.preferences, {});
  return {
    ...DEFAULT_PREFERENCES,
    ...stored,
  };
}

export function savePreferences(prefs: AppPreferences): void {
  writeJson(KEYS.preferences, prefs);
}

export function loadActiveTaskId(): string | null {
  try {
    return window.localStorage.getItem(KEYS.activeTaskId);
  } catch {
    return null;
  }
}

export function saveActiveTaskId(taskId: string | null): void {
  try {
    if (taskId) {
      window.localStorage.setItem(KEYS.activeTaskId, taskId);
    } else {
      window.localStorage.removeItem(KEYS.activeTaskId);
    }
  } catch {
    // Ignore storage failures
  }
}

export function isSameDay(isoA: string, dateB: Date): boolean {
  const a = new Date(isoA);
  return (
    a.getFullYear() === dateB.getFullYear() &&
    a.getMonth() === dateB.getMonth() &&
    a.getDate() === dateB.getDate()
  );
}

export function getDayKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function calculateFocusStreak(sessions: SessionRecord[]): number {
  const focusDays = new Set(
    sessions
      .filter((s) => s.mode === 'focus')
      .map((s) => getDayKey(new Date(s.completedAt)))
  );
  if (focusDays.size === 0) return 0;

  let streak = 0;
  const cursor = new Date();
  if (!focusDays.has(getDayKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
  }
  while (focusDays.has(getDayKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function formatTimeClock(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function exportSessionsCsv(sessions: SessionRecord[]): void {
  const header = ['Date', 'Time', 'Mode', 'Duration (min)', 'Task'];
  const rows = sessions.map((s) => {
    const dt = new Date(s.completedAt);
    const date = getDayKey(dt);
    const time = dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const modeLabel =
      s.mode === 'focus'
        ? 'Focus'
        : s.mode === 'shortBreak'
          ? 'Short Break'
          : 'Long Break';
    const task = (s.taskTitle ?? '').replaceAll('"', '""');
    return [date, time, modeLabel, String(s.durationMinutes), `"${task}"`].join(',');
  });

  const csv = [header.join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `cadence-sessions-${getDayKey(new Date())}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
