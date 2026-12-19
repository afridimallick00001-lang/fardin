import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_SOUND_LEVELS,
  TIMER_MODE_LABELS,
  type AppPreferences,
  type SessionRecord,
  type SoundId,
  type SoundPreset,
  type TaskItem,
  type TaskPriority,
  type TimerMode,
  type ViewRoute,
} from './types';
import { audioEngine } from './lib/audioEngine';
import {
  calculateFocusStreak,
  formatTimeClock,
  isSameDay,
  loadActiveTaskId,
  loadPreferences,
  loadSessions,
  loadTasks,
  saveActiveTaskId,
  savePreferences,
  saveSessions,
  saveTasks,
} from './lib/storage';
import { FocusView } from './components/FocusView';
import { TasksView } from './components/TasksView';
import { SoundsView } from './components/SoundsView';
import { HistoryView } from './components/HistoryView';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';

const NAV_ITEMS: Array<{ id: ViewRoute; label: string }> = [
  { id: 'focus', label: 'Focus' },
  { id: 'tasks', label: 'Tasks' },
  { id: 'sounds', label: 'Sounds' },
  { id: 'history', label: 'History' },
];

function getDurationForMode(mode: TimerMode, prefs: AppPreferences): number {
  if (mode === 'focus') return prefs.focusMinutes * 60;
  if (mode === 'shortBreak') return prefs.shortBreakMinutes * 60;
  return prefs.longBreakMinutes * 60;
}

