'use client';

import React, { useEffect, useCallback } from 'react';
import { 
  Trash2, 
  AlertTriangle, 
  X, 
  Clock, 
  ShieldAlert, 
  Info, 
  CornerDownRight, 
  ArchiveRestore 
} from 'lucide-react';
import { useAgency } from '@/context/AgencyContext';

export const DeleteConfirmationModal: React.FC = () => {
  const { deleteConfirmConfig, closeDeleteConfirm } = useAgency();

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (!deleteConfirmConfig) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      closeDeleteConfirm();
    } else if (e.key === 'Enter' && (e.metaKey || e.ctrlKey || document.activeElement?.tagName !== 'BUTTON')) {
      e.preventDefault();
      deleteConfirmConfig.onConfirm();
      closeDeleteConfirm();
    }
  }, [deleteConfirmConfig, closeDeleteConfirm]);

  useEffect(() => {
    if (deleteConfirmConfig) {
      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
    }
  }, [deleteConfirmConfig, handleKeyDown]);

  if (!deleteConfirmConfig) return null;

  const {
    title,
    recordType,
    recordName,
    recordSubtitle,
    recordId,
    impactDetails,
    confirmLabel,
    cancelLabel = 'Cancel',
    isPermanent = false,
    onConfirm
  } = deleteConfirmConfig;

  const handleConfirm = () => {
    onConfirm();
    closeDeleteConfirm();
  };

  const handleCancel = () => {
    closeDeleteConfirm();
  };

  const modalTitle = title || (isPermanent 
    ? `Permanently Delete ${recordType}?` 
    : `Move ${recordType} to Recycle Bin?`);

  return (
    <div 
      className="fixed inset-0 bg-black/50 backdrop-blur-[2px] z-50 flex items-center justify-center p-4 animate-in fade-in duration-150"
      onClick={handleCancel}
    >
      <div 
        className="bg-white rounded-lg border border-[#E5E5E5] shadow-2xl max-w-md w-full overflow-hidden text-[#171717] animate-in zoom-in-95 duration-150 flex flex-col"
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
        <div className="p-4 border-b border-[#E5E5E5] flex items-start justify-between gap-3 bg-[#FAFAFA]">
          <div className="flex items-start gap-3">
            <div className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 shadow-xs border ${
              isPermanent 
                ? 'bg-rose-50 text-rose-700 border-rose-200' 
                : 'bg-rose-50 text-rose-600 border-rose-200/80'
            }`}>
              {isPermanent ? <AlertTriangle size={18} /> : <Trash2 size={17} />}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#171717]">
                  {modalTitle}
                </h3>
              </div>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className={`text-[10px] font-semibold px-1.5 py-0.2 rounded border ${
                  isPermanent 
                    ? 'bg-rose-100/70 text-rose-800 border-rose-200' 
                    : 'bg-amber-50 text-amber-800 border-amber-200'
                }`}>
                  {isPermanent ? 'Permanent Action' : '10-Day Safe Hold'}
                </span>
                <span className="text-[11px] text-[#737373]">
                  {isPermanent ? 'Immediate database wipe' : 'Recoverable from Recycle Bin'}
                </span>
              </div>
            </div>
          </div>

          <button
            onClick={handleCancel}
            className="text-[#737373] hover:text-[#171717] hover:bg-[#F4F4F5] p-1 rounded transition-colors"
            title="Close dialog (Esc)"
          >
            <X size={15} />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-4 space-y-3 text-xs">
          {/* Target Record Card */}
          <div className="bg-[#F8F9FA] border border-[#E5E5E5] rounded p-3 space-y-1.5">
            <div className="flex items-center justify-between text-[10px]">
              <span className="px-1.5 py-0.5 rounded bg-white text-[#525252] border border-[#E5E5E5] font-semibold uppercase tracking-wider">
                {recordType}
              </span>
              {recordId && (
                <span className="font-mono text-[#737373] text-[10px]">
                  ID: {recordId}
                </span>
              )}
            </div>

            <div className="font-bold text-[#171717] text-sm truncate">
              {recordName}
            </div>

            {recordSubtitle && (
              <div className="text-[11px] text-[#525252] flex items-center gap-1">
                <CornerDownRight size={11} className="text-[#A3A3A3] flex-shrink-0" />
                <span className="truncate">{recordSubtitle}</span>
              </div>
            )}
          </div>

          {/* Safety Notice / Impact Box */}
          {!isPermanent ? (
            <div className="bg-amber-50/70 border border-amber-200 rounded p-3 text-xs text-amber-950 space-y-2">
              <div className="flex items-center gap-1.5 font-semibold text-amber-900 text-[11px]">
                <Clock size={13} className="text-amber-700 flex-shrink-0" />
                <span>Safely Recoverable for 10 Days</span>
              </div>
              <p className="text-[11px] text-amber-900 leading-relaxed">
                This item will move to the <strong>Recycle Bin</strong> and is excluded from active calculations. You can restore it anytime with all relationships intact.
              </p>

              {impactDetails && impactDetails.length > 0 && (
                <div className="pt-2 border-t border-amber-200/80 space-y-1">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-amber-800">
                    System Cascades & Dynamic Updates:
                  </div>
                  {impactDetails.map((detail, idx) => (
                    <div key={idx} className="flex items-start gap-1.5 text-[11px] text-amber-950">
                      <span className="text-amber-600 mt-0.5">•</span>
                      <span className="leading-snug">{detail}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="bg-rose-50 border border-rose-200 rounded p-3 text-xs text-rose-950 space-y-2">
              <div className="flex items-center gap-1.5 font-bold text-rose-900 text-[11px]">
                <ShieldAlert size={14} className="text-rose-700 flex-shrink-0" />
                <span>Irreversible Permanent Action</span>
              </div>
              <p className="text-[11px] text-rose-900 leading-relaxed">
                This item will be permanently wiped from the database. It cannot be recovered or restored after deletion.
              </p>

              {impactDetails && impactDetails.length > 0 && (
                <div className="pt-2 border-t border-rose-200 space-y-1">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-rose-800">
                    Account Impact:
                  </div>
                  {impactDetails.map((detail, idx) => (
                    <div key={idx} className="flex items-start gap-1.5 text-[11px] text-rose-950">
                      <span className="text-rose-600 mt-0.5">•</span>
                      <span className="leading-snug">{detail}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-3 px-4 border-t border-[#E5E5E5] bg-[#FAFAFA] flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={handleCancel}
            className="px-3 py-1.5 border border-[#E5E5E5] bg-white text-[#525252] hover:bg-[#F4F4F5] hover:text-[#171717] rounded text-xs font-medium transition-colors"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            autoFocus
            className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 active:bg-rose-800 text-white rounded text-xs font-semibold shadow-xs transition-colors flex items-center gap-1.5 focus:outline-none focus:ring-2 focus:ring-rose-500/20"
          >
            <Trash2 size={13} />
            <span>{confirmLabel || (isPermanent ? 'Delete Permanently' : 'Move to Recycle Bin')}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

