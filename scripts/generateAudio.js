/**
 * Script to generate placeholder audio files using Web Audio API
 * This creates simple MP3-like WAV files for testing
 * 
 * Usage: node scripts/generateAudio.js
 * Output: Generated audio files in public/audio/
 */

const fs = require('fs')
const path = require('path')

// Helper function to create a simple WAV file
function createWavBuffer(frequency, duration, type = 'sine', sampleRate = 44100) {
  const numSamples = sampleRate * duration
  const audioData = new Float32Array(numSamples)

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate
    let sample = 0

    if (type === 'sine') {
      sample = Math.sin(2 * Math.PI * frequency * t)
    } else if (type === 'triangle') {
      const period = 1 / frequency
      const phase = (t % period) / period
      sample = phase < 0.25 ? phase * 4 : phase < 0.75 ? 2 - phase * 4 : phase * 4 - 4
    } else if (type === 'sawtooth') {
      const period = 1 / frequency
      sample = 2 * ((t / period) - Math.floor(0.5 + t / period))
    } else if (type === 'noise') {
      sample = Math.random() * 2 - 1
    }

    // Fade in and out to avoid clicks
    const fadeTime = 0.1 * sampleRate
    if (i < fadeTime) {
      sample *= i / fadeTime
    } else if (i > numSamples - fadeTime) {
      sample *= (numSamples - i) / fadeTime
    }

    audioData[i] = sample * 0.3 // Reduce volume
  }

  return audioDataToWav(audioData, sampleRate)
}

function audioDataToWav(audioData, sampleRate) {
  const numChannels = 1
  const bitsPerSample = 16

  const bytesPerSample = bitsPerSample / 8
  const blockAlign = numChannels * bytesPerSample

  const wavSize = 44 + audioData.length * bytesPerSample
  const buffer = new ArrayBuffer(wavSize)
  const view = new DataView(buffer)

  // WAV header
  const writeString = (offset, string) => {
    for (let i = 0; i < string.length; i++) {
      view.setUint8(offset + i, string.charCodeAt(i))
    }
  }

  writeString(0, 'RIFF')
  view.setUint32(4, 36 + audioData.length * bytesPerSample, true)
  writeString(8, 'WAVE')
  writeString(12, 'fmt ')
  view.setUint32(16, 16, true) // fmt chunk size
  view.setUint16(20, 1, true) // audio format (PCM)
  view.setUint16(22, numChannels, true)
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * blockAlign, true)
  view.setUint16(32, blockAlign, true)
  view.setUint16(34, bitsPerSample, true)
  writeString(36, 'data')
  view.setUint32(40, audioData.length * bytesPerSample, true)

  // Audio data
  let offset = 44
  for (let i = 0; i < audioData.length; i++) {
    const sample = Math.max(-1, Math.min(1, audioData[i]))
    view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true)
    offset += bytesPerSample
  }

  return buffer
}

function generateAudio() {
  const audioDir = path.join(__dirname, '..', 'public', 'audio')

  // Ensure directory exists
  if (!fs.existsSync(audioDir)) {
    fs.mkdirSync(audioDir, { recursive: true })
  }

  const audioFiles = {
    'ambient.mp3': { freq: 60, duration: 2, type: 'sine', desc: 'Ambient background' },
    'whisper1.mp3': { freq: 150, duration: 1.5, type: 'sine', desc: 'Whisper variant 1' },
    'whisper2.mp3': { freq: 180, duration: 1.5, type: 'sine', desc: 'Whisper variant 2' },
    'whisper3.mp3': { freq: 120, duration: 1.5, type: 'sine', desc: 'Whisper variant 3' },
    'pickup.mp3': { freq: 880, duration: 0.1, type: 'sine', desc: 'Item pickup' },
    'swing.mp3': { freq: 220, duration: 0.2, type: 'triangle', desc: 'Weapon swing' },
    'hit.mp3': { freq: 150, duration: 0.15, type: 'sine', desc: 'Ghost hit' },
    'damage.mp3': { freq: 100, duration: 0.3, type: 'sawtooth', desc: 'Player damage' },
    'ghostKill.mp3': { freq: 200, duration: 0.4, type: 'sine', desc: 'Ghost kill' },
  }

  console.log('🔊 Generating placeholder audio files...\n')

  for (const [filename, config] of Object.entries(audioFiles)) {
    try {
      const wavBuffer = createWavBuffer(config.freq, config.duration, config.type)
      const filePath = path.join(audioDir, filename)
      fs.writeFileSync(filePath, Buffer.from(wavBuffer))
      console.log(`✓ Generated ${filename} (${config.desc})`)
    } catch (error) {
      console.error(`✗ Failed to generate ${filename}:`, error.message)
    }
  }

  console.log('\n✅ Audio generation complete!')
  console.log(`📁 Files saved to: ${audioDir}`)
}

// Run if executed directly
if (require.main === module) {
  generateAudio()
}

module.exports = { generateAudio }
