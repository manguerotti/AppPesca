import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
vi.mock('../../lib/supabase', () => ({ supabase: { storage: { from: () => ({ createSignedUrl: vi.fn() }) }, from: () => ({ select: () => ({ eq: () => Promise.resolve({ data: [] }) }) }) } }));
import { RankingScreen } from './RankingScreen';
import type { RankingEntry } from '../../lib/ranking';

const entries: RankingEntry[] = [
  {
    userId: 'user-1',
    displayName: 'Alberto',
    catchCount: 3,
    totalWeightKg: 2.5,
    biggestWeightKg: 1.2,
    biggestSpecies: 'Lubina',
  },
  {
    userId: 'user-2',
    displayName: 'Bea',
    catchCount: 5,
    totalWeightKg: 2,
    biggestWeightKg: 0.8,
    biggestSpecies: 'Dorada',
  },
];

describe('RankingScreen', () => {
  it('shows tabs, highlights the current user and reorders by biggest catch', () => {
    render(
      <RankingScreen
        entries={entries}
        currentUserId="user-1"
        loading={false}
        error=""
        onRetry={vi.fn()}
      />
    );

    expect(screen.getByRole('heading', { name: /Ranking/ })).toBeInTheDocument();
    expect(screen.getByText('5 capturas')).toBeInTheDocument();
    expect(screen.getByText('Tú')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /Mayor captura/ }));

    const rows = screen.getAllByRole('listitem');
    expect(rows[0]).toHaveTextContent('Alberto');
    expect(rows[0]).toHaveTextContent('Especie: Lubina');
    expect(rows[1]).toHaveTextContent('Bea');
  });

  it('shows loading, empty and error states', () => {
    const onRetry = vi.fn();
    const { rerender } = render(
      <RankingScreen entries={[]} currentUserId="user-1" loading error="" onRetry={onRetry} />
    );
    expect(screen.getByText('Cargando ranking...')).toBeInTheDocument();

    rerender(
      <RankingScreen entries={[]} currentUserId="user-1" loading={false} error="" onRetry={onRetry} />
    );
    expect(screen.getByText(/Todavía no hay capturas/)).toBeInTheDocument();

    rerender(
      <RankingScreen
        entries={[]}
        currentUserId="user-1"
        loading={false}
        error="No se pudo cargar el ranking."
        onRetry={onRetry}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(onRetry).toHaveBeenCalledOnce();
  });
});
