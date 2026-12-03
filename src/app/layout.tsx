import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Haunted Home',
  description: 'Browser-based first-person survival horror game',
  viewport: 'width=device-width, initial-scale=1',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className="bg-black text-white">{children}</body>
    </html>
  )
}
