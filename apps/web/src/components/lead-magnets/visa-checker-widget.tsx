'use client';

import { AlertTriangle, Building2, Search, ShieldAlert, ShieldCheck } from 'lucide-react';
import type { FormEvent, ReactElement } from 'react';
import { useState } from 'react';

type VisaMatch = {
  legalName: string;
  countryCode: string;
  status: string;
  registry: string;
  lastSynced: string;
};

type VisaResponse = {
  matches: VisaMatch[];
  compass_explainer: string | null;
  note?: string | null;
};

const STATUS_META: Record<string, { label: string; badgeClass: string }> = {
  verified_sponsor: {
    label: 'Verified Sponsor',
    badgeClass: 'border-emerald-border bg-emerald-tint text-emerald',
  },
  historical_sponsor: {
    label: 'Historical Sponsor',
    badgeClass: 'border-cobalt-border bg-cobalt-tint text-cobalt',
  },
  sanctioned_employer: {
    label: 'Sanctioned Employer',
    badgeClass: 'border-crimson-border bg-crimson-tint text-crimson',
  },
};

async function runVisaSearch(query: string, country: string): Promise<VisaResponse> {
  const res = await fetch('/api/public/tools/visa-search', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ q: query, country: country || undefined }),
  });
  const payload = (await res.json()) as VisaResponse & { error?: { message: string } };
  if (!res.ok) throw new Error(payload.error?.message ?? 'Search failed');
  return payload;
}

export function VisaCheckerWidget(): ReactElement {
  const [query, setQuery] = useState('');
  const [country, setCountry] = useState('');
  const [result, setResult] = useState<VisaResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSearch(): Promise<void> {
    setLoading(true);
    setError(null);
    try {
      setResult(await runVisaSearch(query, country));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to search sponsor registry.');
      setResult(null);
    } finally {
      setLoading(false);
    }
  }

  const hasSearched = result !== null;
  const matches = result?.matches ?? [];

  return (
    <div className="space-y-5">
      <VisaSearchForm query={query} country={country} loading={loading} onQueryChange={setQuery} onCountryChange={setCountry} onSearch={() => void onSearch()} />
      <div aria-live="polite" className="space-y-4">
        {error ? <ErrorBanner message={error} /> : null}
        {result?.compass_explainer ? <CompassExplainer note={result.compass_explainer} /> : null}
        {hasSearched && !error && matches.length === 0 ? <VisaEmptyState query={query} country={country} /> : null}
        {matches.length > 0 ? <VisaMatchesList matches={matches} /> : null}
        {result?.note ? <p className="text-xs text-ink-tertiary">{result.note}</p> : null}
      </div>
    </div>
  );
}

function VisaSearchForm(props: {
  query: string;
  country: string;
  loading: boolean;
  onQueryChange: (v: string) => void;
  onCountryChange: (v: string) => void;
  onSearch: () => void;
}): ReactElement {
  const canSearch = !props.loading && props.query.trim().length >= 2;
  const onSubmit = (e: FormEvent<HTMLFormElement>): void => {
    e.preventDefault();
    if (canSearch) props.onSearch();
  };

  return (
    <form onSubmit={onSubmit} className="space-y-4 rounded-xl border border-border bg-surface p-6">
      <VisaSearchFields query={props.query} country={props.country} onQueryChange={props.onQueryChange} onCountryChange={props.onCountryChange} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-ink-tertiary">
          Enter at least <bdi dir="ltr" className="tabular-telemetry">2</bdi> chars · Use <bdi dir="ltr" className="tabular-telemetry">SG</bdi> for COMPASS
        </p>
        <button
          type="submit"
          disabled={!canSearch}
          className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-cobalt-btn px-4 py-2 text-sm font-medium text-ink-on-cobalt transition-colors hover:bg-cobalt-hover disabled:pointer-events-none disabled:opacity-50"
        >
          <Search className="size-4" aria-hidden="true" />
          <span>{props.loading ? 'Searching…' : 'Search fixture register'}</span>
        </button>
      </div>
    </form>
  );
}

