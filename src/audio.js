/**
 * OnsetLab - Persistent hands-free Web Audio session & playback helper
 *
 * Features:
 *  - Single mic permission across all 5 phrases (openSession / closeSession)
 *  - 180ms pre-roll ring buffer so soft vocal onsets are never clipped
 *  - Adaptive ambient-aware VAD with clean listening / speaking / standby states
 *  - Disables echoCancellation / noiseSuppression / autoGainControl for true onset shape
 *  - AudioWorkletNode via Blob URL with ScriptProcessorNode fallback
 */

const WORKLET_CODE = `
class OnsetCaptureProcessor extends AudioWorkletProcessor {
  process(inputs) {
    const input = inputs[0];
    if (input && input[0] && input[0].length > 0) {
      const copy = new Float32Array(input[0].length);
      copy.set(input[0]);
      this.port.postMessage(copy, [copy.buffer]);
    }
    return true;
  }
}
registerProcessor('onset-capture-processor', OnsetCaptureProcessor);
`;

const VAD_DEFAULTS = {
  preRollMs: 180,
  ambientWarmupMs: 140,
  minSpeechStartThresh: 0.012,
  minSpeechMs: 50,
  trailingSilenceMs: 420,
  maxUtteranceMs: 2800,
  listenTimeoutMs: 8000,
};

function mergeFloat32Chunks(chunks) {
  let total = 0;
  for (const c of chunks) total += c.length;
  const result = new Float32Array(total);
  let offset = 0;
  for (const c of chunks) {
    result.set(c, offset);
    offset += c.length;
  }
  return result;
}

