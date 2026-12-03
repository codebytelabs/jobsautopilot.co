'use client';

import type { ReactElement } from 'react';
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
};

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
      const res = await fetch('/api/public/tools/visa-search', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ q: query, country: country || undefined }),
      });
      const payload = (await res.json()) as VisaResponse & { error?: { message: string } };
      if (!res.ok) {
        setError(payload.error?.message ?? 'Search failed');
        setResult(null);
      } else setResult(payload);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mt-6 space-y-4">
      <VisaSearchForm query={query} country={country} loading={loading} onQueryChange={setQuery} onCountryChange={setCountry} onSearch={() => void onSearch()} />
      {error ? <p className="text-sm text-crimson">{error}</p> : null}
      {result?.compass_explainer ? <p className="text-sm text-ink-secondary">{result.compass_explainer}</p> : null}
      <VisaMatchesList matches={result?.matches ?? []} />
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
  return (
    <>
      <label className="block text-sm text-ink-secondary">
        Company name
        <input className="mt-1 w-full rounded-md border border-border bg-canvas px-3 py-2 text-ink" value={props.query} onChange={(e) => props.onQueryChange(e.target.value)} autoComplete="organization" />
      </label>
      <label className="block text-sm text-ink-secondary">
        Country code (optional)
        <input className="mt-1 w-full max-w-[8rem] rounded-md border border-border bg-canvas px-3 py-2 text-ink" value={props.country} onChange={(e) => props.onCountryChange(e.target.value)} maxLength={2} />
      </label>
      <button type="button" className="rounded-md bg-cobalt px-4 py-2 text-sm font-medium text-surface disabled:opacity-60" disabled={props.loading || props.query.trim().length < 2} onClick={props.onSearch}>
        {props.loading ? 'Searching…' : 'Search fixture register'}
      </button>
    </>
  );
}

function VisaMatchesList({ matches }: { matches: VisaMatch[] }): ReactElement {
  return (
    <ul className="space-y-3">
      {matches.map((match) => (
        <li key={`${match.legalName}-${match.countryCode}`} className="rounded-md border border-border bg-surface p-4">
          <p className="font-medium text-ink">{match.legalName}</p>
          <p className="text-sm text-ink-secondary">
            {match.countryCode} · {match.registry} · {match.status.replaceAll('_', ' ')}
          </p>
          {match.status === 'sanctioned_employer' ? (
            <p className="mt-2 text-sm font-medium text-crimson">Sanctioned employer warning</p>
          ) : null}
        </li>
      ))}
    </ul>
  );
}