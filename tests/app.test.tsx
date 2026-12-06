import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import React from 'react';
import { App } from '../src/App';

describe('SafeHer Application UI', () => {
  beforeEach(() => {
    localStorage.setItem('safeher_onboarding_seen', 'true');
  });

  it('renders application brand, tagline, and main SOS CTA', async () => {
    render(<App />);

    expect(screen.getAllByText('SafeHer').length).toBeGreaterThan(0);
    expect(screen.getAllByText(/ONE SHAKE AWAY/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/Your Safety\. One Shake Away\./i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /TRIGGER SOS NOW/i })).toBeInTheDocument();

    // Verify Fake Call & Silent Mode quick controls are present
    expect(screen.getByText(/Fake Incoming Call/i)).toBeInTheDocument();
    expect(screen.getByText(/Silent \/ Discreet SOS/i)).toBeInTheDocument();
  });

  it('opens SOS countdown modal when emergency SOS is triggered', async () => {
    render(<App />);

    const triggerButton = screen.getByRole('button', { name: /TRIGGER SOS NOW/i });
    fireEvent.click(triggerButton);

    expect(screen.getByText(/Initiating SOS Alert/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Cancel Alert/i })).toBeInTheDocument();

    const cancelButton = screen.getByRole('button', { name: /Cancel Alert/i });
    fireEvent.click(cancelButton);
    expect(screen.queryByText(/Initiating SOS Alert/i)).not.toBeInTheDocument();
  });

  it('navigates to Guardians page when selected in sidebar', async () => {
    render(<App />);

    const guardiansLinks = screen.getAllByRole('button', { name: /Guardians/i });
    fireEvent.click(guardiansLinks[0]);

    await waitFor(() => {
      expect(screen.getByText('Trusted Emergency Contacts')).toBeInTheDocument();
    });
  });

  it('cycles mobile More button through Safety Timer, Activity Logs, Settings, and Privacy', async () => {
    render(<App />);

    const moreButton = screen.getByRole('button', { name: /More navigation tabs/i });
    fireEvent.click(moreButton);
    await waitFor(() => {
      expect(screen.getByText('Safety Check-In Timer')).toBeInTheDocument();
    });

    fireEvent.click(moreButton);
    await waitFor(() => {
      expect(screen.getByText('Safety Alert Activity')).toBeInTheDocument();
    });

    fireEvent.click(moreButton);
    await waitFor(() => {
      expect(screen.getByText('Application Settings')).toBeInTheDocument();
    });

    fireEvent.click(moreButton);
    await waitFor(() => {
      expect(screen.getByText(/Privacy Policy & Security Architecture/i)).toBeInTheDocument();
    });

    fireEvent.click(moreButton);
    await waitFor(() => {
      expect(screen.getByText(/VGU Report PPT Deck/i)).toBeInTheDocument();
      expect(screen.getByText(/Niraj Kr Sahani/i)).toBeInTheDocument();
    });

    fireEvent.click(moreButton);
    await waitFor(() => {
      expect(screen.getByText(/SafeHer Visual Feature Showcase/i)).toBeInTheDocument();
      expect(screen.getByText(/Apple \/ Samsung \/ Xiaomi Built-in SOS vs SafeHer/i)).toBeInTheDocument();
    });
  });
});
