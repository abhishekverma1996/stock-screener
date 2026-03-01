import ThemeRegistry from '@/components/Theme/ThemeRegistry';
import Layout from '@/components/Layout';
import PwaRegistration from '@/components/PwaRegistration';
import './globals.css';

export const metadata = {
  title: 'Stock Screener - Professional EMA Crossover Analysis',
  description: 'Professional Stock Screener with EMA Crossover Strategy for Indian Stock Market (NSE & BSE)',
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Stock Screener',
  },
};

export const viewport = {
  themeColor: '#0b1220',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@24,400,0,0"
        />
      </head>
      <body suppressHydrationWarning>
        <PwaRegistration />
        <ThemeRegistry options={{ key: 'mui' }}>
          <Layout>{children}</Layout>
        </ThemeRegistry>
      </body>
    </html>
  );
}
