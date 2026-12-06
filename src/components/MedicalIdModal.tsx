import React, { useState, useEffect } from 'react';
import { HeartPulse, X, PhoneCall, Check } from 'lucide-react';
import { EmergencyContact } from '../types';
import { UserProfile, storageService } from '../services/storage';
import { cloudSyncService } from '../services/cloudSync';
import { emergencyService } from '../services/emergency';
import { Badge } from './Badge';

interface MedicalIdModalProps {
  isOpen: boolean;
  currentUser: UserProfile;
  primaryGuardian?: EmergencyContact;
  onClose: () => void;
  onProfileUpdated: (profile: UserProfile) => void;
}

export const MedicalIdModal: React.FC<MedicalIdModalProps> = ({
  isOpen,
  currentUser,
  primaryGuardian,
  onClose,
  onProfileUpdated,
}) => {
  const [bloodGroup, setBloodGroup] = useState(currentUser.bloodGroup || 'O+');
  const [allergies, setAllergies] = useState(currentUser.allergies || 'None');
  const [medicalNotes, setMedicalNotes] = useState(currentUser.medicalNotes || '');
  const [phone, setPhone] = useState(currentUser.phone || '');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setBloodGroup(currentUser.bloodGroup || 'O+');
    setAllergies(currentUser.allergies || 'None');
    setMedicalNotes(currentUser.medicalNotes || '');
    setPhone(currentUser.phone || '');
    setSaved(false);
  }, [isOpen, currentUser]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const updated: UserProfile = {
      ...currentUser,
      bloodGroup,
      allergies: allergies.trim() || 'None',
      medicalNotes: medicalNotes.trim(),
      phone: phone.trim() || undefined,
    };
    storageService.saveUserProfile(updated);
    void cloudSyncService.upsertProfile(updated);
    onProfileUpdated(updated);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#18181b]/50 backdrop-blur-sm overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Emergency Medical ID Card"
    >
      <div className="w-full max-w-md bg-white border border-[#f3e8e6] rounded-[18px] shadow-2xl p-6 space-y-5 my-auto">
        <div className="flex items-center justify-between">
          <Badge icon={<HeartPulse className="w-3.5 h-3.5" />}>
            EMERGENCY MEDICAL ID
          </Badge>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Medical ID"
            className="p-1.5 rounded-lg text-[#71717a] hover:bg-[#faf8f5]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 rounded-[14px] bg-[#fcedeb]/60 border border-[#f3e8e6] flex items-center justify-between">
          <div>
            <div className="text-base font-bold text-[#18181b]">{currentUser.name}</div>
            <div className="text-xs font-mono text-[#52525b]">
              {phone || 'Phone not set'} • Blood Group:{' '}
              <strong className="text-[#cb4b39]">{bloodGroup}</strong>
            </div>
          </div>
          {primaryGuardian && (
            <a
              href={emergencyService.buildCallUrl(primaryGuardian.phone)}
              className="cream-btn-primary text-xs py-2 px-3"
            >
              <PhoneCall className="w-3.5 h-3.5" />
              <span>Call {primaryGuardian.name}</span>
            </a>
          )}
        </div>

        <form onSubmit={handleSave} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#18181b] mb-1">
                Blood Group
              </label>
              <select
                value={bloodGroup}
                onChange={(e) => setBloodGroup(e.target.value)}
                className="cream-input text-xs font-mono"
              >
                {['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'].map((bg) => (
                  <option key={bg} value={bg}>
                    {bg}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#18181b] mb-1">
                Your Phone
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98..."
                className="cream-input text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#18181b] mb-1">
              Allergies
            </label>
            <input
              type="text"
              value={allergies}
              onChange={(e) => setAllergies(e.target.value)}
              placeholder="e.g. Penicillin, Peanuts, None"
              className="cream-input text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#18181b] mb-1">
              Medical Conditions / Doctor Notes
            </label>
            <textarea
              rows={2}
              value={medicalNotes}
              onChange={(e) => setMedicalNotes(e.target.value)}
              placeholder="Asthma, Diabetes, Medication, or Emergency Hospital preference..."
              className="cream-input text-xs"
            />
          </div>

          <div className="flex items-center justify-between pt-2">
            {saved ? (
              <span className="text-xs font-mono font-bold text-emerald-700 flex items-center gap-1">
                <Check className="w-4 h-4" />
                MEDICAL ID SAVED
              </span>
            ) : (
              <span />
            )}
            <button type="submit" className="cream-btn-primary text-xs py-2 px-5">
              Save Medical ID
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
