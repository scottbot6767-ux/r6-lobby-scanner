import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'R6 Lobby Scanner',
  description: 'Scan your Rainbow Six Siege lobby and instantly see everyone\'s stats',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
