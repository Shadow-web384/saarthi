import '../frontend/styles/globals.css'
import localFont from 'next/font/local'

// Inter is bundled in the project (frontend/fonts) so no request goes to Google Fonts.
const inter = localFont({ src: '../frontend/fonts/inter-latin-variable.woff2', weight: '400 900', style: 'normal', display: 'swap', variable: '--font-inter' })

export const metadata = { 
  title: 'Saarthi - Maritime Intelligence Platform', 
  description: 'Professional freight forecasting, vessel optimization, and charter intelligence for bulk cargo operations.' 
}

// Root layout — frames every page with the shared site styles.
// No custom cursor - using default cursor per user request

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={inter.variable}>
      <body style={{ background: '#f8fafc', margin: 0, fontFamily: 'var(--font-inter), system-ui, sans-serif' }} suppressHydrationWarning>
        {children}
      </body>
    </html>
  )
}
