/** @type {import('next').NextConfig} */
const nextConfig = {
  async headers() {
    return [
      {
        // Segurança em todas as páginas: impede outro site de embutir o HUB
        // escondido (clique enganado em entrar/doar), não deixa o navegador
        // adivinhar tipo de arquivo, manda só o domínio ao clicar pra fora
        // e não libera câmera/localização pra página nenhuma. O microfone
        // continua liberado só pro próprio HUB (assistente de voz).
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), geolocation=(), microphone=(self), payment=(), usb=()' },
          { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
        ],
      },
      {
        // Service worker sempre atualizado (senão o offline fica preso numa versão velha).
        source: '/sw.js',
        headers: [
          { key: 'Content-Type', value: 'application/javascript; charset=utf-8' },
          { key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' },
          { key: 'Service-Worker-Allowed', value: '/' },
        ],
      },
      {
        source: '/manifest.webmanifest',
        headers: [{ key: 'Content-Type', value: 'application/manifest+json; charset=utf-8' }],
      },
    ];
  },
};
export default nextConfig;
