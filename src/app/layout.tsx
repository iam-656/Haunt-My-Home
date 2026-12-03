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
      <body className="bg-black text-white">
        {children}
        {/* Debug Script - Setup debug tools in browser console */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              if (typeof window !== 'undefined') {
                // Import debug setup
                (async () => {
                  try {
                    const { setupDebugGlobals } = await import('./utils/gameplayDebug');
                    setupDebugGlobals();
                  } catch (e) {
                    console.warn('Debug tools not available');
                  }
                })();
              }
            `,
          }}
        />
      </body>
    </html>
  )
}
