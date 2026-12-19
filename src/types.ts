export type TimerMode = 'focus' | 'shortBreak' | 'longBreak';

export type ViewRoute = 'focus' | 'tasks' | 'sounds' | 'history';

export type TaskPriority = 'low' | 'medium' | 'high';

export type SoundId =
  | 'rain'
  | 'brownNoise'
  | 'wind'
  | 'hearth'
  | 'ocean'
  | 'hum';

export interface TaskItem {
  id: string;
  title: string;
  notes: string;
  priority: TaskPriority;
  estimatedSessions: number;
  completedSessions: number;
  completed: boolean;
  createdAt: string;
  completedAt?: string;
}

export interface SessionRecord {
  id: string;
  mode: TimerMode;
  durationMinutes: number;
  completedAt: string;
  taskId?: string;
  taskTitle?: string;
}

export interface SoundDefinition {
  id: SoundId;
  name: string;
  description: string;
}

export interface SoundPreset {
  id: string;
  name: string;
  description: string;
  levels: Record<SoundId, number>;
}

export interface AppPreferences {
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  soundChimeEnabled: boolean;
  autoStartBreaks: boolean;
  theme: 'light' | 'dark';
}

export const SOUND_DEFINITIONS: SoundDefinition[] = [
  {
    id: 'rain',
    name: 'Soft Rain',
    description: 'Steady rainfall over leaves and glass.',
  },
  {
    id: 'brownNoise',
    name: 'Brown Noise',
    description: 'Deep, warm rumble for masking distraction.',
  },
  {
    id: 'wind',
    name: 'Forest Wind',
    description: 'Slow shifting air through high canopy.',
  },
  {
    id: 'hearth',
    name: 'Warm Hearth',
    description: 'Low ember glow with occasional soft crackle.',
  },
  {
    id: 'ocean',
    name: 'Ocean Tide',
    description: 'Gentle rolling surf with slow swell rhythm.',
  },
  {
    id: 'hum',
    name: 'Study Hum',
    description: 'Subtle resonant drone tuned for deep focus.',
  },
];

export const DEFAULT_SOUND_LEVELS: Record<SoundId, number> = {
  rain: 0,
  brownNoise: 0,
  wind: 0,
  hearth: 0,
  ocean: 0,
  hum: 0,
};

export const SOUND_PRESETS: SoundPreset[] = [
  {
    id: 'deep-work',
    name: 'Deep Work',
    description: 'Balanced brown noise with a whisper of rain.',
    levels: {
      rain: 28,
      brownNoise: 52,
      wind: 0,
      hearth: 0,
      ocean: 0,
      hum: 16,
    },
  },
  {
    id: 'rainy-reading',
    name: 'Rainy Reading',
    description: 'Soft rainfall paired with a warm hearth.',
    levels: {
      rain: 62,
      brownNoise: 0,
      wind: 14,
      hearth: 42,
      ocean: 0,
      hum: 0,
    },
  },
  {
    id: 'coastal-calm',
    name: 'Coastal Calm',
    description: 'Rolling ocean tide under a quiet breeze.',
    levels: {
      rain: 0,
      brownNoise: 12,
      wind: 30,
      hearth: 0,
      ocean: 65,
      hum: 0,
    },
  },
  {
    id: 'silence',
    name: 'Silence',
    description: 'Turn all ambient channels down to zero.',
    levels: { ...DEFAULT_SOUND_LEVELS },
  },
];

export const DEFAULT_PREFERENCES: AppPreferences = {
  focusMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  soundChimeEnabled: true,
  autoStartBreaks: false,
  theme: 'light',
};

export const TIMER_MODE_LABELS: Record<TimerMode, string> = {
  focus: 'Focus',
  shortBreak: 'Short Break',
  longBreak: 'Long Break',
};
