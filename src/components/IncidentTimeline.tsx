import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  MapPin,
  Radio,
  ShieldAlert,
  UserCheck,
} from 'lucide-react';
import { AlertRecord, IncidentEventType } from '../types';
import { Badge } from './Badge';

interface IncidentTimelineProps {
  alert: AlertRecord;
}

const EVENT_ICON: Record<IncidentEventType, React.ReactNode> = {
  sos_triggered: <ShieldAlert className="w-3.5 h-3.5 text-[#cb4b39]" />,
  location_updated: <MapPin className="w-3.5 h-3.5 text-sky-600" />,
  guardian_notified: <Radio className="w-3.5 h-3.5 text-amber-600" />,
  guardian_responded: <UserCheck className="w-3.5 h-3.5 text-emerald-600" />,
  duty_assigned: <ClipboardCheck className="w-3.5 h-3.5 text-indigo-600" />,
  duty_status_changed: <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />,
  escalated: <AlertTriangle className="w-3.5 h-3.5 text-[#cb4b39]" />,
  escalation_halted: <Clock className="w-3.5 h-3.5 text-amber-600" />,
  resolved: <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />,
};

export const IncidentTimeline: React.FC<IncidentTimelineProps> = ({ alert }) => {
  const events = alert.timelineEvents || [];
  const lastLoc = alert.lastKnownLocation;

  return (
    <div className="cream-card p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-bold text-[#18181b]">Emergency Incident Timeline</h3>
          <p className="text-xs text-[#71717a]">
            Chronological log of SOS trigger, GPS coordinates, notifications, guardian duties,
            escalations, and resolution.
          </p>
        </div>
        <Badge variant={alert.resolutionStatus === 'resolved' ? 'success' : 'danger'}>
          {alert.resolutionStatus === 'resolved'
            ? `Resolved ${
                alert.resolvedAt
                  ? new Date(alert.resolvedAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })
                  : ''
              }`
            : alert.resolutionStatus === 'monitoring'
            ? 'Monitoring (Guardian Active)'
            : 'Active Incident'}
        </Badge>
      </div>

      {/* Location Summary Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono">
        <div className="p-3 rounded-xl bg-[#faf8f5] border border-[#f3e8e6]">
          <div className="text-[#71717a] uppercase text-[10px]">Initial Trigger Location</div>
          <div className="text-[#18181b] font-semibold mt-0.5">
            {alert.latitude != null && alert.longitude != null
              ? `${alert.latitude.toFixed(5)}, ${alert.longitude.toFixed(5)}`
              : 'Coordinates unavailable'}
          </div>
        </div>
        <div className="p-3 rounded-xl bg-[#faf8f5] border border-[#f3e8e6]">
          <div className="text-[#71717a] uppercase text-[10px]">Last Known Location</div>
          <div className="text-[#18181b] font-semibold mt-0.5">
            {lastLoc
              ? `${lastLoc.latitude.toFixed(5)}, ${lastLoc.longitude.toFixed(5)} (${new Date(
                  lastLoc.updatedAt
                ).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})`
              : alert.latitude != null && alert.longitude != null
              ? `${alert.latitude.toFixed(5)}, ${alert.longitude.toFixed(5)}`
              : 'Awaiting GPS update'}
          </div>
        </div>
      </div>

      {/* Chronological Event List */}
      {events.length === 0 ? (
        <p className="text-xs text-[#71717a] italic">
          No timeline events logged yet for this incident.
        </p>
      ) : (
        <ol className="relative border-l-2 border-[#f3e8e6] ml-3 space-y-4 pl-5 pt-1">
          {events.map((evt) => (
            <li key={evt.id} className="relative">
              <span className="absolute -left-[31px] top-0.5 w-6 h-6 rounded-full bg-white border border-[#f3e8e6] flex items-center justify-center shadow-sm">
                {EVENT_ICON[evt.type] || <Clock className="w-3.5 h-3.5 text-[#71717a]" />}
              </span>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                <span className="text-xs font-bold text-[#18181b]">{evt.title}</span>
                <span className="text-[11px] font-mono text-[#71717a]">
                  {new Date(evt.timestamp).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                  })}
                  {evt.actor ? ` • ${evt.actor}` : ''}
                </span>
              </div>
              <p className="text-xs text-[#52525b] mt-0.5">{evt.detail}</p>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
};
