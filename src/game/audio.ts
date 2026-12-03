/**
 * Web Audio API Management
 * Spatial audio, sound effects, ambient loops
 */

import { WebAudioContextWrapper } from './types'
import { AUDIO } from '@/utils/constants'

export class AudioManager {
  private audioContext: WebAudioContextWrapper = {
    isInitialized: false,
    masterVolume: null,
  }

  private audioBuffers: Map<string, AudioBuffer> = new Map()
  private currentAmbient: OscillatorNode | null = null

  public async initialize(): Promise<void> {
    if (this.audioContext.isInitialized) return

    try {
      this.audioContext.context = new (window.AudioContext || (window as any).webkitAudioContext)()
      this.audioContext.masterVolume = this.audioContext.context.createGain()
      this.audioContext.masterVolume.gain.value = AUDIO.masterVolume

      // Connect master volume to destination
      this.audioContext.masterVolume.connect(this.audioContext.context.destination)

      this.audioContext.isInitialized = true

      // Start ambient sound
      this.startAmbient()
    } catch (error) {
      console.error('Failed to initialize Web Audio:', error)
    }
  }

  private startAmbient(): void {
    if (!this.audioContext.context || !this.audioContext.masterVolume) return

    const osc = this.audioContext.context.createOscillator()
    const gain = this.audioContext.context.createGain()

    osc.frequency.value = 55 // Low frequency for ambient
    osc.type = 'sine'
    gain.gain.value = AUDIO.ambient

    osc.connect(gain)
    gain.connect(this.audioContext.masterVolume)
    osc.start()

    this.currentAmbient = osc
  }

  public play(soundId: string, volume: number = 1.0): void {
    if (!this.audioContext.isInitialized) return

    // Play synthesized tone based on sound ID
    // Will be extended to load actual audio files
    const ctx = this.audioContext.context!

    const osc = ctx.createOscillator()
    const gain = ctx.createGain()

    // Map sound IDs to frequencies
    const frequencies: { [key: string]: number } = {
      pickup: 800,
      swing: 400,
      hit: 200,
      damage: 100,
      ghostKill: 150,
    }

    osc.frequency.value = frequencies[soundId] || 440
    gain.gain.value = volume

    osc.connect(gain)
    gain.connect(this.audioContext.masterVolume!)

    osc.start()
    osc.stop(ctx.currentTime + 0.2)
  }

  public setMasterVolume(volume: number): void {
    if (this.audioContext.masterVolume) {
      this.audioContext.masterVolume.gain.value = Math.max(0, Math.min(1, volume))
    }
  }

  public dispose(): void {
    if (this.currentAmbient) {
      this.currentAmbient.stop()
    }
    if (this.audioContext.context) {
      this.audioContext.context.close()
    }
    this.audioContext.isInitialized = false
  }
}
