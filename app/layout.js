import './globals.css';
import Pwa from './pwa';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://sam-hub.vercel.app';
const TITLE = 'SAM Hub — criado por Marcelo da Silva Reis';
const DESCRIPTION = 'Tudo num só lugar, pra todo mundo: comunidade, ideias, amigos e projetos que resolvem problemas reais. 100% grátis — entre para ver e crie sua conta para usar.';

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: TITLE,
  description: DESCRIPTION,
  // Prévia amigável ao compartilhar o link (WhatsApp e redes sociais).
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: SITE_URL,
    siteName: 'SAM Hub',
    locale: 'pt_BR',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: TITLE,
    description: DESCRIPTION,
  },
  // PWA: instalar no celular como aplicativo (tela cheia, ícone próprio).
  manifest: '/manifest.webmanifest',
  applicationName: 'SAM Hub',
  appleWebApp: { capable: true, title: 'SAM Hub', statusBarStyle: 'black-translucent' },
  icons: {
    icon: [
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [{ url: '/icons/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
};
export const viewport = { width: 'device-width', initialScale: 1, themeColor: '#0b0e17' };

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600;9..144,700&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body>{children}<Pwa /></body>
    </html>
  );
}
