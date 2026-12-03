/**
 * Web Audio API Management
 * Spatial audio, sound effects, ambient loops, and browser policy handling
 * Fully decoupled from game logic - audio manager operates independently
 */

import { AUDIO } from '@/utils/constants'

export interface AudioConfig {
  masterVolume?: number
  ambientVolume?: number
  whisperVolume?: number
  sfxVolume?: number
}

/**
 * AudioManager: Web Audio API wrapper with spatial audio, caching, and synthesis fallback
 * - Handles browser audio context initialization (requires user interaction)
 * - Loads and caches audio files with synthesis fallback
 * - Provides spatial audio (panning + attenuation)
 * - Manages audio playback lifecycle
 */
export class AudioManager {
  private audioContext: AudioContext | null = null
  private _isInitialized: boolean = false
  private audioBuffers: Map<string, AudioBuffer> = new Map()
  private masterGain: GainNode | null = null
  private ambientSource: AudioBufferSource | OscillatorNode | null = null
  private whisperTimeout: NodeJS.Timeout | null = null
  private activeAudioNodes: Set<AudioNode> = new Set()
  private maxConcurrentSounds: number = 16

  // Configuration
  private config: Required<AudioConfig> = {
    masterVolume: AUDIO.masterVolume,
    ambientVolume: AUDIO.ambient,
    whisperVolume: AUDIO.whisper,
    sfxVolume: AUDIO.sfx.pickup, // Default SFX volume
  }

  // Audio file manifest
  private audioFiles = {
    ambient: '/audio/ambient.mp3',
    whisper1: '/audio/whisper1.mp3',
    whisper2: '/audio/whisper2.mp3',
    whisper3: '/audio/whisper3.mp3',
    pickup: '/audio/pickup.mp3',
    swing: '/audio/swing.mp3',
    hit: '/audio/hit.mp3',
    damage: '/audio/damage.mp3',
    ghostKill: '/audio/ghostKill.mp3',
  }

  private whisperFiles = ['whisper1', 'whisper2', 'whisper3']

  /**
   * Get isInitialized property
   */
  public get isInitialized(): boolean {
    return this._isInitialized
  }

  /**
   * Initialize AudioContext on first user interaction
   * Required by most browsers due to autoplay policy
   */
  public async initialize(): Promise<void> {
    return this.initializeWithUserInteraction()
  }

  /**
   * Initialize AudioContext on first user interaction
   * Required by most browsers due to autoplay policy
   */
  public async initializeWithUserInteraction(): Promise<void> {
    if (this.isInitialized) return

    try {
      // Create AudioContext (falls back to webkitAudioContext for Safari)
      const AudioContextClass = (window as any).AudioContext || (window as any).webkitAudioContext
      if (!AudioContextClass) {
        console.warn('Web Audio API not supported in this browser')
        return
      }

      this.audioContext = new AudioContextClass()

      // Resume context if suspended (some browsers require explicit resume)
      if (this.audioContext.state === 'suspended') {
        await this.audioContext.resume()
      }

      // Create master gain node
      this.masterGain = this.audioContext.createGain()
      this.masterGain.gain.value = this.config.masterVolume
      this.masterGain.connect(this.audioContext.destination)

      this._isInitialized = true
      console.log('Audio context initialized successfully')

      // Load all audio files after context is ready
      await this.loadAllAudioFiles()
    } catch (error) {
      console.error('Failed to initialize Web Audio:', error)
    }
  }

  /**
   * Load all audio files in parallel with Promise.all
   * Falls back to synthesis if files cannot be loaded
   */
  private async loadAllAudioFiles(): Promise<void> {
    if (!this._isInitialized) return

    const loadTasks = Object.entries(this.audioFiles).map(([name, url]) =>
      this.loadAudio(name, url).catch((error) => {
        console.warn(`Failed to load ${name} from ${url}, will use synthesis:`, error)
        // Fallback: synthesis will be used in playback methods
        return null
      })
    )

    await Promise.all(loadTasks)
    console.log(`Loaded ${this.audioBuffers.size} audio files`)
  }

