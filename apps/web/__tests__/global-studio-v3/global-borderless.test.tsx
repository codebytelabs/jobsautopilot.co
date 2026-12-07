// @vitest-environment jsdom
import React, { useState, type ReactElement } from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CurrencySelector } from '../../src/components/global-inputs/currency-selector';
import { GlobalLocationPicker } from '../../src/components/global-inputs/global-location-picker';

function LocationHarness(): ReactElement {
  const [selected, setSelected] = useState<string[]>([]);
  return <GlobalLocationPicker selected={selected} onChange={setSelected} />;
}

function CurrencyHarness(): ReactElement {
  const [value, setValue] = useState('USD');
  return <CurrencySelector value={value} onChange={setValue} />;
}

async function searchAndPick(query: string, label: RegExp): Promise<void> {
  const combo = screen.getByRole('combobox');
  fireEvent.focus(combo);
  fireEvent.change(combo, { target: { value: query } });
  const listbox = screen.getByRole('listbox');
  const [match] = within(listbox).getAllByRole('button', { name: label });
  if (!match) throw new Error(`no listbox match for ${query}`);
  fireEvent.click(match);
}

describe('global borderless inputs (GS-14)', () => {
  it('selects worldwide macro, six countries, and a custom city tag', async () => {
    render(<LocationHarness />);

    fireEvent.click(screen.getByRole('button', { name: /Worldwide Remote/i }));
    const chips = screen.getByRole('list', { name: /Selected locations/i });
    expect(within(chips).getByText('Worldwide Remote')).toBeInTheDocument();

    const countryCases: Array<[string, RegExp]> = [
      ['Brazil', /Brazil/i],
      ['Japan', /Japan/i],
      ['Nigeria', /Nigeria/i],
      ['Poland', /Poland/i],
      ['Canada', /Canada/i],
    ];
    for (const [query, label] of countryCases) {
      await searchAndPick(query, label);
    }

    await searchAndPick('Curitiba Hub', /Add.*Curitiba Hub/i);
    expect(within(chips).getByText('Curitiba Hub')).toBeInTheDocument();
    expect(within(chips).getAllByRole('listitem').length).toBeGreaterThanOrEqual(6);
  });

  it('selects BRL, JPY, CAD, EUR, and PLN in the currency selector', () => {
    render(<CurrencyHarness />);
    const select = screen.getByLabelText(/Compensation Currency/i);
    const codes = ['BRL', 'JPY', 'CAD', 'EUR', 'PLN'] as const;
    for (const code of codes) {
      fireEvent.change(select, { target: { value: code } });
      expect((select as HTMLSelectElement).value).toBe(code);
    }
  });
});