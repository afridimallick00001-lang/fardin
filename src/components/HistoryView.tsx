import React, { useMemo, useState } from 'react';
import { Download, Plus, Trash2 } from 'lucide-react';
import {
  TIMER_MODE_LABELS,
  type AppPreferences,
  type SessionRecord,
  type TimerMode,
} from '../types';
import { exportSessionsCsv, getDayKey } from '../lib/storage';
import { PWAInstallButton } from './PWAInstallButton';

interface HistoryViewProps {
  sessions: SessionRecord[];
  preferences: AppPreferences;
  onUpdatePreferences: (updates: Partial<AppPreferences>) => void;
  onLogManualSession: (durationMinutes: number, taskTitle: string) => void;
  onClearHistory: () => void;
  streakDays: number;
}

type HistoryFilter = 'all' | 'focus' | 'break';

export function HistoryView({
  sessions,
  preferences,
  onUpdatePreferences,
  onLogManualSession,
  onClearHistory,
  streakDays,
}: HistoryViewProps) {
  const [filter, setFilter] = useState<HistoryFilter>('all');
  const [manualMinutes, setManualMinutes] = useState(25);
  const [manualTask, setManualTask] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);

  const summary = useMemo(() => {
    const focusSessions = sessions.filter((s) => s.mode === 'focus');
    const totalMinutes = focusSessions.reduce((acc, s) => acc + s.durationMinutes, 0);
    const avgMinutes =
      focusSessions.length > 0 ? Math.round(totalMinutes / focusSessions.length) : 0;
    return {
      totalFocusCount: focusSessions.length,
      totalMinutes,
      avgMinutes,
    };
  }, [sessions]);

  const weeklyBars = useMemo(() => {
    const days: Array<{ key: string; label: string; minutes: number }> = [];
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const key = getDayKey(d);
      const label = d.toLocaleDateString(undefined, { weekday: 'short' });
      const minutes = sessions
        .filter((s) => s.mode === 'focus' && getDayKey(new Date(s.completedAt)) === key)
        .reduce((acc, s) => acc + s.durationMinutes, 0);
      days.push({ key, label, minutes });
    }
    const maxMinutes = Math.max(60, ...days.map((d) => d.minutes));
    return { days, maxMinutes };
  }, [sessions]);

  const filteredSessions = useMemo(() => {
    return sessions.filter((s) => {
      if (filter === 'focus') return s.mode === 'focus';
      if (filter === 'break') return s.mode !== 'focus';
      return true;
    });
  }, [sessions, filter]);

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const mins = Math.max(1, Math.min(240, Number(manualMinutes) || 25));
    onLogManualSession(mins, manualTask.trim());
    setManualTask('');
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#111827] dark:text-[#F3F4F6]">
            History & Preferences
          </h1>
          <p className="text-sm text-[#4B5563] dark:text-[#9CA3AF] mt-1">
            All sessions and settings are saved locally in this browser.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <PWAInstallButton variant="panel" />
          <button
            type="button"
            disabled={sessions.length === 0}
            onClick={() => exportSessionsCsv(sessions)}
            className="h-9 px-3.5 rounded-lg border border-[#E5E7EB] dark:border-[#2A3340] bg-white dark:bg-[#141921] text-xs font-medium text-[#111827] dark:text-[#F3F4F6] hover:bg-[#F6F7F8] dark:hover:bg-[#1C222B] disabled:opacity-40 disabled:cursor-not-allowed transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>

          {sessions.length > 0 && !confirmClear && (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="h-9 px-3.5 rounded-lg border border-[#E5E7EB] dark:border-[#2A3340] text-xs font-medium text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#DC2626] dark:hover:text-[#F87171] hover:bg-[#FEF2F2] dark:hover:bg-[#2B1A1D] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear log
            </button>
          )}

          {confirmClear && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onClearHistory();
                  setConfirmClear(false);
                }}
                className="h-9 px-3 rounded-lg bg-[#DC2626] text-white text-xs font-medium cursor-pointer"
              >
                Confirm clear
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="h-9 px-2.5 text-xs text-[#4B5563] dark:text-[#9CA3AF] cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Totals strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-6 bg-white dark:bg-[#141921] border border-[#E5E7EB] dark:border-[#242C38] rounded-2xl p-6">
        <div>
          <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">Focus sessions</p>
          <p className="font-mono tabular-nums text-2xl font-medium text-[#111827] dark:text-[#F3F4F6] mt-1">
            {summary.totalFocusCount}
          </p>
        </div>
        <div>
          <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">Total minutes</p>
          <p className="font-mono tabular-nums text-2xl font-medium text-[#111827] dark:text-[#F3F4F6] mt-1">
            {summary.totalMinutes}
          </p>
        </div>
        <div>
          <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">Average session</p>
          <p className="font-mono tabular-nums text-2xl font-medium text-[#111827] dark:text-[#F3F4F6] mt-1">
            {summary.avgMinutes}m
          </p>
        </div>
        <div>
          <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">Focus streak</p>
          <p className="font-mono tabular-nums text-2xl font-medium text-[#111827] dark:text-[#F3F4F6] mt-1">
            {streakDays} {streakDays === 1 ? 'day' : 'days'}
          </p>
        </div>
      </section>

      {/* 7-day chart + Preferences split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <section className="lg:col-span-7 bg-white dark:bg-[#141921] border border-[#E5E7EB] dark:border-[#242C38] rounded-2xl p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-semibold text-[#111827] dark:text-[#F3F4F6]">
              Last 7 days
            </h2>
            <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-0.5">
              Completed focus minutes per day
            </p>
          </div>

          <div className="mt-8 grid grid-cols-7 gap-3 items-end h-44">
            {weeklyBars.days.map((day) => {
              const heightPct =
                day.minutes > 0 ? Math.max(8, (day.minutes / weeklyBars.maxMinutes) * 100) : 2;
              return (
                <div key={day.key} className="flex flex-col items-center gap-2 h-full justify-end">
                  <span className="font-mono tabular-nums text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">
                    {day.minutes > 0 ? `${day.minutes}m` : '—'}
                  </span>
                  <div className="w-full max-w-[40px] flex-1 flex items-end">
                    <div
                      className={`w-full rounded-t-md transition-all duration-300 ${
                        day.minutes > 0
                          ? 'bg-[#1B4D3E] dark:bg-[#4C9C80]'
                          : 'bg-[#ECEEF1] dark:bg-[#222933]'
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span className="text-xs text-[#4B5563] dark:text-[#9CA3AF]">
                    {day.label}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        <section className="lg:col-span-5 bg-white dark:bg-[#141921] border border-[#E5E7EB] dark:border-[#242C38] rounded-2xl p-6 sm:p-8 space-y-5">
          <div>
            <h2 className="text-base font-semibold text-[#111827] dark:text-[#F3F4F6]">
              Timer & Workspace Preferences
            </h2>
            <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-0.5">
              Customize session lengths and feedback.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3">
            {(
              [
                ['focusMinutes', 'Focus'],
                ['shortBreakMinutes', 'Short'],
                ['longBreakMinutes', 'Long'],
              ] as const
            ).map(([field, label]) => (
              <div key={field}>
                <label
                  htmlFor={`pref-${field}`}
                  className="block text-xs text-[#6B7280] dark:text-[#9CA3AF] mb-1.5"
                >
                  {label} (min)
                </label>
                <input
                  id={`pref-${field}`}
                  type="number"
                  min={1}
                  max={120}
                  value={preferences[field]}
                  onChange={(e) => {
                    const val = Math.max(1, Math.min(120, Number(e.target.value) || 1));
                    onUpdatePreferences({ [field]: val });
                  }}
                  className="w-full h-9 px-2.5 rounded-lg bg-[#F6F7F8] dark:bg-[#0D1116] border border-[#E5E7EB] dark:border-[#262E3B] text-sm font-mono tabular-nums text-[#111827] dark:text-[#F3F4F6] focus:outline-none focus:border-[#1B4D3E] dark:focus:border-[#4C9C80]"
                />
              </div>
            ))}
          </div>

          <div className="pt-2 space-y-3 border-t border-[#ECEEF1] dark:border-[#222933]">
            <label className="flex items-center justify-between gap-4 cursor-pointer">
              <span className="text-sm text-[#111827] dark:text-[#F3F4F6]">
                Completion chime
              </span>
              <input
                type="checkbox"
                checked={preferences.soundChimeEnabled}
                onChange={(e) =>
                  onUpdatePreferences({ soundChimeEnabled: e.target.checked })
                }
                className="w-4 h-4 accent-[#1B4D3E] cursor-pointer"
              />
            </label>

            <label className="flex items-center justify-between gap-4 cursor-pointer">
              <span className="text-sm text-[#111827] dark:text-[#F3F4F6]">
                Auto-start breaks
              </span>
              <input
                type="checkbox"
                checked={preferences.autoStartBreaks}
                onChange={(e) =>
                  onUpdatePreferences({ autoStartBreaks: e.target.checked })
                }
                className="w-4 h-4 accent-[#1B4D3E] cursor-pointer"
              />
            </label>

            <div className="flex items-center justify-between gap-4 pt-1">
              <span className="text-sm text-[#111827] dark:text-[#F3F4F6]">
                Appearance
              </span>
              <div className="inline-flex items-center gap-1 p-1 bg-[#F1F3F5] dark:bg-[#0D1116] rounded-lg">
                {(['light', 'dark'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => onUpdatePreferences({ theme: mode })}
                    className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                      preferences.theme === mode
                        ? 'bg-white dark:bg-[#1E2530] text-[#111827] dark:text-[#F3F4F6] shadow-xs'
                        : 'text-[#4B5563] dark:text-[#9CA3AF]'
                    }`}
                  >
                    {mode === 'light' ? 'Light' : 'Dark'}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Session Log */}
      <section className="bg-white dark:bg-[#141921] border border-[#E5E7EB] dark:border-[#242C38] rounded-2xl overflow-hidden">
        <div className="p-4 sm:px-6 border-b border-[#ECEEF1] dark:border-[#222933] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="inline-flex items-center gap-1 p-1 bg-[#F1F3F5] dark:bg-[#0D1116] rounded-lg self-start">
            {(
              [
                ['all', 'All'],
                ['focus', 'Focus'],
                ['break', 'Breaks'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  filter === key
                    ? 'bg-white dark:bg-[#1E2530] text-[#111827] dark:text-[#F3F4F6] shadow-xs'
                    : 'text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F3F4F6]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <form onSubmit={handleManualSubmit} className="flex flex-wrap sm:flex-nowrap items-center gap-2">
            <input
              type="text"
              value={manualTask}
              onChange={(e) => setManualTask(e.target.value)}
              placeholder="Log an offline session..."
              aria-label="Manual session task name"
              className="flex-1 min-w-[160px] h-9 px-3 rounded-lg bg-[#F6F7F8] dark:bg-[#0D1116] border border-[#E5E7EB] dark:border-[#262E3B] text-xs text-[#111827] dark:text-[#F3F4F6] placeholder:text-[#6B7280] focus:outline-none focus:border-[#1B4D3E]"
            />
            <input
              type="number"
              min={1}
              max={240}
              value={manualMinutes}
              onChange={(e) => setManualMinutes(Number(e.target.value) || 25)}
              aria-label="Manual session duration in minutes"
              className="w-16 h-9 px-2 rounded-lg bg-[#F6F7F8] dark:bg-[#0D1116] border border-[#E5E7EB] dark:border-[#262E3B] text-xs font-mono tabular-nums text-[#111827] dark:text-[#F3F4F6] focus:outline-none focus:border-[#1B4D3E]"
            />
            <button
              type="submit"
              className="h-9 px-3 rounded-lg bg-[#111827] dark:bg-[#E5E7EB] text-white dark:text-[#111827] text-xs font-medium inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Log
            </button>
          </form>
        </div>

        {filteredSessions.length === 0 ? (
          <div className="py-14 px-6 text-center">
            <p className="text-sm font-medium text-[#374151] dark:text-[#D1D5DB]">
              No sessions recorded yet
            </p>
            <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-1">
              Complete a timer cycle or log a session above to see your history here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#ECEEF1] dark:border-[#222933] text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                  <th className="py-3 px-6 font-medium">Session</th>
                  <th className="py-3 px-6 font-medium">Task</th>
                  <th className="py-3 px-6 font-medium">Completed</th>
                  <th className="py-3 px-6 font-medium text-right">Duration</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEEF1] dark:divide-[#222933]">
                {filteredSessions.map((session) => {
                  const dt = new Date(session.completedAt);
                  const modeLabel = TIMER_MODE_LABELS[session.mode as TimerMode];
                  return (
                    <tr
                      key={session.id}
                      className="hover:bg-[#FAFBFB] dark:hover:bg-[#171D26] transition-colors"
                    >
                      <td className="py-3 px-6 text-[#111827] dark:text-[#F3F4F6] font-medium whitespace-nowrap">
                        {modeLabel}
                      </td>
                      <td className="py-3 px-6 text-[#4B5563] dark:text-[#9CA3AF] max-w-xs truncate">
                        {session.taskTitle || 'Unassigned'}
                      </td>
                      <td className="py-3 px-6 text-xs text-[#6B7280] dark:text-[#9CA3AF] tabular-nums whitespace-nowrap">
                        {dt.toLocaleDateString(undefined, {
                          month: 'short',
                          day: 'numeric',
                        })}{' '}
                        ·{' '}
                        {dt.toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>
                      <td className="py-3 px-6 text-right font-mono tabular-nums text-[#111827] dark:text-[#F3F4F6] whitespace-nowrap">
                        {session.durationMinutes} min
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