export default function App() {
  const [route, setRoute] = useState<ViewRoute>('focus');
  const [preferences, setPreferences] = useState<AppPreferences>(() => loadPreferences());
  const [tasks, setTasks] = useState<TaskItem[]>(() => loadTasks());
  const [sessions, setSessions] = useState<SessionRecord[]>(() => loadSessions());
  const [activeTaskId, setActiveTaskId] = useState<string | null>(() => loadActiveTaskId());

  // Timer state
  const [mode, setMode] = useState<TimerMode>('focus');
  const [remainingSeconds, setRemainingSeconds] = useState<number>(() =>
    getDurationForMode('focus', loadPreferences())
  );
  const [isRunning, setIsRunning] = useState(false);
  const [completedFocusStreakCycle, setCompletedFocusStreakCycle] = useState(0);
  const [lastCompletedNotice, setLastCompletedNotice] = useState<string | null>(null);
  const endTimeRef = useRef<number | null>(null);

  // Soundscape state
  const [soundLevels, setSoundLevels] = useState<Record<SoundId, number>>({
    ...DEFAULT_SOUND_LEVELS,
  });
  const [masterVolume, setMasterVolume] = useState(70);
  const [isMuted, setIsMuted] = useState(false);

  const totalSeconds = useMemo(
    () => getDurationForMode(mode, preferences),
    [mode, preferences]
  );

  // Sync theme class on <html>
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', preferences.theme === 'dark');
  }, [preferences.theme]);

  // Persist data
  useEffect(() => {
    saveTasks(tasks);
  }, [tasks]);

  useEffect(() => {
    saveSessions(sessions);
  }, [sessions]);

  useEffect(() => {
    savePreferences(preferences);
  }, [preferences]);

  useEffect(() => {
    saveActiveTaskId(activeTaskId);
  }, [activeTaskId]);

  // Clean up audio engine on unmount
  useEffect(() => {
    return () => {
      audioEngine.dispose();
    };
  }, []);

  // Update browser tab title with live countdown when running
  useEffect(() => {
    if (isRunning) {
      document.title = `${formatTimeClock(remainingSeconds)} · ${TIMER_MODE_LABELS[mode]} — Cadence`;
    } else {
      document.title = 'Cadence — Focus Timer & Ambient Workspace';
    }
  }, [isRunning, remainingSeconds, mode]);

  // Complete current session and transition to next phase
  const completeCurrentPhase = useCallback(() => {
    setIsRunning(false);
    endTimeRef.current = null;

    const activeTask = tasks.find((t) => t.id === activeTaskId && !t.completed) ?? null;
    const durationMinutes = Math.max(1, Math.round(totalSeconds / 60));

    const newRecord: SessionRecord = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      mode,
      durationMinutes,
      completedAt: new Date().toISOString(),
      taskId: activeTask?.id,
      taskTitle: activeTask?.title,
    };

    setSessions((prev) => [newRecord, ...prev]);

    if (mode === 'focus' && activeTask) {
      setTasks((prev) =>
        prev.map((t) =>
          t.id === activeTask.id
            ? { ...t, completedSessions: t.completedSessions + 1 }
            : t
        )
      );
    }

    if (preferences.soundChimeEnabled) {
      audioEngine.playCompletionChime();
    }

    let nextMode: TimerMode = 'focus';
    if (mode === 'focus') {
      const nextCount = completedFocusStreakCycle + 1;
      setCompletedFocusStreakCycle(nextCount);
      nextMode = nextCount % 4 === 0 ? 'longBreak' : 'shortBreak';
      setLastCompletedNotice(
        `Completed ${durationMinutes} min focus session. Ready for a ${
          nextMode === 'longBreak' ? 'long' : 'short'
        } break.`
      );
    } else {
      nextMode = 'focus';
      setLastCompletedNotice('Break finished. Ready for your next focus session.');
    }

    const nextDuration = getDurationForMode(nextMode, preferences);
    setMode(nextMode);
    setRemainingSeconds(nextDuration);

    if (preferences.autoStartBreaks && nextMode !== 'focus') {
      endTimeRef.current = Date.now() + nextDuration * 1000;
      setIsRunning(true);
    }
  }, [
    activeTaskId,
    completedFocusStreakCycle,
    mode,
    preferences,
    tasks,
    totalSeconds,
  ]);

  const completePhaseRef = useRef(completeCurrentPhase);
  useEffect(() => {
    completePhaseRef.current = completeCurrentPhase;
  }, [completeCurrentPhase]);

  // High-accuracy countdown loop
  useEffect(() => {
    if (!isRunning) return;

    const interval = window.setInterval(() => {
      if (endTimeRef.current === null) return;
      const secsLeft = Math.ceil((endTimeRef.current - Date.now()) / 1000);
      if (secsLeft <= 0) {
        window.clearInterval(interval);
        setRemainingSeconds(0);
        completePhaseRef.current();
      } else {
        setRemainingSeconds(secsLeft);
      }
    }, 250);

    return () => window.clearInterval(interval);
  }, [isRunning]);

  const handleToggleRun = useCallback(() => {
    setLastCompletedNotice(null);
    setIsRunning((prev) => {
      if (prev) {
        endTimeRef.current = null;
        return false;
      }
      const nextEnd = Date.now() + remainingSeconds * 1000;
      endTimeRef.current = nextEnd;
      return true;
    });
  }, [remainingSeconds]);

  const handleReset = useCallback(() => {
    setIsRunning(false);
    endTimeRef.current = null;
    setLastCompletedNotice(null);
    setRemainingSeconds(getDurationForMode(mode, preferences));
  }, [mode, preferences]);

  const handleModeChange = useCallback(
    (nextMode: TimerMode) => {
      setIsRunning(false);
      endTimeRef.current = null;
      setLastCompletedNotice(null);
      setMode(nextMode);
      setRemainingSeconds(getDurationForMode(nextMode, preferences));
    },
    [preferences]
  );

  // Global keyboard shortcuts (Space to toggle timer, R to reset)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        handleToggleRun();
      } else if (e.key.toLowerCase() === 'r' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        handleReset();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleReset, handleToggleRun]);

  // Task handlers
  const handleAddTask = (input: {
    title: string;
    notes: string;
    priority: TaskPriority;
    estimatedSessions: number;
  }) => {
    const newTask: TaskItem = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title: input.title,
      notes: input.notes,
      priority: input.priority,
      estimatedSessions: input.estimatedSessions,
      completedSessions: 0,
      completed: false,
      createdAt: new Date().toISOString(),
    };
    setTasks((prev) => [newTask, ...prev]);
    if (!activeTaskId) {
      setActiveTaskId(newTask.id);
    }
  };

  const handleQuickAddTask = (title: string) => {
    handleAddTask({
      title,
      notes: '',
      priority: 'medium',
      estimatedSessions: 1,
    });
  };

  const handleUpdateTask = (
    taskId: string,
    updates: Partial<Pick<TaskItem, 'title' | 'notes' | 'priority' | 'estimatedSessions'>>
  ) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, ...updates } : t))
    );
  };

  const handleToggleTaskComplete = (taskId: string) => {
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id !== taskId) return t;
        const completed = !t.completed;
        return {
          ...t,
          completed,
          completedAt: completed ? new Date().toISOString() : undefined,
        };
      })
    );
    if (activeTaskId === taskId) {
      setActiveTaskId(null);
    }
  };

  const handleDeleteTask = (taskId: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== taskId));
    if (activeTaskId === taskId) {
      setActiveTaskId(null);
    }
  };

  const handleClearCompletedTasks = () => {
    setTasks((prev) => prev.filter((t) => !t.completed));
  };

  // Sound handlers
  const handleChannelChange = (id: SoundId, value: number) => {
    setSoundLevels((prev) => {
      const next = { ...prev, [id]: value };
      return next;
    });
    if (isMuted && value > 0) {
      setIsMuted(false);
      audioEngine.setMuted(false);
    }
    audioEngine.setChannelLevel(id, value);
  };

  const handleToggleQuickSound = (id: SoundId) => {
    const current = soundLevels[id];
    const nextValue = current > 0 && !isMuted ? 0 : 42;
    handleChannelChange(id, nextValue);
  };

  const handleMasterVolumeChange = (value: number) => {
    setMasterVolume(value);
    if (value > 0 && isMuted) {
      setIsMuted(false);
      audioEngine.setMuted(false);
    }
    audioEngine.setMasterVolume(value);
  };

  const handleToggleMute = () => {
    setIsMuted((prev) => {
      const next = !prev;
      audioEngine.setMuted(next);
      return next;
    });
  };

  const handleApplyPreset = (preset: SoundPreset) => {
    setSoundLevels({ ...preset.levels });
    if (isMuted) {
      setIsMuted(false);
      audioEngine.setMuted(false);
    }
    audioEngine.setAllLevels(preset.levels);
  };

  const handleResetSounds = () => {
    const zeros = { ...DEFAULT_SOUND_LEVELS };
    setSoundLevels(zeros);
    audioEngine.setAllLevels(zeros);
  };

  // Preferences & History handlers
  const handleUpdatePreferences = (updates: Partial<AppPreferences>) => {
    setPreferences((prev) => {
      const next = { ...prev, ...updates };
      if (!isRunning) {
        if (
          (mode === 'focus' && updates.focusMinutes !== undefined) ||
          (mode === 'shortBreak' && updates.shortBreakMinutes !== undefined) ||
          (mode === 'longBreak' && updates.longBreakMinutes !== undefined)
        ) {
          setRemainingSeconds(getDurationForMode(mode, next));
        }
      }
      return next;
    });
  };

  const handleLogManualSession = (durationMinutes: number, taskTitle: string) => {
    const record: SessionRecord = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      mode: 'focus',
      durationMinutes,
      completedAt: new Date().toISOString(),
      taskTitle: taskTitle || undefined,
    };
    setSessions((prev) => [record, ...prev]);
  };

  const handleClearHistory = () => {
    setSessions([]);
  };

  // Computed daily metrics
  const todayStats = useMemo(() => {
    const now = new Date();
    const todayFocus = sessions.filter(
      (s) => s.mode === 'focus' && isSameDay(s.completedAt, now)
    );
    const todaySessions = todayFocus.length;
    const todayMinutes = todayFocus.reduce((acc, s) => acc + s.durationMinutes, 0);
    const completedTasksCount = tasks.filter(
      (t) => t.completed && t.completedAt && isSameDay(t.completedAt, now)
    ).length;
    const streakDays = calculateFocusStreak(sessions);
    return { todaySessions, todayMinutes, completedTasksCount, streakDays };
  }, [sessions, tasks]);

  const headerActionLabel = isRunning
    ? route === 'focus'
      ? 'Pause Timer'
      : `Pause · ${formatTimeClock(remainingSeconds)}`
    : 'Start Focus';

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F7F8] dark:bg-[#0D1116] text-[#111827] dark:text-[#F3F4F6] transition-colors duration-200">
      {/* Top Bar Contract: exactly 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-20 bg-[#F6F7F8]/95 dark:bg-[#0D1116]/95 backdrop-blur-sm border-b border-[#E5E7EB] dark:border-[#1E2530]">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text wordmark */}
          <button
            type="button"
            onClick={() => setRoute('focus')}
            className="font-display text-lg font-bold tracking-tight text-[#111827] dark:text-[#F3F4F6] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Cadence
          </button>

          {/* Zone 2: 4 single-line text nav links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7"
          >
            {NAV_ITEMS.map((item) => {
              const active = route === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setRoute(item.id)}
                  className={`py-1 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'border-[#1B4D3E] dark:border-[#4C9C80] text-[#111827] dark:text-[#F3F4F6]'
                      : 'border-transparent text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F3F4F6]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <button
            type="button"
            onClick={handleToggleRun}
            className={`px-4 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
              isRunning
                ? 'bg-[#111827] dark:bg-[#E5E7EB] text-white dark:text-[#111827] hover:bg-[#1F2937] dark:hover:bg-white'
                : 'bg-[#1B4D3E] hover:bg-[#153E32] dark:bg-[#2F7D63] dark:hover:bg-[#3A9174] text-white'
            }`}
          >
            {headerActionLabel}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-5 sm:px-8 py-6 sm:py-10">
        {/* Mobile navigation tabs */}
        <nav
          aria-label="Mobile navigation"
          className="md:hidden flex items-center gap-1 p-1 mb-6 bg-[#ECEEF1] dark:bg-[#141921] rounded-lg overflow-x-auto"
        >
          {NAV_ITEMS.map((item) => {
            const active = route === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setRoute(item.id)}
                className={`flex-1 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white dark:bg-[#1E2530] text-[#111827] dark:text-[#F3F4F6] shadow-xs'
                    : 'text-[#4B5563] dark:text-[#9CA3AF]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {route === 'focus' && (
          <FocusView
            mode={mode}
            remainingSeconds={remainingSeconds}
            totalSeconds={totalSeconds}
            isRunning={isRunning}
            onModeChange={handleModeChange}
            onToggleRun={handleToggleRun}
            onReset={handleReset}
            onSkip={completeCurrentPhase}
            tasks={tasks}
            activeTaskId={activeTaskId}
            onSelectActiveTask={setActiveTaskId}
            onQuickAddTask={handleQuickAddTask}
            onToggleTaskComplete={handleToggleTaskComplete}
            onDeleteTask={handleDeleteTask}
            soundLevels={soundLevels}
            isMuted={isMuted}
            onToggleQuickSound={handleToggleQuickSound}
            onToggleMute={handleToggleMute}
            onNavigate={setRoute}
            todaySessions={todayStats.todaySessions}
            todayMinutes={todayStats.todayMinutes}
            completedTasksCount={todayStats.completedTasksCount}
            streakDays={todayStats.streakDays}
            lastCompletedNotice={lastCompletedNotice}
          />
        )}

        {route === 'tasks' && (
          <TasksView
            tasks={tasks}
            activeTaskId={activeTaskId}
            onAddTask={handleAddTask}
            onUpdateTask={handleUpdateTask}
            onToggleTaskComplete={handleToggleTaskComplete}
            onDeleteTask={handleDeleteTask}
            onSelectActiveTask={setActiveTaskId}
            onClearCompleted={handleClearCompletedTasks}
          />
        )}

        {route === 'sounds' && (
          <SoundsView
            soundLevels={soundLevels}
            masterVolume={masterVolume}
            isMuted={isMuted}
            onChannelChange={handleChannelChange}
            onMasterVolumeChange={handleMasterVolumeChange}
            onToggleMute={handleToggleMute}
            onApplyPreset={handleApplyPreset}
            onResetAll={handleResetSounds}
          />
        )}

        {route === 'history' && (
          <HistoryView
            sessions={sessions}
            preferences={preferences}
            onUpdatePreferences={handleUpdatePreferences}
            onLogManualSession={handleLogManualSession}
            onClearHistory={handleClearHistory}
            streakDays={todayStats.streakDays}
          />
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-[#E5E7EB] dark:border-[#1E2530] mt-8">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
          <p>Cadence — saved locally in your browser.</p>
          <div className="flex items-center gap-5">
            <PWAInstallButton variant="footer" />
            <button
              type="button"
              onClick={() =>
                handleUpdatePreferences({
                  theme: preferences.theme === 'light' ? 'dark' : 'light',
                })
              }
              className="hover:text-[#111827] dark:hover:text-[#F3F4F6] transition-colors cursor-pointer"
            >
              {preferences.theme === 'light' ? 'Dark mode' : 'Light mode'}
            </button>
            <button
              type="button"
              onClick={() => setRoute('history')}
              className="hover:text-[#111827] dark:hover:text-[#F3F4F6] transition-colors cursor-pointer"
            >
              Preferences
            </button>
          </div>
        </div>
      </footer>

      <OfflineIndicator />
    </div>
  );
}
