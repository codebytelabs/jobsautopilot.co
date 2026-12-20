'use client';

import { ALL_ISO_COUNTRY_CODES, resolveIsoCountryName } from '@ja/core/country';
import { DEFAULT_ANSWER_VAULT, type AnswerVault, type CountryWorkAuthAttestation } from '@ja/core/types';
import { Plus, Trash2 } from 'lucide-react';
import { useCallback, useState, type ChangeEvent, type ReactElement } from 'react';
import { useAutopilot } from '../../lib/autopilot/autopilot-provider';

type VaultPatch = (slice: Partial<AnswerVault>) => void;

type CustomAnswerRowProps = {
  question: string;
  answer: string;
  answers: Record<string, string>;
  onPatch: (next: Record<string, string>) => void;
  onRemove: (key: string) => void;
};

function Field({
  id,
  label,
  value,
  onChange,
  placeholder,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}): ReactElement {
  return (
    <label className="block text-xs text-ink-secondary" htmlFor={id}>
      <span className="mb-1 block font-medium text-ink">{label}</span>
      <input
        id={id}
        type="text"
        value={value}
        placeholder={placeholder}
        onChange={(event: ChangeEvent<HTMLInputElement>) => onChange(event.target.value)}
        className="w-full rounded-md border border-border bg-surface px-2.5 py-1.5 text-sm text-ink"
      />
    </label>
  );
}

function patchRenamedQuestion(
  answers: Record<string, string>,
  question: string,
  answer: string,
  nextKey: string,
): Record<string, string> {
  const next = { ...answers };
  delete next[question];
  next[nextKey] = answer;
  return next;
}

function CustomAnswerRow({ question, answer, answers, onPatch, onRemove }: CustomAnswerRowProps): ReactElement {
  return (
    <div className="rounded-md border border-border bg-surface-subtle p-2.5">
      <div className="flex items-start gap-2">
        <input
          aria-label="Question"
          value={question}
          onChange={(event: ChangeEvent<HTMLInputElement>) =>
            onPatch(patchRenamedQuestion(answers, question, answer, event.target.value))
          }
          className="min-w-0 flex-1 rounded border border-border bg-surface px-2 py-1 text-xs"
        />
        <button
          type="button"
          aria-label="Remove question"
          onClick={() => onRemove(question)}
          className="rounded border border-border p-1 text-ink-tertiary hover:text-ink"
        >
          <Trash2 className="size-3.5" aria-hidden="true" />
        </button>
      </div>
      <textarea
        aria-label="Answer"
        value={answer}
        rows={2}
        onChange={(event: ChangeEvent<HTMLTextAreaElement>) => onPatch({ ...answers, [question]: event.target.value })}
        className="mt-2 w-full rounded border border-border bg-surface px-2 py-1 text-xs"
      />
    </div>
  );
}

function CustomAnswersHeader({ onAdd }: { onAdd: () => void }): ReactElement {
  return (
    <div className="flex items-center justify-between gap-2">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-ink-secondary">Custom screening Q&amp;A</h3>
      <button
        type="button"
        onClick={onAdd}
        className="inline-flex items-center gap-1 text-xs font-medium text-cobalt hover:underline"
      >
        <Plus className="size-3.5" aria-hidden="true" />
        Add pair
      </button>
    </div>
  );
}

function CustomAnswers({
  answers,
  onPatch,
}: {
  answers: Record<string, string>;
  onPatch: (next: Record<string, string>) => void;
}): ReactElement {
  const rows = Object.entries(answers);
  const addRow = useCallback((): void => {
    const key = `Custom question ${rows.length + 1}`;
    onPatch({ ...answers, [key]: '' });
  }, [answers, onPatch, rows.length]);
  const removeKey = useCallback(
    (key: string): void => {
      const next = { ...answers };
      delete next[key];
      onPatch(next);
    },
    [answers, onPatch],
  );
  return (
    <div className="space-y-2">
      <CustomAnswersHeader onAdd={addRow} />
      {rows.length === 0 ? <p className="text-xs text-ink-tertiary">Saved answers are ready to copy in every Guided Apply Kit.</p> : null}
      {rows.map(([question, answer]) => (
        <CustomAnswerRow
          key={question}
          question={question}
          answer={answer}
          answers={answers}
          onPatch={onPatch}
          onRemove={removeKey}
        />
      ))}
    </div>
  );
}

