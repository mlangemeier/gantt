import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PrintActionButton } from './PrintActionButton';

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('PrintActionButton', () => {
  it('updates the print title when the current project title changes', () => {
    const props = {
      tasks: [],
      projects: [],
      safetyMarginEnabled: false,
      weekendEnabled: false,
    };
    const { rerender } = render(<PrintActionButton {...props} defaultTitle="Ancien titre" />);
    rerender(<PrintActionButton {...props} defaultTitle="Titre actuel" />);

    fireEvent.click(screen.getByRole('button', { name: 'Imprimer le Gantt' }));
    expect(screen.getByDisplayValue('Titre actuel')).toBeTruthy();
  });

  it('writes and prints the document in the opened window', async () => {
    vi.useFakeTimers();
    const printDocument = {
      readyState: 'complete',
      write: vi.fn(),
      close: vi.fn(),
    };
    const printWindow = {
      document: printDocument,
      opener: window,
      focus: vi.fn(),
      print: vi.fn(),
    } as unknown as Window;
    vi.spyOn(window, 'open').mockReturnValue(printWindow);

    render(
      <PrintActionButton
        tasks={[]}
        projects={[]}
        safetyMarginEnabled={false}
        weekendEnabled={false}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Imprimer le Gantt' }));
    fireEvent.click(screen.getByRole('button', { name: 'Imprimer' }));

    expect(window.open).toHaveBeenCalledWith('', '_blank', 'width=1200,height=800');
    expect(printWindow.opener).toBeNull();
    expect(printDocument.write).toHaveBeenCalledWith(expect.stringContaining('<!DOCTYPE html>'));

    await act(async () => {
      await vi.advanceTimersByTimeAsync(100);
    });

    expect(printWindow.print).toHaveBeenCalledOnce();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(500);
    });
    vi.useRealTimers();
  });
});
