import { createRoot } from 'react-dom/client';
import '../../ui/hud.css';
import { FlightDirectorBrand, ShadowHud } from '../../ui/shadow-hud';

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(
    <main className="ja-sidepanel">
      <FlightDirectorBrand size={20} />
      <h1 className="ja-sidepanel-title">Apply queue</h1>
      <p className="ja-sidepanel-copy">
        Pair your account from the web app, then open an ATS tab to assist fill. You always review
        and click Submit.
      </p>
      <ShadowHud standardFilled={0} draftsNeedReview={0} fields={[]} showBrand={false} />
    </main>,
  );
}
