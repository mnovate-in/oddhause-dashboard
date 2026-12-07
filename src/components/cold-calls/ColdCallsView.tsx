'use client';

import React, { useState, useRef, useMemo } from 'react';
import { 
  PhoneCall, 
  Plus, 
  Search, 
  Filter, 
  Download, 
  Upload, 
  Settings, 
  Calendar, 
  Building2, 
  User, 
  CheckCircle, 
  Clock, 
  AlertTriangle, 
  TrendingUp, 
  BarChart2, 
  ExternalLink, 
  RotateCcw, 
  Edit2, 
  Trash2, 
  ChevronDown, 
  UserCheck, 
  MessageSquare, 
  X, 
  Sparkles,
  Layers,
  ArrowUpDown
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  CartesianGrid, 
  PieChart, 
  Pie, 
  Cell 
} from 'recharts';
import { useAgency } from '@/context/AgencyContext';
import { 
  ColdCallProspect, 
  CallStatus, 
  CallResponse, 
  FollowUpStatus, 
  PriorityLevel, 
  ColdCallCallLog 
} from '@/types';
import { formatDate } from '@/lib/utils';
import { parseCSV, normalizeDateString, matchAllowedOption } from '@/lib/csv';

export const ColdCallsView: React.FC = () => {
  const { 
    coldCalls, 
    coldCallConfig, 
    addColdCallProspect, 
    updateColdCallProspect, 
    deleteColdCallProspect, 
    deleteColdCallsBulk,
    requestDelete,
    logColdCallAttempt, 
    convertColdCallToClient, 
    updateColdCallConfig, 
    importColdCallsFromCSV, 
    exportColdCallsToCSV, 
    users, 
    currentUser, 
    isAdmin, 
    isChair 
  } = useAgency();

  // Navigation & View Mode
  const [showAnalytics, setShowAnalytics] = useState(false);
  const [showConfigModal, setShowConfigModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [industryFilter, setIndustryFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [responseFilter, setResponseFilter] = useState('All');
  const [followUpFilter, setFollowUpFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [sortField, setSortField] = useState<keyof ColdCallProspect>('date');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');

  // Modals & Drawers
  const [isAddProspectOpen, setIsAddProspectOpen] = useState(false);
  const [prospectToLogCall, setProspectToLogCall] = useState<ColdCallProspect | null>(null);
  const [prospectToConvert, setProspectToConvert] = useState<ColdCallProspect | null>(null);
  const [prospectForHistory, setProspectForHistory] = useState<ColdCallProspect | null>(null);
  const [prospectToEdit, setProspectToEdit] = useState<ColdCallProspect | null>(null);

  // File Input for CSV Import & Multi-Select
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Quick Log Call Form State
  const [logCallForm, setLogCallForm] = useState({
    callStatus: 'Done' as CallStatus,
    response: 'Interested' as CallResponse,
    followUpDate: new Date().toISOString().split('T')[0],
    followUpStatus: 'Scheduled' as FollowUpStatus,
    remarks: '',
    requirementNeed: ''
  });

  // Add Prospect Form State
  const [newProspectForm, setNewProspectForm] = useState({
    date: new Date().toISOString().split('T')[0],
    companyName: '',
    contactPerson: '',
    designation: '',
    phoneNumber: '',
    whatsappNumber: '',
    industry: coldCallConfig.industries[0] || 'Healthcare & Pharma',
    location: '',
    requirementNeed: '',
    callStatus: 'Not Started' as CallStatus,
    response: 'Call Later' as CallResponse,
    followUpDate: '',
    followUpStatus: 'Not Done' as FollowUpStatus,
    priority: 'Medium' as PriorityLevel,
    remarks: '',
    assignedChair: currentUser.name
  });

  // Config Modal State
  const [configState, setConfigState] = useState({
    industriesText: coldCallConfig.industries.join('\n'),
    callStatusesText: coldCallConfig.callStatuses.join('\n'),
    responsesText: coldCallConfig.responses.join('\n'),
    followUpStatusesText: coldCallConfig.followUpStatuses.join('\n'),
    prioritiesText: coldCallConfig.priorities.join('\n')
  });

  // Today reference date in system
  const todayStr = new Date().toISOString().split('T')[0];
  const twoDaysLaterStr = new Date(Date.now() + 2 * 86400000).toISOString().split('T')[0];

  // Metrics derived from actual prospects
  const totalProspects = coldCalls.length;
  const callsCompleted = coldCalls.filter(c => c.callStatus === 'Done' || c.callStatus === 'Completed').length;
  const callsPending = coldCalls.filter(c => c.callStatus === 'Not Started' || c.callStatus === 'Follow-Up Required').length;
  const interestedProspects = coldCalls.filter(c => c.response === 'Interested' || c.response === 'Meeting Scheduled' || c.response === 'Proposal Requested').length;
  const meetingsScheduled = coldCalls.filter(c => c.response === 'Meeting Scheduled').length;
  const followUpsPending = coldCalls.filter(c => c.followUpStatus === 'Scheduled' || c.followUpStatus === 'Overdue').length;
  const overdueFollowUps = coldCalls.filter(c => c.followUpStatus === 'Overdue' || (c.followUpDate && c.followUpDate < todayStr && c.followUpStatus !== 'Done' && c.followUpStatus !== 'Not Required')).length;
  const convertedCount = coldCalls.filter(c => c.isConvertedToClient).length;
  const conversionRate = totalProspects > 0 ? Math.round((convertedCount / totalProspects) * 100) : 0;

  // Overdue & Approaching Reminders (within 2 days)
  const approachingReminders = useMemo(() => {
    return coldCalls.filter(c => {
      if (!c.followUpDate || c.followUpStatus === 'Done' || c.followUpStatus === 'Not Required') return false;
      return c.followUpDate <= twoDaysLaterStr;
    });
  }, [coldCalls, twoDaysLaterStr]);

  // Filtered and Sorted Cold Calls
  const filteredColdCalls = useMemo(() => {
    return coldCalls.filter(c => {
      const matchesSearch = 
        c.companyName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.contactPerson.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.phoneNumber.includes(searchQuery) ||
        c.location.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.remarks.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.requirementNeed.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesIndustry = industryFilter === 'All' || c.industry === industryFilter;
      const matchesStatus = statusFilter === 'All' || c.callStatus === statusFilter;
      const matchesResponse = responseFilter === 'All' || c.response === responseFilter;
      const matchesFollowUp = followUpFilter === 'All' || c.followUpStatus === followUpFilter;
      const matchesPriority = priorityFilter === 'All' || c.priority === priorityFilter;

      return matchesSearch && matchesIndustry && matchesStatus && matchesResponse && matchesFollowUp && matchesPriority;
    }).sort((a, b) => {
      let valA = a[sortField] || '';
      let valB = b[sortField] || '';
      if (typeof valA === 'string') valA = valA.toLowerCase();
      if (typeof valB === 'string') valB = valB.toLowerCase();
      if (valA < valB) return sortDirection === 'asc' ? -1 : 1;
      if (valA > valB) return sortDirection === 'asc' ? 1 : -1;
      return 0;
    });
  }, [coldCalls, searchQuery, industryFilter, statusFilter, responseFilter, followUpFilter, priorityFilter, sortField, sortDirection]);

  const handleSort = (field: keyof ColdCallProspect) => {
    if (sortField === field) {
      setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  // CSV Import handler
  const handleCSVFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      if (!text) return;

      const rows = parseCSV(text);
      if (rows.length <= 1) {
        alert('CSV file has no data rows to import.');
        return;
      }

      const headers = rows[0].map((h) => h.toLowerCase().replace(/[^a-z0-9]/g, ''));
      const findCol = (candidates: string[]): number => {
        return headers.findIndex((h) => candidates.some((c) => h === c || h.includes(c)));
      };
      const getVal = (parts: string[], idx: number): string =>
        idx >= 0 && idx < parts.length ? (parts[idx] || '').trim() : '';

      const colDate = findCol(['date', 'calldate']);
      const colCompany = findCol(['companyname', 'company', 'businessname', 'clientname', 'organization']);
      const colContact = findCol(['contactperson', 'contactname', 'contact', 'leadname', 'name']);
      const colDesig = findCol(['designation', 'role', 'title', 'position']);
      const colPhone = findCol(['phonenumber', 'phone', 'mobile', 'contactnumber', 'tel']);
      const colWa = findCol(['whatsappnumber', 'whatsapp', 'wa']);
      const colIndustry = findCol(['industry', 'sector', 'category', 'niche']);
      const colLocation = findCol(['location', 'address', 'city', 'place', 'area']);
      const colReq = findCol(['requirementneed', 'requirement', 'need', 'service', 'scope']);
      const colStatus = findCol(['callstatus', 'status']);
      const colResponse = findCol(['response', 'outcome', 'feedback']);
      const colFollowUpDate = findCol(['followupdate', 'nextfollowup', 'callbackdate']);
      const colFollowUpStatus = findCol(['followupstatus']);
      const colPriority = findCol(['priority']);
      const colRemarks = findCol(['remarks', 'notes', 'comment']);
      const colChair = findCol(['assignedchair', 'assignedto', 'owner', 'chair']);

      const CALL_STATUSES: CallStatus[] = ['Not Started', 'Done', 'Follow-Up Required', 'Not Reachable', 'No Answer', 'Completed'];
      const RESPONSES: CallResponse[] = ['Yes', 'No', 'Interested', 'Not Interested', 'Call Later', 'Meeting Scheduled', 'Proposal Requested'];
      const FOLLOW_UP_STATUSES: FollowUpStatus[] = ['Not Done', 'Done', 'Scheduled', 'Overdue', 'Not Required'];
      const PRIORITIES: PriorityLevel[] = ['High', 'Medium', 'Low'];

      const imported: Array<Omit<ColdCallProspect, 'id' | 'createdAt' | 'updatedAt'>> = [];

      for (let i = 1; i < rows.length; i++) {
        const parts = rows[i];
        if (!parts.some((cell) => cell.trim().length > 0)) continue;

        const company = getVal(parts, colCompany);
        const contact = getVal(parts, colContact);
        const phone = getVal(parts, colPhone);
        if (!company && !contact && !phone) continue;

        imported.push({
          date: colDate >= 0 ? normalizeDateString(getVal(parts, colDate), '') : '',
          companyName: company,
          contactPerson: contact,
          designation: getVal(parts, colDesig),
          phoneNumber: phone,
          whatsappNumber: getVal(parts, colWa),
          industry: getVal(parts, colIndustry),
          location: getVal(parts, colLocation),
          requirementNeed: getVal(parts, colReq),
          callStatus: matchAllowedOption(getVal(parts, colStatus), CALL_STATUSES, 'Not Started', {
            pending: 'Not Started',
            'follow up': 'Follow-Up Required',
            followup: 'Follow-Up Required',
            unreachable: 'Not Reachable',
          }),
          response: matchAllowedOption(getVal(parts, colResponse), RESPONSES, 'Call Later', {
            'call back': 'Call Later',
            callback: 'Call Later',
            meeting: 'Meeting Scheduled',
            proposal: 'Proposal Requested',
          }),
          followUpDate: colFollowUpDate >= 0 ? normalizeDateString(getVal(parts, colFollowUpDate), '') : '',
          followUpStatus: matchAllowedOption(getVal(parts, colFollowUpStatus), FOLLOW_UP_STATUSES, 'Not Done'),
          priority: matchAllowedOption(getVal(parts, colPriority), PRIORITIES, 'Medium'),
          remarks: getVal(parts, colRemarks),
          assignedChair: getVal(parts, colChair),
        });
      }

      if (imported.length > 0) {
        importColdCallsFromCSV(imported);
        alert(`Successfully imported ${imported.length} prospects into Cold Call Management.`);
      } else {
        alert('No valid prospect rows found. Make sure your CSV has a Company Name or Contact Person column.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // Quick Inline Status Update helper
  const handleInlineStatusChange = (id: string, newStatus: CallStatus) => {
    updateColdCallProspect(id, { callStatus: newStatus });
  };

  const handleInlineResponseChange = (id: string, newResponse: CallResponse) => {
    updateColdCallProspect(id, { response: newResponse });
  };

  const handleInlineFollowUpStatusChange = (id: string, newStatus: FollowUpStatus) => {
    updateColdCallProspect(id, { followUpStatus: newStatus });
  };

  const handleInlinePriorityChange = (id: string, newPriority: PriorityLevel) => {
    updateColdCallProspect(id, { priority: newPriority });
  };

  const handleInlineDateChange = (id: string, newDate: string) => {
    updateColdCallProspect(id, { date: newDate });
  };

  const handleInlineFollowUpDateChange = (id: string, newFollowUpDate: string) => {
    updateColdCallProspect(id, { followUpDate: newFollowUpDate });
  };

  // Submit Add Prospect
  const handleAddProspectSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    addColdCallProspect({
      ...newProspectForm,
      whatsappNumber: newProspectForm.whatsappNumber || newProspectForm.phoneNumber,
      isConvertedToClient: false
    });
    setIsAddProspectOpen(false);
    setNewProspectForm({
      date: new Date().toISOString().split('T')[0],
      companyName: '',
      contactPerson: '',
      designation: '',
      phoneNumber: '',
      whatsappNumber: '',
      industry: coldCallConfig.industries[0] || 'Healthcare & Pharma',
      location: '',
      requirementNeed: '',
      callStatus: 'Not Started',
      response: 'Call Later',
      followUpDate: '',
      followUpStatus: 'Not Done',
      priority: 'Medium',
      remarks: '',
      assignedChair: currentUser.name
    });
  };

  // Submit Quick Log Call
  const handleLogCallSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!prospectToLogCall) return;

    logColdCallAttempt(prospectToLogCall.id, {
      callDate: new Date().toISOString().split('T')[0],
      callTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      callerName: currentUser.name,
      callStatus: logCallForm.callStatus,
      response: logCallForm.response,
      remarks: logCallForm.remarks,
      followUpDate: logCallForm.followUpDate,
      followUpStatus: logCallForm.followUpStatus
    });

    if (logCallForm.requirementNeed) {
      updateColdCallProspect(prospectToLogCall.id, {
        requirementNeed: logCallForm.requirementNeed
      });
    }

    setProspectToLogCall(null);
  };

  // Save Config
  const handleSaveConfig = (e: React.FormEvent) => {
    e.preventDefault();
    updateColdCallConfig({
      industries: configState.industriesText.split('\n').map(s => s.trim()).filter(Boolean),
      callStatuses: configState.callStatusesText.split('\n').map(s => s.trim()).filter(Boolean),
      responses: configState.responsesText.split('\n').map(s => s.trim()).filter(Boolean),
      followUpStatuses: configState.followUpStatusesText.split('\n').map(s => s.trim()).filter(Boolean),
      priorities: configState.prioritiesText.split('\n').map(s => s.trim()).filter(Boolean)
    });
    setShowConfigModal(false);
  };

  // Helper Badge Colors for Spreadsheet Table
  const getCallStatusPill = (status: CallStatus) => {
    switch (status) {
      case 'Done':
      case 'Completed':
        return 'bg-[#dcfce7] text-[#14532d] border-[#bbf7d0]';
      case 'Follow-Up Required':
        return 'bg-[#fef3c7] text-[#92400e] border-[#fde68a]';
      case 'Not Reachable':
      case 'No Answer':
        return 'bg-[#fee2e2] text-[#991b1b] border-[#fecaca]';
      default:
        return 'bg-[#f3f4f6] text-[#374151] border-[#e5e7eb]';
    }
  };

  const getResponsePill = (response: CallResponse) => {
    switch (response) {
      case 'Interested':
      case 'Meeting Scheduled':
      case 'Proposal Requested':
        return 'bg-[#e0e7ff] text-[#3730a3] border-[#c7d2fe] font-semibold';
      case 'Yes':
        return 'bg-[#dcfce7] text-[#14532d] border-[#bbf7d0]';
      case 'No':
      case 'Not Interested':
        return 'bg-[#fee2e2] text-[#991b1b] border-[#fecaca]';
      default:
        return 'bg-[#f3f4f6] text-[#4b5563] border-[#e5e7eb]';
    }
  };

  const getFollowUpPill = (status: FollowUpStatus, isOverdue: boolean) => {
    if (isOverdue || status === 'Overdue') {
      return 'bg-[#ffe4e6] text-[#9f1239] border-[#fecdd3] font-bold animate-pulse';
    }
    switch (status) {
      case 'Done':
        return 'bg-[#dcfce7] text-[#14532d] border-[#bbf7d0]';
      case 'Scheduled':
        return 'bg-[#fef3c7] text-[#92400e] border-[#fde68a] font-medium';
      case 'Not Required':
        return 'bg-[#f3f4f6] text-[#6b7280] border-[#e5e7eb]';
      default:
        return 'bg-[#f3f4f6] text-[#374151] border-[#e5e7eb]';
    }
  };

  const getPriorityPill = (priority: PriorityLevel) => {
    switch (priority) {
      case 'High':
        return 'bg-[#fef2f2] text-[#b91c1c] border-[#fecaca] font-bold';
      case 'Medium':
        return 'bg-[#fffbeb] text-[#b45309] border-[#fde68a]';
      default:
        return 'bg-[#f8fafc] text-[#64748b] border-[#e2e8f0]';
    }
  };

  return (
    <div className="space-y-3.5">
      {/* Hidden File Input for CSV Import */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleCSVFileChange}
        accept=".csv, text/csv, application/vnd.ms-excel"
        className="hidden"
      />

      {/* Top Header Card */}
      <div className="bg-white border border-[#E5E5E5] rounded p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded bg-[#137333] text-white flex items-center justify-center font-bold text-xs shadow-sm">
              <PhoneCall size={14} />
            </div>
            <h2 className="text-base font-bold text-[#171717] tracking-tight">
              Cold Call Management & Prospect Database
            </h2>
            <span className="text-[10px] bg-[#137333]/10 text-[#137333] font-bold px-2 py-0.5 rounded border border-[#137333]/20">
              Live Spreadsheet
            </span>
          </div>
          <p className="text-xs text-[#737373] mt-0.5">
            Full-fidelity spreadsheet tracking system for cold calls, prospect responses, scheduled follow-ups, and 1-click client conversions.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => setShowAnalytics(!showAnalytics)}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs font-medium border transition-colors ${
              showAnalytics 
                ? 'bg-[#171717] text-white border-black' 
                : 'bg-white text-[#525252] border-[#E5E5E5] hover:bg-[#F4F4F5]'
            }`}
          >
            <BarChart2 size={13} />
            <span>{showAnalytics ? 'Hide Analytics' : 'Outreach Analytics'}</span>
          </button>

          {(isAdmin || isChair) && (
            <button
              onClick={() => setShowConfigModal(true)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 bg-white text-[#525252] border border-[#E5E5E5] hover:bg-[#F4F4F5] rounded text-xs font-medium transition-colors"
              title="Configure Dropdown Options"
            >
              <Settings size={13} />
              <span>Dropdown Config</span>
            </button>
          )}

          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-1.5 px-2.5 py-1.5 bg-white text-[#525252] border border-[#E5E5E5] hover:bg-[#F4F4F5] rounded text-xs font-medium transition-colors"
            title="Import Prospects from CSV"
          >
            <Upload size={13} />
            <span>Import CSV</span>
          </button>

          {selectedIds.length > 0 && (
            <button
              onClick={() => {
                deleteColdCallsBulk(selectedIds);
                setSelectedIds([]);
              }}
              className="flex items-center gap-1.5 px-2.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded text-xs font-semibold transition-colors shadow-sm"
            >
              <Trash2 size={13} />
              <span>Delete Selected ({selectedIds.length})</span>
            </button>
          )}

          <button
            onClick={exportColdCallsToCSV}
            className="flex items-center gap-1.5 px-2.5 py-1.5 bg-white text-[#525252] border border-[#E5E5E5] hover:bg-[#F4F4F5] rounded text-xs font-medium transition-colors"
            title="Export Records to CSV"
          >
            <Download size={13} />
            <span>Export</span>
          </button>

          {(isAdmin || isChair) && (
            <button
              onClick={() => setIsAddProspectOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-[#137333] hover:bg-[#0f5c29] text-white rounded text-xs font-semibold transition-colors shadow-sm"
            >
              <Plus size={13} />
              <span>Add Prospect Row</span>
            </button>
          )}
        </div>
      </div>

      {/* KPI Overview Strip Above Spreadsheet */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
        <div className="bg-white border border-[#E5E5E5] rounded p-2.5">
          <div className="text-[10px] font-semibold text-[#737373] uppercase tracking-wider">Total Prospects</div>
          <div className="text-lg font-bold text-[#171717] mt-0.5">{totalProspects}</div>
          <div className="text-[9px] text-[#A3A3A3]">Active database</div>
        </div>

        <div className="bg-white border border-[#E5E5E5] rounded p-2.5">
          <div className="text-[10px] font-semibold text-emerald-800 uppercase tracking-wider">Calls Done</div>
          <div className="text-lg font-bold text-emerald-700 mt-0.5">{callsCompleted}</div>
          <div className="text-[9px] text-emerald-600">Reached contacts</div>
        </div>

        <div className="bg-white border border-[#E5E5E5] rounded p-2.5">
          <div className="text-[10px] font-semibold text-neutral-700 uppercase tracking-wider">Calls Pending</div>
          <div className="text-lg font-bold text-neutral-800 mt-0.5">{callsPending}</div>
          <div className="text-[9px] text-[#A3A3A3]">Queued outreach</div>
        </div>

        <div className="bg-white border border-[#E5E5E5] rounded p-2.5">
          <div className="text-[10px] font-semibold text-blue-800 uppercase tracking-wider">Interested</div>
          <div className="text-lg font-bold text-blue-700 mt-0.5">{interestedProspects}</div>
          <div className="text-[9px] text-blue-600">High intent leads</div>
        </div>

        <div className="bg-white border border-[#E5E5E5] rounded p-2.5">
          <div className="text-[10px] font-semibold text-purple-800 uppercase tracking-wider">Meetings Set</div>
          <div className="text-lg font-bold text-purple-700 mt-0.5">{meetingsScheduled}</div>
          <div className="text-[9px] text-purple-600">Calendar locked</div>
        </div>

        <div className="bg-white border border-[#E5E5E5] rounded p-2.5">
          <div className="text-[10px] font-semibold text-amber-800 uppercase tracking-wider">Follow-Ups</div>
          <div className="text-lg font-bold text-amber-700 mt-0.5">{followUpsPending}</div>
          <div className="text-[9px] text-amber-600">Scheduled calls</div>
        </div>

        <div className="bg-white border border-rose-200 rounded p-2.5 bg-rose-50/30">
          <div className="text-[10px] font-semibold text-rose-800 uppercase tracking-wider">Overdue</div>
          <div className="text-lg font-bold text-rose-700 mt-0.5">{overdueFollowUps}</div>
          <div className="text-[9px] text-rose-600 font-medium">Needs action</div>
        </div>

        <div className="bg-white border border-[#E5E5E5] rounded p-2.5">
          <div className="text-[10px] font-semibold text-[#137333] uppercase tracking-wider">Conversion</div>
          <div className="text-lg font-bold text-[#137333] mt-0.5">{conversionRate}%</div>
          <div className="text-[9px] text-[#137333]">{convertedCount} Clients Won</div>
        </div>
      </div>

      {/* Overdue / Approaching Reminders Banner */}
      {approachingReminders.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded p-2.5 text-xs text-amber-900 flex items-center justify-between gap-2 shadow-xs">
          <div className="flex items-center gap-2">
            <Clock size={15} className="text-amber-700 flex-shrink-0 animate-pulse" />
            <div className="truncate">
              <strong className="text-amber-950 font-bold">Follow-Up Reminders ({approachingReminders.length}): </strong>
              {approachingReminders.slice(0, 3).map(r => `${r.companyName} (${formatDate(r.followUpDate!)})`).join(' • ')}
              {approachingReminders.length > 3 && ` and ${approachingReminders.length - 3} more...`}
            </div>
          </div>
          <span className="text-[10px] bg-white px-2 py-0.5 rounded border border-amber-200 text-amber-900 font-semibold whitespace-nowrap">
            Priority Outreach
          </span>
        </div>
      )}

      {/* Outreach Analytics Charts Panel (Collapsible) */}
      {showAnalytics && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 bg-white border border-[#E5E5E5] rounded p-4 animate-in fade-in">
          {/* Response Breakdown */}
          <div className="border border-[#E5E5E5] rounded p-3">
            <h4 className="text-xs font-bold text-[#171717] mb-1">Prospect Responses</h4>
            <p className="text-[10px] text-[#737373] mb-2">Category distribution of call outcomes</p>
            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={coldCallConfig.responses.map(r => ({
                      name: r,
                      value: coldCalls.filter(c => c.response === r).length
                    })).filter(d => d.value > 0)}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={55}
                    label={({ name, value }: any) => `${name}: ${value}`}
                  >
                    {coldCallConfig.responses.map((_, idx) => (
                      <Cell key={idx} fill={['#10B981', '#EF4444', '#6366F1', '#F59E0B', '#8B5CF6', '#3B82F6', '#EC4899'][idx % 7]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Industry Distribution */}
          <div className="border border-[#E5E5E5] rounded p-3">
            <h4 className="text-xs font-bold text-[#171717] mb-1">Prospects by Industry</h4>
            <p className="text-[10px] text-[#737373] mb-2">Target sector distribution</p>
            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={coldCallConfig.industries.map(ind => ({
                  name: ind.split(' ')[0],
                  count: coldCalls.filter(c => c.industry === ind).length
                })).filter(d => d.count > 0).slice(0, 5)}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 9 }} />
                  <YAxis tick={{ fontSize: 9 }} allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#137333" radius={[2, 2, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chair Outreach Breakdown */}
          <div className="border border-[#E5E5E5] rounded p-3">
            <h4 className="text-xs font-bold text-[#171717] mb-1">Chair Outreach Performance</h4>
            <p className="text-[10px] text-[#737373] mb-2">Calls handled by leadership member</p>
            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={users.map(u => ({
                  name: u.name.split(' ')[0],
                  done: coldCalls.filter(c => c.assignedChair === u.name && (c.callStatus === 'Done' || c.callStatus === 'Completed')).length,
                  pending: coldCalls.filter(c => c.assignedChair === u.name && c.callStatus !== 'Done' && c.callStatus !== 'Completed').length,
                }))}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="done" fill="#137333" name="Calls Completed" radius={[2, 2, 0, 0]} />
                  <Bar dataKey="pending" fill="#9ca3af" name="Pending" radius={[2, 2, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Spreadsheet Filter & Search Bar */}
      <div className="bg-white border border-[#E5E5E5] p-2.5 rounded text-xs space-y-2">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-2">
          {/* Search */}
          <div className="relative flex-1 max-w-md">
            <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#A3A3A3]" />
            <input
              type="text"
              placeholder="Search companies, contacts, phone, location, requirements..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1 bg-[#F4F4F5] border border-[#E5E5E5] rounded text-xs focus:outline-none focus:border-[#137333]"
            />
          </div>

          {/* Quick Filters */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <select
              value={industryFilter}
              onChange={(e) => setIndustryFilter(e.target.value)}
              className="px-2 py-1 bg-[#F4F4F5] border border-[#E5E5E5] rounded text-xs text-[#171717]"
            >
              <option value="All">All Industries</option>
              {coldCallConfig.industries.map(ind => (
                <option key={ind} value={ind}>{ind}</option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-2 py-1 bg-[#F4F4F5] border border-[#E5E5E5] rounded text-xs text-[#171717]"
            >
              <option value="All">All Call Statuses</option>
              {coldCallConfig.callStatuses.map(s => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>

            <select
              value={responseFilter}
              onChange={(e) => setResponseFilter(e.target.value)}
              className="px-2 py-1 bg-[#F4F4F5] border border-[#E5E5E5] rounded text-xs text-[#171717]"
            >
              <option value="All">All Responses</option>
              {coldCallConfig.responses.map(r => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>

            <select
              value={followUpFilter}
              onChange={(e) => setFollowUpFilter(e.target.value)}
              className="px-2 py-1 bg-[#F4F4F5] border border-[#E5E5E5] rounded text-xs text-[#171717]"
            >
              <option value="All">All Follow-Up</option>
              {coldCallConfig.followUpStatuses.map(f => (
                <option key={f} value={f}>{f}</option>
              ))}
            </select>

            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="px-2 py-1 bg-[#F4F4F5] border border-[#E5E5E5] rounded text-xs text-[#171717]"
            >
              <option value="All">All Priorities</option>
              <option value="High">High Priority</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
          </div>
        </div>

        <div className="flex items-center justify-between text-[11px] text-[#737373] pt-1.5 border-t border-[#F4F4F5]">
          <div>
            Showing <strong className="text-[#171717]">{filteredColdCalls.length}</strong> of {coldCalls.length} prospects in spreadsheet view
          </div>
          <div className="flex items-center gap-2">
            <span>Tip: Click any Call Status, Response, or Follow-Up dropdown to update instantly.</span>
          </div>
        </div>
      </div>

      {/* SPREADSHEET TABLE CONTAINER */}
      <div className="bg-white border border-[#0f5132]/30 rounded shadow-sm overflow-hidden">
        <div className="overflow-x-auto max-h-[620px] relative scrollbar-thin">
          <table className="w-full text-left border-collapse text-xs select-text">
            {/* Dark Green Google Sheets Style Header */}
            <thead className="sticky top-0 z-20 bg-[#137333] text-white font-bold text-[11px] tracking-wide select-none shadow-sm">
              <tr className="divide-x divide-white/20">
                <th className="py-2.5 px-2.5 text-center w-9">
                  <input
                    type="checkbox"
                    aria-label="Select all rows"
                    checked={filteredColdCalls.length > 0 && filteredColdCalls.every((c) => selectedIds.includes(c.id))}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedIds(filteredColdCalls.map((c) => c.id));
                      } else {
                        setSelectedIds([]);
                      }
                    }}
                    className="cursor-pointer accent-white"
                  />
                </th>
                <th onClick={() => handleSort('date')} className="py-2.5 px-3 whitespace-nowrap cursor-pointer hover:bg-[#0f5c29]">
                  <div className="flex items-center gap-1">
                    <span>Date</span>
                    <ArrowUpDown size={10} className="opacity-70" />
                  </div>
                </th>
                <th onClick={() => handleSort('companyName')} className="py-2.5 px-3 min-w-[170px] whitespace-nowrap cursor-pointer hover:bg-[#0f5c29]">
                  <div className="flex items-center gap-1">
                    <span>Company Name</span>
                    <ArrowUpDown size={10} className="opacity-70" />
                  </div>
                </th>
                <th onClick={() => handleSort('contactPerson')} className="py-2.5 px-3 min-w-[140px] whitespace-nowrap cursor-pointer hover:bg-[#0f5c29]">
                  <div className="flex items-center gap-1">
                    <span>Contact Person</span>
                    <ArrowUpDown size={10} className="opacity-70" />
                  </div>
                </th>
                <th className="py-2.5 px-3 min-w-[120px] whitespace-nowrap">Designation</th>
                <th className="py-2.5 px-3 min-w-[125px] whitespace-nowrap">Phone Number</th>
                <th className="py-2.5 px-3 min-w-[125px] whitespace-nowrap">WhatsApp</th>
                <th onClick={() => handleSort('industry')} className="py-2.5 px-3 min-w-[140px] whitespace-nowrap cursor-pointer hover:bg-[#0f5c29]">
                  <div className="flex items-center gap-1">
                    <span>Industry</span>
                    <ArrowUpDown size={10} className="opacity-70" />
                  </div>
                </th>
                <th onClick={() => handleSort('location')} className="py-2.5 px-3 min-w-[110px] whitespace-nowrap cursor-pointer hover:bg-[#0f5c29]">
                  <div className="flex items-center gap-1">
                    <span>Location</span>
                    <ArrowUpDown size={10} className="opacity-70" />
                  </div>
                </th>
                <th className="py-2.5 px-3 min-w-[200px] whitespace-nowrap">Requirement / Need</th>
                <th onClick={() => handleSort('callStatus')} className="py-2.5 px-3 min-w-[130px] whitespace-nowrap cursor-pointer hover:bg-[#0f5c29]">
                  <div className="flex items-center gap-1">
                    <span>Call Status</span>
                    <ArrowUpDown size={10} className="opacity-70" />
                  </div>
                </th>
                <th onClick={() => handleSort('response')} className="py-2.5 px-3 min-w-[140px] whitespace-nowrap cursor-pointer hover:bg-[#0f5c29]">
                  <div className="flex items-center gap-1">
                    <span>Response</span>
                    <ArrowUpDown size={10} className="opacity-70" />
                  </div>
                </th>
                <th onClick={() => handleSort('followUpDate')} className="py-2.5 px-3 min-w-[110px] whitespace-nowrap cursor-pointer hover:bg-[#0f5c29]">
                  <div className="flex items-center gap-1">
                    <span>Follow-Up Date</span>
                    <ArrowUpDown size={10} className="opacity-70" />
                  </div>
                </th>
                <th onClick={() => handleSort('followUpStatus')} className="py-2.5 px-3 min-w-[130px] whitespace-nowrap cursor-pointer hover:bg-[#0f5c29]">
                  <div className="flex items-center gap-1">
                    <span>Follow-Up Status</span>
                    <ArrowUpDown size={10} className="opacity-70" />
                  </div>
                </th>
                <th onClick={() => handleSort('priority')} className="py-2.5 px-3 min-w-[90px] whitespace-nowrap cursor-pointer hover:bg-[#0f5c29]">
                  <div className="flex items-center gap-1">
                    <span>Priority</span>
                    <ArrowUpDown size={10} className="opacity-70" />
                  </div>
                </th>
                <th className="py-2.5 px-3 min-w-[220px] whitespace-nowrap">Remarks</th>
                <th className="py-2.5 px-3 min-w-[110px] text-center whitespace-nowrap bg-[#0f5c29]">Actions</th>
              </tr>
            </thead>

            {/* Alternating Spreadsheet Rows */}
            <tbody className="divide-y divide-[#E5E5E5] font-sans">
              {filteredColdCalls.length === 0 ? (
                <tr>
                  <td colSpan={17} className="py-12 text-center text-[#737373] bg-white">
                    <PhoneCall size={28} className="mx-auto text-[#A3A3A3] mb-2" />
                    <div className="font-semibold text-[#171717]">No prospect records found</div>
                    <p className="text-xs text-[#737373] mt-0.5">Try clearing filters or click &quot;Add Prospect Row&quot;.</p>
                  </td>
                </tr>
              ) : (
                filteredColdCalls.map((prospect, idx) => {
                  const isEven = idx % 2 === 0;
                  const isOverdue = !!(
                    prospect.followUpDate && 
                    prospect.followUpDate < todayStr && 
                    prospect.followUpStatus !== 'Done' && 
                    prospect.followUpStatus !== 'Not Required'
                  );
                  const isHighPriority = prospect.priority === 'High';

                  return (
                    <tr
                      key={prospect.id}
                      className={`divide-x divide-[#E5E5E5] transition-colors hover:bg-[#e8f5e9]/50 ${
                        selectedIds.includes(prospect.id)
                          ? 'bg-emerald-50/70'
                          : isOverdue 
                          ? 'bg-rose-50/50 hover:bg-rose-50' 
                          : isEven 
                            ? 'bg-[#F9FAFB]' 
                            : 'bg-white'
                      }`}
                    >
                      <td className="py-2 px-2.5 text-center">
                        <input
                          type="checkbox"
                          aria-label={`Select ${prospect.companyName || prospect.contactPerson}`}
                          checked={selectedIds.includes(prospect.id)}
                          onChange={(e) => {
                            setSelectedIds((prev) =>
                              e.target.checked
                                ? [...prev, prospect.id]
                                : prev.filter((id) => id !== prospect.id)
                            );
                          }}
                          className="cursor-pointer accent-[#137333]"
                        />
                      </td>
                      {/* 1. Date (Directly Editable) */}
                      <td className="py-1 px-2 text-[#525252] font-mono text-[11px] whitespace-nowrap min-w-[125px]">
                        <input
                          type="date"
                          value={prospect.date}
                          onChange={(e) => handleInlineDateChange(prospect.id, e.target.value)}
                          className="w-full bg-transparent hover:bg-white focus:bg-white border border-transparent hover:border-[#E5E5E5] focus:border-[#137333] rounded px-1.5 py-0.5 text-[11px] font-mono text-[#171717] focus:outline-none transition-colors cursor-pointer"
                          title="Click to edit outreach date"
                        />
                      </td>

                      {/* 2. Company Name */}
                      <td className="py-2 px-3 font-semibold text-[#171717] min-w-[170px]">
                        <div className="flex items-center justify-between gap-1">
                          <span className="truncate">{prospect.companyName}</span>
                          {prospect.isConvertedToClient && (
                            <span className="text-[9px] bg-emerald-100 text-emerald-800 font-bold px-1.5 py-0.2 rounded flex-shrink-0" title="Converted to Client Partner">
                              Won
                            </span>
                          )}
                        </div>
                      </td>

                      {/* 3. Contact Person */}
                      <td className="py-2 px-3 text-[#171717] font-medium min-w-[140px]">
                        {prospect.contactPerson}
                      </td>

                      {/* 4. Designation */}
                      <td className="py-2 px-3 text-[#525252] text-[11px] min-w-[120px]">
                        {prospect.designation || '—'}
                      </td>

                      {/* 5. Phone Number */}
                      <td className="py-2 px-3 text-[#171717] font-mono text-[11px] whitespace-nowrap">
                        <a href={`tel:${prospect.phoneNumber}`} className="hover:underline hover:text-[#137333]">
                          {prospect.phoneNumber}
                        </a>
                      </td>

                      {/* 6. WhatsApp */}
                      <td className="py-2 px-3 text-[#171717] font-mono text-[11px] whitespace-nowrap">
                        {prospect.whatsappNumber ? (
                          <a 
                            href={`https://wa.me/${prospect.whatsappNumber.replace(/[^0-9]/g, '')}`} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="text-[#137333] hover:underline font-semibold"
                          >
                            {prospect.whatsappNumber}
                          </a>
                        ) : '—'}
                      </td>

                      {/* 7. Industry */}
                      <td className="py-2 px-3 text-[#525252] min-w-[140px] text-[11px]">
                        {prospect.industry}
                      </td>

                      {/* 8. Location */}
                      <td className="py-2 px-3 text-[#525252] min-w-[110px] text-[11px]">
                        {prospect.location || '—'}
                      </td>

                      {/* 9. Requirement / Need */}
                      <td className="py-2 px-3 text-[#171717] min-w-[200px] text-[11px] max-w-[240px]">
                        <span className="line-clamp-2" title={prospect.requirementNeed}>
                          {prospect.requirementNeed || '—'}
                        </span>
                      </td>

                      {/* 10. Call Status (Spreadsheet Pill Dropdown) */}
                      <td className="py-2 px-2.5 min-w-[130px]">
                        <select
                          value={prospect.callStatus}
                          onChange={(e) => handleInlineStatusChange(prospect.id, e.target.value as CallStatus)}
                          className={`w-full py-1 px-2 rounded-full border text-[10px] font-semibold transition-colors cursor-pointer focus:outline-none ${getCallStatusPill(prospect.callStatus)}`}
                        >
                          {coldCallConfig.callStatuses.map(s => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                      </td>

                      {/* 11. Response (Spreadsheet Pill Dropdown) */}
                      <td className="py-2 px-2.5 min-w-[140px]">
                        <select
                          value={prospect.response}
                          onChange={(e) => handleInlineResponseChange(prospect.id, e.target.value as CallResponse)}
                          className={`w-full py-1 px-2 rounded-full border text-[10px] font-medium transition-colors cursor-pointer focus:outline-none ${getResponsePill(prospect.response)}`}
                        >
                          {coldCallConfig.responses.map(r => (
                            <option key={r} value={r}>{r}</option>
                          ))}
                        </select>
                      </td>

                      {/* 12. Follow-Up Date (Directly Editable) */}
                      <td className={`py-1 px-2 font-mono text-[11px] whitespace-nowrap min-w-[130px] ${isOverdue ? 'text-rose-700 font-bold' : 'text-[#525252]'}`}>
                        <input
                          type="date"
                          value={prospect.followUpDate || ''}
                          onChange={(e) => handleInlineFollowUpDateChange(prospect.id, e.target.value)}
                          className={`w-full bg-transparent hover:bg-white focus:bg-white border border-transparent hover:border-[#E5E5E5] focus:border-[#137333] rounded px-1.5 py-0.5 text-[11px] font-mono focus:outline-none transition-colors cursor-pointer ${
                            isOverdue 
                              ? 'text-rose-700 font-bold bg-rose-50 border-rose-200' 
                              : 'text-[#171717]'
                          }`}
                          title="Click to edit scheduled follow-up date"
                        />
                      </td>

                      {/* 13. Follow-Up Status (Spreadsheet Pill Dropdown) */}
                      <td className="py-2 px-2.5 min-w-[130px]">
                        <select
                          value={prospect.followUpStatus}
                          onChange={(e) => handleInlineFollowUpStatusChange(prospect.id, e.target.value as FollowUpStatus)}
                          className={`w-full py-1 px-2 rounded-full border text-[10px] font-medium transition-colors cursor-pointer focus:outline-none ${getFollowUpPill(prospect.followUpStatus, isOverdue)}`}
                        >
                          {coldCallConfig.followUpStatuses.map(f => (
                            <option key={f} value={f}>{f}</option>
                          ))}
                        </select>
                      </td>

                      {/* 14. Priority (Spreadsheet Pill Dropdown) */}
                      <td className="py-2 px-2 min-w-[90px]">
                        <select
                          value={prospect.priority}
                          onChange={(e) => handleInlinePriorityChange(prospect.id, e.target.value as PriorityLevel)}
                          className={`w-full py-1 px-1.5 rounded-full border text-[10px] transition-colors cursor-pointer focus:outline-none text-center ${getPriorityPill(prospect.priority)}`}
                        >
                          {coldCallConfig.priorities.map(p => (
                            <option key={p} value={p}>{p}</option>
                          ))}
                        </select>
                      </td>

                      {/* 15. Remarks */}
                      <td className="py-2 px-3 text-[#525252] min-w-[220px] text-[11px] max-w-[260px]">
                        <span className="line-clamp-2" title={prospect.remarks}>
                          {prospect.remarks || '—'}
                        </span>
                      </td>

                      {/* 16. Actions */}
                      <td className="py-2 px-2 text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-1">
                          {/* Log Call Action */}
                          <button
                            onClick={() => {
                              setProspectToLogCall(prospect);
                              setLogCallForm({
                                callStatus: 'Done',
                                response: prospect.response || 'Interested',
                                followUpDate: prospect.followUpDate || todayStr,
                                followUpStatus: 'Scheduled',
                                remarks: prospect.remarks,
                                requirementNeed: prospect.requirementNeed
                              });
                            }}
                            className="p-1 rounded text-[#137333] hover:bg-[#dcfce7] border border-transparent hover:border-[#bbf7d0]"
                            title="Log Call Attempt & Outcomes"
                          >
                            <PhoneCall size={12} />
                          </button>

                          {/* Convert to Client */}
                          {!prospect.isConvertedToClient && (
                            <button
                              onClick={() => setProspectToConvert(prospect)}
                              className="p-1 rounded text-purple-700 hover:bg-purple-100 border border-transparent hover:border-purple-200"
                              title="Convert to Active Client"
                            >
                              <UserCheck size={12} />
                            </button>
                          )}

                          {/* Call History */}
                          <button
                            onClick={() => setProspectForHistory(prospect)}
                            className="p-1 rounded text-[#525252] hover:bg-[#F4F4F5] border border-transparent hover:border-[#E5E5E5]"
                            title="View Call History Logs"
                          >
                            <Clock size={12} />
                          </button>

                          {/* Edit Full Row */}
                          <button
                            onClick={() => setProspectToEdit(prospect)}
                            className="p-1 rounded text-[#525252] hover:bg-[#F4F4F5] border border-transparent hover:border-[#E5E5E5]"
                            title="Edit Prospect Information"
                          >
                            <Edit2 size={12} />
                          </button>

                          {/* Delete to Recycle Bin */}
                          {(isAdmin || isChair) && (
                            <button
                              onClick={() => {
                                requestDelete({
                                  recordType: 'Cold Call Prospect',
                                  recordName: prospect.companyName,
                                  recordSubtitle: `${prospect.contactPerson} (${prospect.designation}) • Phone: ${prospect.phoneNumber} • Status: ${prospect.callStatus}`,
                                  recordId: prospect.id,
                                  impactDetails: [
                                    'Prospect and call conversation history will safely move to the Recycle Bin.',
                                    'Outreach KPIs and conversion analytics will dynamically update.',
                                    'Safely held in the Recycle Bin for 10 days with full restoration capability.'
                                  ],
                                  confirmLabel: 'Move Prospect to Recycle Bin',
                                  onConfirm: () => {
                                    deleteColdCallProspect(prospect.id);
                                  }
                                });
                              }}
                              className="p-1 rounded text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200"
                              title="Delete (Moves to Recycle Bin)"
                            >
                              <Trash2 size={12} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL 1: ADD PROSPECT ROW */}
      {isAddProspectOpen && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-lg border border-[#E5E5E5] shadow-2xl max-w-xl w-full p-5 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#E5E5E5] pb-2.5">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded bg-[#137333] text-white flex items-center justify-center font-bold text-xs">
                  <Plus size={14} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#171717]">Add New Cold Call Prospect</h3>
                  <p className="text-[11px] text-[#737373]">New row will immediately appear in the spreadsheet database</p>
                </div>
              </div>
              <button onClick={() => setIsAddProspectOpen(false)} className="text-[#737373] hover:text-[#171717] p-1">
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleAddProspectSubmit} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-[#737373] mb-1">Date *</label>
                  <input
                    type="date"
                    required
                    value={newProspectForm.date}
                    onChange={(e) => setNewProspectForm(prev => ({ ...prev, date: e.target.value }))}
                    className="w-full px-2.5 py-1.5 bg-[#F4F4F5] border border-[#E5E5E5] rounded text-xs"
                  />
                </div>

                <div>
                  <label className="block font-medium text-[#737373] mb-1">Company Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Acme Innovations"
                    value={newProspectForm.companyName}
                    onChange={(e) => setNewProspectForm(prev => ({ ...prev, companyName: e.target.value }))}
                    className="w-full px-2.5 py-1.5 bg-[#F4F4F5] border border-[#E5E5E5] rounded text-xs font-semibold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-[#737373] mb-1">Contact Person *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Rajesh Kumar"
                    value={newProspectForm.contactPerson}
                    onChange={(e) => setNewProspectForm(prev => ({ ...prev, contactPerson: e.target.value }))}
                    className="w-full px-2.5 py-1.5 bg-[#F4F4F5] border border-[#E5E5E5] rounded text-xs"
                  />
                </div>

                <div>
                  <label className="block font-medium text-[#737373] mb-1">Designation</label>
                  <input
                    type="text"
                    placeholder="e.g. Managing Director"
                    value={newProspectForm.designation}
                    onChange={(e) => setNewProspectForm(prev => ({ ...prev, designation: e.target.value }))}
                    className="w-full px-2.5 py-1.5 bg-[#F4F4F5] border border-[#E5E5E5] rounded text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-[#737373] mb-1">Phone Number *</label>
                  <input
                    type="tel"
                    required
                    placeholder="+91 98400 12345"
                    value={newProspectForm.phoneNumber}
                    onChange={(e) => setNewProspectForm(prev => ({ ...prev, phoneNumber: e.target.value }))}
                    className="w-full px-2.5 py-1.5 bg-[#F4F4F5] border border-[#E5E5E5] rounded text-xs font-mono"
                  />
                </div>

                <div>
                  <label className="block font-medium text-[#737373] mb-1">WhatsApp Number</label>
                  <input
                    type="tel"
                    placeholder="Same as phone or separate"
                    value={newProspectForm.whatsappNumber}
                    onChange={(e) => setNewProspectForm(prev => ({ ...prev, whatsappNumber: e.target.value }))}
                    className="w-full px-2.5 py-1.5 bg-[#F4F4F5] border border-[#E5E5E5] rounded text-xs font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-[#737373] mb-1">Industry</label>
                  <select
                    value={newProspectForm.industry}
                    onChange={(e) => setNewProspectForm(prev => ({ ...prev, industry: e.target.value }))}
                    className="w-full px-2.5 py-1.5 bg-[#F4F4F5] border border-[#E5E5E5] rounded text-xs"
                  >
                    {coldCallConfig.industries.map(ind => (
                      <option key={ind} value={ind}>{ind}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-medium text-[#737373] mb-1">Location</label>
                  <input
                    type="text"
                    placeholder="e.g. Chennai / Bangalore"
                    value={newProspectForm.location}
                    onChange={(e) => setNewProspectForm(prev => ({ ...prev, location: e.target.value }))}
                    className="w-full px-2.5 py-1.5 bg-[#F4F4F5] border border-[#E5E5E5] rounded text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-[#737373] mb-1">Requirement / Need *</label>
                <textarea
                  rows={2}
                  required
                  placeholder="e.g. Website Overhaul, Social Media Reels Retainer, Brand Identity, Full Stack Web App"
                  value={newProspectForm.requirementNeed}
                  onChange={(e) => setNewProspectForm(prev => ({ ...prev, requirementNeed: e.target.value }))}
                  className="w-full px-2.5 py-1.5 bg-[#F4F4F5] border border-[#E5E5E5] rounded text-xs focus:outline-none focus:border-[#137333]"
                />
              </div>

              <div className="grid grid-cols-3 gap-2 p-2.5 bg-[#FAFAFA] border border-[#E5E5E5] rounded">
                <div>
                  <label className="block font-medium text-[#737373] mb-1">Call Status</label>
                  <select
                    value={newProspectForm.callStatus}
                    onChange={(e) => setNewProspectForm(prev => ({ ...prev, callStatus: e.target.value as CallStatus }))}
                    className="w-full px-2 py-1 bg-white border border-[#E5E5E5] rounded text-xs"
                  >
                    {coldCallConfig.callStatuses.map(s => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-medium text-[#737373] mb-1">Response</label>
                  <select
                    value={newProspectForm.response}
                    onChange={(e) => setNewProspectForm(prev => ({ ...prev, response: e.target.value as CallResponse }))}
                    className="w-full px-2 py-1 bg-white border border-[#E5E5E5] rounded text-xs"
                  >
                    {coldCallConfig.responses.map(r => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-medium text-[#737373] mb-1">Priority</label>
                  <select
                    value={newProspectForm.priority}
                    onChange={(e) => setNewProspectForm(prev => ({ ...prev, priority: e.target.value as PriorityLevel }))}
                    className="w-full px-2 py-1 bg-white border border-[#E5E5E5] rounded text-xs"
                  >
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block font-medium text-[#737373] mb-1">Follow-Up Date</label>
                  <input
                    type="date"
                    value={newProspectForm.followUpDate}
                    onChange={(e) => setNewProspectForm(prev => ({ ...prev, followUpDate: e.target.value }))}
                    className="w-full px-2.5 py-1.5 bg-[#F4F4F5] border border-[#E5E5E5] rounded text-xs"
                  />
                </div>

                <div>
                  <label className="block font-medium text-[#737373] mb-1">Follow-Up Status</label>
                  <select
                    value={newProspectForm.followUpStatus}
                    onChange={(e) => setNewProspectForm(prev => ({ ...prev, followUpStatus: e.target.value as FollowUpStatus }))}
                    className="w-full px-2.5 py-1.5 bg-[#F4F4F5] border border-[#E5E5E5] rounded text-xs"
                  >
                    {coldCallConfig.followUpStatuses.map(f => (
                      <option key={f} value={f}>{f}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-medium text-[#737373] mb-1">Responsible Chair / Outreach</label>
                  <select
                    value={newProspectForm.assignedChair}
                    onChange={(e) => setNewProspectForm(prev => ({ ...prev, assignedChair: e.target.value }))}
                    className="w-full px-2.5 py-1.5 bg-[#F4F4F5] border border-[#E5E5E5] rounded text-xs"
                  >
                    {users.map(u => (
                      <option key={u.id} value={u.name}>{u.name} ({u.role})</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-medium text-[#737373] mb-1">Remarks</label>
                <textarea
                  rows={2}
                  placeholder="Notes from initial call or context..."
                  value={newProspectForm.remarks}
                  onChange={(e) => setNewProspectForm(prev => ({ ...prev, remarks: e.target.value }))}
                  className="w-full px-2.5 py-1.5 bg-[#F4F4F5] border border-[#E5E5E5] rounded text-xs"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E5E5E5]">
                <button
                  type="button"
                  onClick={() => setIsAddProspectOpen(false)}
                  className="px-3 py-1.5 border border-[#E5E5E5] text-[#525252] hover:bg-[#F4F4F5] rounded text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-[#137333] hover:bg-[#0f5c29] text-white rounded text-xs font-semibold shadow-sm transition-colors"
                >
                  Save Prospect Row
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: QUICK LOG CALL ATTEMPT */}
      {prospectToLogCall && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-lg border border-[#E5E5E5] shadow-2xl max-w-md w-full p-5 space-y-4">
            <div className="flex items-start justify-between border-b border-[#E5E5E5] pb-2.5">
              <div>
                <h3 className="text-sm font-bold text-[#171717]">
                  Log Cold Call: {prospectToLogCall.companyName}
                </h3>
                <p className="text-[11px] text-[#737373]">
                  Contact: {prospectToLogCall.contactPerson} ({prospectToLogCall.phoneNumber})
                </p>
              </div>
              <button onClick={() => setProspectToLogCall(null)} className="text-[#737373] hover:text-[#171717] p-1">
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleLogCallSubmit} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-medium text-[#737373] mb-1">Call Status *</label>
                  <select
                    value={logCallForm.callStatus}
                    onChange={(e) => setLogCallForm(prev => ({ ...prev, callStatus: e.target.value as CallStatus }))}
                    className="w-full px-2 py-1.5 bg-[#F4F4F5] border border-[#E5E5E5] rounded text-xs"
                  >
                    {coldCallConfig.callStatuses.map(s => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-medium text-[#737373] mb-1">Response Received *</label>
                  <select
                    value={logCallForm.response}
                    onChange={(e) => setLogCallForm(prev => ({ ...prev, response: e.target.value as CallResponse }))}
                    className="w-full px-2 py-1.5 bg-[#F4F4F5] border border-[#E5E5E5] rounded text-xs font-semibold"
                  >
                    {coldCallConfig.responses.map(r => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-medium text-[#737373] mb-1">Requirement / Discovered Need</label>
                <input
                  type="text"
                  placeholder="e.g. 4K Video Editing, Social Media Management"
                  value={logCallForm.requirementNeed}
                  onChange={(e) => setLogCallForm(prev => ({ ...prev, requirementNeed: e.target.value }))}
                  className="w-full px-2.5 py-1.5 bg-[#F4F4F5] border border-[#E5E5E5] rounded text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-medium text-[#737373] mb-1">Follow-Up Date</label>
                  <input
                    type="date"
                    value={logCallForm.followUpDate}
                    onChange={(e) => setLogCallForm(prev => ({ ...prev, followUpDate: e.target.value }))}
                    className="w-full px-2 py-1.5 bg-[#F4F4F5] border border-[#E5E5E5] rounded text-xs"
                  />
                </div>

                <div>
                  <label className="block font-medium text-[#737373] mb-1">Follow-Up Status</label>
                  <select
                    value={logCallForm.followUpStatus}
                    onChange={(e) => setLogCallForm(prev => ({ ...prev, followUpStatus: e.target.value as FollowUpStatus }))}
                    className="w-full px-2 py-1.5 bg-[#F4F4F5] border border-[#E5E5E5] rounded text-xs"
                  >
                    {coldCallConfig.followUpStatuses.map(f => (
                      <option key={f} value={f}>{f}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-medium text-[#737373] mb-1">Call Remarks & Conversation Notes *</label>
                <textarea
                  rows={3}
                  required
                  placeholder="What was discussed? Next action items..."
                  value={logCallForm.remarks}
                  onChange={(e) => setLogCallForm(prev => ({ ...prev, remarks: e.target.value }))}
                  className="w-full px-2.5 py-1.5 bg-[#F4F4F5] border border-[#E5E5E5] rounded text-xs"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E5E5E5]">
                <button
                  type="button"
                  onClick={() => setProspectToLogCall(null)}
                  className="px-3 py-1.5 border border-[#E5E5E5] text-[#525252] hover:bg-[#F4F4F5] rounded text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-[#137333] hover:bg-[#0f5c29] text-white rounded text-xs font-semibold shadow-sm"
                >
                  Save Call Log
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: CONVERT PROSPECT TO CLIENT */}
      {prospectToConvert && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-lg border border-purple-200 shadow-2xl max-w-md w-full p-5 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-purple-50 text-purple-700 border border-purple-200 flex items-center justify-center flex-shrink-0">
                <UserCheck size={20} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-[#171717]">
                  Convert Cold Call to Client Partner
                </h3>
                <p className="text-xs text-[#737373] mt-0.5">
                  Promote &quot;{prospectToConvert.companyName}&quot; into an active commercial client workspace.
                </p>
              </div>
            </div>

            <div className="bg-purple-50/70 border border-purple-100 rounded p-3 text-xs space-y-1.5 text-purple-950">
              <div><strong>Company Name:</strong> {prospectToConvert.companyName}</div>
              <div><strong>Contact Person:</strong> {prospectToConvert.contactPerson} ({prospectToConvert.designation || 'Lead'})</div>
              <div><strong>Phone / WhatsApp:</strong> {prospectToConvert.phoneNumber}</div>
              <div><strong>Industry & Location:</strong> {prospectToConvert.industry} ({prospectToConvert.location || 'India'})</div>
              <div><strong>Requirement:</strong> {prospectToConvert.requirementNeed || 'Confirmed Agency Retainer'}</div>
              <div><strong>Remarks:</strong> {prospectToConvert.remarks}</div>
            </div>

            <p className="text-xs text-[#737373]">
              A new Client profile will be initialized. All commercial terms, deliverables, and projects can now be linked directly to this account.
            </p>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E5E5E5]">
              <button
                type="button"
                onClick={() => setProspectToConvert(null)}
                className="px-3 py-1.5 border border-[#E5E5E5] text-[#525252] hover:bg-[#F4F4F5] rounded text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  convertColdCallToClient(prospectToConvert.id);
                  setProspectToConvert(null);
                }}
                className="px-4 py-1.5 bg-purple-700 hover:bg-purple-800 text-white rounded text-xs font-semibold shadow-sm"
              >
                Confirm & Create Client
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 4: CALL HISTORY TIMELINE */}
      {prospectForHistory && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-lg border border-[#E5E5E5] shadow-2xl max-w-lg w-full p-5 space-y-4 max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-[#E5E5E5] pb-2.5">
              <div>
                <h3 className="text-sm font-bold text-[#171717]">
                  Outreach Call History: {prospectForHistory.companyName}
                </h3>
                <p className="text-[11px] text-[#737373]">
                  Contact: {prospectForHistory.contactPerson} • {prospectForHistory.phoneNumber}
                </p>
              </div>
              <button onClick={() => setProspectForHistory(null)} className="text-[#737373] hover:text-[#171717] p-1">
                <X size={16} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2.5 text-xs">
              {(prospectForHistory.callLogs && prospectForHistory.callLogs.length > 0) ? (
                prospectForHistory.callLogs.map((log, idx) => (
                  <div key={log.id || idx} className="p-3 bg-[#FAFAFA] border border-[#E5E5E5] rounded space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[#171717]">
                        {log.callDate} {log.callTime && `@ ${log.callTime}`}
                      </span>
                      <span className="text-[10px] text-[#737373]">By: {log.callerName}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-0.5 rounded-full text-[9px] font-semibold ${getCallStatusPill(log.callStatus)}`}>
                        {log.callStatus}
                      </span>
                      <span className={`px-2 py-0.5 rounded-full text-[9px] font-medium ${getResponsePill(log.response)}`}>
                        Response: {log.response}
                      </span>
                      {log.followUpDate && (
                        <span className="text-[10px] text-amber-800 font-mono">
                          Follow-Up: {formatDate(log.followUpDate)}
                        </span>
                      )}
                    </div>

                    <p className="text-[11px] text-[#525252] mt-1 bg-white p-2 rounded border border-[#E5E5E5]">
                      {log.remarks}
                    </p>
                  </div>
                ))
              ) : (
                <div className="text-center py-8 text-[#737373]">
                  No prior call logs logged yet. Initial record created on {prospectForHistory.date}.
                </div>
              )}
            </div>

            <div className="flex items-center justify-end pt-2 border-t border-[#E5E5E5]">
              <button
                onClick={() => setProspectForHistory(null)}
                className="px-3 py-1.5 bg-[#171717] text-white hover:bg-black rounded text-xs font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 5: CONFIGURE DROPDOWN OPTIONS (NO CODE REQUIRED) */}
      {showConfigModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-lg border border-[#E5E5E5] shadow-2xl max-w-xl w-full p-5 space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#E5E5E5] pb-2.5">
              <div className="flex items-center gap-2">
                <Settings size={16} className="text-[#137333]" />
                <h3 className="text-sm font-bold text-[#171717]">
                  Configure Cold Call Dropdown Options
                </h3>
              </div>
              <button onClick={() => setShowConfigModal(false)} className="text-[#737373] hover:text-[#171717] p-1">
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveConfig} className="space-y-3 text-xs">
              <p className="text-[11px] text-[#737373]">
                Edit the choices available in the Cold Call spreadsheet dropdowns. Enter each option on a new line.
              </p>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#171717] mb-1">Call Statuses</label>
                  <textarea
                    rows={6}
                    value={configState.callStatusesText}
                    onChange={(e) => setConfigState(prev => ({ ...prev, callStatusesText: e.target.value }))}
                    className="w-full p-2 bg-[#F4F4F5] border border-[#E5E5E5] rounded text-xs font-mono"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#171717] mb-1">Responses</label>
                  <textarea
                    rows={6}
                    value={configState.responsesText}
                    onChange={(e) => setConfigState(prev => ({ ...prev, responsesText: e.target.value }))}
                    className="w-full p-2 bg-[#F4F4F5] border border-[#E5E5E5] rounded text-xs font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#171717] mb-1">Follow-Up Statuses</label>
                  <textarea
                    rows={5}
                    value={configState.followUpStatusesText}
                    onChange={(e) => setConfigState(prev => ({ ...prev, followUpStatusesText: e.target.value }))}
                    className="w-full p-2 bg-[#F4F4F5] border border-[#E5E5E5] rounded text-xs font-mono"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#171717] mb-1">Industries</label>
                  <textarea
                    rows={5}
                    value={configState.industriesText}
                    onChange={(e) => setConfigState(prev => ({ ...prev, industriesText: e.target.value }))}
                    className="w-full p-2 bg-[#F4F4F5] border border-[#E5E5E5] rounded text-xs font-mono"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E5E5E5]">
                <button
                  type="button"
                  onClick={() => setShowConfigModal(false)}
                  className="px-3 py-1.5 border border-[#E5E5E5] text-[#525252] hover:bg-[#F4F4F5] rounded text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-[#137333] hover:bg-[#0f5c29] text-white rounded text-xs font-semibold shadow-sm"
                >
                  Save Dropdown Configuration
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 6: EDIT ROW */}
      {prospectToEdit && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-lg border border-[#E5E5E5] shadow-2xl max-w-lg w-full p-5 space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#E5E5E5] pb-2.5">
              <h3 className="text-sm font-bold text-[#171717]">
                Edit Prospect: {prospectToEdit.companyName}
              </h3>
              <button onClick={() => setProspectToEdit(null)} className="text-[#737373] hover:text-[#171717] p-1">
                <X size={16} />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-medium text-[#737373] mb-1">Outreach Date</label>
                  <input
                    type="date"
                    value={prospectToEdit.date}
                    onChange={(e) => setProspectToEdit({ ...prospectToEdit, date: e.target.value })}
                    className="w-full px-2 py-1.5 bg-[#F4F4F5] border border-[#E5E5E5] rounded"
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#737373] mb-1">Follow-Up Date</label>
                  <input
                    type="date"
                    value={prospectToEdit.followUpDate || ''}
                    onChange={(e) => setProspectToEdit({ ...prospectToEdit, followUpDate: e.target.value })}
                    className="w-full px-2 py-1.5 bg-[#F4F4F5] border border-[#E5E5E5] rounded"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-medium text-[#737373] mb-1">Company Name</label>
                  <input
                    type="text"
                    value={prospectToEdit.companyName}
                    onChange={(e) => setProspectToEdit({ ...prospectToEdit, companyName: e.target.value })}
                    className="w-full px-2 py-1.5 bg-[#F4F4F5] border border-[#E5E5E5] rounded"
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#737373] mb-1">Contact Person</label>
                  <input
                    type="text"
                    value={prospectToEdit.contactPerson}
                    onChange={(e) => setProspectToEdit({ ...prospectToEdit, contactPerson: e.target.value })}
                    className="w-full px-2 py-1.5 bg-[#F4F4F5] border border-[#E5E5E5] rounded"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block font-medium text-[#737373] mb-1">Designation</label>
                  <input
                    type="text"
                    value={prospectToEdit.designation || ''}
                    onChange={(e) => setProspectToEdit({ ...prospectToEdit, designation: e.target.value })}
                    className="w-full px-2 py-1.5 bg-[#F4F4F5] border border-[#E5E5E5] rounded"
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#737373] mb-1">Phone Number</label>
                  <input
                    type="text"
                    value={prospectToEdit.phoneNumber}
                    onChange={(e) => setProspectToEdit({ ...prospectToEdit, phoneNumber: e.target.value })}
                    className="w-full px-2 py-1.5 bg-[#F4F4F5] border border-[#E5E5E5] rounded font-mono"
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#737373] mb-1">WhatsApp</label>
                  <input
                    type="text"
                    value={prospectToEdit.whatsappNumber}
                    onChange={(e) => setProspectToEdit({ ...prospectToEdit, whatsappNumber: e.target.value })}
                    className="w-full px-2 py-1.5 bg-[#F4F4F5] border border-[#E5E5E5] rounded font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-medium text-[#737373] mb-1">Industry</label>
                  <select
                    value={prospectToEdit.industry}
                    onChange={(e) => setProspectToEdit({ ...prospectToEdit, industry: e.target.value })}
                    className="w-full px-2 py-1.5 bg-[#F4F4F5] border border-[#E5E5E5] rounded"
                  >
                    {coldCallConfig.industries.map(ind => (
                      <option key={ind} value={ind}>{ind}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-[#737373] mb-1">Location</label>
                  <input
                    type="text"
                    value={prospectToEdit.location || ''}
                    onChange={(e) => setProspectToEdit({ ...prospectToEdit, location: e.target.value })}
                    className="w-full px-2 py-1.5 bg-[#F4F4F5] border border-[#E5E5E5] rounded"
                  />
                </div>
              </div>

              <div className="grid grid-cols-4 gap-2 p-2 bg-[#FAFAFA] border border-[#E5E5E5] rounded">
                <div>
                  <label className="block font-medium text-[#737373] mb-1">Call Status</label>
                  <select
                    value={prospectToEdit.callStatus}
                    onChange={(e) => setProspectToEdit({ ...prospectToEdit, callStatus: e.target.value as CallStatus })}
                    className="w-full px-1.5 py-1 bg-white border border-[#E5E5E5] rounded"
                  >
                    {coldCallConfig.callStatuses.map(s => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-[#737373] mb-1">Response</label>
                  <select
                    value={prospectToEdit.response}
                    onChange={(e) => setProspectToEdit({ ...prospectToEdit, response: e.target.value as CallResponse })}
                    className="w-full px-1.5 py-1 bg-white border border-[#E5E5E5] rounded"
                  >
                    {coldCallConfig.responses.map(r => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-[#737373] mb-1">Follow-Up Status</label>
                  <select
                    value={prospectToEdit.followUpStatus}
                    onChange={(e) => setProspectToEdit({ ...prospectToEdit, followUpStatus: e.target.value as FollowUpStatus })}
                    className="w-full px-1.5 py-1 bg-white border border-[#E5E5E5] rounded"
                  >
                    {coldCallConfig.followUpStatuses.map(f => (
                      <option key={f} value={f}>{f}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-[#737373] mb-1">Priority</label>
                  <select
                    value={prospectToEdit.priority}
                    onChange={(e) => setProspectToEdit({ ...prospectToEdit, priority: e.target.value as PriorityLevel })}
                    className="w-full px-1.5 py-1 bg-white border border-[#E5E5E5] rounded"
                  >
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-medium text-[#737373] mb-1">Requirement / Need</label>
                <textarea
                  rows={2}
                  value={prospectToEdit.requirementNeed}
                  onChange={(e) => setProspectToEdit({ ...prospectToEdit, requirementNeed: e.target.value })}
                  className="w-full px-2 py-1.5 bg-[#F4F4F5] border border-[#E5E5E5] rounded"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-medium text-[#737373] mb-1">Responsible Outreach</label>
                  <select
                    value={prospectToEdit.assignedChair || currentUser.name}
                    onChange={(e) => setProspectToEdit({ ...prospectToEdit, assignedChair: e.target.value })}
                    className="w-full px-2 py-1.5 bg-[#F4F4F5] border border-[#E5E5E5] rounded"
                  >
                    {users.map(u => (
                      <option key={u.id} value={u.name}>{u.name} ({u.role})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-[#737373] mb-1">Remarks</label>
                  <textarea
                    rows={1}
                    value={prospectToEdit.remarks}
                    onChange={(e) => setProspectToEdit({ ...prospectToEdit, remarks: e.target.value })}
                    className="w-full px-2 py-1.5 bg-[#F4F4F5] border border-[#E5E5E5] rounded"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E5E5E5]">
              <button
                type="button"
                onClick={() => setProspectToEdit(null)}
                className="px-3 py-1.5 border border-[#E5E5E5] text-[#525252] hover:bg-[#F4F4F5] rounded text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  updateColdCallProspect(prospectToEdit.id, prospectToEdit);
                  setProspectToEdit(null);
                }}
                className="px-4 py-1.5 bg-[#137333] hover:bg-[#0f5c29] text-white rounded text-xs font-semibold"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

