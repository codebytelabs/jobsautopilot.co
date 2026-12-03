import type { ColumnDef } from '@tanstack/react-table';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useState, type ReactElement } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';
import {
  AiDisclosureTag,
  Badge,
  BdiRun,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CommandPalette,
  CommandPaletteEmpty,
  CommandPaletteGroup,
  CommandPaletteInput,
  CommandPaletteItem,
  CommandPaletteList,
  CommandPaletteShortcut,
  DataTable,
  DensityProvider,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
  GhostRiskMeter,
  GradePill,
  ToastProvider,
  useToast,
  VisaSponsorShield,
} from '../src/index';

interface JobRow {
  company: string;
  role: string;
  score: number;
}

const SAMPLE_ROWS: JobRow[] = [
  { company: 'Stripe', role: 'Senior Platform Engineer', score: 91 },
  { company: 'Adyen', role: 'Staff Infrastructure Engineer', score: 84 },
];

const SAMPLE_COLUMNS: ColumnDef<JobRow, unknown>[] = [
  { accessorKey: 'company', header: 'Company' },
  { accessorKey: 'role', header: 'Role' },
  {
    accessorKey: 'score',
    header: 'Fit Score',
    cell: ({ row }) => <BdiRun>{row.original.score}/100</BdiRun>,
  },
];

function ShowcaseSurface({ dir = 'ltr' }: { dir?: 'ltr' | 'rtl' }): ReactElement {
  return (
    <main dir={dir} lang={dir === 'rtl' ? 'ar' : 'en'}>
      <Card accentEdge="emerald">
        <CardHeader>
          <CardTitle>Stripe · Senior Platform Engineer</CardTitle>
          <CardDescription>
            Verified workspace telemetry <BdiRun>F-042</BdiRun>
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-2">
          <GradePill grade="A" score={91} />
          <VisaSponsorShield status="verified_sponsor" filingCount={42} />
          <GhostRiskMeter level="low" score={8} />
          <AiDisclosureTag factIds={['F-042']} />
          <Badge variant="cobalt">Tier 1 Ready</Badge>
          <Button variant="primary" size="touch">
            Approve &amp; Tailor
          </Button>
          <Button variant="secondary" isLoading>
            Tailoring
          </Button>
        </CardContent>
      </Card>
      <DataTable data={SAMPLE_ROWS} columns={SAMPLE_COLUMNS} caption="Aim queue matches" />
    </main>
  );
}

function ToastHarness({ onUndo }: { onUndo: () => void }): ReactElement {
  const { toast } = useToast();
  return (
    <Button
      onClick={() =>
        toast({
          title: 'Skipped job listing',
          description: 'Moved to Why We Skipped drawer.',
          variant: 'amber',
          action: { label: 'Undo', kbd: 'Z', onClick: onUndo },
        })
      }
    >
      Trigger Skip Toast
    </Button>
  );
}