  /**
   * Load a single audio file and cache it in audioBuffers
   * Fetches the file and decodes it using Web Audio API
   */
  private async loadAudio(name: string, url: string): Promise<AudioBuffer | null> {
    if (!this.audioContext) return null

    try {
      const response = await fetch(url)
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`)
      }

      const arrayBuffer = await response.arrayBuffer()
      const audioBuffer = await this.audioContext.decodeAudioData(arrayBuffer)
      this.audioBuffers.set(name, audioBuffer)
      return audioBuffer
    } catch (error) {
      console.warn(`Error loading audio file ${name}:`, error)
      return null
    }
  }

  /**
   * Play ambient loop (eerie background tone)
   * Uses cached buffer or synthesizes a low sine wave
   */
  public playAmbient(): void {
    if (!this.audioContext || !this.masterGain) return

    // Stop any existing ambient
    this.stopAmbient()

    const ambientBuffer = this.audioBuffers.get('ambient')

    if (ambientBuffer) {
      // Use loaded audio file
      const source = this.audioContext.createBufferSource()
      source.buffer = ambientBuffer
      source.loop = true

      const gainNode = this.audioContext.createGain()
      gainNode.gain.value = this.config.ambientVolume

      source.connect(gainNode)
      gainNode.connect(this.masterGain)
      source.start(0)

      this.ambientSource = source
      this.activeAudioNodes.add(source)
    } else {
      // Fallback: synthesize low sine wave (60 Hz, eerie tone)
      const osc = this.audioContext.createOscillator()
      const gainNode = this.audioContext.createGain()

      osc.type = 'sine'
      osc.frequency.value = 60

      gainNode.gain.value = this.config.ambientVolume

      osc.connect(gainNode)
      gainNode.connect(this.masterGain)
      osc.start()

      this.ambientSource = osc
      this.activeAudioNodes.add(osc)
    }
  }

  /**
   * Stop ambient loop
   */
  public stopAmbient(): void {
    if (!this.ambientSource) return

    try {
      if (this.ambientSource instanceof OscillatorNode) {
        this.ambientSource.stop()
      } else if (this.ambientSource instanceof AudioBufferSourceNode) {
        this.ambientSource.stop()
      }
      this.activeAudioNodes.delete(this.ambientSource)
      this.ambientSource = null
    } catch (error) {
      console.error('Error stopping ambient:', error)
    }
  }

  /**
   * Play random whisper with spatial panning
   * Whispers emit from pseudo-ghost positions with left/right panning
   */
  public playWhisper(panValue: number = 0, distance: number = 0): void {
    if (!this.audioContext || !this.masterGain) return

    const whisperName = this.whisperFiles[Math.floor(Math.random() * this.whisperFiles.length)]
    this.playSpatial(whisperName, panValue, distance, this.config.whisperVolume)
  }

  /**
   * Play sound effect (pickup, swing, hit, damage, ghostKill)
   * @param name - Sound name (key in audioBuffers or synthesis fallback)
   * @param volume - Volume level (0.0–1.0)
   */
  public playSFX(name: string, volume: number = this.config.sfxVolume): void {
    if (!this.audioContext || !this.masterGain) return

    this.playAudio(name, volume)
  }

  /**
   * Play audio with spatial panning and distance attenuation
   * @param name - Audio buffer name
   * @param panValue - Stereo pan (-1 left to +1 right)
   * @param distance - Distance for attenuation (0–400px)
   * @param volume - Base volume
   */
  public playSpatial(
    name: string,
    panValue: number = 0,
    distance: number = 0,
    volume: number = this.config.sfxVolume
  ): void {
    if (!this.audioContext || !this.masterGain) return

    // Clamp pan to [-1, 1]
    panValue = Math.max(-1, Math.min(1, panValue))

    // Calculate distance attenuation
    const maxDistance = AUDIO.maxWisperDistance
    const distanceAttenuation = Math.max(0, 1 - distance / maxDistance)
    const attenuatedVolume = volume * distanceAttenuation

    this.playAudio(name, attenuatedVolume, panValue)
  }

  /**
   * Internal method: Play audio with optional panning
   * Handles both cached audio buffers and synthesis fallback
   */
  private playAudio(name: string, volume: number = 0.7, panValue: number = 0): void {
    if (!this.audioContext || !this.masterGain) return

    // Check concurrent sound limit
    if (this.activeAudioNodes.size >= this.maxConcurrentSounds) {
      console.warn('Maximum concurrent sounds reached, dropping sound')
      return
    }

    const audioBuffer = this.audioBuffers.get(name)

    if (audioBuffer) {
      // Use cached audio buffer
      this.playBufferSource(audioBuffer, volume, panValue)
    } else {
      // Fallback: synthesize tone
      this.synthesizeSound(name, volume, panValue)
    }
  }

  /**
   * Play audio from cached buffer
   */
  private playBufferSource(
    buffer: AudioBuffer,
    volume: number,
    panValue: number
  ): void {
    if (!this.audioContext || !this.masterGain) return

    const source = this.audioContext.createBufferSource()
    source.buffer = buffer

    const gainNode = this.audioContext.createGain()
    gainNode.gain.value = volume

    source.connect(gainNode)

    if (panValue !== 0) {
      const panner = this.audioContext.createStereoPanner()
      panner.pan.value = panValue
      gainNode.connect(panner)
      panner.connect(this.masterGain)
    } else {
      gainNode.connect(this.masterGain)
    }

    source.start(0)
    this.activeAudioNodes.add(source)

    // Clean up after playback ends
    source.onended = () => {
      this.activeAudioNodes.delete(source)
    }
  }

  /**
   * Synthesize sound as fallback when audio files are unavailable
   * Maps sound names to characteristic frequencies/tones
   */
  private synthesizeSound(name: string, volume: number, panValue: number): void {
    if (!this.audioContext || !this.masterGain) return

    const synthConfig: { [key: string]: { freq: number; duration: number; type: OscillatorType } } = {
      pickup: { freq: 880, duration: 0.1, type: 'sine' },
      swing: { freq: 220, duration: 0.2, type: 'triangle' },
      hit: { freq: 150, duration: 0.15, type: 'sine' },
      damage: { freq: 100, duration: 0.3, type: 'sawtooth' },
      ghostKill: { freq: 200, duration: 0.4, type: 'sine' },
      whisper1: { freq: 150, duration: 1.5, type: 'sine' },
      whisper2: { freq: 180, duration: 1.5, type: 'sine' },
      whisper3: { freq: 120, duration: 1.5, type: 'sine' },
    }

    const config = synthConfig[name] || { freq: 440, duration: 0.2, type: 'sine' as const }

    const osc = this.audioContext.createOscillator()
    const gainNode = this.audioContext.createGain()

    osc.type = config.type
    osc.frequency.value = config.freq
    gainNode.gain.value = volume

    osc.connect(gainNode)

    if (panValue !== 0) {
      const panner = this.audioContext.createStereoPanner()
      panner.pan.value = panValue
      gainNode.connect(panner)
      panner.connect(this.masterGain)
    } else {
      gainNode.connect(this.masterGain)
    }

    osc.start()
    osc.stop(this.audioContext.currentTime + config.duration)
    this.activeAudioNodes.add(osc)

    osc.onended = () => {
      this.activeAudioNodes.delete(osc)
    }
  }

  /**
   * Calculate pan value from ghost position relative to player
   * @param ghostX - Ghost X position
   * @param playerX - Player X position
   * @param maxDistance - Maximum pan distance (screen width or detection range)
   * @returns Pan value in range [-1, 1]
   */
  public calculatePan(ghostX: number, playerX: number, maxDistance: number = 1920): number {
    const delta = ghostX - playerX
    const pan = delta / maxDistance
    return Math.max(-1, Math.min(1, pan))
  }

  /**
   * Calculate distance attenuation for spatial audio
   * @param ghostDistance - Distance from player
   * @returns Gain multiplier (0–1)
   */
  public calculateDistanceAttenuation(ghostDistance: number): number {
    const maxDistance = AUDIO.maxWisperDistance
    return Math.max(0, 1 - ghostDistance / maxDistance)
  }

  /**
   * Set master volume
   */
  public setMasterVolume(volume: number): void {
    volume = Math.max(0, Math.min(1, volume))
    this.config.masterVolume = volume
    if (this.masterGain) {
      this.masterGain.gain.value = volume
    }
  }

  /**
   * Get master volume
   */
  public getMasterVolume(): number {
    return this.config.masterVolume
  }

  /**
   * Check if audio context is initialized
   */
  public getIsInitialized(): boolean {
    return this._isInitialized
  }

  /**
   * Get audio context state (running, suspended, closed)
   */
  public getContextState(): string {
    return this.audioContext?.state ?? 'not-initialized'
  }

  /**
   * Cleanup: Stop all audio and close context
   */
  public dispose(): void {
    this.stopAmbient()

    // Stop all active audio nodes
    this.activeAudioNodes.forEach((node) => {
      try {
        if (node instanceof OscillatorNode) {
          node.stop()
        } else if (node instanceof AudioBufferSourceNode) {
          node.stop()
        }
      } catch (error) {
        // Node already stopped
      }
    })

    this.activeAudioNodes.clear()

    if (this.whisperTimeout) {
      clearTimeout(this.whisperTimeout)
    }

    if (this.audioContext && this.audioContext.state !== 'closed') {
      this.audioContext.close()
    }
  }

  /**
   * Crossfade ambient audio when transitioning rooms
   * Fades out old ambient, fades in new ambient over specified duration
   */
  public crossfadeAmbient(duration: number = 300): void {
    if (!this.audioContext || !this.masterGain || !this.ambientSource) return

    try {
      // Fade out old ambient
      const oldGain = this.audioContext.createGain()
      oldGain.gain.value = this.config.ambientVolume
      oldGain.gain.linearRampToValueAtTime(0, this.audioContext.currentTime + duration / 1000)

      if (this.ambientSource instanceof AudioBufferSourceNode) {
        this.ambientSource.connect(oldGain)
        oldGain.connect(this.masterGain)
      } else if (this.ambientSource instanceof OscillatorNode) {
        this.ambientSource.connect(oldGain)
        oldGain.connect(this.masterGain)
      }

      // Stop old source after fade
      setTimeout(() => this.stopAmbient(), duration)

      // Start new ambient after fade
      setTimeout(() => this.playAmbient(), duration)
    } catch (error) {
      console.error('Error during ambient crossfade:', error)
      // Fall back to immediate stop/start
      this.stopAmbient()
      this.playAmbient()
    }
  }

  /**
   * Add reverb/echo effect to whispers for atmosphere
   * Optional EQ/reverb on spatial sounds
   */
  public applyReverbToWhisper(source: AudioBufferSourceNode): void {
    if (!this.audioContext) return

    try {
      // Add a simple delay-based reverb
      const delay = this.audioContext.createDelay(5) // Max 5 seconds
      const feedback = this.audioContext.createGain()

      delay.delayTime.value = 0.3 // 300ms pre-delay for reverb tail
      feedback.gain.value = 0.3 // 30% feedback for decay

      source.connect(delay)
      delay.connect(feedback)
      feedback.connect(delay)

      // This is set up but can be extended with ConvolverNode for true reverb
    } catch (error) {
      console.error('Error applying reverb:', error)
    }
  }

  /**
   * Cleanup: Stop all audio and close context
   */
  public dispose(): void {
    this.stopAmbient()

    // Stop all active audio nodes
    this.activeAudioNodes.forEach((node) => {
      try {
        if (node instanceof OscillatorNode) {
          node.stop()
        } else if (node instanceof AudioBufferSourceNode) {
          node.stop()
        }
      } catch (error) {
        // Node already stopped
      }
    })
    this.activeAudioNodes.clear()

    // Clear timeouts
    if (this.whisperTimeout) {
      clearTimeout(this.whisperTimeout)
    }

    // Close audio context
    if (this.audioContext && this.audioContext.state !== 'closed') {
      this.audioContext.close()
    }

    this._isInitialized = false
    this.audioContext = null
    this.masterGain = null
    this.audioBuffers.clear()
  }
}
