import { ImageResponse } from 'next/og';

export const runtime = 'edge';
export const alt = 'HUB — criado por Marcelo da Silva Reis';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

// Prévia amigável ao compartilhar o link (WhatsApp/redes sociais).
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div style={{
        width: '100%', height: '100%', display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center', textAlign: 'center',
        background: '#0d1017',
        color: '#f4f1ea', fontFamily: 'sans-serif', padding: 60,
      }}>
        <div style={{ fontSize: 30, letterSpacing: 10, marginBottom: 26, color: '#a7adc2' }}>Terra · Fogo · Ar · Água · Coração</div>
        <div style={{ fontSize: 110, fontWeight: 700, lineHeight: 1.05 }}>HUB</div>
        <div style={{ fontSize: 40, color: '#e8c476', marginTop: 18 }}>
          Tudo num só lugar, pra todo mundo
        </div>
        <div style={{ fontSize: 30, color: '#a7adc2', marginTop: 22 }}>
          Projetos, ideias e gente boa num canto só
        </div>
        <div style={{ fontSize: 26, color: '#a7adc2', marginTop: 34, letterSpacing: 3 }}>
          CRIADO POR MARCELO DA SILVA REIS
        </div>
      </div>
    ),
    size,
  );
}
