import { ImageResponse } from 'next/og';

export const size = { width: 180, height: 180 };
export const contentType = 'image/png';

export default function AppleIcon(): ImageResponse {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#090C10',
        }}
      >
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="116" height="116" fill="none">
          <path d="M14 52 L86 14 L66 86 L48 86 L60 42 L14 68 Z" fill="#6097FD" />
          <path d="M14 76 L38 64 L38 86 L14 86 Z" fill="#38C892" />
        </svg>
      </div>
    ),
    { ...size },
  );
}
