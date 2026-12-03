import { resolveAdapter } from '../adapters/registry';
import type { ProfileBasics } from '../adapters/types';
import { humanMustSubmit } from '../src/apply-gate';
import { detectHumanConfirmation, observeDomMutations } from '../lib/confirm-observer';
import { collectDraftableQuestions } from '../lib/custom-questions';
import { hasCaptchaFrame, planFillFromDocument } from '../lib/filler';

const HANDOVER_MESSAGE = 'All checks passed — review and click Submit.';

function readProfile(): ProfileBasics {
  return { name: '', email: '', phone: '' };
}

export default defineContentScript({
  matches: ['<all_urls>'],
  main() {
    if (!humanMustSubmit()) return;
    const adapter = resolveAdapter(globalThis.location.href);
    const view = {
      document,
      getComputedStyle: (node: Element) => globalThis.getComputedStyle(node),
    };
    if (hasCaptchaFrame(document)) {
      console.info('JobsAutopilot: CAPTCHA detected — human handover required.');
      return;
    }
    const profile = readProfile();
    const plan = planFillFromDocument(view, adapter, profile);
    collectDraftableQuestions(view);
    console.info(HANDOVER_MESSAGE, { adapter: adapter.id, steps: plan.length });
    observeDomMutations(document.body, () => {
      const confirmed = detectHumanConfirmation({
        url: globalThis.location.href,
        bodyText: document.body?.innerText ?? '',
      });
      if (confirmed) {
        console.info('JobsAutopilot: human confirmation observed.');
      }
    });
  },
});

function defineContentScript(config: {
  matches: string[];
  main: () => void;
}): typeof config {
  return config;
}