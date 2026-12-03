import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AimQueue } from '../../src/components/queue/aim-queue';

const JOB = {
  id: 'job-sg-1',
  title: 'Staff backend engineer',
  company: 'Northwind',
  grade: 'B' as const,
  score: 84,
  lever: 'Confirm PostgreSQL in your Truth Ledger to raise this role',
};

describe('aim queue', () => {
  it('approves the selected role from the keyboard', () => {
    const onCommand = vi.fn();
    render(<AimQueue jobs={[JOB]} shortcutsEnabled onCommand={onCommand} />);
    fireEvent.keyDown(screen.getByRole('region', { name: 'Aim queue' }), { key: 'a' });
    expect(onCommand).toHaveBeenCalledWith('job-sg-1', 'approve');
    expect(screen.getByText('Northwind')).toBeTruthy();
  });

  it('ignores shortcuts when they are disabled', () => {
    const onCommand = vi.fn();
    render(<AimQueue jobs={[JOB]} shortcutsEnabled={false} onCommand={onCommand} />);
    fireEvent.keyDown(screen.getByRole('region', { name: 'Aim queue' }), { key: 'a' });
    expect(onCommand).not.toHaveBeenCalled();
  });

  it('ignores shortcuts while typing in an input', () => {
    const onCommand = vi.fn();
    render(
      <>
        <input aria-label="Filter" />
        <AimQueue jobs={[JOB]} shortcutsEnabled onCommand={onCommand} />
      </>,
    );
    fireEvent.keyDown(screen.getByLabelText('Filter'), { key: 'a' });
    expect(onCommand).not.toHaveBeenCalled();
  });

  it('moves selection with J and K', () => {
    const jobs = [
      JOB,
      { ...JOB, id: 'job-sg-2', title: 'Platform engineer', company: 'Contoso', grade: 'A' as const },
    ];
    render(<AimQueue jobs={jobs} shortcutsEnabled onCommand={() => {}} />);
    const region = screen.getByRole('region', { name: 'Aim queue' });
    expect(screen.getByText('Northwind')).toBeTruthy();
    fireEvent.keyDown(region, { key: 'j' });
    expect(screen.getByText('Contoso')).toBeTruthy();
    fireEvent.keyDown(region, { key: 'k' });
    expect(screen.getByText('Northwind')).toBeTruthy();
  });
});
