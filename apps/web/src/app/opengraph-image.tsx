import { ImageResponse } from 'next/og';
import type { ReactElement } from 'react';

export const alt = 'JobsAutopilot.co — Global Truth-First Career OS';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

const TELEMETRY_PILLS = [
  'ARCHIVAL VELLUM × FLIGHT INSTRUMENT',
  '3-PANE SPATIAL STUDIO',
  'FACT-LOCKED CV TAILORING',
] as const;

function OgBrandLockup(): ReactElement {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: '56px',
          height: '56px',
          borderRadius: '14px',
          backgroundColor: '#171B24',
          border: '1px solid #283040',
        }}
      >
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="36" height="36" fill="none">
          <path d="M14 52 L86 14 L66 86 L48 86 L60 42 L14 68 Z" fill="#6097FD" />
          <path d="M14 76 L38 64 L38 86 L14 86 Z" fill="#38C892" />
        </svg>
      </div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: '3px', fontSize: '32px', color: '#F2F5F8' }}>
        <div style={{ display: 'flex', alignItems: 'baseline' }}>
          <span style={{ fontWeight: 500 }}>Jobs</span>
          <span style={{ fontWeight: 700 }}>Autopilot</span>
        </div>
        <span style={{ fontSize: '20px', fontWeight: 600, color: '#6097FD' }}>.co</span>
      </div>
    </div>
  );
}

function OgClaimsBadge(): ReactElement {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        padding: '10px 18px',
        borderRadius: '9999px',
        backgroundColor: '#0F241D',
        border: '1px solid #1E5440',
        color: '#38C892',
        fontSize: '16px',
        fontWeight: 600,
        letterSpacing: '0.04em',
      }}
    >
      <div style={{ width: '8px', height: '8px', borderRadius: '9999px', backgroundColor: '#38C892' }} />
      <span>ZERO INVENTED CLAIMS</span>
    </div>
  );
}

function OgBrandHeader(): ReactElement {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
      <OgBrandLockup />
      <OgClaimsBadge />
    </div>
  );
}

function OgBodyCopy(): ReactElement {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div
        style={{
          display: 'flex',
          fontSize: '54px',
          fontWeight: 600,
          lineHeight: 1.12,
          letterSpacing: '-0.025em',
          color: '#F2F5F8',
        }}
      >
        JobsAutopilot.co — Global Truth-First Career OS
      </div>
      <div style={{ display: 'flex', fontSize: '24px', lineHeight: 1.4, color: '#ADB4C1' }}>
        Upload your CV once, run regional Role Loops, and tailor every bullet strictly from your verified Fact Ledger.
      </div>
    </div>
  );
}

function OgFooterStrip(): ReactElement {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
      {TELEMETRY_PILLS.map((label) => (
        <div
          key={label}
          style={{
            display: 'flex',
            padding: '10px 16px',
            borderRadius: '8px',
            backgroundColor: '#171B24',
            border: '1px solid #283040',
            color: '#ADB4C1',
            fontSize: '15px',
            fontWeight: 600,
            letterSpacing: '0.04em',
          }}
        >
          {label}
        </div>
      ))}
    </div>
  );
}

export default function OpenGraphImage(): ImageResponse {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          padding: '44px',
          backgroundColor: '#090C10',
          color: '#F2F5F8',
          fontFamily: 'sans-serif',
        }}
      >
        <div
          style={{
            width: '100%',
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            padding: '52px',
            borderRadius: '24px',
            backgroundColor: '#10131A',
            border: '1px solid #283040',
          }}
        >
          <OgBrandHeader />
          <OgBodyCopy />
          <OgFooterStrip />
        </div>
      </div>
    ),
    { ...size },
  );
}
