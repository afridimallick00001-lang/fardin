import React, { useState } from 'react';
import {
  Check,
  Pause,
  Pin,
  Play,
  Plus,
  RotateCcw,
  SkipForward,
  Volume2,
  VolumeX,
  ArrowRight,
  Trash2,
} from 'lucide-react';
import {
  SOUND_DEFINITIONS,
  TIMER_MODE_LABELS,
  type SoundId,
  type TaskItem,
  type TimerMode,
  type ViewRoute,
} from '../types';
import { formatTimeClock } from '../lib/storage';

interface FocusViewProps {
  mode: TimerMode;
  remainingSeconds: number;
  totalSeconds: number;
  isRunning: boolean;
  onModeChange: (mode: TimerMode) => void;
  onToggleRun: () => void;
  onReset: () => void;
  onSkip: () => void;
  tasks: TaskItem[];
  activeTaskId: string | null;
  onSelectActiveTask: (taskId: string | null) => void;
  onQuickAddTask: (title: string) => void;
  onToggleTaskComplete: (taskId: string) => void;
  onDeleteTask: (taskId: string) => void;
  soundLevels: Record<SoundId, number>;
  isMuted: boolean;
  onToggleQuickSound: (id: SoundId) => void;
  onToggleMute: () => void;
  onNavigate: (route: ViewRoute) => void;
  todaySessions: number;
  todayMinutes: number;
  completedTasksCount: number;
  streakDays: number;
  lastCompletedNotice: string | null;
}

const QUICK_SOUNDS: SoundId[] = ['rain', 'brownNoise', 'wind', 'hearth'];

