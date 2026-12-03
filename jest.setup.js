// Learn more: https://github.com/testing-library/jest-dom
import '@testing-library/jest-dom'

// Global test timeout
jest.setTimeout(10000)

// Mock Canvas context if needed
if (typeof HTMLCanvasElement !== 'undefined') {
  HTMLCanvasElement.prototype.getContext = jest.fn(() => ({
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 0,
    globalAlpha: 1,
    filter: 'none',
    translate: jest.fn(),
    restore: jest.fn(),
    save: jest.fn(),
    fillRect: jest.fn(),
    strokeRect: jest.fn(),
    beginPath: jest.fn(),
    arc: jest.fn(),
    fill: jest.fn(),
    stroke: jest.fn(),
    drawImage: jest.fn(),
    putImageData: jest.fn(),
    getImageData: jest.fn(() => ({ data: new Uint8ClampedArray(0) })),
    createLinearGradient: jest.fn(() => ({
      addColorStop: jest.fn(),
    })),
    createRadialGradient: jest.fn(() => ({
      addColorStop: jest.fn(),
    })),
    fillText: jest.fn(),
    scale: jest.fn(),
    font: '',
    textAlign: '',
    textBaseline: '',
    clearRect: jest.fn(),
    isPointInPath: jest.fn(() => false),
    isPointInStroke: jest.fn(() => false),
  })) as any
}

// Mock Web Audio API
class MockAudioContext {
  createGain = jest.fn(() => ({
    connect: jest.fn(),
    disconnect: jest.fn(),
    gain: { value: 1 },
  }))

  createOscillator = jest.fn(() => ({
    connect: jest.fn(),
    disconnect: jest.fn(),
    start: jest.fn(),
    stop: jest.fn(),
    frequency: { value: 0 },
    type: 'sine',
  }))

  createStereoPanner = jest.fn(() => ({
    connect: jest.fn(),
    disconnect: jest.fn(),
    pan: { value: 0 },
  }))

  decodeAudioData = jest.fn((buffer, callback) => callback(new AudioBuffer({ length: 1, sampleRate: 44100 })))

  createBufferSource = jest.fn(() => ({
    connect: jest.fn(),
    disconnect: jest.fn(),
    start: jest.fn(),
    stop: jest.fn(),
    buffer: null,
    playbackRate: { value: 1 },
    loop: false,
  }))

  destination = {}
  state = 'running'
}

if (typeof window !== 'undefined') {
  ;(window as any).AudioContext = MockAudioContext
  ;(window as any).webkitAudioContext = MockAudioContext
}

