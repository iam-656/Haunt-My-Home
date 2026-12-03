// Learn more: https://github.com/testing-library/jest-dom
import '@testing-library/jest-dom'

// Global test timeout
jest.setTimeout(10000)

// Any canvas method a test does not list explicitly becomes a no-op jest.fn,
// so drawing code (for example sample-room generation) runs without errors.
function withFallbackMethods(target) {
  return new Proxy(target, {
    get(obj, prop) {
      if (prop in obj || typeof prop === "symbol" || prop === "then") return obj[prop]
      obj[prop] = jest.fn()
      return obj[prop]
    },
  })
}

// Mock Canvas context if needed
if (typeof HTMLCanvasElement !== 'undefined') {
  HTMLCanvasElement.prototype.getContext = jest.fn(() => withFallbackMethods({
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
  }))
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
  ;window.AudioContext = MockAudioContext
  ;window.webkitAudioContext = MockAudioContext
}


// jsdom has no canvas or image decoding. Stub the pieces the room loader needs so
// Play Demo (sample rooms via toDataURL) and photo loading (Image + object URLs)
// resolve in component tests instead of hanging or throwing.
if (typeof HTMLCanvasElement !== 'undefined') {
  HTMLCanvasElement.prototype.toDataURL = function () {
    return 'data:image/png;base64,iVBORw0KGgo='
  }
}

class MockImage {
  constructor() {
    this.naturalWidth = 1920
    this.naturalHeight = 1080
    this.width = 1920
    this.height = 1080
    this.onload = null
    this.onerror = null
    this._src = ''
  }

  set src(value) {
    this._src = value
    setTimeout(() => {
      if (this.onload) this.onload()
    }, 0)
  }

  get src() {
    return this._src
  }
}

if (typeof window !== 'undefined') {
  window.Image = MockImage
}

if (typeof URL !== 'undefined') {
  if (!URL.createObjectURL) URL.createObjectURL = () => 'blob:mock-object-url'
  if (!URL.revokeObjectURL) URL.revokeObjectURL = () => {}
}
