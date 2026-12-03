/**
 * Tests for AudioManager
 */

import { AudioManager } from './audio'

describe('AudioManager', () => {
  let audioManager: AudioManager

  beforeEach(() => {
    audioManager = new AudioManager()
  })

  afterEach(() => {
    audioManager.dispose()
  })

  describe('AudioManager initialization', () => {
    it('should not be initialized before user interaction', () => {
      expect(audioManager.getIsInitialized()).toBe(false)
    })

    it('should return "not-initialized" context state before initialization', () => {
      expect(audioManager.getContextState()).toBe('not-initialized')
    })
  })

  describe('Master volume', () => {
    it('should get default master volume', () => {
      expect(audioManager.getMasterVolume()).toBeGreaterThan(0)
      expect(audioManager.getMasterVolume()).toBeLessThanOrEqual(1)
    })

    it('should clamp volume to [0, 1] range', () => {
      audioManager.setMasterVolume(2.0)
      expect(audioManager.getMasterVolume()).toBe(1)

      audioManager.setMasterVolume(-1)
      expect(audioManager.getMasterVolume()).toBe(0)
    })

    it('should set master volume correctly', () => {
      audioManager.setMasterVolume(0.5)
      expect(audioManager.getMasterVolume()).toBe(0.5)
    })
  })

  describe('Spatial audio calculations', () => {
    it('should calculate pan correctly', () => {
      const pan = audioManager.calculatePan(100, 0, 1920)
      expect(pan).toBeGreaterThan(0)
      expect(pan).toBeLessThanOrEqual(1)
    })

    it('should clamp pan to [-1, 1]', () => {
      const panLeft = audioManager.calculatePan(-2000, 0, 1920)
      expect(panLeft).toBe(-1)

      const panRight = audioManager.calculatePan(2000, 0, 1920)
      expect(panRight).toBe(1)
    })

    it('should calculate distance attenuation correctly', () => {
      const att1 = audioManager.calculateDistanceAttenuation(0)
      expect(att1).toBe(1) // No distance = full volume

      const att2 = audioManager.calculateDistanceAttenuation(200)
      expect(att2).toBeGreaterThan(0)
      expect(att2).toBeLessThan(1)

      const att3 = audioManager.calculateDistanceAttenuation(400)
      expect(att3).toBe(0) // Max distance = no volume
    })
  })

  describe('Dispose', () => {
    it('should dispose without errors', () => {
      expect(() => {
        audioManager.dispose()
      }).not.toThrow()
    })

    it('should not be initialized after dispose', () => {
      audioManager.dispose()
      expect(audioManager.getIsInitialized()).toBe(false)
    })
  })
})
