// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import {
  applyAshbyQuickFill,
  trackManualEdits,
  waitForAshbyForm,
} from '../lib/ashby-quick-fill';

const basics = {
  name: 'Alex Rivera',
  email: 'alex@example.com',
  phone: '+1 415 555 0100',
  linkedinUrl: 'https://linkedin.com/in/alex-rivera',
  githubUrl: 'https://github.com/alexrivera',
  portfolioUrl: 'https://alex.dev',
};

function makeView() {
  return {
    document,
    getComputedStyle: (el: Element) => window.getComputedStyle(el),
  };
}

describe('LR-06 Ashby quick-fill DOM guardrails', () => {
  it('fills only safe visible empty allowlisted fields and skips sensitive/upload/honeypot/manual/submit', () => {
    document.body.innerHTML = `
      <form data-testid="application-form" id="ashby-form">
        <label for="f_name">Full Name</label>
        <input id="f_name" name="name" type="text" />

        <label for="f_email">Email</label>
        <input id="f_email" name="email" type="email" />

        <label for="f_phone">Phone number</label>
        <input id="f_phone" name="phone" type="tel" />

        <label for="f_linkedin">LinkedIn Profile</label>
        <input id="f_linkedin" name="linkedin" type="url" />

        <label for="f_github">GitHub URL</label>
        <input id="f_github" name="github" type="url" />

        <label for="f_site">Portfolio Website</label>
        <input id="f_site" name="website" type="url" />

        <label for="f_resume">Resume Upload</label>
        <input id="f_resume" name="resume" type="file" />

        <input id="f_trap" name="email_trap" style="display: none" />
        <label for="f_eeo">Gender (EEO)</label>
        <input id="f_eeo" name="gender" />

        <label for="f_auth">Do you require visa sponsorship?</label>
        <input id="f_auth" name="sponsorship" />

        <label for="f_loc">Location / City</label>
        <input id="f_loc" name="location" />

        <label for="f_consent">I consent to privacy terms</label>
        <input id="f_consent" name="consent" type="checkbox" />

        <label for="f_salary">Salary expectation</label>
        <input id="f_salary" name="salary" />

        <button id="submit_btn" type="submit">Submit application</button>
      </form>
    `;

    const submitSpy = vi.fn((e: Event) => e.preventDefault());
    const clickSpy = vi.fn();
    document.getElementById('ashby-form')!.addEventListener('submit', submitSpy);
    document.getElementById('submit_btn')!.addEventListener('click', clickSpy);

    const res = applyAshbyQuickFill(makeView(), basics);
    expect(res.status).toBe('filled');
    expect(res.filledCount).toBe(6);
    expect(res.skippedCount).toBeGreaterThanOrEqual(7);
    expect(JSON.stringify(res)).not.toContain('Alex Rivera');
    expect(JSON.stringify(res)).not.toContain('alex@example.com');

    expect((document.getElementById('f_name') as HTMLInputElement).value).toBe('Alex Rivera');
    expect((document.getElementById('f_email') as HTMLInputElement).value).toBe('alex@example.com');
    expect((document.getElementById('f_phone') as HTMLInputElement).value).toBe('+1 415 555 0100');
    expect((document.getElementById('f_linkedin') as HTMLInputElement).value).toBe(basics.linkedinUrl);
    expect((document.getElementById('f_github') as HTMLInputElement).value).toBe(basics.githubUrl);
    expect((document.getElementById('f_site') as HTMLInputElement).value).toBe(basics.portfolioUrl);

    expect((document.getElementById('f_trap') as HTMLInputElement).value).toBe('');
    expect((document.getElementById('f_eeo') as HTMLInputElement).value).toBe('');
    expect((document.getElementById('f_auth') as HTMLInputElement).value).toBe('');
    expect((document.getElementById('f_loc') as HTMLInputElement).value).toBe('');
    expect((document.getElementById('f_salary') as HTMLInputElement).value).toBe('');
    expect((document.getElementById('f_consent') as HTMLInputElement).checked).toBe(false);
    expect(submitSpy).not.toHaveBeenCalled();
    expect(clickSpy).not.toHaveBeenCalled();
  });

  it('never overwrites existing values, manual typing, or ambiguous duplicate inputs', () => {
    document.body.innerHTML = `
      <form data-testid="application-form">
        <label for="n1">Full name</label>
        <input id="n1" name="name" />
        <label for="n2">Full name</label>
        <input id="n2" name="full_name" />

        <label for="em">Email</label>
        <input id="em" type="email" value="typed@manual.example" />

        <label for="ph">Phone</label>
        <input id="ph" type="tel" />
      </form>
    `;
    const tracker = trackManualEdits(document);
    const ph = document.getElementById('ph') as HTMLInputElement;
    ph.dispatchEvent(new Event('input', { bubbles: true }));

    const res = applyAshbyQuickFill(makeView(), basics, tracker.dirty);
    tracker.dispose();
    expect(res.status).toBe('no_fields');
    expect(res.filledCount).toBe(0);
    expect((document.getElementById('n1') as HTMLInputElement).value).toBe('');
    expect((document.getElementById('n2') as HTMLInputElement).value).toBe('');
    expect((document.getElementById('em') as HTMLInputElement).value).toBe('typed@manual.example');
    expect(ph.value).toBe('');
  });

  it('blocks on CAPTCHA, login wall, and unsupported form', () => {
    document.body.innerHTML = `<iframe src="https://www.google.com/recaptcha/api2/anchor"></iframe>`;
    expect(applyAshbyQuickFill(makeView(), basics)).toEqual({
      status: 'blocked',
      filledCount: 0,
      skippedCount: 0,
      reason: 'captcha',
    });

    document.body.innerHTML = `<form><input type="password" /></form>`;
    expect(applyAshbyQuickFill(makeView(), basics)).toEqual({
      status: 'blocked',
      filledCount: 0,
      skippedCount: 0,
      reason: 'login_wall',
    });

    document.body.innerHTML = `<main><h1>About us</h1></main>`;
    expect(applyAshbyQuickFill(makeView(), basics)).toEqual({
      status: 'unsupported',
      filledCount: 0,
      skippedCount: 0,
      reason: 'unsupported_form',
    });
  });

  it('waits for JS-rendered form and times out cleanly when absent', async () => {
    document.body.innerHTML = '<div id="root"></div>';
    const promise = waitForAshbyForm(document, 500);
    setTimeout(() => {
      document.getElementById('root')!.innerHTML = '<form data-testid="application-form"></form>';
    }, 20);
    await expect(promise).resolves.toEqual({ ready: true });

    document.body.innerHTML = '<div id="empty"></div>';
    await expect(waitForAshbyForm(document, 40)).resolves.toEqual({
      ready: false,
      reason: 'form_timeout',
    });
  });
});