function VisaSearchFields(props: {
  query: string;
  country: string;
  onQueryChange: (v: string) => void;
  onCountryChange: (v: string) => void;
}): ReactElement {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_11rem]">
      <label className="block text-sm font-medium text-ink-secondary">
        Employer legal name
        <input
          className="mt-1.5 w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-tertiary"
          placeholder="e.g. Northbridge Analytics, Cascade Data"
          value={props.query}
          onChange={(e) => props.onQueryChange(e.target.value)}
          autoComplete="organization"
        />
      </label>
      <label className="block text-sm font-medium text-ink-secondary">
        Country code (optional)
        <input
          className="tabular-telemetry mt-1.5 w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm uppercase text-ink placeholder:text-ink-tertiary"
          placeholder="GB, US, SG"
          value={props.country}
          onChange={(e) => props.onCountryChange(e.target.value)}
          maxLength={2}
        />
      </label>
    </div>
  );
}

function ErrorBanner({ message }: { message: string }): ReactElement {
  return (
    <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-crimson-border bg-crimson-tint p-4 text-sm text-crimson">
      <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
}

function CompassExplainer({ note }: { note: string }): ReactElement {
  return (
    <div className="rounded-xl border border-cobalt-border bg-cobalt-tint p-4 text-sm text-ink">
      <p className="text-xs font-semibold tracking-wide text-cobalt uppercase">SG COMPASS Guidance</p>
      <p className="mt-1 text-ink-secondary">{note}</p>
    </div>
  );
}

function VisaEmptyState({ query, country }: { query: string; country: string }): ReactElement {
  const scope = country.trim() ? ` in ${country.trim().toUpperCase()}` : '';
  return (
    <div className="flex items-start gap-3 rounded-xl border border-border bg-surface p-6 text-start">
      <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-surface-subtle text-ink-secondary">
        <Building2 className="size-4" aria-hidden="true" />
      </span>
      <div className="space-y-1">
        <p className="text-sm font-semibold text-ink">
          No matching registry records found for &ldquo;{query.trim()}&rdquo;{scope}
        </p>
        <p className="text-sm text-ink-secondary">
          No matching registry records found for this query — switch target country or verify employer legal entity name.
        </p>
      </div>
    </div>
  );
}

function VisaMatchesList({ matches }: { matches: VisaMatch[] }): ReactElement {
  return (
    <ul className="space-y-3">
      {matches.map((match) => <VisaMatchRow key={`${match.legalName}-${match.countryCode}`} match={match} />)}
    </ul>
  );
}

function VisaMatchRow({ match }: { match: VisaMatch }): ReactElement {
  const meta = STATUS_META[match.status] ?? {
    label: match.status.replaceAll('_', ' '),
    badgeClass: 'border-border bg-surface-subtle text-ink-secondary',
  };
  const isSanctioned = match.status === 'sanctioned_employer';

  return (
    <li className="rounded-xl border border-border bg-surface p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <p className="font-semibold text-ink">{match.legalName}</p>
          <p className="text-xs text-ink-secondary">
            <bdi dir="ltr" className="tabular-telemetry font-medium text-ink">{match.countryCode}</bdi>
            {' · '}
            <bdi dir="ltr" className="tabular-telemetry">{match.registry}</bdi>
            {' · Synced '}
            <bdi dir="ltr" className="tabular-telemetry">{match.lastSynced.slice(0, 10)}</bdi>
          </p>
        </div>
        <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${meta.badgeClass}`}>
          {isSanctioned ? <ShieldAlert className="size-3.5" aria-hidden="true" /> : <ShieldCheck className="size-3.5" aria-hidden="true" />}
          <span>{meta.label}</span>
        </span>
      </div>
      {isSanctioned ? (
        <p className="mt-3 rounded-lg border border-crimson-border bg-crimson-tint px-3 py-2 text-xs font-medium text-crimson">
          Sanctioned employer warning — verify regulatory standing before submitting personal documents.
        </p>
      ) : null}
    </li>
  );
}
