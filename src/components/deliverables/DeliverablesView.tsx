'use client';

import React, { useState } from 'react';
import { 
  FileCheck2, 
  Plus, 
  CheckCircle, 
  AlertCircle, 
  Film, 
  FileText, 
  Image as ImageIcon,
  Check, 
  RotateCcw,
  MessageSquare,
  Globe,
  Palette,
  Edit2,
  Trash2
} from 'lucide-react';
import { useAgency } from '@/context/AgencyContext';
import { formatDate, getStatusColor, formatCurrency } from '@/lib/utils';
import { Deliverable, DeliverableStatus } from '@/types';

export const DeliverablesView: React.FC = () => {
  const { 
    deliverables, 
    updateDeliverableStatus, 
    updateDeliverable, 
    deleteDeliverable, 
    requestDelete,
    setActiveModal 
  } = useAgency();

  const [filter, setFilter] = useState<string>('All');
  const [clientFilter, setClientFilter] = useState<string>('All');
  const [revisionNotes, setRevisionNotes] = useState<{ id: string; notes: string } | null>(null);
  const [editingDeliverable, setEditingDeliverable] = useState<Deliverable | null>(null);

  const filtered = deliverables.filter(d => {
    const matchesClient = clientFilter === 'All' || d.clientName === clientFilter;
    if (!matchesClient) return false;

    if (filter === 'All') return true;
    if (filter === 'Pending') return d.status === 'Pending' || d.status === 'Draft' || d.status === 'Internal Review' || d.status === 'Client Review' || d.status === 'Changes Requested';
    if (filter === 'Completed') return d.status === 'Completed' || d.status === 'Approved';
    return true;
  });

  const handleApprove = (id: string) => {
    updateDeliverableStatus(id, 'Completed', 'Marked completed upon verification.');
  };

  const handleOpenRevision = (d: Deliverable) => {
    setRevisionNotes({ id: d.id, notes: '' });
  };

  const handleSubmitRevision = () => {
    if (revisionNotes && revisionNotes.notes) {
      updateDeliverableStatus(revisionNotes.id, 'Changes Requested', revisionNotes.notes);
      setRevisionNotes(null);
    }
  };

  const handleSaveEditDeliverable = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDeliverable) return;

    updateDeliverable(editingDeliverable.id, {
      title: editingDeliverable.title,
      serviceType: editingDeliverable.serviceType,
      format: editingDeliverable.format,
      dueDate: editingDeliverable.dueDate,
      contractValue: editingDeliverable.contractValue ? Number(editingDeliverable.contractValue) : undefined,
      notes: editingDeliverable.notes,
      status: editingDeliverable.status
    });

    setEditingDeliverable(null);
  };

  const handleDeleteDeliverable = (d: Deliverable) => {
    requestDelete({
      recordType: 'Deliverable Asset',
      recordName: d.title,
      recordSubtitle: `${d.projectTitle} • Format: ${d.format} (${d.version}) • Assignee: ${d.assignee}`,
      recordId: d.id,
      impactDetails: [
        'Project progress percentages and client deliverable counts will dynamically recalculate.',
        'Deliverable status and review comments will be held in the Recycle Bin for 10 days.',
        'Can be restored at any time with version tracking intact.'
      ],
      confirmLabel: 'Move Deliverable to Recycle Bin',
      onConfirm: () => {
        deleteDeliverable(d.id);
      }
    });
  };

  const getFormatIcon = (format: Deliverable['format']) => {
    switch (format) {
      case 'Video 4K':
      case 'Reel 9:16':
        return <Film size={14} className="text-[#171717]" />;
      case 'Static Creative':
      case 'Carousel':
      case 'Poster':
        return <Palette size={14} className="text-[#171717]" />;
      case 'Web Architecture':
        return <Globe size={14} className="text-[#171717]" />;
      default:
        return <FileText size={14} className="text-[#171717]" />;
    }
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="bg-white border border-[#E5E5E5] rounded p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-[#171717] tracking-tight">
            Creative Deliverables & Independent Service Tracking
          </h2>
          <p className="text-xs text-[#737373] mt-0.5">
            Individual service tracking across Radiant Herb Luxe, V Beyond poster, and Kathai videos (Full CRUD for Admin & Chair)
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveModal('new-deliverable')}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-[#171717] hover:bg-black text-white rounded text-xs font-medium transition-colors"
          >
            <Plus size={13} />
            <span>New Deliverable</span>
          </button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-white border border-[#E5E5E5] p-2 rounded text-xs">
        <div className="flex items-center gap-1.5">
          {['All', 'Pending', 'Completed'].map(tab => (
            <button
              key={tab}
              onClick={() => setFilter(tab)}
              className={`px-2.5 py-1 rounded text-xs font-medium transition-colors ${
                filter === tab ? 'bg-[#171717] text-white' : 'text-[#737373] hover:text-[#171717]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5 text-xs text-[#737373]">
          <span>Client:</span>
          <select
            value={clientFilter}
            onChange={(e) => setClientFilter(e.target.value)}
            className="bg-[#F4F4F5] border border-[#E5E5E5] rounded px-2 py-1 text-xs text-[#171717] focus:outline-none"
          >
            <option value="All">All Clients ({deliverables.length})</option>
            <option value="Radiant Herb Luxe">Radiant Herb Luxe</option>
            <option value="V Beyond Services">V Beyond Services</option>
            <option value="Kathai Media">Kathai Media</option>
          </select>
        </div>
      </div>

      {/* Deliverables List */}
      <div className="bg-white border border-[#E5E5E5] rounded divide-y divide-[#F4F4F5] overflow-hidden">
        {filtered.map(d => {
          const statusStyle = getStatusColor(d.status);
          const isVBPoster = d.clientId === 'client-2' && d.serviceType === 'Poster Designing';
          const isRHL = d.clientId === 'client-1';

          return (
            <div 
              key={d.id} 
              className={`p-4 hover:bg-[#FAFAFA] transition-colors flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                isVBPoster ? 'bg-amber-50/40 border-l-4 border-l-amber-500' : ''
              }`}
            >
              <div className="flex items-start gap-3">
                <div className="p-2 bg-[#F4F4F5] rounded border border-[#E5E5E5] flex-shrink-0 mt-0.5">
                  {getFormatIcon(d.format)}
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-semibold text-xs text-[#171717]">{d.title}</h3>
                    <span className="text-[10px] font-mono bg-[#F4F4F5] border border-[#E5E5E5] px-1 rounded text-[#737373]">
                      {d.serviceType}
                    </span>
                    <span className={`inline-flex items-center gap-1 px-2 py-0.2 rounded text-[10px] font-medium border ${statusStyle.bg} ${statusStyle.text} ${statusStyle.border}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${statusStyle.dot}`} />
                      {d.status}
                    </span>
                    {isVBPoster && (
                      <span className="text-[10px] bg-amber-100 text-amber-800 font-bold px-1.5 py-0.2 rounded">
                        Active Pending Deliverable
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-[#737373] mt-1 flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-[#171717]">{d.clientName}</span>
                    <span>•</span>
                    <span>Format: {d.format}</span>
                    <span>•</span>
                    <span>Target Due: {formatDate(d.dueDate)}</span>
                    {d.contractValue && (
                      <>
                        <span>•</span>
                        <span>Contract Value: {formatCurrency(d.contractValue)}</span>
                      </>
                    )}
                  </div>
                  {isRHL && (
                    <div className="text-[10px] text-[#DC2626] mt-1 font-medium">
                      Project End Date: 30 November 2026 (Active In-Progress Service)
                    </div>
                  )}
                  {d.notes && (
                    <div className="text-[11px] text-[#525252] mt-1.5 bg-[#F4F4F5] p-2 rounded border border-[#E5E5E5] flex items-start gap-1.5">
                      <MessageSquare size={12} className="text-[#737373] flex-shrink-0 mt-0.5" />
                      <span>{d.notes}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-1.5 flex-shrink-0">
                {d.status !== 'Completed' && (
                  <button
                    onClick={() => handleApprove(d.id)}
                    className="flex items-center gap-1 px-2.5 py-1 bg-emerald-700 hover:bg-emerald-800 text-white rounded text-[11px] font-medium transition-colors"
                  >
                    <Check size={12} />
                    <span>Complete</span>
                  </button>
                )}
                {d.status !== 'Changes Requested' && d.status !== 'Completed' && (
                  <button
                    onClick={() => handleOpenRevision(d)}
                    className="flex items-center gap-1 px-2 py-1 bg-white hover:bg-[#F4F4F5] border border-[#E5E5E5] text-[#171717] rounded text-[11px] font-medium transition-colors"
                  >
                    <RotateCcw size={12} />
                    <span>Note</span>
                  </button>
                )}
                <button
                  onClick={() => setEditingDeliverable(d)}
                  className="p-1 hover:bg-[#F4F4F5] text-[#525252] hover:text-[#171717] rounded border border-[#E5E5E5] text-xs flex items-center gap-1 px-2"
                  title="Edit Deliverable"
                >
                  <Edit2 size={11} />
                  <span>Edit</span>
                </button>
                <button
                  onClick={() => handleDeleteDeliverable(d)}
                  className="p-1 hover:bg-rose-50 text-rose-600 rounded border border-rose-200 text-xs flex items-center gap-1 px-2"
                  title="Delete Deliverable"
                >
                  <Trash2 size={11} />
                  <span>Delete</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Edit Deliverable Modal */}
      {editingDeliverable && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-[1px] z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-md border border-[#E5E5E5] shadow-2xl w-full max-w-md p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#F4F4F5]">
              <h3 className="font-bold text-sm text-[#171717]">Edit Deliverable</h3>
              <button 
                onClick={() => setEditingDeliverable(null)}
                className="text-[#737373] hover:text-[#171717] text-xs font-semibold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveEditDeliverable} className="space-y-3">
              <div>
                <label className="text-[11px] font-semibold text-[#737373] uppercase">Deliverable Title</label>
                <input
                  type="text"
                  required
                  value={editingDeliverable.title}
                  onChange={(e) => setEditingDeliverable({ ...editingDeliverable, title: e.target.value })}
                  className="w-full mt-1 bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs text-[#171717] focus:outline-none focus:border-[#171717]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-[#737373] uppercase">Service Type</label>
                  <input
                    type="text"
                    required
                    value={editingDeliverable.serviceType}
                    onChange={(e) => setEditingDeliverable({ ...editingDeliverable, serviceType: e.target.value })}
                    className="w-full mt-1 bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs text-[#171717] focus:outline-none focus:border-[#171717]"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-[#737373] uppercase">Format</label>
                  <select
                    value={editingDeliverable.format}
                    onChange={(e) => setEditingDeliverable({ ...editingDeliverable, format: e.target.value as any })}
                    className="w-full mt-1 bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs text-[#171717] focus:outline-none focus:border-[#171717]"
                  >
                    <option value="Video 4K">Video 4K</option>
                    <option value="Reel 9:16">Reel 9:16</option>
                    <option value="Static Creative">Static Creative</option>
                    <option value="Poster">Poster</option>
                    <option value="Copy Document">Copy Document</option>
                    <option value="Web Architecture">Web Architecture</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-[#737373] uppercase">Target Due Date</label>
                  <input
                    type="date"
                    value={editingDeliverable.dueDate}
                    onChange={(e) => setEditingDeliverable({ ...editingDeliverable, dueDate: e.target.value })}
                    className="w-full mt-1 bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs text-[#171717] focus:outline-none focus:border-[#171717]"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-[#737373] uppercase">Status</label>
                  <select
                    value={editingDeliverable.status}
                    onChange={(e) => setEditingDeliverable({ ...editingDeliverable, status: e.target.value as DeliverableStatus })}
                    className="w-full mt-1 bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs text-[#171717] focus:outline-none focus:border-[#171717]"
                  >
                    <option value="Pending">Pending</option>
                    <option value="Draft">Draft</option>
                    <option value="Internal Review">Internal Review</option>
                    <option value="Client Review">Client Review</option>
                    <option value="Changes Requested">Changes Requested</option>
                    <option value="Approved">Approved</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-[#737373] uppercase">Contract Value (₹) (Optional)</label>
                <input
                  type="number"
                  min="0"
                  value={editingDeliverable.contractValue || ''}
                  onChange={(e) => setEditingDeliverable({ ...editingDeliverable, contractValue: e.target.value ? Number(e.target.value) : undefined })}
                  className="w-full mt-1 bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs text-[#171717] focus:outline-none focus:border-[#171717]"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-[#737373] uppercase">Operational Notes</label>
                <textarea
                  rows={2}
                  value={editingDeliverable.notes || ''}
                  onChange={(e) => setEditingDeliverable({ ...editingDeliverable, notes: e.target.value })}
                  className="w-full mt-1 bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs text-[#171717] focus:outline-none focus:border-[#171717]"
                />
              </div>

              <div className="pt-3 border-t border-[#F4F4F5] flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingDeliverable(null)}
                  className="px-3 py-1.5 bg-[#F4F4F5] text-[#737373] hover:text-[#171717] rounded text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3 py-1.5 bg-[#171717] text-white hover:bg-black rounded text-xs font-medium"
                >
                  Save Deliverable
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Revision Modal */}
      {revisionNotes && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-[1px] z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-md border border-[#E5E5E5] shadow-2xl w-full max-w-md p-4 space-y-3">
            <h3 className="font-semibold text-xs text-[#171717]">Add Deliverable Operational Note</h3>
            <textarea
              rows={3}
              value={revisionNotes.notes}
              onChange={(e) => setRevisionNotes({ ...revisionNotes, notes: e.target.value })}
              placeholder="Enter milestone progress or revision details..."
              className="w-full bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs focus:outline-none focus:border-[#171717]"
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setRevisionNotes(null)}
                className="px-3 py-1 bg-[#F4F4F5] text-[#737373] rounded text-xs"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmitRevision}
                disabled={!revisionNotes.notes.trim()}
                className="px-3 py-1 bg-[#171717] text-white rounded text-xs font-medium disabled:opacity-50"
              >
                Save Note
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
