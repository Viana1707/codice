import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { BUILT_IN_BOOKS } from './books';

describe('Códice App flow', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.scrollTo = vi.fn();
  });

  it('renders bookshelf, opens roadmap, navigates reader with checkpoint and opens practice', () => {
    render(<App />);

    expect(screen.getByText('Sua estante de estudo profundo')).toBeInTheDocument();
    expect(screen.getByText('Como Aprender Lendo: O Manual Científico')).toBeInTheDocument();

    const openButtons = screen.getAllByRole('button', { name: /Abrir livro/i });
    fireEvent.click(openButtons[0]);

    expect(screen.getByText('Roadmap do Livro')).toBeInTheDocument();
    const readButtons = screen.getAllByRole('button', { name: /Ler capítulo/i });
    fireEvent.click(readButtons[0]);

    expect(screen.getByText('Checkpoint de Compreensão')).toBeInTheDocument();
    const practiceNavBtn = screen.getByRole('button', { name: /Ir para Caderno de Prática/i });
    expect(practiceNavBtn).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: /Revelar resposta e validar página/i }));
    expect(practiceNavBtn).toBeEnabled();

    fireEvent.click(practiceNavBtn);
    expect(screen.getByText(/1\. Recordação Ativa/i)).toBeInTheDocument();
  });

  it('keeps the reader attempt visible after validating the checkpoint, and locks quiz answers', () => {
    render(<App />);
    fireEvent.click(screen.getAllByRole('button', { name: /Abrir livro/i })[0]);
    fireEvent.click(screen.getAllByRole('button', { name: /Ler capítulo/i })[0]);

    fireEvent.change(screen.getByPlaceholderText(/Tente resumir sua resposta/i), {
      target: { value: 'minha tentativa de resposta' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Revelar resposta e validar página/i }));
    expect(screen.getByText('minha tentativa de resposta')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Ir para Caderno de Prática/i }));

    const question = BUILT_IN_BOOKS[0].chapters[0].practice.interleavedQuiz[0];
    const wrongIdx = question.correctIndex === 0 ? 1 : 0;
    fireEvent.click(screen.getByRole('button', { name: question.options[wrongIdx] }));

    const correctBtn = screen.getByRole('button', { name: question.options[question.correctIndex] });
    expect(correctBtn).toBeDisabled();
    fireEvent.click(correctBtn);
    expect(screen.getByRole('button', { name: question.options[wrongIdx] })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
  });

  it('opens PDF export view with roadmap, chapters and answer key appendix', () => {
    render(<App />);

    const pdfButtons = screen.getAllByRole('button', { name: /^PDF$/i });
    fireEvent.click(pdfButtons[0]);

    expect(screen.getByText('Roadmap de Aprendizado')).toBeInTheDocument();
    expect(screen.getByText('Apêndice — Gabarito Comentado')).toBeInTheDocument();
  });
});