function VaultEmploymentFields({ vault, patch }: { vault: AnswerVault; patch: VaultPatch }): ReactElement {
  return (
    <>
      <Field
        id="vault-work-rights"
        label="Work authorization summary"
        value={vault.workAuthorizationSummary}
        onChange={(workAuthorizationSummary) => patch({ workAuthorizationSummary })}
      />
      <Field
        id="vault-notice"
        label="Notice period"
        value={vault.noticePeriodLabel}
        onChange={(noticePeriodLabel) => patch({ noticePeriodLabel })}
      />
      <Field
        id="vault-comp"
        label="Compensation expectation"
        value={vault.compensationExpectation}
        onChange={(compensationExpectation) => patch({ compensationExpectation })}
      />
    </>
  );
}

function VaultLinkFields({
  vault,
  patch,
  togglePhoto,
}: {
  vault: AnswerVault;
  patch: VaultPatch;
  togglePhoto: (event: ChangeEvent<HTMLInputElement>) => void;
}): ReactElement {
  return (
    <>
      <Field id="vault-linkedin" label="LinkedIn URL" value={vault.linkedinUrl} placeholder="https://linkedin.com/in/your-handle" onChange={(linkedinUrl) => patch({ linkedinUrl })} />
      <Field id="vault-github" label="GitHub URL" value={vault.githubUrl} placeholder="https://github.com/your-handle" onChange={(githubUrl) => patch({ githubUrl })} />
      <Field
        id="vault-cefr"
        label="CEFR languages summary"
        value={vault.cefrLanguagesSummary}
        onChange={(cefrLanguagesSummary) => patch({ cefrLanguagesSummary })}
      />
      <label className="flex cursor-pointer items-center gap-2 text-sm text-ink">
        <input type="checkbox" checked={vault.showPhotoPlaceholder} onChange={togglePhoto} className="size-4 rounded border-border" />
        Show regional photo placeholder on CV (only when format allows)
      </label>
    </>
  );
}

function VaultContactHeaderFields({ email, phone, portfolioUrl, onPatchCv, patchVault }: {
  email: string; phone: string; portfolioUrl: string;
  onPatchCv: (slice: { email?: string; phone?: string }) => void; patchVault: VaultPatch;
}): ReactElement {
  return (
    <div className="grid grid-cols-1 gap-2.5 rounded-lg border border-border bg-surface-subtle p-3 sm:grid-cols-2">
      <Field id="vault-cv-email" label="CV Header Email" value={email} placeholder="you@example.com" onChange={(v) => onPatchCv({ email: v })} />
      <Field id="vault-cv-phone" label="CV Header Phone" value={phone} placeholder="+65 9000 0000 or +1 555 010 0000" onChange={(v) => onPatchCv({ phone: v })} />
      <div className="sm:col-span-2">
        <Field id="vault-portfolio" label="Portfolio / Personal Site" value={portfolioUrl} placeholder="https://your-portfolio.example" onChange={(v) => patchVault({ portfolioUrl: v })} />
      </div>
    </div>
  );
}

function CountryAuthRows({ entries, onRemove }: { entries: [string, CountryWorkAuthAttestation][]; onRemove: (iso2: string) => void }): ReactElement {
  return (
    <>
      {entries.map(([code, att]) => (
        <div key={code} className="flex flex-wrap items-center justify-between gap-2 rounded border border-border bg-surface px-2.5 py-1.5 text-xs">
          <span className="text-ink">
            <strong>{resolveIsoCountryName(code)} ({code})</strong>: {att.authorizedNow ? 'Authorized' : 'Not authorized'} · {att.needsSponsorship ? 'Needs sponsorship' : 'No sponsorship'}
          </span>
          <button type="button" aria-label={`Remove ${code} attestation`} onClick={() => onRemove(code)} className="rounded border border-border p-1 text-ink-tertiary hover:text-ink">
            <Trash2 className="size-3.5" aria-hidden="true" />
          </button>
        </div>
      ))}
    </>
  );
}

