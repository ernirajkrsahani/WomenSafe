import { describe, it, expect, beforeEach } from 'vitest';
import { storageService } from '../src/services/storage';

describe('SafeHer Local Storage Service', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('initializes with default emergency contacts', () => {
    const contacts = storageService.getContacts();
    expect(contacts.length).toBeGreaterThan(0);
    expect(contacts[0].isPrimary).toBe(true);
  });

  it('can add a new emergency contact', () => {
    const newContact = storageService.addContact({
      name: 'Dr. Jane Watson',
      phone: '+1 555-999-1111',
      relationship: 'Doctor',
      isPrimary: false,
      notifyOnSos: true,
    });

    const contacts = storageService.getContacts();
    const found = contacts.find((c) => c.id === newContact.id);
    expect(found).toBeDefined();
    expect(found?.name).toBe('Dr. Jane Watson');
  });

  it('updates contact information and sets single primary', () => {
    const contacts = storageService.getContacts();
    const secondContact = contacts[1];
    
    storageService.updateContact({
      ...secondContact,
      isPrimary: true,
    });

    const updated = storageService.getContacts();
    expect(updated.find((c) => c.id === secondContact.id)?.isPrimary).toBe(true);
    expect(updated.find((c) => c.id === contacts[0].id)?.isPrimary).toBe(false);
  });

  it('exports and imports backup JSON correctly', () => {
    const backupJson = storageService.exportBackup();
    expect(backupJson).toContain('contacts');
    expect(backupJson).toContain('preferences');

    localStorage.clear();
    const success = storageService.importBackup(backupJson);
    expect(success).toBe(true);

    const restored = storageService.getContacts();
    expect(restored.length).toBeGreaterThan(0);
  });
});
