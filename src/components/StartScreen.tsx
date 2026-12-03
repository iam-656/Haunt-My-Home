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
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    if (files.length > 0 && files.length <= 4) {
      setUploading(true)
      // Process images
      await onStart(files)
      setUploading(false)
    }
  }

  return (
    <div className="flex items-center justify-center w-full h-full bg-gradient-to-b from-black via-shadow to-black">
      <div className="text-center">
        <h1 className="text-6xl font-bold text-white mb-4 drop-shadow-lg">
          👻 Haunted Home
        </h1>
        <p className="text-2xl text-gray-300 mb-12">
          Transform your photos into a haunted escape
        </p>

        <div className="space-y-6">
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="px-8 py-4 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-lg transition disabled:opacity-50"
          >
            {uploading ? 'Processing...' : '📸 Upload Photos'}
          </button>

          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/*"
            onChange={handleFileSelect}
            className="hidden"
          />

          <button
            onClick={() => onStart()}
            className="px-8 py-4 bg-red-600 hover:bg-red-700 text-white font-bold rounded-lg transition"
          >
            🎮 Play Demo
          </button>
        </div>

        <p className="text-gray-400 mt-12 text-sm">
          Max 4 photos • JPEG, PNG, or WebP • Max 5 MB each
        </p>
      </div>
    </div>
  )
}
