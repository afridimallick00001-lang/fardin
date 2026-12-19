import React from 'react';
import { RotateCcw, Volume2, VolumeX } from 'lucide-react';
import {
  SOUND_DEFINITIONS,
  SOUND_PRESETS,
  type SoundId,
  type SoundPreset,
} from '../types';

interface SoundsViewProps {
  soundLevels: Record<SoundId, number>;
  masterVolume: number;
  isMuted: boolean;
  onChannelChange: (id: SoundId, value: number) => void;
  onMasterVolumeChange: (value: number) => void;
  onToggleMute: () => void;
  onApplyPreset: (preset: SoundPreset) => void;
  onResetAll: () => void;
}

export function SoundsView({
  soundLevels,
  masterVolume,
  isMuted,
  onChannelChange,
  onMasterVolumeChange,
  onToggleMute,
  onApplyPreset,
  onResetAll,
}: SoundsViewProps) {
  const activeCount = Object.values(soundLevels).filter((v) => v > 0).length;

  const isPresetActive = (preset: SoundPreset) =>
    SOUND_DEFINITIONS.every((def) => preset.levels[def.id] === soundLevels[def.id]);

  return (
    <div className="space-y-8">
      {/* Header + Master control */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#111827] dark:text-[#F3F4F6]">
            Soundscapes
          </h1>
          <p className="text-sm text-[#4B5563] dark:text-[#9CA3AF] mt-1">
            Blend procedural ambient layers generated directly in your browser.
          </p>
        </div>

        <div className="flex items-center gap-4 bg-white dark:bg-[#141921] border border-[#E5E7EB] dark:border-[#242C38] rounded-xl px-4 py-3">
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={isMuted ? 'Unmute master volume' : 'Mute master volume'}
            className="text-[#374151] dark:text-[#D1D5DB] hover:text-[#1B4D3E] dark:hover:text-[#6EC2A4] transition-colors cursor-pointer"
          >
            {isMuted || masterVolume === 0 ? (
              <VolumeX className="w-4 h-4" />
            ) : (
              <Volume2 className="w-4 h-4" />
            )}
          </button>

          <div className="w-32 sm:w-40 flex items-center">
            <input
              type="range"
              min={0}
              max={100}
              value={isMuted ? 0 : masterVolume}
              onChange={(e) => onMasterVolumeChange(Number(e.target.value))}
              aria-label="Master volume"
              className="studio-slider"
              style={{
                background: `linear-gradient(to right, var(--slider-fill, #1B4D3E) ${
                  isMuted ? 0 : masterVolume
                }%, rgba(148,163,184,0.28) ${isMuted ? 0 : masterVolume}%)`,
              }}
            />
          </div>

          <span className="font-mono tabular-nums text-xs text-[#4B5563] dark:text-[#9CA3AF] w-9 text-right">
            {isMuted ? 0 : masterVolume}%
          </span>

          <button
            type="button"
            onClick={onResetAll}
            disabled={activeCount === 0}
            aria-label="Reset all channels"
            title="Reset all channels"
            className="pl-3 border-l border-[#ECEEF1] dark:border-[#222933] text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F3F4F6] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Presets */}
      <section aria-label="Sound presets" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {SOUND_PRESETS.map((preset) => {
          const active = isPresetActive(preset);
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => onApplyPreset(preset)}
              aria-pressed={active}
              className={`text-left p-5 rounded-2xl border transition-colors cursor-pointer ${
                active
                  ? 'bg-[#EFF6F3] dark:bg-[#162721] border-[#1B4D3E] dark:border-[#4C9C80]'
                  : 'bg-white dark:bg-[#141921] border-[#E5E7EB] dark:border-[#242C38] hover:border-[#CBD2D9] dark:hover:border-[#394454]'
              }`}
            >
              <p className="text-sm font-semibold text-[#111827] dark:text-[#F3F4F6]">
                {preset.name}
              </p>
              <p className="text-xs text-[#4B5563] dark:text-[#9CA3AF] mt-1 leading-relaxed">
                {preset.description}
              </p>
            </button>
          );
        })}
      </section>

      {/* Channels Grid */}
      <section
        aria-label="Ambient channels"
        className="bg-white dark:bg-[#141921] border border-[#E5E7EB] dark:border-[#242C38] rounded-2xl divide-y divide-[#ECEEF1] dark:divide-[#222933]"
      >
        {SOUND_DEFINITIONS.map((channel) => {
          const level = soundLevels[channel.id];
          const isPlaying = level > 0 && !isMuted && masterVolume > 0;
          return (
            <div
              key={channel.id}
              className="p-5 sm:px-7 sm:py-5 flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-8"
            >
              <div className="sm:w-64 shrink-0">
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => onChannelChange(channel.id, level > 0 ? 0 : 45)}
                    className="text-sm font-semibold text-[#111827] dark:text-[#F3F4F6] hover:text-[#1B4D3E] dark:hover:text-[#6EC2A4] transition-colors text-left cursor-pointer"
                  >
                    {channel.name}
                  </button>
                  {isPlaying && (
                    <span className="text-[11px] font-medium text-[#1B4D3E] dark:text-[#6EC2A4]">
                      Playing
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-0.5">
                  {channel.description}
                </p>
              </div>

              <div className="flex-1 flex items-center gap-4">
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={level}
                  onChange={(e) => onChannelChange(channel.id, Number(e.target.value))}
                  aria-label={`${channel.name} volume`}
                  className="studio-slider flex-1"
                  style={{
                    background: `linear-gradient(to right, ${
                      isPlaying ? 'var(--slider-fill)' : '#64748B'
                    } ${level}%, rgba(148,163,184,0.28) ${level}%)`,
                  }}
                />
                <span className="font-mono tabular-nums text-xs text-[#4B5563] dark:text-[#9CA3AF] w-10 text-right shrink-0">
                  {level}%
                </span>
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
}
