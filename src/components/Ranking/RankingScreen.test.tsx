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

    expect(screen.getByTestId('podium-first')).toHaveTextContent('Alberto');
    expect(screen.getByTestId('podium-first')).toHaveTextContent('Especie: Lubina');
    expect(screen.getByTestId('podium-second')).toHaveTextContent('Bea');
  });

  it('shows the top three as a podium and remaining users from fourth place', () => {
    render(
      <RankingScreen
        entries={[
          { userId: 'u1', displayName: 'Uno', catchCount: 3, totalWeightKg: 3, biggestWeightKg: 1.2, biggestSpecies: 'Lubina' },
          { userId: 'u2', displayName: 'Dos', catchCount: 5, totalWeightKg: 4, biggestWeightKg: 1.5, biggestSpecies: 'Dorada' },
          { userId: 'u3', displayName: 'Tres', catchCount: 4, totalWeightKg: 3.5, biggestWeightKg: 1.4, biggestSpecies: 'Sargo' },
          { userId: 'u4', displayName: 'Cuatro', catchCount: 2, totalWeightKg: 2, biggestWeightKg: 1, biggestSpecies: 'Pargo' },
        ]}
        currentUserId="u4"
        loading={false}
        error=""
        onRetry={vi.fn()}
      />
    );

    expect(screen.getByTestId('podium')).toBeInTheDocument();
    expect(screen.getByTestId('podium-first')).toHaveTextContent('Dos');
    expect(screen.getByTestId('podium-second')).toHaveTextContent('Tres');
    expect(screen.getByTestId('podium-third')).toHaveTextContent('Uno');

    const remaining = screen.getByTestId('ranking-remaining');
    expect(remaining).toHaveTextContent('4.');
    expect(remaining).toHaveTextContent('Cuatro');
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