export function FocusView({
  mode,
  remainingSeconds,
  totalSeconds,
  isRunning,
  onModeChange,
  onToggleRun,
  onReset,
  onSkip,
  tasks,
  activeTaskId,
  onSelectActiveTask,
  onQuickAddTask,
  onToggleTaskComplete,
  onDeleteTask,
  soundLevels,
  isMuted,
  onToggleQuickSound,
  onToggleMute,
  onNavigate,
  todaySessions,
  todayMinutes,
  completedTasksCount,
  streakDays,
  lastCompletedNotice,
}: FocusViewProps) {
  const [quickTitle, setQuickTitle] = useState('');

  const progress = totalSeconds > 0 ? (totalSeconds - remainingSeconds) / totalSeconds : 0;
  const clampedProgress = Math.max(0, Math.min(1, progress));
  const ringRadius = 118;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const strokeDashoffset = ringCircumference * (1 - clampedProgress);

  const activeTask = tasks.find((t) => t.id === activeTaskId && !t.completed) ?? null;
  const queueTasks = tasks.filter((t) => !t.completed).slice(0, 6);
  const completedCountToday = tasks.filter((t) => t.completed).length;

  const anySoundActive = Object.values(soundLevels).some((lvl) => lvl > 0);

  const handleQuickSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = quickTitle.trim();
    if (!trimmed) return;
    onQuickAddTask(trimmed);
    setQuickTitle('');
  };

  return (
    <div className="space-y-8">
      {/* Main 2-column workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Left: Primary Timer Surface */}
        <section
          aria-label="Focus timer"
          className="lg:col-span-7 bg-white dark:bg-[#141921] border border-[#E5E7EB] dark:border-[#242C38] rounded-2xl p-6 sm:p-10 flex flex-col items-center justify-between min-h-[520px]"
        >
          {/* Mode selector */}
          <div
            role="tablist"
            aria-label="Timer mode"
            className="inline-flex items-center gap-1 p-1 bg-[#F1F3F5] dark:bg-[#0D1116] rounded-lg"
          >
            {(['focus', 'shortBreak', 'longBreak'] as TimerMode[]).map((m) => {
              const selected = mode === m;
              return (
                <button
                  key={m}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => onModeChange(m)}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    selected
                      ? 'bg-white dark:bg-[#1E2530] text-[#111827] dark:text-[#F3F4F6] shadow-xs'
                      : 'text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F3F4F6]'
                  }`}
                >
                  {TIMER_MODE_LABELS[m]}
                </button>
              );
            })}
          </div>

          {/* Dial */}
          <div className="relative my-8 flex items-center justify-center w-[272px] h-[272px]">
            <svg
              viewBox="0 0 264 264"
              className="w-full h-full -rotate-90"
              aria-hidden="true"
            >
              <circle
                cx="132"
                cy="132"
                r={ringRadius}
                fill="none"
                strokeWidth="4"
                className="stroke-[#E9ECEF] dark:stroke-[#232B36]"
              />
              <circle
                cx="132"
                cy="132"
                r={ringRadius}
                fill="none"
                strokeWidth="4.5"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={strokeDashoffset}
                className={`transition-[stroke-dashoffset] duration-300 ease-out ${
                  mode === 'focus'
                    ? 'stroke-[#1B4D3E] dark:stroke-[#4C9C80]'
                    : 'stroke-[#5B6B7C] dark:stroke-[#8899AB]'
                }`}
              />
            </svg>

            <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6">
              <span className="text-xs font-medium text-[#6B7280] dark:text-[#9CA3AF] mb-1.5">
                {TIMER_MODE_LABELS[mode]}
              </span>
              <span
                aria-live="polite"
                className="font-mono tabular-nums text-5xl sm:text-[56px] font-medium tracking-tight leading-none text-[#111827] dark:text-[#F3F4F6]"
              >
                {formatTimeClock(remainingSeconds)}
              </span>
              <span className="mt-3 text-xs text-[#6B7280] dark:text-[#9CA3AF] max-w-[180px] truncate">
                {activeTask ? activeTask.title : 'No task pinned'}
              </span>
            </div>
          </div>

          {/* Primary timer controls */}
          <div className="w-full flex flex-col items-center gap-5">
            {lastCompletedNotice && (
              <p
                role="status"
                className="text-xs font-medium text-[#1B4D3E] dark:text-[#6EC2A4]"
              >
                {lastCompletedNotice}
              </p>
            )}

            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={onReset}
                aria-label="Reset timer"
                title="Reset timer (R)"
                className="h-11 w-11 rounded-lg border border-[#E5E7EB] dark:border-[#2A3340] text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F3F4F6] hover:bg-[#F3F4F6] dark:hover:bg-[#1C222B] transition-colors flex items-center justify-center cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={onToggleRun}
                className="h-11 px-8 rounded-lg bg-[#1B4D3E] hover:bg-[#153E32] dark:bg-[#2F7D63] dark:hover:bg-[#3A9174] text-white text-sm font-medium transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4D3E]"
              >
                {isRunning ? (
                  <>
                    <Pause className="w-4 h-4" />
                    Pause
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4" />
                    Start
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onSkip}
                aria-label="Skip to next phase"
                title="Complete and skip"
                className="h-11 w-11 rounded-lg border border-[#E5E7EB] dark:border-[#2A3340] text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F3F4F6] hover:bg-[#F3F4F6] dark:hover:bg-[#1C222B] transition-colors flex items-center justify-center cursor-pointer"
              >
                <SkipForward className="w-4 h-4" />
              </button>
            </div>

            {/* Quiet ambient soundscape strip */}
            <div className="w-full pt-5 border-t border-[#ECEEF1] dark:border-[#222933] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 flex-wrap">
                {QUICK_SOUNDS.map((soundId) => {
                  const def = SOUND_DEFINITIONS.find((s) => s.id === soundId)!;
                  const active = soundLevels[soundId] > 0 && !isMuted;
                  return (
                    <button
                      key={soundId}
                      type="button"
                      onClick={() => onToggleQuickSound(soundId)}
                      aria-pressed={active}
                      className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-[#EFF6F3] dark:bg-[#182E26] text-[#1B4D3E] dark:text-[#7EBBA4]'
                          : 'text-[#4B5563] dark:text-[#9CA3AF] hover:bg-[#F3F4F6] dark:hover:bg-[#1D242E] hover:text-[#111827] dark:hover:text-[#F3F4F6]'
                      }`}
                    >
                      {def.name}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2">
                {anySoundActive && (
                  <button
                    type="button"
                    onClick={onToggleMute}
                    aria-label={isMuted ? 'Unmute soundscapes' : 'Mute soundscapes'}
                    className="p-1.5 rounded-md text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F3F4F6] hover:bg-[#F3F4F6] dark:hover:bg-[#1D242E] transition-colors cursor-pointer"
                  >
                    {isMuted ? (
                      <VolumeX className="w-4 h-4" />
                    ) : (
                      <Volume2 className="w-4 h-4" />
                    )}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onNavigate('sounds')}
                  className="text-xs font-medium text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#1B4D3E] dark:hover:text-[#7EBBA4] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Mixer
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Right: Today's Queue */}
        <section
          aria-label="Today's task queue"
          className="lg:col-span-5 bg-white dark:bg-[#141921] border border-[#E5E7EB] dark:border-[#242C38] rounded-2xl p-6 sm:p-8 flex flex-col"
        >
          <div className="flex items-baseline justify-between gap-4 mb-5">
            <div>
              <h2 className="text-lg font-semibold tracking-tight text-[#111827] dark:text-[#F3F4F6]">
                Today's Queue
              </h2>
              <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-0.5 tabular-nums">
                {queueTasks.length} remaining
                <span className="mx-1.5" aria-hidden="true">·</span>
                {completedCountToday} done
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('tasks')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#1B4D3E] dark:text-[#6EC2A4] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              View all
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Quick add form */}
          <form onSubmit={handleQuickSubmit} className="flex items-center gap-2 mb-5">
            <input
              type="text"
              value={quickTitle}
              onChange={(e) => setQuickTitle(e.target.value)}
              placeholder="Add a task for this session..."
              aria-label="Quick add task"
              className="flex-1 min-w-0 h-10 px-3 rounded-lg bg-[#F6F7F8] dark:bg-[#0D1116] border border-[#E5E7EB] dark:border-[#262E3B] text-sm text-[#111827] dark:text-[#F3F4F6] placeholder:text-[#6B7280] dark:placeholder:text-[#6B7280] focus:outline-none focus:border-[#1B4D3E] dark:focus:border-[#4C9C80]"
            />
            <button
              type="submit"
              disabled={!quickTitle.trim()}
              aria-label="Add task"
              className="h-10 px-3.5 rounded-lg bg-[#111827] dark:bg-[#E5E7EB] text-white dark:text-[#111827] text-xs font-medium hover:bg-[#1F2937] dark:hover:bg-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add
            </button>
          </form>

          {/* Task rows */}
          <div className="flex-1 flex flex-col">
            {queueTasks.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center py-12 px-4 border-t border-[#ECEEF1] dark:border-[#222933]">
                <p className="text-sm font-medium text-[#374151] dark:text-[#D1D5DB]">
                  Your queue is clear
                </p>
                <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-1 max-w-[240px]">
                  Add one thing you want to finish and pin it to the timer.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-[#ECEEF1] dark:divide-[#222933] border-t border-[#ECEEF1] dark:border-[#222933]">
                {queueTasks.map((task) => {
                  const isPinned = activeTaskId === task.id;
                  return (
                    <li
                      key={task.id}
                      className="group py-3 flex items-start gap-3 transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => onToggleTaskComplete(task.id)}
                        aria-label={`Mark "${task.title}" complete`}
                        className="mt-0.5 w-5 h-5 rounded-md border border-[#CBD2D9] dark:border-[#394454] hover:border-[#1B4D3E] dark:hover:border-[#4C9C80] flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                      >
                        {task.completed && (
                          <Check className="w-3 h-3 text-[#1B4D3E] dark:text-[#4C9C80]" />
                        )}
                      </button>

                      <div className="flex-1 min-w-0">
                        <button
                          type="button"
                          onClick={() => onSelectActiveTask(isPinned ? null : task.id)}
                          className="text-left w-full cursor-pointer"
                        >
                          <p className="text-sm font-medium text-[#111827] dark:text-[#F3F4F6] truncate">
                            {task.title}
                          </p>
                          <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-0.5 tabular-nums">
                            {task.priority.charAt(0).toUpperCase() + task.priority.slice(1)} priority
                            <span className="mx-1.5" aria-hidden="true">·</span>
                            {task.completedSessions}/{task.estimatedSessions} sessions
                            {isPinned && (
                              <>
                                <span className="mx-1.5" aria-hidden="true">·</span>
                                <span className="text-[#1B4D3E] dark:text-[#6EC2A4] font-medium">
                                  Pinned
                                </span>
                              </>
                            )}
                          </p>
                        </button>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onSelectActiveTask(isPinned ? null : task.id)}
                          aria-label={isPinned ? 'Unpin task' : 'Pin task to timer'}
                          title={isPinned ? 'Unpin task' : 'Pin to timer'}
                          className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                            isPinned
                              ? 'text-[#1B4D3E] dark:text-[#6EC2A4] bg-[#EFF6F3] dark:bg-[#182E26]'
                              : 'text-[#6B7280] dark:text-[#8B95A5] hover:text-[#111827] dark:hover:text-[#F3F4F6] opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100'
                          }`}
                        >
                          <Pin className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteTask(task.id)}
                          aria-label={`Delete "${task.title}"`}
                          className="p-1.5 rounded-md text-[#6B7280] dark:text-[#8B95A5] hover:text-[#DC2626] transition-colors opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <p className="mt-4 pt-4 border-t border-[#ECEEF1] dark:border-[#222933] text-xs text-[#6B7280] dark:text-[#9CA3AF]">
            Shortcuts: Press <kbd className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-[#F1F3F5] dark:bg-[#0D1116] text-[#374151] dark:text-[#D1D5DB]">Space</kbd> to start or pause, <kbd className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-[#F1F3F5] dark:bg-[#0D1116] text-[#374151] dark:text-[#D1D5DB]">R</kbd> to reset.
          </p>
        </section>
      </div>

      {/* Full-width 4-column summary strip below main split */}
      <section
        aria-label="Today's summary"
        className="grid grid-cols-2 lg:grid-cols-4 gap-6 bg-white dark:bg-[#141921] border border-[#E5E7EB] dark:border-[#242C38] rounded-2xl p-6"
      >
        <div>
          <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">Sessions today</p>
          <p className="font-mono tabular-nums text-2xl font-medium text-[#111827] dark:text-[#F3F4F6] mt-1">
            {todaySessions}
          </p>
        </div>
        <div>
          <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">Minutes focused</p>
          <p className="font-mono tabular-nums text-2xl font-medium text-[#111827] dark:text-[#F3F4F6] mt-1">
            {todayMinutes}
          </p>
        </div>
        <div>
          <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">Tasks completed</p>
          <p className="font-mono tabular-nums text-2xl font-medium text-[#111827] dark:text-[#F3F4F6] mt-1">
            {completedTasksCount}
          </p>
        </div>
        <div>
          <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">Current streak</p>
          <p className="font-mono tabular-nums text-2xl font-medium text-[#111827] dark:text-[#F3F4F6] mt-1">
            {streakDays} {streakDays === 1 ? 'day' : 'days'}
          </p>
        </div>
      </section>
    </div>
  );
}
