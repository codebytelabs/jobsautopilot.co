import { createRoot } from 'react-dom/client';
import { ShadowHud } from '../../ui/shadow-hud';

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(
    <main style={{ fontFamily: 'system-ui, sans-serif', padding: '1rem' }}>
      <h1 style={{ fontSize: '1.125rem', marginBlockEnd: '0.75rem' }}>Apply queue</h1>
      <p style={{ fontSize: '0.875rem', color: '#475569', marginBlockEnd: '1rem' }}>
        Pair your account from the web app, then open an ATS tab to assist fill. You always review
        and click Submit.
      </p>
      <ShadowHud standardFilled={0} draftsNeedReview={0} fields={[]} />
    </main>,
  );
}