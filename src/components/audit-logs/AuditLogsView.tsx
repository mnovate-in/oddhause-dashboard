'use client';

import React, { useState, useMemo } from 'react';
import { 
  ShieldCheck, 
  ShieldAlert, 
  Download, 
  Search, 
  Filter, 
  X, 
  ChevronLeft, 
  ChevronRight, 
  Eye, 
  Clock, 
  Calendar, 
  User, 
  FileText, 
  Layers, 
  ArrowRight, 
  Activity,
  AlertTriangle,
  RefreshCw,
  Database,
  Lock
} from 'lucide-react';
import { useAgency } from '@/context/AgencyContext';
import { AuditLogEntry, AuditModule, AuditActionType, UserRole } from '@/types';

export const AuditLogsView: React.FC = () => {
  const { 
    auditLogs, 
    exportAuditLogsToCSV, 
    isAdmin, 
    isChair,
    currentUser 
  } = useAgency();

  // Role Protection check: Super Admin and Chairs only
  const hasAccess = isAdmin || isChair;

  // Filter States
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedModule, setSelectedModule] = useState<string>('ALL');
  const [selectedAction, setSelectedAction] = useState<string>('ALL');
  const [selectedRole, setSelectedRole] = useState<string>('ALL');
  const [dateFilter, setDateFilter] = useState<'ALL' | 'TODAY' | '7DAYS' | '30DAYS'>('ALL');
  const [sortBy, setSortBy] = useState<'timestamp_desc' | 'timestamp_asc'>('timestamp_desc');

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(15);

  // Selected Log for Details Modal
  const [selectedEntry, setSelectedEntry] = useState<AuditLogEntry | null>(null);

  // Filter Logic
  const filteredLogs = useMemo(() => {
    let result = [...auditLogs];

    // Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(log => 
        log.recordName?.toLowerCase().includes(q) ||
        log.userName?.toLowerCase().includes(q) ||
        log.userEmail?.toLowerCase().includes(q) ||
        log.description?.toLowerCase().includes(q) ||
        log.recordId?.toLowerCase().includes(q) ||
        log.module?.toLowerCase().includes(q) ||
        (log.actionType || log.action)?.toLowerCase().includes(q)
      );
    }

    // Module
    if (selectedModule !== 'ALL') {
      result = result.filter(log => log.module === selectedModule);
    }

    // Action
    if (selectedAction !== 'ALL') {
      result = result.filter(log => (log.actionType || log.action) === selectedAction);
    }

    // Role
    if (selectedRole !== 'ALL') {
      result = result.filter(log => log.userRole === selectedRole);
    }

    // Date range
    if (dateFilter !== 'ALL') {
      const now = new Date();
      result = result.filter(log => {
        const logDate = new Date(log.timestamp);
        const diffMs = now.getTime() - logDate.getTime();
        const diffDays = diffMs / (1000 * 60 * 60 * 24);

        if (dateFilter === 'TODAY') {
          return logDate.toDateString() === now.toDateString();
        } else if (dateFilter === '7DAYS') {
          return diffDays <= 7;
        } else if (dateFilter === '30DAYS') {
          return diffDays <= 30;
        }
        return true;
      });
    }

    // Sort
    result.sort((a, b) => {
      const timeA = new Date(a.timestamp).getTime();
      const timeB = new Date(b.timestamp).getTime();
      return sortBy === 'timestamp_desc' ? timeB - timeA : timeA - timeB;
    });

    return result;
  }, [auditLogs, searchQuery, selectedModule, selectedAction, selectedRole, dateFilter, sortBy]);

  // Pagination math
  const totalPages = Math.ceil(filteredLogs.length / itemsPerPage) || 1;
  const paginatedLogs = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredLogs.slice(start, start + itemsPerPage);
  }, [filteredLogs, currentPage, itemsPerPage]);

  // Statistics
  const stats = useMemo(() => {
    const total = auditLogs.length;
    const now = new Date();
    const today = auditLogs.filter(l => new Date(l.timestamp).toDateString() === now.toDateString()).length;
    const highImpact = auditLogs.filter(l => {
      const act = l.actionType || l.action;
      return act === 'DELETE' || act === 'PERMANENT_DELETE' || act === 'ROLE_CHANGE' || act === 'RESTORE';
    }).length;
    const uniqueActors = new Set(auditLogs.map(l => l.userEmail)).size;
    return { total, today, highImpact, uniqueActors };
  }, [auditLogs]);

  // Format Helper
  const formatDateTime = (iso: string) => {
    try {
      const d = new Date(iso);
      return {
        date: d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
        time: d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      };
    } catch {
      return { date: iso, time: '' };
    }
  };

  // Action Badge Helper
  const renderActionBadge = (action: AuditActionType) => {
    switch (action) {
      case 'CREATE':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">CREATE</span>;
      case 'UPDATE':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">UPDATE</span>;
      case 'STATUS_CHANGE':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">STATUS CHG</span>;
      case 'DELETE':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">DELETE (SOFT)</span>;
      case 'RESTORE':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-teal-50 text-teal-700 border border-teal-200">RESTORE</span>;
      case 'PERMANENT_DELETE':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-red-950 text-red-200 border border-red-800">PERMANENT DELETE</span>;
      case 'ROLE_CHANGE':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200">ROLE CHG</span>;
      case 'CONVERT':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">CONVERT</span>;
      case 'DISPATCH':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-cyan-50 text-cyan-700 border border-cyan-200">DISPATCH</span>;
      case 'EXPORT':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-neutral-100 text-neutral-700 border border-neutral-300">EXPORT</span>;
      default:
        return <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-neutral-100 text-neutral-600">{action}</span>;
    }
  };

  // Module Badge Helper
  const renderModuleBadge = (module: AuditModule) => {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium bg-[#F4F4F5] text-[#374151] border border-[#E5E5E5]">
        {module}
      </span>
    );
  };

  // Role Badge Helper
  const renderRoleBadge = (role: UserRole) => {
    if (role === 'SUPER_ADMIN') {
      return <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-neutral-900 text-white tracking-wider">ADMIN</span>;
    }
    if (role === 'CHAIR') {
      return <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-purple-100 text-purple-800 border border-purple-200">CHAIR</span>;
    }
    return <span className="px-1.5 py-0.2 rounded text-[9px] font-medium bg-neutral-100 text-neutral-600">EMPLOYEE</span>;
  };

  // Reset all filters
  const resetFilters = () => {
    setSearchQuery('');
    setSelectedModule('ALL');
    setSelectedAction('ALL');
    setSelectedRole('ALL');
    setDateFilter('ALL');
    setCurrentPage(1);
  };

  const hasActiveFilters = searchQuery || selectedModule !== 'ALL' || selectedAction !== 'ALL' || selectedRole !== 'ALL' || dateFilter !== 'ALL';

  // Access Denied Screen
  if (!hasAccess) {
    return (
      <div className="bg-white border border-[#E5E5E5] rounded-lg p-10 text-center max-w-xl mx-auto my-12 shadow-sm">
        <div className="w-12 h-12 bg-rose-50 text-rose-600 rounded-full flex items-center justify-center mx-auto mb-4 border border-rose-200">
          <ShieldAlert size={24} />
        </div>
        <h2 className="text-base font-bold text-[#171717] mb-2">Restricted Compliance Log</h2>
        <p className="text-xs text-[#737373] leading-relaxed mb-6">
          Access to the ODDHAUSE OS Activity Audit Log is restricted to Super Administrators and Chair members only.
          Employee accounts are not permitted to inspect or export compliance history.
        </p>
        <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-[#F4F4F5] rounded text-xs text-[#525252] font-mono border border-[#E5E5E5]">
          <Lock size={13} />
          Current Role: {currentUser.role}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Top Banner / Header */}
      <div className="bg-white border border-[#E5E5E5] rounded-md p-4 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-base font-bold text-[#171717]">Activity Audit Log</h1>
            <span className="flex items-center gap-1 px-2 py-0.5 bg-emerald-50 text-emerald-800 text-[10px] font-semibold rounded border border-emerald-200">
              <ShieldCheck size={11} className="text-emerald-700" />
              IMMUTABLE TRAIL
            </span>
            <span className="px-2 py-0.5 bg-[#F4F4F5] text-[#737373] text-[10px] font-mono rounded border border-[#E5E5E5]">
              READ-ONLY
            </span>
          </div>
          <p className="text-xs text-[#737373] mt-1">
            Complete, non-destructive audit records of record creation, modification, status changes, soft-deletions, and restorations.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={exportAuditLogsToCSV}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-[#F4F4F5] text-[#171717] border border-[#E5E5E5] rounded text-xs font-medium transition-colors shadow-sm"
            title="Export filtered audit logs to CSV"
          >
            <Download size={13} />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* KPI Stats Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-white border border-[#E5E5E5] rounded p-3 shadow-sm">
          <div className="text-[11px] text-[#737373] font-medium flex items-center justify-between">
            <span>Total Events</span>
            <Activity size={14} className="text-[#A3A3A3]" />
          </div>
          <div className="text-xl font-bold text-[#171717] mt-1 font-mono">{stats.total}</div>
          <div className="text-[10px] text-[#A3A3A3] mt-0.5">Persisted compliance records</div>
        </div>

        <div className="bg-white border border-[#E5E5E5] rounded p-3 shadow-sm">
          <div className="text-[11px] text-[#737373] font-medium flex items-center justify-between">
            <span>Events Today</span>
            <Clock size={14} className="text-blue-500" />
          </div>
          <div className="text-xl font-bold text-[#171717] mt-1 font-mono">{stats.today}</div>
          <div className="text-[10px] text-blue-600 mt-0.5">Logged in current session / day</div>
        </div>

        <div className="bg-white border border-[#E5E5E5] rounded p-3 shadow-sm">
          <div className="text-[11px] text-[#737373] font-medium flex items-center justify-between">
            <span>High-Impact Actions</span>
            <AlertTriangle size={14} className="text-rose-500" />
          </div>
          <div className="text-xl font-bold text-rose-700 mt-1 font-mono">{stats.highImpact}</div>
          <div className="text-[10px] text-[#A3A3A3] mt-0.5">Deletions, purges & role changes</div>
        </div>

        <div className="bg-white border border-[#E5E5E5] rounded p-3 shadow-sm">
          <div className="text-[11px] text-[#737373] font-medium flex items-center justify-between">
            <span>Active Operators</span>
            <User size={14} className="text-purple-500" />
          </div>
          <div className="text-xl font-bold text-[#171717] mt-1 font-mono">{stats.uniqueActors}</div>
          <div className="text-[10px] text-[#A3A3A3] mt-0.5">Unique team members logged</div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white border border-[#E5E5E5] rounded-md p-3 shadow-sm space-y-2.5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
          {/* Search Box */}
          <div className="relative flex-1">
            <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#A3A3A3]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
              placeholder="Search by user, description, record name, ID, or action..."
              className="w-full pl-8 pr-3 py-1.5 bg-[#FAFAFA] border border-[#E5E5E5] rounded text-xs text-[#171717] focus:outline-none focus:border-[#171717] transition-colors"
            />
            {searchQuery && (
              <button 
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#A3A3A3] hover:text-[#171717]"
              >
                <X size={12} />
              </button>
            )}
          </div>

          {/* Quick Filters */}
          <div className="flex items-center gap-2 flex-wrap">
            {/* Module Filter */}
            <select
              value={selectedModule}
              onChange={(e) => { setSelectedModule(e.target.value); setCurrentPage(1); }}
              className="text-xs bg-white border border-[#E5E5E5] rounded px-2.5 py-1.5 text-[#171717] focus:outline-none focus:border-[#171717]"
            >
              <option value="ALL">All Modules</option>
              <option value="Cold Calls">Cold Calls</option>
              <option value="Clients">Clients</option>
              <option value="Projects">Projects</option>
              <option value="Deliverables">Deliverables</option>
              <option value="Tasks">Tasks</option>
              <option value="Meetings">Meetings</option>
              <option value="Invoices">Invoices</option>
              <option value="Expenses">Expenses</option>
              <option value="Transactions">Transactions</option>
              <option value="Investments">Investments</option>
              <option value="Recycle Bin">Recycle Bin</option>
              <option value="Roles">Roles</option>
              <option value="Employees">Employees</option>
              <option value="Settings">Settings</option>
              <option value="Backups">Backups</option>
            </select>

            {/* Action Filter */}
            <select
              value={selectedAction}
              onChange={(e) => { setSelectedAction(e.target.value); setCurrentPage(1); }}
              className="text-xs bg-white border border-[#E5E5E5] rounded px-2.5 py-1.5 text-[#171717] focus:outline-none focus:border-[#171717]"
            >
              <option value="ALL">All Actions</option>
              <option value="CREATE">CREATE</option>
              <option value="UPDATE">UPDATE</option>
              <option value="STATUS_CHANGE">STATUS_CHANGE</option>
              <option value="DELETE">DELETE</option>
              <option value="RESTORE">RESTORE</option>
              <option value="PERMANENT_DELETE">PERMANENT DELETE</option>
              <option value="ROLE_CHANGE">ROLE_CHANGE</option>
              <option value="CONVERT">CONVERT</option>
              <option value="DISPATCH">DISPATCH</option>
              <option value="EXPORT">EXPORT</option>
            </select>

            {/* Role Filter */}
            <select
              value={selectedRole}
              onChange={(e) => { setSelectedRole(e.target.value); setCurrentPage(1); }}
              className="text-xs bg-white border border-[#E5E5E5] rounded px-2.5 py-1.5 text-[#171717] focus:outline-none focus:border-[#171717]"
            >
              <option value="ALL">All Roles</option>
              <option value="SUPER_ADMIN">Super Admin</option>
              <option value="CHAIR">Chair</option>
              <option value="EMPLOYEE">Employee</option>
            </select>

            {/* Date Preset Filter */}
            <select
              value={dateFilter}
              onChange={(e) => { setDateFilter(e.target.value as any); setCurrentPage(1); }}
              className="text-xs bg-white border border-[#E5E5E5] rounded px-2.5 py-1.5 text-[#171717] focus:outline-none focus:border-[#171717]"
            >
              <option value="ALL">All Time</option>
              <option value="TODAY">Today</option>
              <option value="7DAYS">Last 7 Days</option>
              <option value="30DAYS">Last 30 Days</option>
            </select>

            {/* Sort Toggle */}
            <button
              onClick={() => setSortBy(s => s === 'timestamp_desc' ? 'timestamp_asc' : 'timestamp_desc')}
              className="px-2.5 py-1.5 text-xs border border-[#E5E5E5] rounded hover:bg-[#F4F4F5] text-[#525252] flex items-center gap-1 font-mono"
              title="Toggle sort direction"
            >
              {sortBy === 'timestamp_desc' ? 'Newest First ↓' : 'Oldest First ↑'}
            </button>

            {/* Clear Filters */}
            {hasActiveFilters && (
              <button
                onClick={resetFilters}
                className="text-xs text-rose-600 hover:text-rose-700 px-2 py-1 font-medium hover:bg-rose-50 rounded"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Filter Count Indicator */}
        <div className="flex items-center justify-between text-[11px] text-[#737373] pt-1 border-t border-[#F4F4F5]">
          <span>
            Showing <strong className="text-[#171717]">{filteredLogs.length}</strong> of {auditLogs.length} audit records
          </span>
          <span className="text-[10px] text-[#A3A3A3] font-mono">
            Immutable Storage • PostgreSQL audit_logs table
          </span>
        </div>
      </div>

      {/* Main Audit Log Table */}
      <div className="bg-white border border-[#E5E5E5] rounded-md shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#171717] text-white font-medium border-b border-[#E5E5E5]">
                <th className="py-2.5 px-3 whitespace-nowrap font-medium text-[11px]">Timestamp</th>
                <th className="py-2.5 px-3 whitespace-nowrap font-medium text-[11px]">Actor</th>
                <th className="py-2.5 px-3 whitespace-nowrap font-medium text-[11px]">Role</th>
                <th className="py-2.5 px-3 whitespace-nowrap font-medium text-[11px]">Module</th>
                <th className="py-2.5 px-3 whitespace-nowrap font-medium text-[11px]">Action</th>
                <th className="py-2.5 px-3 whitespace-nowrap font-medium text-[11px]">Record / Target</th>
                <th className="py-2.5 px-3 font-medium text-[11px]">Description & Changes</th>
                <th className="py-2.5 px-3 text-right font-medium text-[11px] whitespace-nowrap">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E5E5]">
              {paginatedLogs.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-[#737373]">
                    <Database size={24} className="mx-auto text-[#A3A3A3] mb-2" />
                    <p className="text-xs font-medium text-[#171717]">No audit log records found</p>
                    <p className="text-[11px] text-[#A3A3A3] mt-0.5">Try relaxing your search terms or filter criteria.</p>
                  </td>
                </tr>
              ) : (
                paginatedLogs.map((log, idx) => {
                  const { date, time } = formatDateTime(log.timestamp);
                  const hasFieldChanges = log.fieldChanges && log.fieldChanges.length > 0;
                  const isEven = idx % 2 === 0;

                  return (
                    <tr 
                      key={log.id} 
                      className={`hover:bg-blue-50/40 transition-colors cursor-pointer ${isEven ? 'bg-[#FAFAFA]' : 'bg-white'}`}
                      onClick={() => setSelectedEntry(log)}
                    >
                      {/* Timestamp */}
                      <td className="py-2.5 px-3 whitespace-nowrap font-mono text-[11px] text-[#525252]">
                        <div className="font-semibold text-[#171717]">{date}</div>
                        <div className="text-[10px] text-[#737373]">{time}</div>
                      </td>

                      {/* Actor */}
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <div className="font-semibold text-[#171717] text-xs">{log.userName}</div>
                        <div className="text-[10px] text-[#737373] font-mono">{log.userEmail}</div>
                      </td>

                      {/* Role */}
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        {renderRoleBadge(log.userRole)}
                      </td>

                      {/* Module */}
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        {renderModuleBadge(log.module)}
                      </td>

                      {/* Action */}
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        {renderActionBadge((log.actionType || log.action) as AuditActionType)}
                      </td>

                      {/* Target Record */}
                      <td className="py-2.5 px-3 max-w-[200px]">
                        <div className="font-medium text-[#171717] truncate text-xs" title={log.recordName}>
                          {log.recordName || '—'}
                        </div>
                        <div className="text-[10px] text-[#A3A3A3] font-mono truncate" title={log.recordId}>
                          ID: {log.recordId}
                        </div>
                      </td>

                      {/* Description & Changes */}
                      <td className="py-2.5 px-3 max-w-[320px]">
                        <div className="text-xs text-[#374151] line-clamp-2" title={log.description}>
                          {log.description}
                        </div>
                        {hasFieldChanges && (
                          <div className="mt-1 flex items-center gap-1.5 flex-wrap">
                            <span className="text-[10px] bg-amber-50 text-amber-800 border border-amber-200 px-1.5 py-0.2 rounded font-mono">
                              {log.fieldChanges!.length} field change{log.fieldChanges!.length > 1 ? 's' : ''}
                            </span>
                            <span className="text-[10px] text-[#737373]">
                              ({log.fieldChanges!.map(f => f.fieldLabel || f.fieldName || f.field).join(', ')})
                            </span>
                          </div>
                        )}
                      </td>

                      {/* Details Button */}
                      <td className="py-2.5 px-3 text-right whitespace-nowrap">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedEntry(log);
                          }}
                          className="px-2 py-1 text-[11px] text-[#171717] hover:bg-[#F4F4F5] rounded border border-[#E5E5E5] inline-flex items-center gap-1 transition-colors"
                        >
                          <Eye size={12} className="text-[#737373]" />
                          <span>Inspect</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        <div className="p-3 border-t border-[#E5E5E5] bg-[#FAFAFA] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-[#737373]">Rows per page:</span>
            <select
              value={itemsPerPage}
              onChange={(e) => { setItemsPerPage(Number(e.target.value)); setCurrentPage(1); }}
              className="bg-white border border-[#E5E5E5] rounded px-2 py-1 text-xs text-[#171717] focus:outline-none"
            >
              <option value={15}>15</option>
              <option value={30}>30</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
            <span className="text-[#737373] ml-2">
              Page <strong>{currentPage}</strong> of <strong>{totalPages}</strong>
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={currentPage <= 1}
              className="px-2.5 py-1 text-xs border border-[#E5E5E5] rounded bg-white hover:bg-[#F4F4F5] disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1 text-[#171717]"
            >
              <ChevronLeft size={13} />
              <span>Previous</span>
            </button>
            <button
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              disabled={currentPage >= totalPages}
              className="px-2.5 py-1 text-xs border border-[#E5E5E5] rounded bg-white hover:bg-[#F4F4F5] disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1 text-[#171717]"
            >
              <span>Next</span>
              <ChevronRight size={13} />
            </button>
          </div>
        </div>
      </div>

      {/* DETAILS & FIELD-LEVEL DIFF MODAL */}
      {selectedEntry && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-[2px] z-50 flex items-center justify-center p-4">
          <div 
            className="w-full max-w-2xl bg-white rounded-lg border border-[#E5E5E5] shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-in fade-in zoom-in-95 duration-100"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="p-4 border-b border-[#E5E5E5] flex items-center justify-between bg-[#FAFAFA]">
              <div className="flex items-center gap-2">
                <ShieldCheck size={18} className="text-[#171717]" />
                <h3 className="text-sm font-bold text-[#171717]">Audit Event Details</h3>
                {renderActionBadge((selectedEntry.actionType || selectedEntry.action) as AuditActionType)}
              </div>
              <button 
                onClick={() => setSelectedEntry(null)}
                className="text-[#737373] hover:text-[#171717] p-1 rounded hover:bg-[#E5E5E5]"
              >
                <X size={16} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 overflow-y-auto space-y-4 text-xs">
              {/* Event Metadata Grid */}
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3 bg-[#FAFAFA] p-3 rounded border border-[#E5E5E5]">
                <div>
                  <div className="text-[10px] text-[#737373] font-medium uppercase tracking-wider">Timestamp</div>
                  <div className="font-mono text-xs font-semibold text-[#171717] mt-0.5">
                    {new Date(selectedEntry.timestamp).toLocaleString('en-GB')}
                  </div>
                </div>

                <div>
                  <div className="text-[10px] text-[#737373] font-medium uppercase tracking-wider">Actor / User</div>
                  <div className="font-semibold text-xs text-[#171717] mt-0.5">
                    {selectedEntry.userName}
                  </div>
                  <div className="text-[10px] text-[#737373] font-mono">
                    {selectedEntry.userEmail}
                  </div>
                </div>

                <div>
                  <div className="text-[10px] text-[#737373] font-medium uppercase tracking-wider">User Role</div>
                  <div className="mt-0.5">
                    {renderRoleBadge(selectedEntry.userRole)}
                  </div>
                </div>

                <div>
                  <div className="text-[10px] text-[#737373] font-medium uppercase tracking-wider">Target Module</div>
                  <div className="mt-0.5">
                    {renderModuleBadge(selectedEntry.module)}
                  </div>
                </div>

                <div>
                  <div className="text-[10px] text-[#737373] font-medium uppercase tracking-wider">Record Name</div>
                  <div className="font-medium text-xs text-[#171717] mt-0.5 truncate" title={selectedEntry.recordName}>
                    {selectedEntry.recordName || '—'}
                  </div>
                </div>

                <div>
                  <div className="text-[10px] text-[#737373] font-medium uppercase tracking-wider">Record ID</div>
                  <div className="font-mono text-[11px] text-[#737373] mt-0.5 truncate" title={selectedEntry.recordId}>
                    {selectedEntry.recordId}
                  </div>
                </div>
              </div>

              {/* Event Description */}
              <div>
                <div className="text-[11px] font-semibold text-[#171717] mb-1">Action Description</div>
                <div className="p-3 bg-white border border-[#E5E5E5] rounded text-xs text-[#374151] leading-relaxed">
                  {selectedEntry.description}
                </div>
              </div>

              {/* Field Diffs (Previous Value vs New Value) */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-semibold text-[#171717]">
                    Field-Level Differences ({selectedEntry.fieldChanges?.length || 0})
                  </span>
                  <span className="text-[10px] text-[#737373] font-mono">
                    Before vs After
                  </span>
                </div>

                {!selectedEntry.fieldChanges || selectedEntry.fieldChanges.length === 0 ? (
                  <div className="p-4 border border-[#E5E5E5] rounded text-center text-[#737373] bg-[#FAFAFA]">
                    No explicit field mutations recorded for this event (snapshot operation).
                  </div>
                ) : (
                  <div className="border border-[#E5E5E5] rounded overflow-hidden">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-[#F4F4F5] text-[#525252] font-semibold border-b border-[#E5E5E5]">
                          <th className="py-2 px-3">Field Name</th>
                          <th className="py-2 px-3">Previous Value (Before)</th>
                          <th className="py-2 px-3">New Value (After)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E5E5E5]">
                        {selectedEntry.fieldChanges.map((change, idx) => (
                          <tr key={idx} className="hover:bg-[#FAFAFA]">
                            <td className="py-2 px-3 font-mono font-medium text-[#171717]">
                              {change.fieldLabel || change.fieldName || change.field}
                            </td>
                            <td className="py-2 px-3">
                              <span className="px-1.5 py-0.5 rounded bg-rose-50 text-rose-800 border border-rose-200 font-mono text-[11px]">
                                {change.previousValue !== null && change.previousValue !== undefined 
                                  ? String(change.previousValue) 
                                  : 'null'}
                              </span>
                            </td>
                            <td className="py-2 px-3">
                              <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-mono text-[11px]">
                                {change.newValue !== null && change.newValue !== undefined 
                                  ? String(change.newValue) 
                                  : 'null'}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Security & Verification Notice */}
              <div className="p-3 bg-neutral-50 rounded border border-[#E5E5E5] flex items-center justify-between text-[11px] text-[#737373]">
                <div className="flex items-center gap-1.5">
                  <Lock size={13} className="text-[#A3A3A3]" />
                  <span>Entry is cryptographically signed and non-repudiable.</span>
                </div>
                <span className="font-mono text-[10px]">Log ID: {selectedEntry.id}</span>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-3 border-t border-[#E5E5E5] bg-[#FAFAFA] flex justify-end">
              <button
                onClick={() => setSelectedEntry(null)}
                className="px-4 py-1.5 bg-[#171717] hover:bg-black text-white text-xs font-medium rounded transition-colors"
              >
                Close Inspector
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

