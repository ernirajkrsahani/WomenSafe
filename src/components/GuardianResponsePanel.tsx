import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Navigation,
  PhoneCall,
  Radio,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import {
  AlertRecord,
  GuardianAssignmentStatus,
  GuardianResponseAction,
  GuardianResponsibility,
} from '../types';
import { DUTY_LABELS, guardianCoordinationService } from '../services/guardianCoordination';
import { Badge } from './Badge';

interface GuardianResponsePanelProps {
  alert: AlertRecord;
  onUpdateAlert: (updated: AlertRecord) => void;
  onEscalated?: (escalated: AlertRecord) => void;
}

export const GuardianResponsePanel: React.FC<GuardianResponsePanelProps> = ({
  alert,
  onUpdateAlert,
  onEscalated,
}) => {
  const timeoutLimit = alert.escalationTimeoutSeconds || 60;
  const [secondsToEscalate, setSecondsToEscalate] = useState<number>(timeoutLimit);

  const isResolved = alert.resolutionStatus === 'resolved';
  const isEscalationHalted = guardianCoordinationService.shouldStopTimeoutEscalation(alert);
  const currentTier = alert.activeEscalationTier || 1;
  const responses = alert.guardianResponses || [];
  const assignments = alert.assignedResponsibilities || [];

  useEffect(() => {
    setSecondsToEscalate(alert.escalationTimeoutSeconds || 60);
  }, [alert.id, alert.activeEscalationTier, alert.escalationTimeoutSeconds]);

  useEffect(() => {
    if (isResolved || isEscalationHalted || currentTier >= 3 || alert.isTest) {
      return;
    }

    const timer = window.setInterval(() => {
      setSecondsToEscalate((prev) => {
        if (prev <= 1) {
          const escalated = guardianCoordinationService.escalateToNextTier(
            alert,
            'timeout_unacknowledged'
          );
          onUpdateAlert(escalated);
          onEscalated?.(escalated);
          return timeoutLimit;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [alert, currentTier, isEscalationHalted, isResolved, onUpdateAlert, timeoutLimit]);

  const handleResponse = (guardianId: string, action: GuardianResponseAction) => {
    const updated = guardianCoordinationService.recordGuardianResponse(alert, guardianId, action);
    onUpdateAlert(updated);
  };

  const handleDutyChange = (assignmentId: string, responsibility: GuardianResponsibility) => {
    const updated = guardianCoordinationService.updateGuardianDuty(alert, assignmentId, {
      responsibility,
    });
    onUpdateAlert(updated);
  };

  const handleDutyStatus = (assignmentId: string, status: GuardianAssignmentStatus) => {
    const updated = guardianCoordinationService.updateGuardianDuty(alert, assignmentId, {
      status,
    });
    onUpdateAlert(updated);
  };

  const handleManualEscalate = () => {
    const updated = guardianCoordinationService.escalateToNextTier(alert, 'manual_escalation');
    onUpdateAlert(updated);
    onEscalated?.(updated);
  };

  const handleResolve = () => {
    const updated = guardianCoordinationService.resolveIncident(
      alert,
      'User confirmed safe & closed active SOS coordination.'
    );
    onUpdateAlert(updated);
  };

  const deliveredCount = responses.filter((r) => r.deliveryStatus === 'delivered').length;
  const ackCount = responses.filter((r) => Boolean(r.acknowledgedAt)).length;

  return (
    <div className="space-y-6">
      {/* Escalation Status & Controls */}
      <div className="cream-card p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="cream-icon-container">
              <Radio className="w-5 h-5 text-[#cb4b39]" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base font-bold text-[#18181b]">
                  Intelligent Guardian Coordination
                </h2>
                <Badge
                  variant={isResolved ? 'success' : isEscalationHalted ? 'warning' : 'danger'}
                >
                  {isResolved
                    ? 'RESOLVED'
                    : isEscalationHalted
                    ? 'GUARDIAN RESPONDED — MONITORING'
                    : `ACTIVE ESCALATION • TIER ${currentTier}`}
                </Badge>
              </div>
              <p className="text-xs text-[#71717a] mt-0.5">
                Delivery ({deliveredCount}/{responses.length}) and guardian acknowledgement (
                {ackCount}/{responses.length}) are tracked separately.
              </p>
            </div>
          </div>

          {!isResolved && (
            <div className="flex flex-wrap gap-2">
              {currentTier < 3 && (
                <button
                  onClick={handleManualEscalate}
                  className="cream-btn-secondary text-xs py-2 px-3"
                >
                  <ArrowUpRight className="w-3.5 h-3.5 text-[#cb4b39]" />
                  <span>Escalate Next Tier</span>
                </button>
              )}
              <button
                onClick={handleResolve}
                className="cream-btn-primary text-xs py-2 px-3"
                style={{ backgroundColor: '#15803d', borderColor: '#15803d' }}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Mark Incident Resolved</span>
              </button>
            </div>
          )}
        </div>

        {/* Escalation Countdown / Independent Helplines Notice */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="p-3.5 rounded-xl bg-[#faf8f5] border border-[#f3e8e6] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Clock className="w-4 h-4 text-[#cb4b39] shrink-0" />
              <div className="text-xs">
                <div className="font-semibold text-[#18181b]">Automatic Tier Escalation</div>
                <div className="text-[#71717a]">
                  {isResolved
                    ? 'Incident manually closed.'
                    : isEscalationHalted
                    ? 'Timeout escalation stopped (guardian active).'
                    : alert.isTest
                    ? 'Disabled during test drill (use Escalate Next Tier to test).'
                    : currentTier >= 3
                    ? 'All guardian tiers notified.'
                    : `Auto-escalating to Tier ${currentTier + 1} if unacknowledged`}
                </div>
              </div>
            </div>
            {!isResolved && !isEscalationHalted && !alert.isTest && currentTier < 3 && (
              <span className="font-mono font-bold text-sm text-[#cb4b39] bg-[#fcedeb] px-2.5 py-1 rounded-lg">
                {secondsToEscalate}s
              </span>
            )}
          </div>

          <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 flex items-center gap-2.5 text-xs text-amber-900">
            <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0" />
            <span>
              <strong>Safety Guarantee:</strong> Guardian acknowledgements never disable{' '}
              <strong>112 / 1091</strong> emergency calls or auto-close your SOS.
            </span>
          </div>
        </div>
      </div>

      {/* Guardian Response Cards + Responsibility Matrix */}
      <div className="cream-card p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-[#18181b] flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-[#cb4b39]" />
            Guardian Live Responses & Assigned Responsibilities
          </h3>
          <span className="text-[11px] font-mono text-[#71717a]">
            Interactive response simulator & coordinator
          </span>
        </div>

        {responses.length === 0 ? (
          <p className="text-xs text-[#71717a] italic">
            No SOS-enabled guardians available for this alert. Add guardians in Contacts.
          </p>
        ) : (
          <div className="space-y-3">
            {responses.map((resp) => {
              const duty = assignments.find((a) => a.guardianId === resp.guardianId);
              const isAck = Boolean(resp.acknowledgedAt);

              return (
                <div
                  key={resp.guardianId}
                  className="p-4 rounded-xl bg-[#faf8f5] border border-[#f3e8e6] space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-sm text-[#18181b]">
                          {resp.guardianName}
                        </span>
                        <Badge variant="default">Tier {resp.priorityTier}</Badge>
                        <Badge
                          variant={
                            resp.deliveryStatus === 'delivered'
                              ? 'success'
                              : resp.deliveryStatus === 'failed'
                              ? 'danger'
                              : 'warning'
                          }
                        >
                          Delivery: {resp.deliveryStatus.toUpperCase()}
                        </Badge>
                        {isAck ? (
                          <Badge
                            variant={
                              resp.responseAction === 'need_more_help' ? 'danger' : 'success'
                            }
                          >
                            Ack: {resp.responseAction?.replace(/_/g, ' ').toUpperCase()}
                          </Badge>
                        ) : (
                          <Badge variant="warning">Ack: PENDING</Badge>
                        )}
                      </div>
                      <div className="text-[11px] font-mono text-[#71717a] mt-0.5">
                        {resp.guardianPhone}
                        {resp.acknowledgedAt &&
                          ` • Responded at ${new Date(resp.acknowledgedAt).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                            second: '2-digit',
                          })}`}
                      </div>
                    </div>

                    {/* Smart Quick Response Actions */}
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        disabled={isResolved}
                        onClick={() => handleResponse(resp.guardianId, 'coming')}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition flex items-center gap-1 ${
                          resp.responseAction === 'coming'
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-white text-[#18181b] border-[#e4e4e7] hover:border-emerald-500'
                        } disabled:opacity-50`}
                      >
                        <Navigation className="w-3 h-3" />
                        I Am Coming
                      </button>

                      <button
                        type="button"
                        disabled={isResolved}
                        onClick={() => handleResponse(resp.guardianId, 'call_me')}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition flex items-center gap-1 ${
                          resp.responseAction === 'call_me'
                            ? 'bg-sky-600 text-white border-sky-600'
                            : 'bg-white text-[#18181b] border-[#e4e4e7] hover:border-sky-500'
                        } disabled:opacity-50`}
                      >
                        <PhoneCall className="w-3 h-3" />
                        Call Me
                      </button>

                      <button
                        type="button"
                        disabled={isResolved}
                        onClick={() => handleResponse(resp.guardianId, 'need_more_help')}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition flex items-center gap-1 ${
                          resp.responseAction === 'need_more_help'
                            ? 'bg-[#cb4b39] text-white border-[#cb4b39]'
                            : 'bg-white text-[#cb4b39] border-[#f3e8e6] hover:bg-[#fcedeb]'
                        } disabled:opacity-50`}
                      >
                        <AlertTriangle className="w-3 h-3" />
                        Need More Help
                      </button>
                    </div>
                  </div>

                  {/* Assigned Responsibility Control */}
                  {duty && (
                    <div className="pt-2.5 border-t border-[#f3e8e6] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-2 flex-1">
                        <ClipboardCheck className="w-3.5 h-3.5 text-[#cb4b39] shrink-0" />
                        <span className="text-xs text-[#71717a] shrink-0">Assigned Duty:</span>
                        <select
                          aria-label={`Assign duty for ${resp.guardianName}`}
                          disabled={isResolved}
                          value={duty.responsibility}
                          onChange={(e) =>
                            handleDutyChange(duty.id, e.target.value as GuardianResponsibility)
                          }
                          className="cream-input text-xs py-1 px-2 max-w-xs"
                        >
                          {Object.entries(DUTY_LABELS).map(([key, label]) => (
                            <option key={key} value={key}>
                              {label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <Badge
                          variant={
                            duty.status === 'completed'
                              ? 'success'
                              : duty.status === 'accepted'
                              ? 'warning'
                              : 'default'
                          }
                        >
                          {duty.status.toUpperCase()}
                        </Badge>
                        {!isResolved && duty.status === 'assigned' && (
                          <button
                            type="button"
                            onClick={() => handleDutyStatus(duty.id, 'accepted')}
                            className="text-[11px] font-semibold px-2 py-1 rounded bg-white border border-[#e4e4e7] hover:border-[#cb4b39] text-[#18181b]"
                          >
                            Accept Duty
                          </button>
                        )}
                        {!isResolved && duty.status === 'accepted' && (
                          <button
                            type="button"
                            onClick={() => handleDutyStatus(duty.id, 'completed')}
                            className="text-[11px] font-semibold px-2 py-1 rounded bg-emerald-600 text-white hover:bg-emerald-700 flex items-center gap-1"
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            Done
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
