import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import React from 'react';
import { App } from '../src/App';

describe('SafeHer Application UI', () => {
  it('renders application brand, tagline, and main SOS CTA', () => {
    render(<App />);
    
    // Check Brand and Tagline
    expect(screen.getAllByText('SafeHer').length).toBeGreaterThan(0);
    expect(screen.getAllByText(/ONE SHAKE AWAY/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/Your Safety\. One Shake Away\./i)).toBeInTheDocument();

    // Check prominent SOS CTA button in dashboard
    expect(screen.getByRole('button', { name: /TRIGGER SOS NOW/i })).toBeInTheDocument();
  });

  it('opens SOS countdown modal when emergency SOS is triggered', () => {
    render(<App />);

    const triggerButton = screen.getByRole('button', { name: /TRIGGER SOS NOW/i });
    fireEvent.click(triggerButton);

    // Modal countdown should now be visible
    expect(screen.getByText(/Initiating SOS Alert/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Cancel Alert/i })).toBeInTheDocument();

    // Cancel alert closes modal
    const cancelButton = screen.getByRole('button', { name: /Cancel Alert/i });
    fireEvent.click(cancelButton);
    expect(screen.queryByText(/Initiating SOS Alert/i)).not.toBeInTheDocument();
  });

  it('navigates to Guardians page when selected in sidebar', () => {
    render(<App />);

    const guardiansLinks = screen.getAllByRole('button', { name: /Guardians/i });
    fireEvent.click(guardiansLinks[0]);

    expect(screen.getByText('Trusted Emergency Contacts')).toBeInTheDocument();
  });
});