function calcRms(buffer) {
  if (!buffer || buffer.length === 0) return 0;
  let sum = 0;
  for (let i = 0; i < buffer.length; i++) {
    const s = buffer[i];
    sum += s * s;
  }
  return Math.sqrt(sum / buffer.length);
}

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.stream = null;
    this.sourceNode = null;
    this.captureNode = null;
    this.silentGain = null;
    this.workletLoaded = false;
    this.sessionOpen = false;
    this.currentPlayback = null;

    // Utterance capture state: 'standby' | 'listening' | 'speaking'
    this.captureState = 'standby';
    this.resolveUtterance = null;
    this.onLevel = null;
    this.onStateChange = null;

    this.preRollChunks = [];
    this.preRollSamples = 0;
    this.activeChunks = [];
    this.ambientSamples = [];
    this.ambientRms = 0.005;
    this.peakRms = 0;
    this.speechMs = 0;
    this.silenceMs = 0;
    this.listenElapsedMs = 0;
    this.utteranceElapsedMs = 0;
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) {
        const err = new Error('UNSUPPORTED');
        err.code = 'UNSUPPORTED';
        throw err;
      }
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  isSessionOpen() {
    return this.sessionOpen;
  }

  async openSession() {
    if (this.sessionOpen) return;

    const ctx = this.ensureContext();
    await ctx.resume();

    if (!window.isSecureContext) {
      const err = new Error('INSECURE_CONTEXT');
      err.code = 'INSECURE_CONTEXT';
      throw err;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      const err = new Error('UNSUPPORTED');
      err.code = 'UNSUPPORTED';
      throw err;
    }

    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
          channelCount: 1,
        },
      });
    } catch (e) {
      const err = new Error('MIC_DENIED');
      err.code = 'MIC_DENIED';
      err.cause = e;
      throw err;
    }

    this.stream = stream;
    const sourceNode = ctx.createMediaStreamSource(stream);
    this.sourceNode = sourceNode;

    const silentGain = ctx.createGain();
    silentGain.gain.value = 0;
    this.silentGain = silentGain;

    let usedWorklet = false;
    if (ctx.audioWorklet && typeof AudioWorkletNode !== 'undefined') {
      try {
        if (!this.workletLoaded) {
          const blob = new Blob([WORKLET_CODE], { type: 'application/javascript' });
          const url = URL.createObjectURL(blob);
          await ctx.audioWorklet.addModule(url);
          URL.revokeObjectURL(url);
          this.workletLoaded = true;
        }
        const workletNode = new AudioWorkletNode(ctx, 'onset-capture-processor');
        workletNode.port.onmessage = (event) => {
          const chunk =
            event.data instanceof Float32Array ? event.data : new Float32Array(event.data);
          this._handleIncomingChunk(chunk);
        };
        sourceNode.connect(workletNode);
        workletNode.connect(silentGain);
        silentGain.connect(ctx.destination);
        this.captureNode = workletNode;
        usedWorklet = true;
      } catch {
        usedWorklet = false;
      }
    }

    if (!usedWorklet) {
      const processor = ctx.createScriptProcessor(2048, 1, 1);
      processor.onaudioprocess = (event) => {
        const input = event.inputBuffer.getChannelData(0);
        const copy = new Float32Array(input.length);
        copy.set(input);
        this._handleIncomingChunk(copy);
      };
      sourceNode.connect(processor);
      processor.connect(silentGain);
      silentGain.connect(ctx.destination);
      this.captureNode = processor;
    }

    this.sessionOpen = true;
    this.captureState = 'standby';
  }

  _trimPreRoll(sampleRate) {
    const maxSamples = Math.round((sampleRate * VAD_DEFAULTS.preRollMs) / 1000);
    while (this.preRollSamples > maxSamples && this.preRollChunks.length > 1) {
      const dropped = this.preRollChunks.shift();
      this.preRollSamples -= dropped.length;
    }
  }

  _finishUtterance(payload) {
    this.captureState = 'standby';
    this.activeChunks = [];
    this.preRollChunks = [];
    this.preRollSamples = 0;

    if (this.onLevel) {
      this.onLevel(0);
    }

    const done = this.resolveUtterance;
    this.resolveUtterance = null;
    if (done) {
      done(payload);
    }
  }

  _handleIncomingChunk(chunk) {
    if (!this.sessionOpen || this.captureState === 'standby') return;

    const sampleRate = this.ctx ? this.ctx.sampleRate : 44100;
    const chunkMs = (chunk.length / sampleRate) * 1000;
    const rms = calcRms(chunk);

    if (this.onLevel) {
      this.onLevel(rms);
    }

    if (this.captureState === 'listening') {
      this.listenElapsedMs += chunkMs;

      // Maintain 180ms pre-roll ring buffer
      this.preRollChunks.push(chunk);
      this.preRollSamples += chunk.length;
      this._trimPreRoll(sampleRate);

      // Estimate ambient noise floor during the first 140ms
      if (this.listenElapsedMs <= VAD_DEFAULTS.ambientWarmupMs) {
        this.ambientSamples.push(rms);
        const sum = this.ambientSamples.reduce((a, b) => a + b, 0);
        this.ambientRms = Math.max(0.002, Math.min(0.016, sum / this.ambientSamples.length));
      }

      const speechStartThresh = Math.max(
        VAD_DEFAULTS.minSpeechStartThresh,
        this.ambientRms * 2.6
      );

      if (rms >= speechStartThresh) {
        this.speechMs += chunkMs;
        if (this.speechMs >= VAD_DEFAULTS.minSpeechMs) {
          this.captureState = 'speaking';
          this.activeChunks = [...this.preRollChunks];
          this.preRollChunks = [];
          this.preRollSamples = 0;
          this.peakRms = rms;
          this.silenceMs = 0;
          this.utteranceElapsedMs = 0;
          if (this.onStateChange) this.onStateChange('speaking');
        }
      } else {
        this.speechMs = 0;
      }

      if (this.captureState === 'listening' && this.listenElapsedMs >= VAD_DEFAULTS.listenTimeoutMs) {
        this._finishUtterance({ status: 'timeout' });
      }
      return;
    }

    if (this.captureState === 'speaking') {
      this.activeChunks.push(chunk);
      this.utteranceElapsedMs += chunkMs;
      if (rms > this.peakRms) {
        this.peakRms = rms;
      }

      const stopThresh = Math.max(this.ambientRms * 1.8, this.peakRms * 0.22);
      if (rms < stopThresh) {
        this.silenceMs += chunkMs;
      } else {
        this.silenceMs = 0;
      }

      if (
        this.silenceMs >= VAD_DEFAULTS.trailingSilenceMs ||
        this.utteranceElapsedMs >= VAD_DEFAULTS.maxUtteranceMs
      ) {
        const samples = mergeFloat32Chunks(this.activeChunks);
        this._finishUtterance({ status: 'captured', samples, sampleRate });
      }
    }
  }

  captureUtterance({ onLevel, onStateChange } = {}) {
    if (!this.sessionOpen) {
      return Promise.resolve({ status: 'aborted' });
    }
    if (this.resolveUtterance) {
      this.abortUtterance();
    }

    this.onLevel = onLevel || null;
    this.onStateChange = onStateChange || null;
    this.preRollChunks = [];
    this.preRollSamples = 0;
    this.activeChunks = [];
    this.ambientSamples = [];
    this.ambientRms = 0.005;
    this.peakRms = 0;
    this.speechMs = 0;
    this.silenceMs = 0;
    this.listenElapsedMs = 0;
    this.utteranceElapsedMs = 0;
    this.captureState = 'listening';

    if (this.onStateChange) this.onStateChange('listening');

    return new Promise((resolve) => {
      this.resolveUtterance = resolve;
    });
  }

  abortUtterance() {
    if (this.resolveUtterance) {
      this._finishUtterance({ status: 'aborted' });
    } else {
      this.captureState = 'standby';
    }
  }

  closeSession() {
    this.abortUtterance();
    this.sessionOpen = false;
    this.onLevel = null;
    this.onStateChange = null;

    if (this.captureNode) {
      try {
        this.captureNode.disconnect();
        if (this.captureNode.port) this.captureNode.port.onmessage = null;
        if ('onaudioprocess' in this.captureNode) this.captureNode.onaudioprocess = null;
      } catch {
        // Ignore disconnect errors
      }
      this.captureNode = null;
    }

    if (this.sourceNode) {
      try {
        this.sourceNode.disconnect();
      } catch {
        // Ignore disconnect errors
      }
      this.sourceNode = null;
    }

    if (this.silentGain) {
      try {
        this.silentGain.disconnect();
      } catch {
        // Ignore disconnect errors
      }
      this.silentGain = null;
    }

    if (this.stream) {
      for (const track of this.stream.getTracks()) {
        try {
          track.stop();
        } catch {
          // Ignore stop errors
        }
      }
      this.stream = null;
    }
  }

  stopPlayback() {
    if (this.currentPlayback) {
      try {
        this.currentPlayback.stop();
      } catch {
        // Already stopped
      }
      this.currentPlayback = null;
    }
  }

  async playBuffer(samples, sampleRate, playbackRate = 1.0) {
    if (!samples || samples.length === 0) return;
    const ctx = this.ensureContext();
    await ctx.resume();
    this.stopPlayback();

    const buffer = ctx.createBuffer(1, samples.length, sampleRate);
    buffer.getChannelData(0).set(samples);

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = playbackRate;
    source.connect(ctx.destination);
    this.currentPlayback = source;

    return new Promise((resolve) => {
      source.onended = () => {
        if (this.currentPlayback === source) {
          this.currentPlayback = null;
        }
        resolve();
      };
      source.start(0);
    });
  }
}
