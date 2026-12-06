import React, { useState } from 'react';
import { 
  History, 
  Trash2, 
  MapPin, 
  Users, 
  ExternalLink, 
  ShieldAlert, 
  Download,
  Filter,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { AlertRecord } from '../types';
import { Badge } from '../components/Badge';
import { IncidentTimeline } from '../components/IncidentTimeline';
import { storageService } from '../services/storage';
import { AppLanguage, getTranslator } from '../i18n/translations';

interface AlertHistoryProps {
  alerts: AlertRecord[];
  language?: AppLanguage;
  onRefreshAlerts: () => void;
}

export const AlertHistory: React.FC<AlertHistoryProps> = ({
  alerts,
  language = 'en',
  onRefreshAlerts,
}) => {
  const t = getTranslator(language);
  const [filterType, setFilterType] = useState<string>('all');
  const [expandedTimelineId, setExpandedTimelineId] = useState<string | null>(null);

  const filteredAlerts = alerts.filter((alert) => {
    if (filterType === 'all') return true;
    if (filterType === 'test') return alert.isTest;
    if (filterType === 'real') return !alert.isTest;
    if (filterType === 'resolved') return alert.resolutionStatus === 'resolved';
    return alert.type === filterType;
  });

  const handleClearHistory = () => {
    if (window.confirm('Are you sure you want to permanently clear all emergency incident logs from this device?')) {
      storageService.clearAlerts();
      onRefreshAlerts();
    }
  };

  const handleExportHistory = () => {
    const json = JSON.stringify(alerts, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `safeher-incident-logs-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-16">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge icon={<History className="w-3.5 h-3.5" />}>
              VERIFIED AUDIT LOG
            </Badge>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#18181b]">
            {t.pages.historyTitle}
          </h1>
          <p className="text-sm text-[#71717a] mt-0.5">
            {t.pages.historySubtitle}
          </p>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={handleExportHistory}
            disabled={alerts.length === 0}
            className="cream-btn-secondary text-xs py-2 px-3"
            title="Export JSON"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export</span>
          </button>

          <button
            onClick={handleClearHistory}
            disabled={alerts.length === 0}
            className="cream-btn-secondary text-xs py-2 px-3 hover:text-[#cb4b39] hover:border-[#cb4b39]"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear History</span>
          </button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="cream-card p-3 flex items-center justify-between overflow-x-auto gap-2">
        <div className="flex items-center gap-2">
          <Filter className="w-3.5 h-3.5 text-[#71717a] ml-2" />
          <span className="text-xs font-mono text-[#71717a] mr-2">FILTER:</span>
          {[
            { id: 'all', label: 'All Incidents' },
            { id: 'real', label: 'Emergency Only' },
            { id: 'resolved', label: 'Resolved' },
            { id: 'test', label: 'Test Mode' },
            { id: 'shake_detected', label: 'Shake Triggers' },
            { id: 'manual_sos', label: 'Manual SOS' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilterType(tab.id)}
              className={`text-xs px-3 py-1.5 rounded-full font-medium transition-all ${
                filterType === tab.id
                  ? 'bg-[#0f172a] text-white font-semibold'
                  : 'text-[#71717a] hover:bg-[#faf8f5] hover:text-[#18181b]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <span className="text-xs font-mono text-[#71717a] mr-2 hidden sm:block">
          {filteredAlerts.length} Recorded
        </span>
      </div>

      {/* Alerts Timeline */}
      {filteredAlerts.length === 0 ? (
        <div className="cream-card p-12 text-center">
          <div className="w-14 h-14 rounded-full bg-[#fcedeb] text-[#cb4b39] flex items-center justify-center mx-auto mb-3">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <h2 className="text-base font-bold text-[#18181b]">No Alert Records Found</h2>
          <p className="text-xs text-[#71717a] mt-1">
            Emergency dispatches and test triggers will be chronologically documented here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredAlerts.map((alert) => (
            <div key={alert.id} className="cream-card p-5 relative">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
                <div className="flex items-center gap-2.5">
                  <div className="cream-icon-container">
                    <ShieldAlert className="w-4 h-4 text-[#cb4b39]" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-sm text-[#18181b]">
                        {alert.type.replace('_', ' ').toUpperCase()}
                      </h3>
                      {alert.isTest && (
                        <span className="text-[10px] font-mono font-bold bg-[#faf8f5] text-[#71717a] px-2 py-0.5 rounded border border-[#e4e4e7]">
                          SAFE TEST RUN
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] font-mono text-[#71717a]">
                      {new Date(alert.timestamp).toLocaleString()}
                    </span>
                  </div>
                </div>

                <Badge variant={alert.status === 'sms_opened' || alert.status === 'shared' ? 'terracotta' : 'neutral'}>
                  {alert.status.replace('_', ' ')}
                </Badge>
              </div>

              {/* Message Payload */}
              <div className="p-3 bg-[#faf8f5] rounded-[10px] border border-[#f3e8e6] text-xs font-mono text-[#52525b] mb-3 leading-relaxed">
                {alert.messageBody}
              </div>

              {/* Technical Metadata Row */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#f3e8e6] text-xs font-mono text-[#71717a]">
                <div className="flex items-center gap-4">
                  {/* Location Info */}
                  <div className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#cb4b39]" />
                    <span>
                      {alert.latitude && alert.longitude
                        ? `${alert.latitude.toFixed(4)}, ${alert.longitude.toFixed(4)} (~${Math.round(alert.accuracy || 0)}m)`
                        : 'No GPS Attached'}
                    </span>
                  </div>

                  {/* Recipients */}
                  <div className="flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-[#cb4b39]" />
                    <span>{alert.recipients.length} Recipient{alert.recipients.length === 1 ? '' : 's'}</span>
                  </div>
                </div>

                {alert.mapUrl && (
                  <a
                    href={alert.mapUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#cb4b39] hover:underline flex items-center gap-1 text-[11px]"
                  >
                    <span>View Map</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>

              {/* Note / Delivery Status */}
              {alert.note && (
                <div className="mt-2 text-[11px] font-mono text-[#71717a]">
                  Channel Status: {alert.note}
                </div>
              )}

              {/* Audio Evidence Playback */}
              {alert.audioEvidenceDataUrl && (
                <div className="mt-3 p-3 rounded-[10px] bg-[#faf8f5] border border-[#f3e8e6] space-y-1.5">
                  <span className="text-[10px] font-mono font-bold uppercase text-[#cb4b39] block">
                    Captured Ambient Audio Evidence ({alert.audioEvidenceDurationSeconds || 10}s)
                  </span>
                  <audio controls src={alert.audioEvidenceDataUrl} className="w-full h-8" />
                </div>
              )}

              {/* Photo Evidence Snapshot */}
              {alert.photoEvidenceDataUrl && (
                <div className="mt-3 p-3 rounded-[10px] bg-[#faf8f5] border border-[#f3e8e6] space-y-1.5">
                  <span className="text-[10px] font-mono font-bold uppercase text-[#cb4b39] block">
                    Captured Stealth Camera Snapshot
                  </span>
                  <img
                    src={alert.photoEvidenceDataUrl}
                    alt="SOS Evidence Snapshot"
                    className="w-full max-w-xs rounded-[10px] border border-[#e4e4e7]"
                  />
                </div>
              )}

              {/* Expandable Incident Timeline */}
              {(alert.timelineEvents?.length || alert.guardianResponses?.length) ? (
                <div className="mt-3 pt-3 border-t border-[#f3e8e6]">
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedTimelineId(expandedTimelineId === alert.id ? null : alert.id)
                    }
                    className="text-xs font-semibold text-[#cb4b39] hover:underline flex items-center gap-1"
                  >
                    {expandedTimelineId === alert.id ? (
                      <>
                        <ChevronUp className="w-3.5 h-3.5" />
                        <span>Hide Incident Timeline</span>
                      </>
                    ) : (
                      <>
                        <ChevronDown className="w-3.5 h-3.5" />
                        <span>View Full Incident Timeline</span>
                      </>
                    )}
                  </button>

                  {expandedTimelineId === alert.id && (
                    <div className="mt-3">
                      <IncidentTimeline alert={alert} />
                    </div>
                  )}
                </div>
              ) : null}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
