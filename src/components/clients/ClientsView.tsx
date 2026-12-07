'use client';

import React, { useState } from 'react';
import { 
  Users, 
  Plus, 
  Mail, 
  User, 
  Calendar, 
  DollarSign, 
  FolderKanban, 
  FileCheck2, 
  ChevronRight,
  AlertCircle,
  CheckCircle,
  HelpCircle,
  Receipt,
  Edit2,
  Trash2
} from 'lucide-react';
import { useAgency } from '@/context/AgencyContext';
import { formatCurrency, formatDate } from '@/lib/utils';
import { Client } from '@/types';

export const ClientsView: React.FC = () => {
  const { 
    clients, 
    projects, 
    deliverables, 
    selectedClientId, 
    setSelectedClientId, 
    setActiveModal, 
    setActiveTab,
    updateClient,
    deleteClient,
    requestDelete
  } = useAgency();

  const [filterStatus, setFilterStatus] = useState<string>('All');
  const [editingClient, setEditingClient] = useState<Client | null>(null);

  const filteredClients = clients.filter(c => {
    if (filterStatus === 'All') return true;
    return c.status === filterStatus;
  });

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingClient) return;

    const contractVal = Number(editingClient.contractValue) || 0;
    const received = Number(editingClient.amountReceived) || 0;
    const outstanding = Math.max(0, contractVal - received);

    updateClient(editingClient.id, {
      name: editingClient.name,
      industry: editingClient.industry,
      contractValue: contractVal,
      amountReceived: received,
      outstandingBalance: outstanding,
      netEarnings: received,
      paymentStatus: editingClient.paymentStatus,
      paymentMethod: editingClient.paymentMethod,
      notes: editingClient.notes
    });

    setEditingClient(null);
  };

  const handleDeleteClient = (client: Client) => {
    requestDelete({
      recordType: 'Client Workspace',
      recordName: client.name,
      recordSubtitle: `${client.industry} • Account Lead: ${client.accountManager}`,
      recordId: client.id,
      impactDetails: [
        'All associated projects, deliverables, tasks, invoices, payments, expenses, and meetings will safely move to the Recycle Bin together.',
        'Financial records for this client will be dynamically excluded from active ledger totals.',
        'You can restore the client and its complete relationship structure anytime within 10 days.'
      ],
      confirmLabel: 'Move Client to Recycle Bin',
      onConfirm: () => {
        deleteClient(client.id);
      }
    });
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="bg-white border border-[#E5E5E5] rounded p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-[#171717] tracking-tight">
            Client Master Workspaces & Partner Accounts
          </h2>
          <p className="text-xs text-[#737373] mt-0.5">
            Confirmed commercial terms, independent service deliverables, and project deadlines (Full CRUD for Admin & Chair)
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveModal('new-client')}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-[#171717] hover:bg-black text-white rounded text-xs font-medium transition-colors"
          >
            <Plus size={13} />
            <span>Add Client</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex items-center justify-between bg-white border border-[#E5E5E5] p-2 rounded text-xs">
        <div className="flex items-center gap-1.5">
          {['All', 'Active', 'Completed', 'Onboarding'].map((s) => (
            <button
              key={s}
              onClick={() => setFilterStatus(s)}
              className={`px-2.5 py-1 rounded text-xs font-medium transition-colors ${
                filterStatus === s ? 'bg-[#171717] text-white' : 'text-[#737373] hover:text-[#171717]'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
        <span className="text-[#737373] text-[11px]">
          Showing {filteredClients.length} verified {filteredClients.length === 1 ? 'client' : 'clients'}
        </span>
      </div>

      {/* Client Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {filteredClients.map((client) => {
          const clientProjects = projects.filter(p => p.clientId === client.id);
          const clientDeliverables = deliverables.filter(d => d.clientId === client.id);
          const isRHL = client.name.includes('Radiant Herb Luxe');
          const isVB = client.name.includes('V Beyond');
          const isKM = client.name.includes('Kathai');

          return (
            <div 
              key={client.id}
              className={`bg-white border rounded p-4 flex flex-col justify-between transition-all ${
                selectedClientId === client.id ? 'border-[#171717] ring-1 ring-[#171717]' : 'border-[#E5E5E5] hover:border-[#D4D4D8]'
              }`}
            >
              <div>
                {/* Client Header */}
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded bg-[#171717] text-white flex items-center justify-center font-bold text-sm">
                      {client.logo || client.name.substring(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <h3 className="font-semibold text-sm text-[#171717] leading-tight">
                        {client.name}
                      </h3>
                      <span className="text-[11px] text-[#737373]">{client.industry}</span>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <span className="text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded font-medium">
                      {client.status}
                    </span>
                    {client.paymentStatus && (
                      <span className={`text-[9px] px-1.5 py-0.2 rounded font-medium ${
                        client.paymentStatus === 'Paid Fully' ? 'bg-emerald-100 text-emerald-800' :
                        client.paymentStatus === 'Installment' ? 'bg-amber-100 text-amber-800' :
                        'bg-purple-100 text-purple-800'
                      }`}>
                        {client.paymentStatus}
                      </span>
                    )}
                  </div>
                </div>

                {/* Scope of Work Tags */}
                <div className="mb-3">
                  <div className="text-[10px] text-[#A3A3A3] font-semibold uppercase tracking-wider mb-1.5">
                    Contracted Services Tracked Independently ({client.scopeOfWork.length})
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {client.scopeOfWork.map((scope, idx) => (
                      <span 
                        key={idx}
                        className="text-[11px] bg-[#F4F4F5] text-[#525252] border border-[#E5E5E5] px-2 py-0.5 rounded"
                      >
                        {scope}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Commercial Financials Grid */}
                <div className="grid grid-cols-4 gap-2 py-2 px-2.5 bg-[#F4F4F5] rounded border border-[#E5E5E5] text-xs mb-3">
                  <div>
                    <div className="text-[9px] text-[#737373] uppercase font-semibold">Contract Value</div>
                    <div className="font-semibold text-[#171717] tabular-nums mt-0.5">
                      {formatCurrency(client.contractValue)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[9px] text-[#737373] uppercase font-semibold">Amount Received</div>
                    <div className="font-semibold text-[#15803D] tabular-nums mt-0.5">
                      {formatCurrency(client.amountReceived)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[9px] text-[#737373] uppercase font-semibold">Outstanding</div>
                    <div className={`font-semibold tabular-nums mt-0.5 ${client.outstandingBalance > 0 ? 'text-[#DC2626]' : 'text-[#737373]'}`}>
                      {formatCurrency(client.outstandingBalance)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[9px] text-[#737373] uppercase font-semibold">Net Earnings</div>
                    <div className="font-semibold text-[#171717] tabular-nums mt-0.5">
                      {formatCurrency(client.netEarnings)}
                    </div>
                  </div>
                </div>

                {/* Key Status Highlights */}
                {isRHL && (
                  <div className="p-2 bg-amber-50/70 border border-amber-200 rounded text-[11px] text-amber-900 space-y-1 mb-2.5">
                    <div className="font-semibold flex items-center gap-1">
                      <Calendar size={12} className="text-[#DC2626]" />
                      <span>Project Deadline: 30 November 2026</span>
                    </div>
                    <div>• Active services: Video Editing, Script Writing, Social Media, Posters, Web Redesign.</div>
                    <div>• Balance ₹5,000 due upon delivery. Logo outsourced to RHL for ₹500.</div>
                  </div>
                )}

                {isVB && (
                  <div className="p-2 bg-emerald-50/70 border border-emerald-200 rounded text-[11px] text-emerald-900 space-y-1 mb-2.5">
                    <div className="font-semibold flex items-center gap-1">
                      <CheckCircle size={12} className="text-emerald-700" />
                      <span>Website, Backend, Hosting & Social Media Setup Completed</span>
                    </div>
                    <div className="text-amber-800 font-medium">
                      • <b>Poster Designing</b> remains a pending deliverable in production.
                    </div>
                    <div className="text-[#525252]">
                      • Total Amount After Expenses: ₹2,390 (₹4,610 hosting & backend deducted).
                    </div>
                  </div>
                )}

                {isKM && (
                  <div className="p-2 bg-[#F4F4F5] border border-[#E5E5E5] rounded text-[11px] text-[#525252] space-y-0.5 mb-2.5">
                    <div className="font-semibold text-[#171717]">Per-Video Billing Model (5 Completed Videos)</div>
                    <div>• Video 1 (₹200), Video 2 (₹400), Video 3 (₹200), Video 4 (₹200), Video 5 (₹400).</div>
                    <div>• 100% payments settled via UPI (₹1,400 total).</div>
                  </div>
                )}

                {/* Account Details */}
                <div className="space-y-1 text-xs text-[#525252] pt-1">
                  <div className="flex items-center gap-2">
                    <User size={12} className="text-[#A3A3A3]" />
                    <span className="text-[#737373]">Account Manager:</span>
                    <span className="font-medium text-[#171717]">{client.accountManager}</span>
                  </div>
                  {client.paymentMethod && (
                    <div className="flex items-center gap-2">
                      <Receipt size={12} className="text-[#A3A3A3]" />
                      <span className="text-[#737373]">Payment Method:</span>
                      <span className="font-medium text-[#171717]">{client.paymentMethod}</span>
                    </div>
                  )}
                  {client.notes && (
                    <div className="text-[11px] text-[#737373] italic pt-1 border-t border-[#F4F4F5] mt-1.5">
                      &quot;{client.notes}&quot;
                    </div>
                  )}
                </div>
              </div>

              {/* Card Footer Actions */}
              <div className="mt-4 pt-3 border-t border-[#F4F4F5] flex items-center justify-between">
                <span className="text-[10px] text-[#A3A3A3]">
                  {clientDeliverables.length} Deliverables Tracked
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => setEditingClient(client)}
                    className="p-1 hover:bg-[#F4F4F5] text-[#525252] hover:text-[#171717] rounded border border-[#E5E5E5] text-xs flex items-center gap-1 px-2"
                    title="Edit Client"
                  >
                    <Edit2 size={11} />
                    <span>Edit</span>
                  </button>
                  <button
                    onClick={() => handleDeleteClient(client)}
                    className="p-1 hover:bg-rose-50 text-rose-600 rounded border border-rose-200 text-xs flex items-center gap-1 px-2"
                    title="Delete Client"
                  >
                    <Trash2 size={11} />
                    <span>Delete</span>
                  </button>
                  <button
                    onClick={() => {
                      setSelectedClientId(client.id);
                      setActiveTab('projects');
                    }}
                    className="px-2 py-1 bg-white hover:bg-[#F4F4F5] border border-[#E5E5E5] rounded text-[11px] font-medium text-[#171717] transition-colors"
                  >
                    Projects ({clientProjects.length})
                  </button>
                  <button
                    onClick={() => {
                      setSelectedClientId(client.id);
                      setActiveTab('deliverables');
                    }}
                    className="px-2 py-1 bg-[#171717] hover:bg-black text-white rounded text-[11px] font-medium transition-colors"
                  >
                    Deliverables
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Edit Client Modal */}
      {editingClient && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-[1px] z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-md border border-[#E5E5E5] shadow-2xl w-full max-w-md p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#F4F4F5]">
              <h3 className="font-bold text-sm text-[#171717]">Edit Client Details</h3>
              <button 
                onClick={() => setEditingClient(null)}
                className="text-[#737373] hover:text-[#171717] text-xs font-semibold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-3">
              <div>
                <label className="text-[11px] font-semibold text-[#737373] uppercase">Client Name</label>
                <input
                  type="text"
                  required
                  value={editingClient.name}
                  onChange={(e) => setEditingClient({ ...editingClient, name: e.target.value })}
                  className="w-full mt-1 bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs text-[#171717] focus:outline-none focus:border-[#171717]"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-[#737373] uppercase">Industry / Sector</label>
                <input
                  type="text"
                  required
                  value={editingClient.industry}
                  onChange={(e) => setEditingClient({ ...editingClient, industry: e.target.value })}
                  className="w-full mt-1 bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs text-[#171717] focus:outline-none focus:border-[#171717]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-[#737373] uppercase">Total Contract Value (₹)</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={editingClient.contractValue}
                    onChange={(e) => setEditingClient({ ...editingClient, contractValue: Number(e.target.value) })}
                    className="w-full mt-1 bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs text-[#171717] focus:outline-none focus:border-[#171717]"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-[#737373] uppercase">Amount Received (₹)</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={editingClient.amountReceived}
                    onChange={(e) => setEditingClient({ ...editingClient, amountReceived: Number(e.target.value) })}
                    className="w-full mt-1 bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs text-[#171717] focus:outline-none focus:border-[#171717]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-[#737373] uppercase">Payment Status</label>
                  <select
                    value={editingClient.paymentStatus || 'Installment'}
                    onChange={(e) => setEditingClient({ ...editingClient, paymentStatus: e.target.value as any })}
                    className="w-full mt-1 bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs text-[#171717] focus:outline-none focus:border-[#171717]"
                  >
                    <option value="Paid Fully">Paid Fully</option>
                    <option value="Installment">Installment</option>
                    <option value="Per-Video">Per-Video</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-[#737373] uppercase">Payment Method</label>
                  <input
                    type="text"
                    value={editingClient.paymentMethod || 'UPI'}
                    onChange={(e) => setEditingClient({ ...editingClient, paymentMethod: e.target.value })}
                    className="w-full mt-1 bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs text-[#171717] focus:outline-none focus:border-[#171717]"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-[#737373] uppercase">Operational Notes / Commercial Terms</label>
                <textarea
                  rows={2}
                  value={editingClient.notes || ''}
                  onChange={(e) => setEditingClient({ ...editingClient, notes: e.target.value })}
                  className="w-full mt-1 bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs text-[#171717] focus:outline-none focus:border-[#171717]"
                />
              </div>

              <div className="pt-3 border-t border-[#F4F4F5] flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingClient(null)}
                  className="px-3 py-1.5 bg-[#F4F4F5] text-[#737373] hover:text-[#171717] rounded text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3 py-1.5 bg-[#171717] text-white hover:bg-black rounded text-xs font-medium"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
