import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';
import { ConsentModal } from '../../src/components/onboarding/consent-modal';
import { FactVerificationDeck } from '../../src/components/truth-ledger/fact-verification-deck';

const FACT = { id: 'fact-1001', text: 'Led payments at Northwind', excerpt: 'Northwind, 2021–2024' };

describe('onboarding ledger', () => {
  it('blocks continue until age_confirmed_18 and the required grants', () => {
    const onSubmit = vi.fn();
    render(<ConsentModal onSubmit={onSubmit} />);
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    expect(onSubmit).not.toHaveBeenCalled();
    fireEvent.click(screen.getByLabelText('I am 18 or older'));
    fireEvent.click(screen.getByLabelText('Store my CV facts in the ledger'));
    fireEvent.click(screen.getByLabelText('Allow cross-border model processing'));
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    expect(onSubmit).toHaveBeenCalledWith({
      ageConfirmed18: true,
      coreLedger: true,
      crossBorder: true,
    });
  });

  it('confirms a fact from the keyboard and has no axe violations', async () => {
    const onAction = vi.fn();
    const view = render(<FactVerificationDeck facts={[FACT]} onAction={onAction} />);
    fireEvent.keyDown(screen.getByRole('region', { name: 'Fact ledger' }), { key: 'Enter' });
    expect(onAction).toHaveBeenCalledWith('fact-1001', 'confirm');
    expect(await axe(view.container)).toHaveNoViolations();
  });
});