function CountryWorkAuthEditor({ map, onSave, onRemove }: {
  map: Record<string, CountryWorkAuthAttestation>;
  onSave: (iso2: string, entry: CountryWorkAuthAttestation) => void;
  onRemove: (iso2: string) => void;
}): ReactElement {
  const [iso2, setIso2] = useState('SG');
  const [authorizedNow, setAuthorizedNow] = useState<'yes' | 'no'>('yes');
  const [needsSponsorship, setNeedsSponsorship] = useState<'no' | 'yes'>('no');
  const entries = Object.entries(map).sort(([a], [b]) => a.localeCompare(b));
  const handleSave = (): void => {
    const code = iso2.trim().toUpperCase();
    if (/^[A-Z]{2}$/.test(code)) onSave(code, { authorizedNow: authorizedNow === 'yes', needsSponsorship: needsSponsorship === 'yes', attestedAt: new Date().toISOString() });
  };
  return (
    <div className="space-y-2.5 rounded-lg border border-border bg-surface-subtle p-3">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-ink-secondary">Work authorization by country</h3>
      <p className="text-[11px] text-ink-tertiary">Only attested countries are drafted into screening Q&amp;A. Unattested countries ask for your answer.</p>
      <CountryAuthRows entries={entries} onRemove={onRemove} />
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-4 sm:items-end">
        <label className="text-[11px] text-ink-secondary"><span className="mb-0.5 block">Country (ISO2)</span><select aria-label="Attestation country" value={iso2} onChange={(e) => setIso2(e.target.value)} className="w-full rounded border border-border bg-surface px-2 py-1.5 text-xs text-ink">{ALL_ISO_COUNTRY_CODES.map((code) => <option key={code} value={code}>{resolveIsoCountryName(code)} ({code})</option>)}</select></label>
        <label className="text-[11px] text-ink-secondary"><span className="mb-0.5 block">Authorized now</span><select aria-label="Authorized now" value={authorizedNow} onChange={(e) => setAuthorizedNow(e.target.value as 'yes' | 'no')} className="w-full rounded border border-border bg-surface px-2 py-1.5 text-xs text-ink"><option value="yes">Yes</option><option value="no">No</option></select></label>
        <label className="text-[11px] text-ink-secondary"><span className="mb-0.5 block">Needs sponsorship</span><select aria-label="Needs sponsorship" value={needsSponsorship} onChange={(e) => setNeedsSponsorship(e.target.value as 'no' | 'yes')} className="w-full rounded border border-border bg-surface px-2 py-1.5 text-xs text-ink"><option value="no">No</option><option value="yes">Yes</option></select></label>
        <button type="button" onClick={handleSave} className="h-8 rounded-md bg-cobalt-btn px-3 text-xs font-semibold text-ink-on-cobalt hover:bg-cobalt-hover">Save attestation</button>
      </div>
    </div>
  );
}

export function AnswerVaultPanel(): ReactElement {
  const { state, updateAnswerVault, updateBaseCv } = useAutopilot();
  const vault = state.answerVault ?? DEFAULT_ANSWER_VAULT;
  const patch = useCallback((slice: Partial<AnswerVault>) => updateAnswerVault(slice), [updateAnswerVault]);
  const patchCv = useCallback((slice: { email?: string; phone?: string }) => updateBaseCv({ ...state.baseCv, ...slice }), [state.baseCv, updateBaseCv]);
  const togglePhoto = useCallback((event: ChangeEvent<HTMLInputElement>) => patch({ showPhotoPlaceholder: event.target.checked }), [patch]);
  const saveCountry = useCallback((code: string, entry: CountryWorkAuthAttestation) => patch({ workAuthByCountry: { ...(vault.workAuthByCountry ?? {}), [code]: entry } }), [patch, vault.workAuthByCountry]);
  const removeCountry = useCallback((code: string) => { const next = { ...(vault.workAuthByCountry ?? {}) }; delete next[code]; patch({ workAuthByCountry: next }); }, [patch, vault.workAuthByCountry]);
  return (
    <div className="space-y-4" aria-label="Answer vault">
      <p className="text-xs text-ink-tertiary">Updates save automatically and apply to every future tailored packet, PDF/DOCX export, and Guided Apply Kit.</p>
      <VaultContactHeaderFields email={state.baseCv.email ?? ''} phone={state.baseCv.phone ?? ''} portfolioUrl={vault.portfolioUrl} onPatchCv={patchCv} patchVault={patch} />
      <CountryWorkAuthEditor map={vault.workAuthByCountry ?? {}} onSave={saveCountry} onRemove={removeCountry} />
      <VaultEmploymentFields vault={vault} patch={patch} />
      <VaultLinkFields vault={vault} patch={patch} togglePhoto={togglePhoto} />
      <CustomAnswers answers={vault.customAnswers} onPatch={(customAnswers) => patch({ customAnswers })} />
    </div>
  );
}