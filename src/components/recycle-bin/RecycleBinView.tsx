'use client';

import React, { useState } from 'react';
import { 
  Trash2, 
  RotateCcw, 
  AlertTriangle, 
  Search, 
  Filter, 
  Clock, 
  ShieldAlert, 
  FileText, 
  FolderKanban, 
  Users, 
  CheckSquare, 
  DollarSign, 
  Receipt, 
  TrendingDown, 
  LineChart, 
  Calendar, 
  Eye, 
  X, 
  CheckCircle, 
  ChevronLeft, 
  ChevronRight,
  Info,
  PhoneCall
} from 'lucide-react';
import { useAgency } from '@/context/AgencyContext';
import { RecycleBinItem, RecycleBinRecordType } from '@/types';
import { formatDate } from '@/lib/utils';

export const RecycleBinView: React.FC = () => {
  const { 
    recycleBin, 
    restoreRecycleBinItem, 
    permanentlyDeleteRecycleBinItem, 
    emptyRecycleBin, 
    requestDelete,
    isAdmin, 
    isChair 
  } = useAgency();

  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('All');
  const [timeFilter, setTimeFilter] = useState<string>('All');
  const [sortBy, setSortBy] = useState<'expiry' | 'deleted' | 'name' | 'type'>('deleted');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // Modals state
  const [selectedItemForDetails, setSelectedItemForDetails] = useState<RecycleBinItem | null>(null);
  const [itemToRestore, setItemToRestore] = useState<RecycleBinItem | null>(null);

  // Compute Days Remaining helper
  const getDaysRemainingInfo = (expiresAt: string) => {
    const diffMs = new Date(expiresAt).getTime() - Date.now();
    if (diffMs <= 0) return { days: 0, hours: 0, isExpired: true, text: 'Expired' };
    const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    
    if (days === 0) {
      return { days: 0, hours, isExpired: false, text: `${hours}h remaining`, urgent: true };
    }
    return { days, hours, isExpired: false, text: `${days}d ${hours}h left`, urgent: days <= 2 };
  };

  const getRecordTypeIcon = (type: RecycleBinRecordType) => {
    switch (type) {
      case 'Client':
        return <Users size={14} className="text-blue-600" />;
      case 'Project':
        return <FolderKanban size={14} className="text-purple-600" />;
      case 'Deliverable':
        return <FileText size={14} className="text-indigo-600" />;
      case 'Task':
        return <CheckSquare size={14} className="text-amber-600" />;
      case 'Invoice':
        return <Receipt size={14} className="text-emerald-600" />;
      case 'Transaction':
        return <DollarSign size={14} className="text-teal-600" />;
      case 'Expense':
        return <TrendingDown size={14} className="text-rose-600" />;
      case 'Investment':
        return <LineChart size={14} className="text-fuchsia-600" />;
      case 'Meeting':
        return <Calendar size={14} className="text-sky-600" />;
      case 'ColdCall':
        return <PhoneCall size={14} className="text-[#137333]" />;
      case 'Document':
        return <FileText size={14} className="text-amber-700" />;
      default:
        return <Trash2 size={14} className="text-neutral-500" />;
    }
  };

  // Filter and search
  const filteredItems = recycleBin.filter(item => {
    // Search
    const matchesSearch = 
      item.recordName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.originalLocation.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.deletedBy.toLowerCase().includes(searchQuery.toLowerCase());

    // Type filter
    const matchesType = typeFilter === 'All' || item.recordType === typeFilter;

    // Time filter
    let matchesTime = true;
    const itemDate = new Date(item.deletedAt).getTime();
    const now = Date.now();
    if (timeFilter === 'Today') {
      matchesTime = now - itemDate <= 24 * 60 * 60 * 1000;
    } else if (timeFilter === 'Past3Days') {
      matchesTime = now - itemDate <= 3 * 24 * 60 * 60 * 1000;
    } else if (timeFilter === 'Past7Days') {
      matchesTime = now - itemDate <= 7 * 24 * 60 * 60 * 1000;
    }

    return matchesSearch && matchesType && matchesTime;
  });

  // Sort
  const sortedItems = [...filteredItems].sort((a, b) => {
    let comparison = 0;
    if (sortBy === 'expiry') {
      comparison = new Date(a.expiresAt).getTime() - new Date(b.expiresAt).getTime();
    } else if (sortBy === 'deleted') {
      comparison = new Date(a.deletedAt).getTime() - new Date(b.deletedAt).getTime();
    } else if (sortBy === 'name') {
      comparison = a.recordName.localeCompare(b.recordName);
    } else if (sortBy === 'type') {
      comparison = a.recordType.localeCompare(b.recordType);
    }
    return sortOrder === 'asc' ? comparison : -comparison;
  });

  // Pagination
  const totalPages = Math.ceil(sortedItems.length / itemsPerPage) || 1;
  const paginatedItems = sortedItems.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const handleConfirmRestore = () => {
    if (!itemToRestore) return;
    restoreRecycleBinItem(itemToRestore.id);
    setItemToRestore(null);
  };

  const handleEmptyBinClick = () => {
    requestDelete({
      title: 'Empty Entire Recycle Bin?',
      recordType: 'All Recycle Bin Items',
      recordName: `${recycleBin.length} Soft-Deleted Records`,
      recordSubtitle: 'Agency Master Recycle Bin Archive',
      isPermanent: true,
      impactDetails: [
        'You are about to permanently purge all records currently held in the Recycle Bin.',
        'This action is irreversible and immediate. All soft-deleted records will be permanently wiped.'
      ],
      confirmLabel: 'Yes, Empty Entire Bin',
      onConfirm: () => emptyRecycleBin()
    });
  };

  const handlePermanentDeleteClick = (item: RecycleBinItem) => {
    requestDelete({
      recordType: item.recordType,
      recordName: item.recordName,
      recordSubtitle: `Original Location: ${item.originalLocation} • Deleted by: ${item.deletedBy}`,
      recordId: item.recordId,
      isPermanent: true,
      impactDetails: [
        'This item will be permanently wiped from the database and will no longer be recoverable.',
        item.recordType === 'Client' 
          ? 'All dependent records associated with this client will also be permanently purged.' 
          : 'All associated audit snapshots will be closed.'
      ],
      confirmLabel: 'Permanently Delete',
      onConfirm: () => permanentlyDeleteRecycleBinItem(item.id)
    });
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="bg-white border border-[#E5E5E5] rounded p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-700 flex-shrink-0 mt-0.5">
            <Trash2 size={18} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-[#171717] tracking-tight">
                Global Recycle Bin & Recovery System
              </h2>
              <span className="text-[10px] bg-rose-100 text-rose-800 font-medium px-2 py-0.5 rounded-full border border-rose-200">
                10-Day Safe Hold
              </span>
            </div>
            <p className="text-xs text-[#737373] mt-0.5">
              Soft-deleted clients, projects, deliverables, tasks, financial entries, and meetings remain fully recoverable for exactly 10 days before automated purge.
            </p>
          </div>
        </div>

        {isAdmin && recycleBin.length > 0 && (
          <button
            onClick={handleEmptyBinClick}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded text-xs font-medium transition-colors"
          >
            <Trash2 size={13} />
            <span>Empty Recycle Bin</span>
          </button>
        )}
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-white border border-[#E5E5E5] rounded p-3">
          <div className="text-[11px] font-medium text-[#737373]">Total Items in Bin</div>
          <div className="text-xl font-bold text-[#171717] mt-0.5">{recycleBin.length}</div>
          <div className="text-[10px] text-[#A3A3A3] mt-0.5">All recoverable items</div>
        </div>

        <div className="bg-white border border-[#E5E5E5] rounded p-3">
          <div className="text-[11px] font-medium text-[#737373]">Clients in Bin</div>
          <div className="text-xl font-bold text-blue-700 mt-0.5">
            {recycleBin.filter(b => b.recordType === 'Client').length}
          </div>
          <div className="text-[10px] text-[#A3A3A3] mt-0.5">Restores all linked projects & deliverables</div>
        </div>

        <div className="bg-white border border-[#E5E5E5] rounded p-3">
          <div className="text-[11px] font-medium text-[#737373]">Financial Records</div>
          <div className="text-xl font-bold text-emerald-700 mt-0.5">
            {recycleBin.filter(b => ['Invoice', 'Transaction', 'Expense', 'Investment'].includes(b.recordType)).length}
          </div>
          <div className="text-[10px] text-[#A3A3A3] mt-0.5">Excluded from active calculations</div>
        </div>

        <div className="bg-white border border-[#E5E5E5] rounded p-3">
          <div className="text-[11px] font-medium text-[#737373]">Expiring Within 48 Hours</div>
          <div className="text-xl font-bold text-rose-700 mt-0.5">
            {recycleBin.filter(b => {
              const diffMs = new Date(b.expiresAt).getTime() - Date.now();
              return diffMs > 0 && diffMs <= 48 * 60 * 60 * 1000;
            }).length}
          </div>
          <div className="text-[10px] text-[#A3A3A3] mt-0.5">Scheduled for permanent purge</div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white border border-[#E5E5E5] p-3 rounded text-xs space-y-2.5">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-2.5">
          {/* Search */}
          <div className="relative flex-1">
            <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#A3A3A3]" />
            <input
              type="text"
              placeholder="Search by record name, original location, deleted by..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full pl-8 pr-3 py-1.5 bg-[#F4F4F5] border border-[#E5E5E5] rounded text-xs focus:outline-none focus:border-[#171717]"
            />
          </div>

          {/* Record Type Dropdown */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
            <span className="text-[11px] text-[#737373] font-medium flex-shrink-0">Type:</span>
            {['All', 'Client', 'Project', 'Deliverable', 'Task', 'Meeting', 'Invoice', 'Expense', 'Document', 'ColdCall'].map(type => (
              <button
                key={type}
                onClick={() => {
                  setTypeFilter(type);
                  setCurrentPage(1);
                }}
                className={`px-2 py-1 rounded text-[11px] font-medium transition-colors whitespace-nowrap ${
                  typeFilter === type
                    ? 'bg-[#171717] text-white'
                    : 'bg-[#F4F4F5] text-[#525252] hover:bg-[#E5E5E5]'
                }`}
              >
                {type}
              </button>
            ))}
          </div>
        </div>

        {/* Second Row: Timeframe, Sort, and Status */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#F4F4F5] text-[11px] text-[#737373]">
          <div className="flex items-center gap-2">
            <span>Deleted Date:</span>
            <select
              value={timeFilter}
              onChange={(e) => {
                setTimeFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="px-2 py-0.5 bg-[#F4F4F5] border border-[#E5E5E5] rounded text-xs text-[#171717]"
            >
              <option value="All">All Time (Within 10 Days)</option>
              <option value="Today">Deleted Today</option>
              <option value="Past3Days">Past 3 Days</option>
              <option value="Past7Days">Past 7 Days</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span>Sort by:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="px-2 py-0.5 bg-[#F4F4F5] border border-[#E5E5E5] rounded text-xs text-[#171717]"
            >
              <option value="deleted">Deletion Date</option>
              <option value="expiry">Days Remaining</option>
              <option value="name">Record Name</option>
              <option value="type">Record Type</option>
            </select>
            <button
              onClick={() => setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc')}
              className="px-2 py-0.5 bg-[#F4F4F5] border border-[#E5E5E5] rounded font-medium text-[#171717] hover:bg-[#E5E5E5]"
            >
              {sortOrder === 'asc' ? 'Asc ↑' : 'Desc ↓'}
            </button>
          </div>
        </div>
      </div>

      {/* Main List Table */}
      <div className="bg-white border border-[#E5E5E5] rounded overflow-hidden">
        {paginatedItems.length === 0 ? (
          <div className="p-12 text-center">
            <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center justify-center mx-auto mb-3">
              <CheckCircle size={24} />
            </div>
            <h3 className="text-sm font-bold text-[#171717]">Recycle Bin is Empty</h3>
            <p className="text-xs text-[#737373] mt-1 max-w-md mx-auto">
              There are no deleted records currently in the 10-day retention queue. Any deleted clients, projects, or tasks will safely appear here for recovery.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#FAFAFA] border-b border-[#E5E5E5] text-[#737373] font-semibold text-[11px]">
                  <th className="py-2.5 px-3">Record Name</th>
                  <th className="py-2.5 px-3">Type</th>
                  <th className="py-2.5 px-3">Original Location</th>
                  <th className="py-2.5 px-3">Deleted By</th>
                  <th className="py-2.5 px-3">Deleted Date</th>
                  <th className="py-2.5 px-3">Retention / Expiry</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F4F4F5]">
                {paginatedItems.map((item) => {
                  const rem = getDaysRemainingInfo(item.expiresAt);
                  const isParentRecord = item.associatedItemIds && item.associatedItemIds.length > 0;

                  return (
                    <tr key={item.id} className="hover:bg-[#FAFAFA] transition-colors">
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2">
                          <div className="p-1.5 rounded bg-[#F4F4F5] border border-[#E5E5E5] flex-shrink-0">
                            {getRecordTypeIcon(item.recordType)}
                          </div>
                          <div className="min-w-0">
                            <div className="font-semibold text-[#171717] truncate max-w-[240px]">
                              {item.recordName}
                            </div>
                            {item.parentRecordId && (
                              <div className="text-[10px] text-[#A3A3A3] truncate">
                                Child of {item.parentRecordType}
                              </div>
                            )}
                            {isParentRecord && (
                              <span className="inline-block text-[9px] bg-purple-50 text-purple-700 px-1.5 py-0.2 rounded border border-purple-200 mt-0.5">
                                Cascaded: {item.associatedItemIds?.length} linked records
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-3">
                        <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-[#F4F4F5] text-[#525252] border border-[#E5E5E5]">
                          {item.recordType}
                        </span>
                      </td>

                      <td className="py-3 px-3 text-[#525252] truncate max-w-[180px]">
                        {item.originalLocation}
                      </td>

                      <td className="py-3 px-3 text-[#525252]">
                        <div className="font-medium text-[#171717]">{item.deletedBy}</div>
                      </td>

                      <td className="py-3 px-3 text-[#737373]">
                        <div>{formatDate(item.deletedAt)}</div>
                        <div className="text-[10px] text-[#A3A3A3]">
                          {new Date(item.deletedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </td>

                      <td className="py-3 px-3">
                        <div className="flex items-center gap-1.5">
                          <Clock size={12} className={rem.urgent ? 'text-rose-600' : 'text-amber-600'} />
                          <span className={`font-mono text-[11px] font-semibold px-1.5 py-0.5 rounded border ${
                            rem.urgent 
                              ? 'bg-rose-50 text-rose-700 border-rose-200' 
                              : 'bg-amber-50 text-amber-800 border-amber-200'
                          }`}>
                            {rem.text}
                          </span>
                        </div>
                        <div className="text-[10px] text-[#A3A3A3] mt-0.5">
                          Expires: {formatDate(item.expiresAt)}
                        </div>
                      </td>

                      <td className="py-3 px-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setSelectedItemForDetails(item)}
                            className="p-1 text-[#737373] hover:text-[#171717] hover:bg-[#F4F4F5] rounded border border-transparent hover:border-[#E5E5E5]"
                            title="View Record Snapshot"
                          >
                            <Eye size={13} />
                          </button>

                          {(isAdmin || isChair) && (
                            <button
                              onClick={() => setItemToRestore(item)}
                              className="flex items-center gap-1 px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded font-medium text-[11px] transition-colors"
                              title="Restore Record"
                            >
                              <RotateCcw size={12} />
                              <span>Restore</span>
                            </button>
                          )}

                          {(isAdmin || isChair) && (
                            <button
                              onClick={() => handlePermanentDeleteClick(item)}
                              className="p-1 text-rose-600 hover:text-rose-800 hover:bg-rose-50 rounded border border-transparent hover:border-rose-200 transition-colors"
                              title="Delete Permanently"
                            >
                              <Trash2 size={13} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination footer */}
        {totalPages > 1 && (
          <div className="p-3 border-t border-[#E5E5E5] bg-[#FAFAFA] flex items-center justify-between text-xs text-[#737373]">
            <div>
              Showing {(currentPage - 1) * itemsPerPage + 1} to {Math.min(currentPage * itemsPerPage, sortedItems.length)} of {sortedItems.length} records
            </div>
            <div className="flex items-center gap-1">
              <button
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                className="p-1 rounded border border-[#E5E5E5] bg-white disabled:opacity-40 hover:bg-[#F4F4F5]"
              >
                <ChevronLeft size={14} />
              </button>
              <span className="px-2 font-medium text-[#171717]">
                Page {currentPage} of {totalPages}
              </span>
              <button
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                className="p-1 rounded border border-[#E5E5E5] bg-white disabled:opacity-40 hover:bg-[#F4F4F5]"
              >
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Restore Confirmation Modal */}
      {itemToRestore && (
        <div 
          className="fixed inset-0 bg-black/50 backdrop-blur-[2px] z-50 flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => setItemToRestore(null)}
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
                <div className="w-9 h-9 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/80 flex items-center justify-center flex-shrink-0 shadow-xs">
                  <RotateCcw size={17} />
                </div>
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#171717]">
                    Restore {itemToRestore.recordType}?
                  </h3>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded border bg-emerald-50 text-emerald-800 border-emerald-200">
                      Active Operational Recovery
                    </span>
                    <span className="text-[11px] text-[#737373]">
                      Restores all links & balances
                    </span>
                  </div>
                </div>
              </div>

              <button
                onClick={() => setItemToRestore(null)}
                className="text-[#737373] hover:text-[#171717] hover:bg-[#F4F4F5] p-1 rounded transition-colors"
                title="Close dialog (Esc)"
              >
                <X size={15} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-4 space-y-3 text-xs">
              <div className="bg-[#F8F9FA] border border-[#E5E5E5] rounded p-3 space-y-1.5">
                <div className="flex items-center justify-between text-[10px]">
                  <span className="px-1.5 py-0.5 rounded bg-white text-[#525252] border border-[#E5E5E5] font-semibold uppercase tracking-wider">
                    {itemToRestore.recordType}
                  </span>
                  <span className="font-mono text-[#737373] text-[10px]">
                    ID: {itemToRestore.recordId}
                  </span>
                </div>
                <div className="font-bold text-[#171717] text-sm truncate">
                  {itemToRestore.recordName}
                </div>
                <div className="text-[11px] text-[#525252]">
                  Original Location: {itemToRestore.originalLocation}
                </div>
              </div>

              {itemToRestore.recordType === 'Client' ? (
                <div className="bg-emerald-50/70 border border-emerald-200 rounded p-3 text-xs text-emerald-950 space-y-2">
                  <div className="flex items-center gap-1.5 font-semibold text-emerald-900 text-[11px]">
                    <Info size={13} className="text-emerald-700 flex-shrink-0" />
                    <span>Cascaded Client Restoration:</span>
                  </div>
                  <p className="text-[11px] leading-relaxed">
                    Restoring this client will automatically restore all its associated projects, deliverables, tasks, invoices, payments, and meetings. All original relationships, metrics, and financial calculations will immediately return to their accurate values.
                  </p>
                </div>
              ) : (
                <div className="bg-emerald-50/70 border border-emerald-200 rounded p-3 text-xs text-emerald-950 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-semibold text-emerald-900 text-[11px]">
                    <Info size={13} className="text-emerald-700 flex-shrink-0" />
                    <span>Safe Operational Recovery:</span>
                  </div>
                  <p className="text-[11px] leading-relaxed">
                    This item will return to active dashboards, reports, and calculations immediately.
                  </p>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-3 px-4 border-t border-[#E5E5E5] bg-[#FAFAFA] flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setItemToRestore(null)}
                className="px-3 py-1.5 border border-[#E5E5E5] bg-white text-[#525252] hover:bg-[#F4F4F5] hover:text-[#171717] rounded text-xs font-medium transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmRestore}
                autoFocus
                className="px-3.5 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded text-xs font-semibold shadow-xs transition-colors flex items-center gap-1.5"
              >
                <RotateCcw size={13} />
                <span>Confirm Restore</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Record Snapshot Details Modal */}
      {selectedItemForDetails && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-lg border border-[#E5E5E5] shadow-2xl max-w-lg w-full p-5 space-y-4 max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-[#E5E5E5] pb-3">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded bg-[#F4F4F5] border border-[#E5E5E5]">
                  {getRecordTypeIcon(selectedItemForDetails.recordType)}
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#171717]">
                    {selectedItemForDetails.recordName}
                  </h3>
                  <div className="text-[10px] text-[#737373]">
                    {selectedItemForDetails.recordType} • Deleted by {selectedItemForDetails.deletedBy}
                  </div>
                </div>
              </div>
              <button
                onClick={() => setSelectedItemForDetails(null)}
                className="text-[#737373] hover:text-[#171717] p-1"
              >
                <X size={16} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2 p-2.5 bg-[#FAFAFA] rounded border border-[#E5E5E5] text-[11px]">
                <div>
                  <span className="text-[#737373]">Record ID:</span>
                  <div className="font-mono text-[#171717]">{selectedItemForDetails.recordId}</div>
                </div>
                <div>
                  <span className="text-[#737373]">Original Location:</span>
                  <div className="font-medium text-[#171717]">{selectedItemForDetails.originalLocation}</div>
                </div>
                <div>
                  <span className="text-[#737373]">Deleted Timestamp:</span>
                  <div className="font-medium text-[#171717]">{new Date(selectedItemForDetails.deletedAt).toLocaleString()}</div>
                </div>
                <div>
                  <span className="text-[#737373]">Purge Expiry Date:</span>
                  <div className="font-medium text-[#171717]">{new Date(selectedItemForDetails.expiresAt).toLocaleString()}</div>
                </div>
              </div>

              <div>
                <div className="font-semibold text-[#171717] mb-1">Original Record JSON Snapshot:</div>
                <pre className="p-3 bg-[#171717] text-emerald-400 rounded text-[10px] font-mono overflow-x-auto max-h-56 leading-relaxed">
                  {JSON.stringify(selectedItemForDetails.originalData, null, 2)}
                </pre>
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-[#E5E5E5]">
              <span className="text-[11px] text-[#737373]">
                Safe retention guaranteed for 10 full days from deletion.
              </span>
              <button
                onClick={() => setSelectedItemForDetails(null)}
                className="px-3 py-1.5 bg-[#171717] text-white hover:bg-black rounded text-xs font-medium"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

