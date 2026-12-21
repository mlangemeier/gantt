import { fireEvent, render, renderHook, screen } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { useSavedResources } from './useSavedResources';

function ResourceEditor({ onClose }: { onClose: () => void }) {
  const { savedResources, addResource } = useSavedResources();

  return (
    <div>
      {savedResources.map(resource => (
        <span key={resource}>{resource}</span>
      ))}
      <button
        onClick={() => {
          addResource('Sophie');
          onClose();
        }}
      >
        Save and close
      </button>
    </div>
  );
}

function EditorHarness() {
  const [isOpen, setIsOpen] = useState(true);

  return isOpen ? (
    <ResourceEditor onClose={() => setIsOpen(false)} />
  ) : (
    <button onClick={() => setIsOpen(true)}>Open another task</button>
  );
}

describe('useSavedResources', () => {
  it('loads names already assigned to project layers', () => {
    localStorage.setItem(
      'gantt-tasks',
      JSON.stringify([
        {
          layers: [{ resources: ['CHARBEL', 'YOAN'] }, { resources: ['charbel', ''] }],
        },
      ])
    );

    const { result } = renderHook(() => useSavedResources());

    expect(result.current.savedResources).toEqual(['CHARBEL', 'YOAN']);
  });

  it('keeps a resource available after its editor closes', () => {
    render(<EditorHarness />);

    fireEvent.click(screen.getByRole('button', { name: 'Save and close' }));

    expect(localStorage.getItem('gantt-saved-resources')).toBe(JSON.stringify(['Sophie']));

    fireEvent.click(screen.getByRole('button', { name: 'Open another task' }));

    expect(screen.getByText('Sophie')).toBeTruthy();
  });
});
