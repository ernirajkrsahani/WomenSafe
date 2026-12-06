import React, { useState } from 'react';
import { 
  Users, 
  UserPlus, 
  Phone, 
  Trash2, 
  Edit2, 
  Star, 
  Download, 
  Upload, 
  Check, 
  X,
  PhoneCall,
  Bell,
  BellOff
} from 'lucide-react';
import { EmergencyContact, GuardianResponsibility } from '../types';
import { Badge } from '../components/Badge';
import { storageService } from '../services/storage';
import { emergencyService } from '../services/emergency';
import { DUTY_LABELS, guardianCoordinationService } from '../services/guardianCoordination';
import { AppLanguage, getTranslator } from '../i18n/translations';

interface EmergencyContactsProps {
  contacts: EmergencyContact[];
  language?: AppLanguage;
  onRefreshContacts: () => void;
}

const RELATIONSHIPS = ['Mother', 'Father', 'Sister', 'Brother', 'Partner', 'Friend', 'Guardian', 'Doctor', 'Official Helpline', 'Other'];

export const EmergencyContacts: React.FC<EmergencyContactsProps> = ({
  contacts,
  language = 'en',
  onRefreshContacts,
}) => {
  const t = getTranslator(language);
  const [isAdding, setIsAdding] = useState<boolean>(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Form State
  const [name, setName] = useState<string>('');
  const [phone, setPhone] = useState<string>('');
  const [relationship, setRelationship] = useState<string>('Guardian');
  const [isPrimary, setIsPrimary] = useState<boolean>(false);
  const [notifyOnSos, setNotifyOnSos] = useState<boolean>(true);
  const [defaultDuty, setDefaultDuty] = useState<GuardianResponsibility>('call_user');
  const [formError, setFormError] = useState<string | null>(null);

  // Reset form
  const resetForm = () => {
    setName('');
    setPhone('');
    setRelationship('Guardian');
    setIsPrimary(false);
    setNotifyOnSos(true);
    setDefaultDuty('call_user');
    setFormError(null);
    setIsAdding(false);
    setEditingId(null);
  };

  const handleStartEdit = (contact: EmergencyContact) => {
    setEditingId(contact.id);
    setName(contact.name);
    setPhone(contact.phone);
    setRelationship(contact.relationship);
    setIsPrimary(contact.isPrimary);
    setNotifyOnSos(contact.notifyOnSos);
    setDefaultDuty(contact.defaultDuty || 'call_user');
    setIsAdding(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setFormError('Please enter a contact name.');
      return;
    }
    const cleanPhone = phone.trim();
    if (!cleanPhone || cleanPhone.length < 3) {
      setFormError('Please enter a valid phone number or emergency dial code.');
      return;
    }

    if (editingId) {
      storageService.updateContact({
        id: editingId,
        name: name.trim(),
        phone: cleanPhone,
        relationship,
        isPrimary,
        notifyOnSos,
        defaultDuty,
        createdAt: new Date().toISOString(),
      });
    } else {
      storageService.addContact({
        name: name.trim(),
        phone: cleanPhone,
        relationship,
        isPrimary: isPrimary || contacts.length === 0,
        notifyOnSos,
        defaultDuty,
      });
    }

    resetForm();
    onRefreshContacts();
  };

  const handleDelete = (id: string, name: string) => {
    if (window.confirm(`Are you sure you want to remove "${name}" from your emergency guardians?`)) {
      storageService.deleteContact(id);
      onRefreshContacts();
    }
  };

  const handleToggleNotify = (contact: EmergencyContact) => {
    storageService.updateContact({
      ...contact,
      notifyOnSos: !contact.notifyOnSos,
    });
    onRefreshContacts();
  };

  const handleSetPrimary = (contact: EmergencyContact) => {
    storageService.updateContact({
      ...contact,
      isPrimary: true,
      notifyOnSos: true, // Primary guardian must always be notified
    });
    onRefreshContacts();
  };

  const handleExportBackup = () => {
    const backupJson = storageService.exportBackup();
    const blob = new Blob([backupJson], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `safeher-guardians-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      const success = storageService.importBackup(content);
      if (success) {
        onRefreshContacts();
        alert('Guardians backup imported successfully!');
      } else {
        alert('Failed to parse backup JSON. Please check file format.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge icon={<Users className="w-3.5 h-3.5" />}>
              GUARDIAN DIRECTORY
            </Badge>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#18181b]">
            {t.pages.contactsTitle}
          </h1>
          <p className="text-sm text-[#71717a] mt-0.5">
            {t.pages.contactsSubtitle}
          </p>
        </div>

        {/* Actions: Add button & Export */}
        <div className="flex items-center gap-2 flex-wrap">
          <label className="cream-btn-secondary text-xs cursor-pointer py-2.5">
            <Upload className="w-3.5 h-3.5" />
            <span>Import</span>
            <input
              type="file"
              accept=".json"
              onChange={handleImportBackup}
              className="hidden"
            />
          </label>

          <button
            onClick={handleExportBackup}
            className="cream-btn-secondary text-xs py-2.5"
            title="Download JSON Backup"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Backup</span>
          </button>

          {!isAdding && (
            <button
              onClick={() => {
                resetForm();
                setIsAdding(true);
              }}
              className="cream-btn-primary text-xs py-2.5 px-4"
            >
              <UserPlus className="w-4 h-4" />
              <span>Add Guardian</span>
            </button>
          )}
        </div>
      </div>

      {/* Add / Edit Form Modal/Card */}
      {isAdding && (
        <div className="cream-card p-6 border-2 border-[#cb4b39]/20 bg-[#ffffff]">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-[#18181b]">
              {editingId ? 'Edit Emergency Contact' : 'Register New Emergency Guardian'}
            </h2>
            <button
              onClick={resetForm}
              className="p-1.5 rounded-lg text-[#71717a] hover:bg-[#faf8f5]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {formError && (
            <div className="mb-4 p-3 bg-[#fcedeb] border border-[#f3e8e6] text-[#cb4b39] text-xs font-medium rounded-[10px]">
              {formError}
            </div>
          )}

          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#18181b] mb-1">
                  Guardian Full Name *
                </label>
                <input
                  type="text"
                  placeholder="e.g. Elena Smith"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="cream-input"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#18181b] mb-1">
                  Phone Number or Hotline *
                </label>
                <input
                  type="tel"
                  placeholder="e.g. +1 555-014-9982 or 112"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="cream-input"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#18181b] mb-1">
                  Relationship
                </label>
                <select
                  value={relationship}
                  onChange={(e) => setRelationship(e.target.value)}
                  className="cream-input bg-white cursor-pointer"
                >
                  {RELATIONSHIPS.map((rel) => (
                    <option key={rel} value={rel}>
                      {rel}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col justify-end gap-2 pt-2">
                <label className="flex items-center gap-2 cursor-pointer select-none text-xs font-medium text-[#18181b]">
                  <input
                    type="checkbox"
                    checked={isPrimary}
                    onChange={(e) => setIsPrimary(e.target.checked)}
                    className="rounded accent-[#cb4b39] w-4 h-4"
                  />
                  <span>Mark as Primary Guardian (First to be called)</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer select-none text-xs font-medium text-[#18181b]">
                  <input
                    type="checkbox"
                    checked={notifyOnSos}
                    onChange={(e) => setNotifyOnSos(e.target.checked)}
                    className="rounded accent-[#cb4b39] w-4 h-4"
                  />
                  <span>Include in Automatic SOS Alert Broadcast</span>
                </label>

                <div>
                  <label className="text-[11px] font-semibold text-[#18181b] block mb-1">
                    Designated Emergency Duty
                  </label>
                  <select
                    aria-label="Designated Emergency Duty"
                    value={defaultDuty}
                    onChange={(e) => setDefaultDuty(e.target.value as GuardianResponsibility)}
                    className="cream-input bg-white cursor-pointer text-xs py-1.5"
                  >
                    {Object.entries(DUTY_LABELS).map(([key, label]) => (
                      <option key={key} value={key}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-[#f3e8e6]">
              <button
                type="button"
                onClick={resetForm}
                className="cream-btn-secondary text-xs py-2 px-4"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="cream-btn-primary text-xs py-2 px-5"
              >
                <Check className="w-4 h-4" />
                <span>{editingId ? 'Update Guardian' : 'Save Guardian'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Contacts List Grid */}
      {contacts.length === 0 ? (
        <div className="cream-card p-12 text-center">
          <div className="w-16 h-16 rounded-full bg-[#fcedeb] text-[#cb4b39] flex items-center justify-center mx-auto mb-3">
            <Users className="w-8 h-8" />
          </div>
          <h2 className="text-lg font-bold text-[#18181b]">No Emergency Contacts Configured</h2>
          <p className="text-xs text-[#71717a] max-w-sm mx-auto mt-1 mb-5">
            Add at least one trusted friend, family member, or local authority to receive instant SOS alerts.
          </p>
          <button
            onClick={() => setIsAdding(true)}
            className="cream-btn-primary text-xs py-2.5 px-5"
          >
            <UserPlus className="w-4 h-4" />
            <span>Add Your First Guardian</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {contacts.map((contact, index) => (
            <div
              key={contact.id}
              className={`cream-card p-5 relative flex flex-col justify-between ${
                contact.isPrimary ? 'border-[#cb4b39]/40 bg-[#ffffff]' : ''
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="flex items-center gap-3">
                    <div className="cream-icon-container">
                      <Phone className="w-5 h-5 text-[#cb4b39]" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h2 className="font-bold text-base text-[#18181b]">{contact.name}</h2>
                        {contact.isPrimary && (
                          <Badge variant="terracotta">PRIMARY</Badge>
                        )}
                        {contact.notifyOnSos && (
                          <Badge variant="neutral">
                            TIER {guardianCoordinationService.getContactTier(contact, index)}
                          </Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-2 flex-wrap mt-0.5">
                        <span className="text-xs text-[#71717a] font-medium">
                          {contact.relationship}
                        </span>
                        {contact.defaultDuty && contact.notifyOnSos && (
                          <span className="text-[10px] font-mono text-[#cb4b39] bg-[#fcedeb] px-2 py-0.5 rounded">
                            {DUTY_LABELS[contact.defaultDuty]}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleStartEdit(contact)}
                      className="p-1.5 rounded-lg text-[#71717a] hover:bg-[#faf8f5] hover:text-[#18181b]"
                      title="Edit Guardian"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(contact.id, contact.name)}
                      className="p-1.5 rounded-lg text-[#71717a] hover:bg-[#fcedeb] hover:text-[#cb4b39]"
                      title="Remove Guardian"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Phone & Status Metadata */}
                <div className="p-3 bg-[#faf8f5] rounded-[12px] border border-[#f3e8e6] mb-4 space-y-1">
                  <div className="text-xs font-mono font-semibold text-[#18181b] flex items-center justify-between">
                    <span>{contact.phone}</span>
                    <a
                      href={emergencyService.buildCallUrl(contact.phone)}
                      className="text-[#cb4b39] hover:underline flex items-center gap-1 text-[11px]"
                    >
                      <PhoneCall className="w-3 h-3" />
                      <span>Call Direct</span>
                    </a>
                  </div>
                  <div className="text-[11px] font-mono text-[#71717a]">
                    SOS Alert Status: {contact.notifyOnSos ? 'Will Receive SOS' : 'Muted on SOS'}
                  </div>
                </div>
              </div>

              {/* Card Footer Controls */}
              <div className="flex items-center justify-between pt-3 border-t border-[#f3e8e6] text-xs">
                <button
                  onClick={() => handleToggleNotify(contact)}
                  className={`flex items-center gap-1.5 font-medium ${
                    contact.notifyOnSos ? 'text-[#cb4b39]' : 'text-[#71717a]'
                  }`}
                >
                  {contact.notifyOnSos ? (
                    <>
                      <Bell className="w-3.5 h-3.5" />
                      <span>Alerts Active</span>
                    </>
                  ) : (
                    <>
                      <BellOff className="w-3.5 h-3.5" />
                      <span>Alerts Paused</span>
                    </>
                  )}
                </button>

                {!contact.isPrimary && (
                  <button
                    onClick={() => handleSetPrimary(contact)}
                    className="flex items-center gap-1 text-[#71717a] hover:text-[#18181b] font-medium"
                  >
                    <Star className="w-3.5 h-3.5" />
                    <span>Make Primary</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
