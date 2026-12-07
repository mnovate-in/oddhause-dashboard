'use client';

import React, { useState } from 'react';
import { 
  Download, 
  Search, 
  Plus, 
  Receipt,
  CheckCircle,
  HelpCircle,
  AlertCircle,
  Trash2,
  Edit2,
  X
} from 'lucide-react';
import { useAgency } from '@/context/AgencyContext';
import { formatCurrency, formatDate } from '@/lib/utils';
import { normalizeDateString } from '@/lib/csv';
import { Transaction } from '@/types';

export const TransactionsTable: React.FC = () => {
  const { 
    transactions, 
    updateTransaction, 
    deleteTransaction, 
    requestDelete,
    exportTransactionsToCSV, 
    setActiveModal 
  } = useAgency();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [editingTxn, setEditingTxn] = useState<Transaction | null>(null);

  const filtered = transactions.filter(t => {
    const matchesSearch = 
      t.id.toLowerCase().includes(search.toLowerCase()) ||
      t.clientOrVendor.toLowerCase().includes(search.toLowerCase()) ||
      (t.paidBy && t.paidBy.toLowerCase().includes(search.toLowerCase())) ||
      (t.serviceProvided && t.serviceProvided.toLowerCase().includes(search.toLowerCase())) ||
      (t.notes && t.notes.toLowerCase().includes(search.toLowerCase()));
    
    const matchesStatus = statusFilter === 'All' || t.status === statusFilter || t.paymentStatus === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingTxn) {
      const received = editingTxn.paymentReceived !== undefined
        ? Number(editingTxn.paymentReceived) || 0
        : Number(editingTxn.amount) || 0;
      const projVal = editingTxn.projectValue !== undefined
        ? Number(editingTxn.projectValue) || 0
        : received;
      const due = editingTxn.dueAmount !== undefined
        ? Number(editingTxn.dueAmount) || 0
        : Math.max(0, projVal - received);
      const afterExpenses = editingTxn.totalAmountAfterExpenses !== undefined
        ? Number(editingTxn.totalAmountAfterExpenses) || 0
        : received;

      updateTransaction(editingTxn.id, {
        date: editingTxn.date,
        clientOrVendor: editingTxn.clientOrVendor,
        paidBy: editingTxn.paidBy,
        serviceProvided: editingTxn.serviceProvided,
        projectValue: projVal,
        paymentReceived: received,
        amount: received,
        paymentStatus: editingTxn.paymentStatus,
        paymentMethod: editingTxn.paymentMethod,
        dueAmount: due,
        status: editingTxn.status,
        totalAmountAfterExpenses: afterExpenses,
        notes: editingTxn.notes,
        description: editingTxn.serviceProvided || editingTxn.description
      });
      setEditingTxn(null);
    }
  };

  return (
    <div className="bg-white border border-[#E5E5E5] rounded p-4">
      {/* Table Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#F4F4F5]">
        <div>
          <h3 className="text-xs font-semibold text-[#171717] uppercase tracking-wider">
            Income Tracker & Production Ledger (Image 1 Source of Truth)
          </h3>
          <p className="text-[11px] text-[#737373] mt-0.5">
            Verified client ledger: Project values, UPI collections, due amounts, and net balances after expenses
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2">
          <button
            onClick={exportTransactionsToCSV}
            className="flex items-center gap-1.5 px-2.5 py-1.5 bg-white hover:bg-[#F4F4F5] border border-[#E5E5E5] text-[#171717] rounded text-[11px] font-medium transition-colors"
          >
            <Download size={12} />
            <span>Export CSV</span>
          </button>
          <button
            onClick={() => setActiveModal('new-transaction')}
            className="flex items-center gap-1.5 px-2.5 py-1.5 bg-[#171717] hover:bg-black text-white rounded text-[11px] font-medium transition-colors"
          >
            <Plus size={12} />
            <span>Record Entry</span>
          </button>
        </div>
      </div>

      {/* Search and Filters Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 py-3 text-xs">
        <div className="flex items-center gap-2 bg-[#F4F4F5] px-2.5 py-1 rounded border border-[#E5E5E5] w-full sm:w-72">
          <Search size={12} className="text-[#A3A3A3]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search company, payer, service, notes..."
            className="bg-transparent text-[11px] text-[#171717] focus:outline-none w-full"
          />
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-2 text-[11px]">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-[#F4F4F5] border border-[#E5E5E5] rounded px-2 py-1 text-[11px] text-[#171717] focus:outline-none"
          >
            <option value="All">All Statuses ({transactions.length})</option>
            <option value="Completed">Completed ({transactions.filter(t => t.status === 'Completed').length})</option>
            <option value="In progress">In progress ({transactions.filter(t => t.status === 'In progress').length})</option>
            <option value="Paid Fully">Paid Fully ({transactions.filter(t => t.paymentStatus === 'Paid Fully').length})</option>
            <option value="Installment">Installment ({transactions.filter(t => t.paymentStatus === 'Installment').length})</option>
          </select>
        </div>
      </div>

      {/* Transactions Table - Image 1 Exact Column Replication */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-[#E5E5E5] text-[10px] uppercase text-[#737373] font-semibold tracking-wider bg-[#FAFAFA]">
              <th className="py-2 px-3 font-semibold">S.No</th>
              <th className="py-2 px-3 font-semibold">Date</th>
              <th className="py-2 px-3 font-semibold">Company/Brand Name</th>
              <th className="py-2 px-3 font-semibold">Paid By</th>
              <th className="py-2 px-3 font-semibold">Service Provided</th>
              <th className="py-2 px-3 font-semibold text-right">Project Value (₹)</th>
              <th className="py-2 px-3 font-semibold text-right">Payment Received (₹)</th>
              <th className="py-2 px-3 font-semibold">Payment Status</th>
              <th className="py-2 px-3 font-semibold">Method</th>
              <th className="py-2 px-3 font-semibold text-right">Due Amount (₹)</th>
              <th className="py-2 px-3 font-semibold">Status</th>
              <th className="py-2 px-3 font-semibold">Notes</th>
              <th className="py-2 px-3 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F4F4F5]">
            {filtered.map((t, index) => {
              return (
                <tr 
                  key={t.id} 
                  className="hover:bg-[#FAFAFA] transition-colors"
                >
                  {/* S.No */}
                  <td className="py-2.5 px-3 text-[#737373] tabular-nums text-[11px]">
                    {index + 1}
                  </td>

                  {/* Date */}
                  <td className="py-2.5 px-3 text-[#525252] tabular-nums whitespace-nowrap text-[11px]">
                    {t.date ? formatDate(t.date) : '—'}
                  </td>

                  {/* Company / Brand Name */}
                  <td className="py-2.5 px-3 font-bold text-[#171717] whitespace-nowrap text-[11px]">
                    {t.clientOrVendor}
                  </td>

                  {/* Paid By */}
                  <td className="py-2.5 px-3 text-[#525252] text-[11px] whitespace-nowrap font-medium">
                    {t.paidBy || '—'}
                  </td>

                  {/* Service Provided */}
                  <td className="py-2.5 px-3 text-[#171717] text-[11px] whitespace-nowrap">
                    {t.serviceProvided || t.description}
                  </td>

                  {/* Project Value */}
                  <td className="py-2.5 px-3 text-right font-semibold tabular-nums whitespace-nowrap">
                    {formatCurrency(t.projectValue || t.amount)}
                  </td>

                  {/* Payment Received */}
                  <td className="py-2.5 px-3 text-right font-bold text-[#15803D] tabular-nums whitespace-nowrap">
                    {formatCurrency(t.paymentReceived !== undefined ? t.paymentReceived : t.amount)}
                  </td>

                  {/* Payment Status */}
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold border ${
                      (t.paymentStatus === 'Paid Fully' || (!t.paymentStatus && t.status === 'Completed'))
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                        : 'bg-amber-100 text-amber-900 border-amber-300'
                    }`}>
                      {t.paymentStatus || (t.status === 'Completed' ? 'Paid Fully' : 'Installment')}
                    </span>
                  </td>

                  {/* Payment Method */}
                  <td className="py-2.5 px-3 font-mono text-[11px] text-[#525252]">
                    {t.paymentMethod || 'UPI'}
                  </td>

                  {/* Due Amount */}
                  <td className="py-2.5 px-3 text-right font-semibold tabular-nums whitespace-nowrap">
                    <span className={(t.dueAmount && t.dueAmount > 0) ? 'text-[#DC2626]' : 'text-[#737373]'}>
                      {formatCurrency(t.dueAmount || 0)}
                    </span>
                  </td>

                  {/* Status */}
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium border ${
                      t.status === 'Completed'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-amber-50 text-amber-800 border-amber-200'
                    }`}>
                      {t.status}
                    </span>
                  </td>

                  {/* Notes */}
                  <td className="py-2.5 px-3 text-[#525252] text-[11px] max-w-xs truncate" title={t.notes}>
                    {t.notes || '—'}
                  </td>

                  {/* Actions */}
                  <td className="py-2.5 px-3 text-right space-x-1 whitespace-nowrap">
                    <button
                      onClick={() => setEditingTxn({
                        ...t,
                        date: normalizeDateString(t.date, new Date().toISOString().split('T')[0]),
                      })}
                      className="px-2 py-0.5 bg-neutral-100 hover:bg-neutral-200 text-[#171717] rounded text-[10px] font-medium"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => {
                        requestDelete({
                          recordType: 'Ledger Transaction',
                          recordName: `${t.clientOrVendor} — ₹${(Number(t.amount) || 0).toLocaleString('en-IN')}`,
                          recordSubtitle: `Category: ${t.category} • Method: ${t.paymentMethod || 'UPI'} • Date: ${t.date}`,
                          recordId: t.id,
                          impactDetails: [
                            'Total agency income, cash in hand, and treasury balances will dynamically recalculate.',
                            'Safely held in the Recycle Bin for 10 days with full restoration capability.'
                          ],
                          confirmLabel: 'Move Transaction to Recycle Bin',
                          onConfirm: () => {
                            deleteTransaction(t.id);
                          }
                        });
                      }}
                      className="px-2 py-0.5 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded text-[10px] font-medium"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Edit Transaction Modal */}
      {editingTxn && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-[1px] z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-md border border-[#E5E5E5] shadow-2xl w-full max-w-lg p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#F4F4F5]">
              <h3 className="font-bold text-sm text-[#171717]">Edit Income Entry</h3>
              <button 
                onClick={() => setEditingTxn(null)}
                className="text-[#737373] hover:text-[#171717] text-xs font-semibold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-3">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-[#737373] uppercase">Company/Brand Name</label>
                  <input
                    type="text"
                    required
                    value={editingTxn.clientOrVendor}
                    onChange={(e) => setEditingTxn({ ...editingTxn, clientOrVendor: e.target.value })}
                    className="w-full mt-1 bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs text-[#171717] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-[#737373] uppercase">Paid By</label>
                  <input
                    type="text"
                    placeholder="Enter payer name"
                    value={editingTxn.paidBy || ''}
                    onChange={(e) => setEditingTxn({ ...editingTxn, paidBy: e.target.value })}
                    className="w-full mt-1 bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs text-[#171717] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-[#737373] uppercase">Date</label>
                  <input
                    type="date"
                    required
                    value={normalizeDateString(editingTxn.date, '')}
                    onChange={(e) => setEditingTxn({ ...editingTxn, date: e.target.value })}
                    className="w-full mt-1 bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs text-[#171717] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-[#737373] uppercase">Service Provided</label>
                <input
                  type="text"
                  required
                  value={editingTxn.serviceProvided || editingTxn.description}
                  onChange={(e) => setEditingTxn({ ...editingTxn, serviceProvided: e.target.value, description: e.target.value })}
                  className="w-full mt-1 bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs text-[#171717] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="text-[11px] font-semibold text-[#737373] uppercase">Project Value (₹)</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={editingTxn.projectValue || editingTxn.amount}
                    onChange={(e) => {
                      const pVal = Number(e.target.value);
                      const rec = Number(editingTxn.paymentReceived !== undefined ? editingTxn.paymentReceived : editingTxn.amount) || 0;
                      const due = Math.max(0, pVal - rec);
                      setEditingTxn({ 
                        ...editingTxn, 
                        projectValue: pVal, 
                        dueAmount: due,
                        paymentStatus: due === 0 ? 'Paid Fully' : 'Installment'
                      });
                    }}
                    className="w-full mt-1 bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs text-[#171717] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-[#737373] uppercase">Payment Received (₹)</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={editingTxn.paymentReceived !== undefined ? editingTxn.paymentReceived : editingTxn.amount}
                    onChange={(e) => {
                      const rec = Number(e.target.value);
                      const pVal = Number(editingTxn.projectValue) || rec;
                      const due = Math.max(0, pVal - rec);
                      setEditingTxn({ 
                        ...editingTxn, 
                        paymentReceived: rec, 
                        amount: rec, 
                        dueAmount: due,
                        paymentStatus: due === 0 ? 'Paid Fully' : 'Installment'
                      });
                    }}
                    className="w-full mt-1 bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs text-[#171717] focus:outline-none font-bold text-emerald-800"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-[#737373] uppercase">Due Amount (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={editingTxn.dueAmount || 0}
                    onChange={(e) => setEditingTxn({ ...editingTxn, dueAmount: Number(e.target.value) })}
                    className="w-full mt-1 bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs text-[#171717] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-4 gap-2">
                <div>
                  <label className="text-[11px] font-semibold text-[#737373] uppercase">Payment Method</label>
                  <select
                    value={editingTxn.paymentMethod || 'UPI'}
                    onChange={(e) => setEditingTxn({ ...editingTxn, paymentMethod: e.target.value as any })}
                    className="w-full mt-1 bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs text-[#171717] focus:outline-none"
                  >
                    <option value="UPI">UPI</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="Wire Transfer">Wire Transfer</option>
                    <option value="Card">Card</option>
                    <option value="Cash">Cash</option>
                    <option value="Cheque">Cheque</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-[#737373] uppercase">Payment Status</label>
                  <select
                    value={editingTxn.paymentStatus || 'Paid Fully'}
                    onChange={(e) => setEditingTxn({ ...editingTxn, paymentStatus: e.target.value })}
                    className="w-full mt-1 bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs text-[#171717] focus:outline-none"
                  >
                    <option value="Paid Fully">Paid Fully</option>
                    <option value="Installment">Installment</option>
                    <option value="Advance Received">Advance Received</option>
                    <option value="Pending">Pending</option>
                    <option value="Verified">Verified</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-[#737373] uppercase">Operational Status</label>
                  <select
                    value={editingTxn.status}
                    onChange={(e) => setEditingTxn({ ...editingTxn, status: e.target.value as any })}
                    className="w-full mt-1 bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs text-[#171717] focus:outline-none"
                  >
                    <option value="Completed">Completed</option>
                    <option value="In progress">In progress</option>
                    <option value="Pending">Pending</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-[#737373] uppercase">After Expenses (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={editingTxn.totalAmountAfterExpenses !== undefined ? editingTxn.totalAmountAfterExpenses : editingTxn.amount}
                    onChange={(e) => setEditingTxn({ ...editingTxn, totalAmountAfterExpenses: Number(e.target.value) })}
                    className="w-full mt-1 bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs text-[#171717] focus:outline-none font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-[#737373] uppercase">Notes</label>
                <textarea
                  rows={2}
                  value={editingTxn.notes || ''}
                  onChange={(e) => setEditingTxn({ ...editingTxn, notes: e.target.value })}
                  className="w-full mt-1 bg-[#F4F4F5] border border-[#E5E5E5] rounded p-2 text-xs text-[#171717] focus:outline-none"
                />
              </div>

              <div className="pt-3 border-t border-[#F4F4F5] flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingTxn(null)}
                  className="px-3 py-1.5 bg-[#F4F4F5] text-[#737373] hover:text-[#171717] rounded text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3 py-1.5 bg-[#171717] text-white hover:bg-black rounded text-xs font-medium"
                >
                  Save Entry
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
