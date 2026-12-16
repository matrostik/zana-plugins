// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Banner } from '../app/Banner.tsx';

afterEach(cleanup);

describe('Banner', () => {
  it('calls onDismiss when the close button is pressed', () => {
    const onDismiss = vi.fn();
    render(<Banner tone="error" onDismiss={onDismiss}>Broken</Banner>);
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss message' }));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('has no close button without onDismiss, so a message that must stay visible cannot be hidden', () => {
    render(<Banner tone="error">Cannot load</Banner>);
    expect(screen.getByText('Cannot load')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Dismiss message' })).toBeNull();
  });
});
