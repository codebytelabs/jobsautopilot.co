import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { PasteUrlModal } from '../../src/components/queue/paste-url-modal';
import { LINKEDIN_REFUSAL_COPY } from '../../src/components/queue/paste-url';

describe('paste url modal', () => {
  it('shows linkedin refusal and does not import', () => {
    const onImport = vi.fn();
    render(<PasteUrlModal open onClose={() => {}} onImport={onImport} />);
    const input = screen.getByLabelText('Job URL');
    fireEvent.change(input, { target: { value: 'https://www.linkedin.com/jobs/view/99' } });
    fireEvent.click(screen.getByRole('button', { name: 'Import' }));
    expect(screen.getByText(LINKEDIN_REFUSAL_COPY)).toBeTruthy();
    expect(onImport).not.toHaveBeenCalled();
  });
});