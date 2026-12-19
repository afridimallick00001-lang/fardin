import type { SoundId } from '../types';

interface ChannelNodes {
  gain: GainNode;
  cleanup: () => void;
}

class AmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private channels = new Map<SoundId, ChannelNodes>();
  private masterVolume = 0.7;
  private isMuted = false;

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.isMuted ? 0 : this.masterVolume;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private createNoiseBuffer(ctx: AudioContext, type: 'pink' | 'brown' | 'white', durationSec = 4): AudioBuffer {
    const length = ctx.sampleRate * durationSec;
    const buffer = ctx.createBuffer(2, length, ctx.sampleRate);

    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      if (type === 'white') {
        for (let i = 0; i < length; i++) {
          data[i] = Math.random() * 2 - 1;
        }
      } else if (type === 'pink') {
        let b0 = 0;
        let b1 = 0;
        let b2 = 0;
        let b3 = 0;
        let b4 = 0;
        let b5 = 0;
        let b6 = 0;
        for (let i = 0; i < length; i++) {
          const white = Math.random() * 2 - 1;
          b0 = 0.99886 * b0 + white * 0.0555179;
          b1 = 0.99332 * b1 + white * 0.0750759;
          b2 = 0.969 * b2 + white * 0.153852;
          b3 = 0.8665 * b3 + white * 0.3104856;
          b4 = 0.55 * b4 + white * 0.5329522;
          b5 = -0.7616 * b5 - white * 0.016898;
          data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045;
          b6 = white * 0.115926;
        }
      } else {
        let lastOut = 0;
        for (let i = 0; i < length; i++) {
          const white = Math.random() * 2 - 1;
          lastOut = (lastOut + 0.02 * white) / 1.02;
          data[i] = lastOut * 2.2;
        }
      }
    }
    return buffer;
  }

  private buildChannel(id: SoundId): ChannelNodes {
    const ctx = this.ensureContext();
    const outGain = ctx.createGain();
    outGain.gain.value = 0;
    outGain.connect(this.masterGain!);

    const disposables: Array<{ stop?: () => void; disconnect: () => void }> = [];
    const intervals: number[] = [];

    if (id === 'rain') {
      const source = ctx.createBufferSource();
      source.buffer = this.createNoiseBuffer(ctx, 'pink', 5);
      source.loop = true;

      const lowShelf = ctx.createBiquadFilter();
      lowShelf.type = 'highpass';
      lowShelf.frequency.value = 260;

      const softTop = ctx.createBiquadFilter();
      softTop.type = 'lowpass';
      softTop.frequency.value = 3400;

      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.18;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 500;
      lfo.connect(lfoGain);
      lfoGain.connect(softTop.frequency);

      source.connect(lowShelf);
      lowShelf.connect(softTop);
      softTop.connect(outGain);

      source.start();
      lfo.start();
      disposables.push(source, lfo, lowShelf, softTop, lfoGain);
    } else if (id === 'brownNoise') {
      const source = ctx.createBufferSource();
      source.buffer = this.createNoiseBuffer(ctx, 'brown', 6);
      source.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 460;

      const boost = ctx.createGain();
      boost.gain.value = 0.85;

      source.connect(filter);
      filter.connect(boost);
      boost.connect(outGain);

      source.start();
      disposables.push(source, filter, boost);
    } else if (id === 'wind') {
      const source = ctx.createBufferSource();
      source.buffer = this.createNoiseBuffer(ctx, 'pink', 6);
      source.loop = true;

      const bandpass = ctx.createBiquadFilter();
      bandpass.type = 'bandpass';
      bandpass.frequency.value = 420;
      bandpass.Q.value = 1.6;

      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.09;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 220;
      lfo.connect(lfoGain);
      lfoGain.connect(bandpass.frequency);

      const trim = ctx.createGain();
      trim.gain.value = 1.35;

      source.connect(bandpass);
      bandpass.connect(trim);
      trim.connect(outGain);

      source.start();
      lfo.start();
      disposables.push(source, lfo, bandpass, lfoGain, trim);
    } else if (id === 'hearth') {
      const source = ctx.createBufferSource();
      source.buffer = this.createNoiseBuffer(ctx, 'brown', 5);
      source.loop = true;

      const lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.value = 280;

      const bedGain = ctx.createGain();
      bedGain.gain.value = 0.55;

      source.connect(lowpass);
      lowpass.connect(bedGain);
      bedGain.connect(outGain);
      source.start();

      disposables.push(source, lowpass, bedGain);

      const crackleTimer = window.setInterval(() => {
        if (!this.ctx || outGain.gain.value < 0.02 || this.isMuted) return;
        if (Math.random() > 0.45) return;

        const osc = this.ctx.createBufferSource();
        const len = Math.floor(this.ctx.sampleRate * 0.025);
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          const env = Math.pow(1 - i / len, 3);
          data[i] = (Math.random() * 2 - 1) * env * 0.5;
        }
        osc.buffer = buf;

        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 1400 + Math.random() * 2200;
        bp.Q.value = 1.4;

        const cg = this.ctx.createGain();
        cg.gain.value = 0.25 + Math.random() * 0.35;

        osc.connect(bp);
        bp.connect(cg);
        cg.connect(outGain);
        osc.start();
      }, 280);
      intervals.push(crackleTimer);
    } else if (id === 'ocean') {
      const source = ctx.createBufferSource();
      source.buffer = this.createNoiseBuffer(ctx, 'pink', 6);
      source.loop = true;

      const lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.value = 520;

      const waveGain = ctx.createGain();
      waveGain.gain.value = 0.55;

      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.11;

      const lfoDepth = ctx.createGain();
      lfoDepth.gain.value = 0.38;

      const lfoFilterDepth = ctx.createGain();
      lfoFilterDepth.gain.value = 340;

      lfo.connect(lfoDepth);
      lfoDepth.connect(waveGain.gain);
      lfo.connect(lfoFilterDepth);
      lfoFilterDepth.connect(lowpass.frequency);

      source.connect(lowpass);
      lowpass.connect(waveGain);
      waveGain.connect(outGain);

      source.start();
      lfo.start();
      disposables.push(source, lfo, lowpass, waveGain, lfoDepth, lfoFilterDepth);
    } else if (id === 'hum') {
      const oscA = ctx.createOscillator();
      oscA.type = 'sine';
      oscA.frequency.value = 136.1;

      const oscB = ctx.createOscillator();
      oscB.type = 'sine';
      oscB.frequency.value = 140.1;

      const oscSub = ctx.createOscillator();
      oscSub.type = 'triangle';
      oscSub.frequency.value = 68.05;

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 320;

      const trim = ctx.createGain();
      trim.gain.value = 0.14;

      oscA.connect(lp);
      oscB.connect(lp);
      oscSub.connect(lp);
      lp.connect(trim);
      trim.connect(outGain);

      oscA.start();
      oscB.start();
      oscSub.start();
      disposables.push(oscA, oscB, oscSub, lp, trim);
    }

    return {
      gain: outGain,
      cleanup: () => {
        intervals.forEach((timerId) => window.clearInterval(timerId));
        disposables.forEach((node) => {
          try {
            node.stop?.();
          } catch {
            // node already stopped
          }
          try {
            node.disconnect();
          } catch {
            // ignore disconnect errors
          }
        });
        outGain.disconnect();
      },
    };
  }

  public setChannelLevel(id: SoundId, percent: number): void {
    const clamped = Math.max(0, Math.min(100, percent));
    if (clamped === 0 && !this.channels.has(id)) {
      return;
    }

    const ctx = this.ensureContext();
    let channel = this.channels.get(id);
    if (!channel) {
      channel = this.buildChannel(id);
      this.channels.set(id, channel);
    }

    const targetGain = (clamped / 100) * 0.85;
    channel.gain.gain.cancelScheduledValues(ctx.currentTime);
    channel.gain.gain.setTargetAtTime(targetGain, ctx.currentTime, 0.08);
  }

  public setAllLevels(levels: Record<SoundId, number>): void {
    (Object.keys(levels) as SoundId[]).forEach((id) => {
      this.setChannelLevel(id, levels[id]);
    });
  }

  public setMasterVolume(percent: number): void {
    this.masterVolume = Math.max(0, Math.min(1, percent / 100));
    if (!this.ctx || !this.masterGain) return;
    const target = this.isMuted ? 0 : this.masterVolume;
    this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime);
    this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.05);
  }

  public setMuted(muted: boolean): void {
    this.isMuted = muted;
    if (!this.ctx || !this.masterGain) return;
    const target = this.isMuted ? 0 : this.masterVolume;
    this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime);
    this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.05);
  }

  public playCompletionChime(): void {
    const ctx = this.ensureContext();
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99]; // C5, E5, G5 warm triad

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;

      const env = ctx.createGain();
      const start = now + idx * 0.14;
      env.gain.setValueAtTime(0.0001, start);
      env.gain.exponentialRampToValueAtTime(0.14, start + 0.04);
      env.gain.exponentialRampToValueAtTime(0.0001, start + 1.45);

      osc.connect(env);
      env.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 1.5);
    });
  }

  public dispose(): void {
    this.channels.forEach((ch) => ch.cleanup());
    this.channels.clear();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
      this.masterGain = null;
    }
  }
}

export const audioEngine = new AmbientAudioEngine();
