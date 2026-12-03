/**
 * StartScreen - Game initialization UI
 * Allows photo upload or demo start
 */

'use client'

import { useRef, useState } from 'react'

interface StartScreenProps {
  onStart: (images?: File[]) => void
}

export default function StartScreen({ onStart }: StartScreenProps) {
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const validateFiles = (files: File[]): boolean => {
    if (files.length === 0 || files.length > 4) {
      setError('Please select 1 to 4 images')
      return false
    }

    for (const file of files) {
      // Check file size (5 MB max)
      if (file.size > 5 * 1024 * 1024) {
        setError(`File "${file.name}" exceeds 5MB limit`)
        return false
      }

      // Check file type
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
        setError(`File "${file.name}" is not JPEG, PNG, or WebP`)
        return false
      }
    }

    setError(null)
    return true
  }

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    
    if (!validateFiles(files)) {
      return
    }

    try {
      setUploading(true)
      setError(null)
      await onStart(files)
    } catch (err) {
      setError('Failed to process images. Please try again.')
      console.error('Image processing error:', err)
      setUploading(false)
    }
  }

  const handleDemoStart = async () => {
    try {
      setUploading(true)
      setError(null)
      // Start with undefined - engine will load sample images
      await onStart()
    } catch (err) {
      setError('Failed to start demo game')
      console.error('Demo start error:', err)
      setUploading(false)
    }
  }

  return (
    <div className="flex items-center justify-center w-full h-full bg-gradient-to-b from-black via-purple-950 to-black">
      <div className="text-center px-6 max-w-2xl">
        {/* Title */}
        <h1 className="text-7xl font-black text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-400 mb-2 drop-shadow-2xl">
          👻 Haunted Home
        </h1>
        
        <p className="text-xl text-purple-200 mb-2">
          Transform your photos into a haunted escape
        </p>

        <p className="text-sm text-gray-400 mb-12">
          Survive 4 rooms of increasing terror. Grab weapons, defeat ghosts, don&apos;t get caught.
        </p>

        {/* Error Message */}
        {error && (
          <div className="mb-6 p-4 bg-red-900/50 border border-red-500/50 rounded-lg text-red-200 text-sm">
            {error}
          </div>
        )}

        {/* Buttons */}
        <div className="space-y-4 flex flex-col sm:flex-row gap-4 justify-center mb-12">
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="px-8 py-4 bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-500 hover:to-purple-600 disabled:from-gray-600 disabled:to-gray-700 text-white font-bold rounded-lg transition transform hover:scale-105 disabled:scale-100"
          >
            {uploading ? (
              <>
                <span className="inline-block mr-2">⏳</span>
                Processing...
              </>
            ) : (
              <>
                <span className="inline-block mr-2">📸</span>
                Upload Photos
              </>
            )}
          </button>

          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileSelect}
            className="hidden"
          />

          <button
            onClick={handleDemoStart}
            disabled={uploading}
            className="px-8 py-4 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 disabled:from-gray-600 disabled:to-gray-700 text-white font-bold rounded-lg transition transform hover:scale-105 disabled:scale-100"
          >
            <span className="inline-block mr-2">🎮</span>
            Play Demo
          </button>
        </div>

        {/* Info Box */}
        <div className="p-6 bg-black/40 border border-purple-500/30 rounded-lg backdrop-blur-sm">
          <p className="text-gray-300 text-sm mb-3 font-semibold">📋 How to Play:</p>
          <ul className="text-gray-400 text-xs space-y-2 text-left">
            <li>🖱️ <strong>Click</strong> to attack ghosts</li>
            <li>⌨️ <strong>E</strong> to grab weapons and items</li>
            <li>⌨️ <strong>WASD</strong> to move around rooms</li>
            <li>❤️ Survive all 4 rooms to win!</li>
          </ul>
        </div>

        {/* Footer */}
        <p className="text-gray-500 mt-8 text-xs">
          Max 4 photos • JPEG, PNG, or WebP • Max 5 MB each
        </p>
      </div>
    </div>
  )
}
