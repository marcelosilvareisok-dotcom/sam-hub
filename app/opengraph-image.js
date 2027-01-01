import { ImageResponse } from 'next/og';

export const runtime = 'edge';
export const alt = 'HUB Criado por Marcelo da Silva Reis — coração com coroinha e os quatro elementos sincronizados';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

// Prévia ao compartilhar o link (WhatsApp/redes): arte aprovada pelo
// Marcelo (coração com coroinha, quatro elementos sincronizados,
// HUB / Criado por Marcelo da Silva Reis / Tudo num só lugar).
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', background: '#0a1730' }}>
        <img
          src="https://hubcriadopormarcelo.vercel.app/hub-share-v3.png"
          width={1200}
          height={630}
          alt=""
        />
      </div>
    ),
    size,
  );
}
