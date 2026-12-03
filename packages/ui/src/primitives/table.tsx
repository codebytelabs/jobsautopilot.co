'use client';

import {
  type ColumnDef,
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  type Header,
  type Row,
  type SortingState,
  useReactTable,
} from '@tanstack/react-table';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import { type ComponentPropsWithRef, type ReactElement, useState } from 'react';
import { cn } from '../utils/cn';

export function Table({
  className,
  ...props
}: ComponentPropsWithRef<'table'>): ReactElement {
  return (
    <div className="w-full overflow-x-auto rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-surface)]">
      <table
        className={cn('w-full border-collapse text-start text-sm text-[var(--ink-primary)]', className)}
        {...props}
      />
    </div>
  );
}

export function TableHeader({
  className,
  ...props
}: ComponentPropsWithRef<'thead'>): ReactElement {
  return (
    <thead
      className={cn('border-b border-[var(--border-default)] bg-[var(--bg-subtle)]', className)}
      {...props}
    />
  );
}

export function TableBody({
  className,
  ...props
}: ComponentPropsWithRef<'tbody'>): ReactElement {
  return (
    <tbody className={cn('divide-y divide-[var(--border-default)]', className)} {...props} />
  );
}

export function TableRow({
  className,
  ...props
}: ComponentPropsWithRef<'tr'>): ReactElement {
  return (
    <tr
      className={cn(
        'min-h-[var(--density-row-h)] transition-colors hover:bg-[var(--bg-subtle)]/60',
        className,
      )}
      {...props}
    />
  );
}

export function TableHead({
  className,
  ...props
}: ComponentPropsWithRef<'th'>): ReactElement {
  return (
    <th
      scope="col"
      className={cn(
        'h-10 ps-3 pe-3 text-start text-xs font-medium text-[var(--ink-secondary)]',
        className,
      )}
      {...props}
    />
  );
}

export function TableCell({
  className,
  ...props
}: ComponentPropsWithRef<'td'>): ReactElement {
  return (
    <td
      className={cn('ps-3 pe-3 py-2.5 text-start align-middle text-[var(--ink-primary)]', className)}
      {...props}
    />
  );
}

export interface DataTableProps<TData> {
  data: TData[];
  columns: ColumnDef<TData, unknown>[];
  caption?: string | undefined;
  emptyMessage?: string | undefined;
  enableSorting?: boolean | undefined;
  onRowClick?: ((row: TData) => void) | undefined;
  className?: string | undefined;
}

function SortIcon({ direction }: { direction: false | 'asc' | 'desc' }): ReactElement {
  if (direction === 'asc') {
    return <ArrowUp className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
  }
  if (direction === 'desc') {
    return <ArrowDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
  }
  return <ArrowUpDown className="h-3.5 w-3.5 shrink-0 text-[var(--ink-tertiary)]" aria-hidden="true" />;
}

function DataTableHeaderCell<TData>({
  header,
  enableSorting,
}: {
  header: Header<TData, unknown>;
  enableSorting: boolean;
}): ReactElement {
  if (header.isPlaceholder) {
    return <TableHead />;
  }
  const canSort = enableSorting && header.column.getCanSort();
  const sorted = header.column.getIsSorted();
  const ariaSort = !canSort
    ? undefined
    : sorted === 'asc'
      ? 'ascending'
      : sorted === 'desc'
        ? 'descending'
        : 'none';
  const content = flexRender(header.column.columnDef.header, header.getContext());

  return (
    <TableHead aria-sort={ariaSort}>
      {canSort ? (
        <button
          type="button"
          onClick={header.column.getToggleSortingHandler()}
          className="inline-flex items-center gap-1.5 rounded-[var(--radius-xs)] text-start font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
        >
          <span>{content}</span>
          <SortIcon direction={sorted} />
        </button>
      ) : (
        content
      )}
    </TableHead>
  );
}

function DataTableBodyRow<TData>({
  row,
  onRowClick,
}: {
  row: Row<TData>;
  onRowClick: ((row: TData) => void) | undefined;
}): ReactElement {
  return (
    <TableRow
      onClick={onRowClick ? () => onRowClick(row.original) : undefined}
      className={onRowClick ? 'cursor-pointer' : undefined}
    >
      {row.getVisibleCells().map((cell) => (
        <TableCell key={cell.id}>
          {flexRender(cell.column.columnDef.cell, cell.getContext())}
        </TableCell>
      ))}
    </TableRow>
  );
}

function DataTableHeadRows<TData>({
  table,
  enableSorting,
}: {
  table: ReturnType<typeof useReactTable<TData>>;
  enableSorting: boolean;
}): ReactElement {
  return (
    <TableHeader>
      {table.getHeaderGroups().map((headerGroup) => (
        <tr key={headerGroup.id}>
          {headerGroup.headers.map((header) => (
            <DataTableHeaderCell
              key={header.id}
              header={header}
              enableSorting={enableSorting}
            />
          ))}
        </tr>
      ))}
    </TableHeader>
  );
}

function DataTableBodyRows<TData>({
  rows,
  colSpan,
  emptyMessage,
  onRowClick,
}: {
  rows: Row<TData>[];
  colSpan: number;
  emptyMessage: string;
  onRowClick: ((row: TData) => void) | undefined;
}): ReactElement {
  return (
    <TableBody>
      {rows.length > 0 ? (
        rows.map((row) => (
          <DataTableBodyRow key={row.id} row={row} onRowClick={onRowClick} />
        ))
      ) : (
        <TableRow>
          <TableCell
            colSpan={colSpan}
            className="py-8 text-center text-sm text-[var(--ink-secondary)]"
          >
            {emptyMessage}
          </TableCell>
        </TableRow>
      )}
    </TableBody>
  );
}

export function DataTable<TData>({
  data,
  columns,
  caption,
  emptyMessage = 'No records match your filters.',
  enableSorting = true,
  onRowClick,
  className,
}: DataTableProps<TData>): ReactElement {
  const [sorting, setSorting] = useState<SortingState>([]);
  const table = useReactTable({
    data,
    columns,
    state: { sorting },
    enableSorting,
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  return (
    <Table className={className}>
      {caption ? <caption className="sr-only">{caption}</caption> : null}
      <DataTableHeadRows table={table} enableSorting={enableSorting} />
      <DataTableBodyRows
        rows={table.getRowModel().rows}
        colSpan={columns.length}
        emptyMessage={emptyMessage}
        onRowClick={onRowClick}
      />
    </Table>
  );
}
