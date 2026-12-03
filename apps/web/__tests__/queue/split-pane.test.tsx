import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SplitPaneShell } from '../../src/components/queue/split-pane-shell';

const MAIN = [
  {
    id: 'job-1',
    title: 'Staff backend engineer',
    company: 'Northwind',
    grade: 'B' as const,
    score: 84,
    lever: 'Confirm PostgreSQL',
  },
  {
    id: 'job-2',
    title: 'Platform engineer',
    company: 'Contoso',
    grade: 'A' as const,
    score: 91,
    lever: 'Verify Kubernetes',
  },
] as const;

const SKIPPED = [
  {
    id: 'job-skip',
    title: 'Filtered role',
    company: 'Fabrikam',
    grade: 'D' as const,
    score: 52,
    lever: 'Low comp',
    skipReason: 'Hard filter: comp below floor.',
  },
] as const;

describe('split pane queue', () => {
  it('moves selection with J and K', () => {
    render(<SplitPaneShell initialMain={MAIN} initialSkipped={SKIPPED} />);
    const region = screen.getByRole('region', { name: 'Aim queue' });
    fireEvent.keyDown(region, { key: 'j' });
    expect(screen.getByRole('button', { name: /Platform engineer/i })).toHaveAttribute(
      'aria-current',
      'true',
    );
    fireEvent.keyDown(region, { key: 'k' });
    expect(screen.getByRole('button', { name: /Staff backend engineer/i })).toHaveAttribute(
      'aria-current',
      'true',
    );
  });

  it('fires approve on A and opens skipped drawer on W', () => {
    const onAction = vi.fn();
    render(
      <SplitPaneShell initialMain={MAIN} initialSkipped={SKIPPED} onQueueAction={onAction} />,
    );
    const region = screen.getByRole('region', { name: 'Aim queue' });
    fireEvent.keyDown(region, { key: 'a' });
    expect(onAction).toHaveBeenCalledWith('job-1', 'approve');
    fireEvent.keyDown(region, { key: 'w' });
    expect(screen.getByRole('complementary', { name: 'Why we skipped these roles' })).toBeTruthy();
  });

  it('ignores shortcuts when disableShortcuts is true', () => {
    const onAction = vi.fn();
    render(
      <SplitPaneShell
        initialMain={MAIN}
        initialSkipped={SKIPPED}
        disableShortcuts
        onQueueAction={onAction}
      />,
    );
    fireEvent.keyDown(screen.getByRole('region', { name: 'Aim queue' }), { key: 'a' });
    expect(onAction).not.toHaveBeenCalled();
  });

  it('ignores shortcuts while focus is in an input', () => {
    const onAction = vi.fn();
    render(<SplitPaneShell initialMain={MAIN} initialSkipped={SKIPPED} onQueueAction={onAction} />);
    fireEvent.click(screen.getByRole('button', { name: 'Paste URL' }));
    fireEvent.keyDown(screen.getByLabelText('Job URL'), { key: 'a' });
    expect(onAction).not.toHaveBeenCalled();
  });

  it('rescues a skipped job back to the main list', () => {
    render(<SplitPaneShell initialMain={MAIN} initialSkipped={SKIPPED} />);
    fireEvent.keyDown(screen.getByRole('region', { name: 'Aim queue' }), { key: 'w' });
    fireEvent.click(screen.getByRole('button', { name: 'Rescue to queue' }));
    expect(screen.getByRole('button', { name: /Filtered role/i })).toBeTruthy();
    expect(screen.queryByText('Hard filter: comp below floor.')).toBeNull();
  });
});