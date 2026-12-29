import { ImageResponse } from 'next/og';

// Ícone do app a partir da logo existente (components/Logo.tsx):
// quadrado vermelho arredondado com o pulso branco + MIRAI / SUPLEMENTOS.
export function iconeMirai(size: number) {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#ffffff',
          fontFamily: 'sans-serif',
        }}
      >
        <div
          style={{
            width: size * 0.56,
            height: size * 0.56,
            borderRadius: size * 0.13,
            backgroundColor: '#dc2626',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <svg
            width={size * 0.4}
            height={size * 0.4}
            viewBox="0 0 24 24"
            fill="none"
            stroke="#ffffff"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
          </svg>
        </div>
        <div
          style={{
            marginTop: size * 0.045,
            fontSize: size * 0.125,
            fontWeight: 900,
            letterSpacing: size * 0.018,
            color: '#111827',
            lineHeight: 1,
          }}
        >
          MIRAI
        </div>
        <div
          style={{
            marginTop: size * 0.018,
            fontSize: size * 0.05,
            fontWeight: 700,
            letterSpacing: size * 0.016,
            color: '#dc2626',
            lineHeight: 1,
          }}
        >
          SUPLEMENTOS
        </div>
      </div>
    ),
    { width: size, height: size },
  );
}
