import './globals.css';
import Pwa from './pwa';
import HubClock from './hub-clock';
import VoiceAssistant from './voice-assistant';
import HubGuide from './hub-guide';
import HubBackground from './hub-background';
import HubNovidades from './novidades';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://hubcriadopormarcelo.vercel.app';
const TITLE = 'HUB Criado por Marcelo da Silva Reis';
const DESCRIPTION = 'Caixinhas e projetos, aprender, cinema, músicas, ideias e comunidade num lugar só. Olha à vontade sem conta; pra participar, cria a tua. Não custa nada.';

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: TITLE,
  description: DESCRIPTION,
  // Prévia amigável ao compartilhar o link (WhatsApp e redes sociais).
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: SITE_URL,
    siteName: 'HUB Criado por Marcelo da Silva Reis',
    locale: 'pt_BR',
    type: 'website',
    images: [{ url: 'https://hubcriadopormarcelo.vercel.app/opengraph-image', width: 1200, height: 630, alt: 'HUB Criado por Marcelo da Silva Reis — coração em chamas e os quatro elementos' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: TITLE,
    description: DESCRIPTION,
    images: ['https://hubcriadopormarcelo.vercel.app/opengraph-image'],
  },
  // PWA: instalar no celular como aplicativo (tela cheia, ícone próprio).
  manifest: '/manifest.webmanifest',
  applicationName: 'HUB Criado por Marcelo da Silva Reis',
  appleWebApp: { capable: true, title: 'HUB', statusBarStyle: 'black-translucent' },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: '16x16 32x32 48x48', type: 'image/x-icon' },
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
      <body>{children}<Pwa /><HubClock /><VoiceAssistant /><HubGuide /><HubBackground /><HubNovidades /></body>
    </html>
  );
}