describe('WCAG 2.2 AA Accessibility (vitest-axe) & Interactive Primitives', () => {
  it('passes axe-core with zero violations in Light, Dark, and RTL modes', async () => {
    document.documentElement.setAttribute('data-theme', 'light');
    const lightRender = render(
      <DensityProvider>
        <ShowcaseSurface dir="ltr" />
      </DensityProvider>,
    );
    expect(await axe(lightRender.container)).toHaveNoViolations();
    lightRender.unmount();

    document.documentElement.setAttribute('data-theme', 'dark');
    const darkRender = render(
      <DensityProvider initialDensity="command">
        <ShowcaseSurface dir="ltr" />
      </DensityProvider>,
    );
    expect(await axe(darkRender.container)).toHaveNoViolations();
    darkRender.unmount();

    document.documentElement.setAttribute('dir', 'rtl');
    document.documentElement.setAttribute('lang', 'ar');
    const rtlRender = render(
      <DensityProvider>
        <ShowcaseSurface dir="rtl" />
      </DensityProvider>,
    );
    expect(await axe(rtlRender.container)).toHaveNoViolations();
  });

  it('renders accessible Dialog and Drawer with Escape close and zero axe violations', async () => {
    const { baseElement } = render(
      <div>
        <Dialog defaultOpen>
          <DialogTrigger asChild>
            <Button>Open Modal</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Confirm Truth Node</DialogTitle>
              <DialogDescription>
                Verify metric <BdiRun>F-042</BdiRun> before export.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="secondary">Cancel</Button>
              </DialogClose>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Drawer>
          <DrawerTrigger asChild>
            <Button variant="secondary">Why Skipped</Button>
          </DrawerTrigger>
          <DrawerContent side="end">
            <DrawerHeader>
              <DrawerTitle>Why We Skipped 12 Jobs</DrawerTitle>
              <DrawerDescription>Filtered by sponsorship and fit threshold.</DrawerDescription>
            </DrawerHeader>
          </DrawerContent>
        </Drawer>
      </div>,
    );

    const dialog = screen.getByRole('dialog', { name: 'Confirm Truth Node' });
    expect(dialog).toBeInTheDocument();
    expect(await axe(baseElement)).toHaveNoViolations();

    fireEvent.keyDown(dialog, { key: 'Escape' });
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: 'Confirm Truth Node' })).not.toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Why Skipped' }));
    const drawer = screen.getByRole('dialog', { name: 'Why We Skipped 12 Jobs' });
    expect(drawer).toBeInTheDocument();
    expect(await axe(baseElement)).toHaveNoViolations();
  });

  it('supports cmdk CommandPalette filtering, selection, and zero axe violations', async () => {
    const onSelectCountry = vi.fn();

    function PaletteHarness(): ReactElement {
      const [open, setOpen] = useState(true);
      return (
        <CommandPalette open={open} onOpenChange={setOpen}>
          <CommandPaletteInput />
          <CommandPaletteList>
            <CommandPaletteEmpty>No commands found.</CommandPaletteEmpty>
            <CommandPaletteGroup heading="Country Packs">
              <CommandPaletteItem
                value="country:SG"
                keywords={['Singapore', 'SG', 'APAC']}
                onSelect={onSelectCountry}
              >
                Switch Country: Singapore (SG APAC)
                <CommandPaletteShortcut>SG</CommandPaletteShortcut>
              </CommandPaletteItem>
              <CommandPaletteItem
                value="country:DE"
                keywords={['Germany', 'DE', 'DACH']}
                onSelect={onSelectCountry}
              >
                Switch Country: Germany (DE DACH)
                <CommandPaletteShortcut>DE</CommandPaletteShortcut>
              </CommandPaletteItem>
            </CommandPaletteGroup>
          </CommandPaletteList>
        </CommandPalette>
      );
    }

    const { baseElement } = render(<PaletteHarness />);
    const input = screen.getByRole('combobox');
    expect(input).toBeInTheDocument();
    expect(await axe(baseElement)).toHaveNoViolations();

    fireEvent.change(input, { target: { value: 'Germany' } });
    fireEvent.click(screen.getByText(/Switch Country: Germany/i));
    expect(onSelectCountry).toHaveBeenCalled();

    fireEvent.keyDown(input, { key: 'Escape' });
    await waitFor(() => {
      expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
    });
  });

  it('sorts DataTable columns with aria-sort and announces Toast status with Undo', async () => {
    const onUndo = vi.fn();
    const { container } = render(
      <ToastProvider>
        <DataTable data={SAMPLE_ROWS} columns={SAMPLE_COLUMNS} caption="Sorted queue" />
        <ToastHarness onUndo={onUndo} />
      </ToastProvider>,
    );

    const sortBtn = screen.getByRole('button', { name: /Fit Score/i });
    const headerCell = sortBtn.closest('th');
    expect(headerCell).toHaveAttribute('aria-sort', 'none');

    fireEvent.click(sortBtn);
    expect(headerCell).toHaveAttribute('aria-sort', 'descending');

    fireEvent.click(sortBtn);
    expect(headerCell).toHaveAttribute('aria-sort', 'ascending');

    fireEvent.click(screen.getByRole('button', { name: 'Trigger Skip Toast' }));
    expect(screen.getByRole('status')).toHaveTextContent('Skipped job listing');
    expect(await axe(container)).toHaveNoViolations();

    fireEvent.click(screen.getByRole('button', { name: /Undo/i }));
    expect(onUndo).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
});
