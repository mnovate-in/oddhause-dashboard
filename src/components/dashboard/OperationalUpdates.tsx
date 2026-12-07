'use client';

import React from 'react';
import { 
  Bell, 
  Calendar, 
  CheckCircle2, 
  AlertTriangle, 
  Clock, 
  X, 
  ChevronRight,
  FolderKanban,
  CheckSquare
} from 'lucide-react';
import { useAgency } from '@/context/AgencyContext';

export const OperationalUpdates: React.FC = () => {
  const { operationalUpdates, dismissOperationalUpdate, setActiveTab } = useAgency();

  const getSeverityStyle = (severity: string) => {
    switch (severity) {
      case 'warning':
        return 'bg-amber-50/70 border-amber-200 text-amber-900';
      case 'danger':
        return 'bg-rose-50/70 border-rose-200 text-rose-900';
      case 'success':
        return 'bg-emerald-50/70 border-emerald-200 text-emerald-900';
      default:
        return 'bg-[#F4F4F5] border-[#E5E5E5] text-[#171717]';
    }
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'Deadline':
        return <Calendar size={13} className="text-[#DC2626]" />;
      case 'Task':
        return <CheckSquare size={13} className="text-amber-700" />;
      case 'Client':
        return <CheckCircle2 size={13} className="text-emerald-700" />;
      default:
        return <Bell size={13} className="text-[#737373]" />;
    }
  };

  return (
    <div className="bg-white border border-[#E5E5E5] rounded p-4 space-y-3">
      <div className="flex items-center justify-between pb-2 border-b border-[#F4F4F5]">
        <div>
          <h3 className="text-xs font-semibold text-[#171717] uppercase tracking-wider">
            Operational Updates & Work Telemetry
          </h3>
          <p className="text-[11px] text-[#737373] mt-0.5">
            Centralized notifications for project milestones, pending task delivery, and client approvals
          </p>
        </div>
        <span className="text-[10px] bg-[#F4F4F5] px-2 py-0.5 rounded font-medium text-[#737373] border border-[#E5E5E5]">
          {operationalUpdates.length} active updates
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
        {operationalUpdates.length === 0 ? (
          <div className="col-span-2 py-6 text-center text-xs text-[#A3A3A3]">
            No activity yet. All operational updates acknowledged.
          </div>
        ) : (
          operationalUpdates.map((update) => (
            <div 
              key={update.id}
              className={`p-3 rounded border text-xs flex flex-col justify-between transition-colors ${getSeverityStyle(update.severity)}`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <div className="flex items-center gap-1.5 font-semibold text-[11px]">
                    {getIcon(update.type)}
                    <span>{update.title}</span>
                  </div>
                  <span className="text-[10px] text-[#737373] whitespace-nowrap">{update.timestamp}</span>
                </div>
                <p className="text-[11px] text-[#525252] leading-relaxed">
                  {update.description}
                </p>
              </div>

              <div className="flex items-center justify-between pt-2 mt-2 border-t border-black/5 text-[10px]">
                <span className="font-medium text-[#171717]">Entity: {update.entityName}</span>
                <button
                  onClick={() => dismissOperationalUpdate(update.id)}
                  className="text-[#737373] hover:text-[#171717] underline"
                >
                  Dismiss
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

