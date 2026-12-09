import React, { useMemo, useState } from 'react';
import { History, Search } from 'lucide-react';
import { useCareTrack } from '../../store/CareTrackContext';
import { AuditActionType, UserRole } from '../../types/caretrack';
import { formatTimestamp } from '../../utils/dateUtils';
import { StatusBadge } from '../common/StatusBadge';

export const AuditLogView: React.FC = () => {
  const { state } = useCareTrack();
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [actionFilter, setActionFilter] = useState<'all' | AuditActionType>('all');

  const filteredLogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.auditLogs.filter((log) => {
      if (roleFilter !== 'all' && log.actorRole !== roleFilter) return false;
      if (actionFilter !== 'all' && log.action !== actionFilter) return false;
      if (!q) return true;
      return (
        log.details.toLowerCase().includes(q) ||
        log.actorName.toLowerCase().includes(q) ||
        (log.patientName?.toLowerCase().includes(q) ?? false) ||
        log.action.toLowerCase().includes(q)
      );
    });
  }, [state.auditLogs, search, roleFilter, actionFilter]);

  const badgeTone = (action: AuditActionType) => {
    if (action === 'PATIENT_DECEASED' || action === 'EMERGENCY_VISIT_OVERRIDE') return 'amber';
    if (action === 'PATIENT_DISCHARGED') return 'emerald';
    if (action === 'PATIENT_ADMITTED' || action === 'TEMPERATURE_RECORDED') return 'blue';
    return 'navy';
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white">
      <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0f2342] text-white">
            <History className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Timestamped Facility Audit Trail
            </h2>
            <p className="text-xs text-slate-500">
              Immutable chronological record of clinical &amp; administrative actions ({filteredLogs.length})
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value as 'all' | UserRole)}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none"
          >
            <option value="all">All Roles</option>
            <option value="nurse">Nurse</option>
            <option value="doctor">Doctor</option>
            <option value="admin">Admin</option>
            <option value="management">Management</option>
          </select>

          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value as 'all' | AuditActionType)}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none"
          >
            <option value="all">All Actions</option>
            <option value="PATIENT_ADMITTED">Patient Admitted</option>
            <option value="ROOM_ASSIGNED">Room Assigned</option>
            <option value="TEMPERATURE_RECORDED">Temperature Recorded</option>
            <option value="DOCTOR_VISIT_COMPLETED">Doctor Visit Completed</option>
            <option value="EMERGENCY_VISIT_OVERRIDE">Emergency Visit Override</option>
            <option value="TREATMENT_NOTE_ADDED">Treatment Note Added</option>
            <option value="PATIENT_DISCHARGED">Patient Discharged</option>
            <option value="PATIENT_DECEASED">Patient Deceased</option>
            <option value="SETTINGS_UPDATED">Settings Updated</option>
          </select>

          <div className="relative w-full sm:w-56">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search audit logs..."
              className="w-full rounded-lg border border-slate-300 py-1.5 pl-8 pr-3 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <th className="px-4 py-3">Timestamp</th>
              <th className="px-4 py-3">Actor / Role</th>
              <th className="px-4 py-3">Event Type</th>
              <th className="px-4 py-3">Patient</th>
              <th className="px-4 py-3">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredLogs.map((log) => (
              <tr key={log.id} className="hover:bg-slate-50/70">
                <td className="px-4 py-3 text-xs font-medium text-slate-700 whitespace-nowrap">
                  {formatTimestamp(log.timestamp)}
                </td>
                <td className="px-4 py-3 text-xs">
                  <div className="font-semibold text-slate-900">{log.actorName}</div>
                  <div className="text-[11px] uppercase tracking-wider text-slate-400">
                    {log.actorRole}
                  </div>
                </td>
                <td className="px-4 py-3">
                  <StatusBadge tone={badgeTone(log.action)}>
                    {log.action.replace(/_/g, ' ')}
                  </StatusBadge>
                </td>
                <td className="px-4 py-3 text-xs font-semibold text-slate-800 whitespace-nowrap">
                  {log.patientName ?? '—'}
                </td>
                <td className="px-4 py-3 text-xs text-slate-600">{log.details}</td>
              </tr>
            ))}
            {filteredLogs.length === 0 && (
              <tr>
                <td colSpan={5} className="py-10 text-center text-sm text-slate-500">
                  No audit events match your filter criteria.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
