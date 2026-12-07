'use client';

import React, { useState } from 'react';
import { 
  Calendar as CalendarIcon, 
  Clock, 
  Video, 
  Plus, 
  Search, 
  Filter, 
  User, 
  Users, 
  Building2, 
  CheckCircle2, 
  XCircle, 
  AlertCircle, 
  Play, 
  Square, 
  ExternalLink, 
  MessageSquare, 
  Send, 
  RotateCcw, 
  Edit3, 
  Trash2, 
  ChevronLeft, 
  ChevronRight, 
  UserCheck, 
  Target, 
  PhoneCall, 
  CheckSquare, 
  Sparkles, 
  TrendingUp, 
  BarChart2, 
  ListFilter,
  ArrowRight,
  Info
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
import { Meeting, MeetingCategory, MeetingStatus, MeetingPlatform, MeetingNotification } from '@/types';
import { formatDate } from '@/lib/utils';

export const MeetingsView: React.FC = () => {
  const { 
    meetings, 
    meetingNotifications, 
    clients, 
    projects, 
    users, 
    employees, 
    currentUser, 
    isAdmin, 
    isChair, 
    addMeeting, 
    updateMeeting, 
    deleteMeeting, 
    requestDelete,
    startMeeting, 
    endMeeting, 
    correctMeetingTimes, 
    rescheduleMeeting, 
    cancelMeeting, 
    sendMeetingMessage, 
    markMeetingNotificationRead, 
    addTask, 
    addClient 
  } = useAgency();

  // Navigation & View Mode
  const [activeCategoryTab, setActiveCategoryTab] = useState<'All' | 'Client' | 'Outreach' | 'Team'>('All');
  const [viewMode, setViewMode] = useState<'list' | 'calendar' | 'analytics'>('list');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedMonth, setSelectedMonth] = useState<Date>(new Date(2026, 10, 1)); // Nov 2026

  // Modals state
  const [isNewMeetingModalOpen, setIsNewMeetingModalOpen] = useState(false);
  const [meetingToEdit, setMeetingToEdit] = useState<Meeting | null>(null);
  const [meetingToReschedule, setMeetingToReschedule] = useState<Meeting | null>(null);
  const [meetingToCancel, setMeetingToCancel] = useState<Meeting | null>(null);
  const [meetingToCorrectTimes, setMeetingToCorrectTimes] = useState<Meeting | null>(null);
  const [meetingForMessage, setMeetingForMessage] = useState<Meeting | null>(null);
  const [meetingForFollowUpTask, setMeetingForFollowUpTask] = useState<Meeting | null>(null);
  const [outreachToConvert, setOutreachToConvert] = useState<Meeting | null>(null);
  const [selectedMeetingDetails, setSelectedMeetingDetails] = useState<Meeting | null>(null);

  // Form states
  const [newMeetingForm, setNewMeetingForm] = useState({
    title: '',
    category: 'Client' as MeetingCategory,
    status: 'Scheduled' as MeetingStatus,
    meetingDate: new Date().toISOString().split('T')[0],
    scheduledStartTime: '11:00',
    scheduledEndTime: '11:45',
    platform: 'Google Meet' as MeetingPlatform,
    meetingLink: 'https://meet.google.com/odd-',
    location: '',
    agenda: '',
    description: '',
    organizer: currentUser.name,
    assignedChair: currentUser.name,
    participants: [currentUser.name],
    // Client
    clientId: clients[0]?.id || '',
    contactPerson: '',
    projectId: '',
    nextMeetingDate: '',
    // Outreach
    prospectName: '',
    companyName: '',
    contactEmail: '',
    contactNumber: '',
    outreachType: 'Discovery Call' as const,
    outreachStatus: 'Meeting Scheduled' as const,
    followUpDate: '',
    followUpActions: '',
    // Team
    teamMeetingType: 'Weekly Review' as const,
    participantScope: 'All Chairs' as const,
    actionItemsText: '',
    notes: '',
    outcomes: ''
  });

  const [rescheduleData, setRescheduleData] = useState({
    newDate: '',
    startTime: '',
    endTime: '',
    reason: ''
  });

  const [cancelReason, setCancelReason] = useState('');

  const [correctTimesData, setCorrectTimesData] = useState({
    actualStartTime: '',
    actualEndTime: ''
  });

  const [messageData, setMessageData] = useState({
    message: '',
    type: 'Reminder' as MeetingNotification['type'],
    selectedRecipients: [] as string[]
  });

  const [followUpTaskData, setFollowUpTaskData] = useState({
    title: '',
    assignee: currentUser.name,
    dueDate: new Date().toISOString().split('T')[0],
    priority: 'High' as const,
    description: ''
  });

  // Calculate Metrics from Actual Records
  const totalMeetings = meetings.length;
  const todayStr = new Date().toISOString().split('T')[0]; // Canonical current app date

  const meetingsToday = meetings.filter(m => m.meetingDate === todayStr).length;
  const upcomingMeetings = meetings.filter(m => m.status === 'Scheduled' || m.status === 'Rescheduled').length;
  const completedMeetings = meetings.filter(m => m.status === 'Completed').length;
  const cancelledMeetings = meetings.filter(m => m.status === 'Cancelled').length;

  const clientMeetingsCount = meetings.filter(m => m.category === 'Client').length;
  const outreachMeetingsCount = meetings.filter(m => m.category === 'Outreach').length;
  const teamMeetingsCount = meetings.filter(m => m.category === 'Team').length;

  // Scheduled hours vs Actual hours
  const totalScheduledMinutes = meetings.reduce((sum, m) => sum + (Number(m.scheduledDuration) || 0), 0);
  const totalActualMinutes = meetings.reduce((sum, m) => sum + (Number(m.actualDuration) || 0), 0);
  const totalScheduledHours = (totalScheduledMinutes / 60).toFixed(1);
  const totalActualHours = (totalActualMinutes / 60).toFixed(1);

  // Filtered List
  const filteredMeetings = meetings.filter(m => {
    const matchesCategory = activeCategoryTab === 'All' || m.category === activeCategoryTab;
    const matchesStatus = statusFilter === 'All' || m.status === statusFilter;
    const matchesSearch = 
      m.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (m.clientName && m.clientName.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (m.companyName && m.companyName.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (m.prospectName && m.prospectName.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (m.agenda && m.agenda.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (m.organizer && m.organizer.toLowerCase().includes(searchQuery.toLowerCase()));

    return matchesCategory && matchesStatus && matchesSearch;
  });

  // Handle Form Submission for Create
  const handleCreateMeeting = (e: React.FormEvent) => {
    e.preventDefault();
    const actionItems = newMeetingForm.actionItemsText
      ? newMeetingForm.actionItemsText.split('\n').map(s => s.trim()).filter(Boolean)
      : [];

    const selectedClient = clients.find(c => c.id === newMeetingForm.clientId);
    const selectedProj = projects.find(p => p.id === newMeetingForm.projectId);

    addMeeting({
      title: newMeetingForm.title,
      category: newMeetingForm.category,
      status: newMeetingForm.status,
      meetingDate: newMeetingForm.meetingDate,
      scheduledStartTime: newMeetingForm.scheduledStartTime,
      scheduledEndTime: newMeetingForm.scheduledEndTime,
      platform: newMeetingForm.platform,
      meetingLink: newMeetingForm.meetingLink,
      location: newMeetingForm.location,
      agenda: newMeetingForm.agenda,
      description: newMeetingForm.description,
      organizer: newMeetingForm.organizer,
      assignedChair: newMeetingForm.assignedChair,
      participants: newMeetingForm.participants,
      // Client
      clientId: newMeetingForm.category === 'Client' ? newMeetingForm.clientId : undefined,
      clientName: newMeetingForm.category === 'Client' ? (selectedClient?.name || '') : undefined,
      contactPerson: newMeetingForm.contactPerson || selectedClient?.contactPerson,
      projectId: newMeetingForm.projectId || undefined,
      projectTitle: selectedProj?.title,
      nextMeetingDate: newMeetingForm.nextMeetingDate || undefined,
      // Outreach
      prospectName: newMeetingForm.category === 'Outreach' ? newMeetingForm.prospectName : undefined,
      companyName: newMeetingForm.category === 'Outreach' ? newMeetingForm.companyName : undefined,
      contactEmail: newMeetingForm.contactEmail,
      contactNumber: newMeetingForm.contactNumber,
      outreachType: newMeetingForm.outreachType,
      outreachStatus: newMeetingForm.outreachStatus,
      followUpDate: newMeetingForm.followUpDate,
      followUpActions: newMeetingForm.followUpActions,
      // Team
      teamMeetingType: newMeetingForm.category === 'Team' ? newMeetingForm.teamMeetingType : undefined,
      participantScope: newMeetingForm.participantScope,
      actionItems,
      notes: newMeetingForm.notes,
      outcomes: newMeetingForm.outcomes
    });

    setIsNewMeetingModalOpen(false);
  };

  // Convert Outreach Prospect to Client Modal
  const handleConfirmConvertToClient = (meeting: Meeting) => {
    if (!meeting.companyName && !meeting.prospectName) return;

    addClient({
      name: meeting.companyName || meeting.prospectName || 'New Client',
      slug: (meeting.companyName || meeting.prospectName || 'new-client').toLowerCase().replace(/\s+/g, '-'),
      logo: (meeting.companyName || meeting.prospectName || 'OH').substring(0, 2).toUpperCase(),
      status: 'Active',
      industry: 'Brand & Creative Strategy',
      scopeOfWork: ['Growth Strategy', 'Content Production'],
      accountManager: currentUser.name,
      contactPerson: meeting.contactPerson || meeting.prospectName || '',
      contactEmail: meeting.contactEmail || '',
      activeProjectsCount: 0,
      pendingDeliverablesCount: 0,
      contractValue: 0,
      amountReceived: 0,
      outstandingBalance: 0,
      projectExpenses: 0,
      netEarnings: 0,
      notes: `Converted from business development outreach: "${meeting.title}". Outcome: ${meeting.outcomes || 'Successfully closed'}.`
    });

    // Update meeting status
    updateMeeting(meeting.id, {
      outreachStatus: 'Won',
      status: 'Completed',
      notes: `${meeting.notes ? meeting.notes + '\n' : ''}[Converted to Client Partner] Account profile created.`
    });

    setOutreachToConvert(null);
  };

  // Create Follow-up Task
  const handleCreateFollowUpTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!meetingForFollowUpTask) return;

    addTask({
      title: followUpTaskData.title,
      assignee: followUpTaskData.assignee,
      dueDate: followUpTaskData.dueDate,
      priority: followUpTaskData.priority,
      status: 'To Do',
      description: `${followUpTaskData.description} (Origin: Meeting "${meetingForFollowUpTask.title}")`,
      clientId: meetingForFollowUpTask.clientId,
      clientName: meetingForFollowUpTask.clientName,
      projectId: meetingForFollowUpTask.projectId,
      projectTitle: meetingForFollowUpTask.projectTitle
    });

    // Append to meeting notes
    updateMeeting(meetingForFollowUpTask.id, {
      notes: `${meetingForFollowUpTask.notes ? meetingForFollowUpTask.notes + '\n' : ''}[Follow-up Task Assigned]: ${followUpTaskData.title} -> ${followUpTaskData.assignee}`
    });

    setMeetingForFollowUpTask(null);
  };

  // Helper for Status Badge
  const getStatusBadge = (status: MeetingStatus) => {
    switch (status) {
      case 'Scheduled':
        return <span className="bg-blue-50 text-blue-700 border border-blue-200 px-2 py-0.5 rounded font-medium text-[10px]">Scheduled</span>;
      case 'In Progress':
        return <span className="bg-emerald-500 text-white font-semibold animate-pulse px-2 py-0.5 rounded text-[10px]">Live / In Progress</span>;
      case 'Completed':
        return <span className="bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded font-medium text-[10px]">Completed</span>;
      case 'Rescheduled':
        return <span className="bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 rounded font-medium text-[10px]">Rescheduled</span>;
      case 'Cancelled':
        return <span className="bg-rose-50 text-rose-700 border border-rose-200 px-2 py-0.5 rounded font-medium text-[10px]">Cancelled</span>;
      case 'Missed':
        return <span className="bg-neutral-100 text-neutral-700 border border-neutral-300 px-2 py-0.5 rounded font-medium text-[10px]">Missed</span>;
      default:
        return null;
    }
  };

  // Calendar Days generator
  const getDaysInMonth = (year: number, month: number) => {
    const date = new Date(year, month, 1);
    const days = [];
    while (date.getMonth() === month) {
      days.push(new Date(date));
      date.setDate(date.getDate() + 1);
    }
    return days;
  };

  const calendarDays = getDaysInMonth(selectedMonth.getFullYear(), selectedMonth.getMonth());
  const firstDayIndex = new Date(selectedMonth.getFullYear(), selectedMonth.getMonth(), 1).getDay();

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="bg-white border border-[#E5E5E5] rounded p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-[#171717] tracking-tight">
              Meetings & Schedule Command Center
            </h2>
            <span className="text-[10px] bg-neutral-100 text-[#171717] font-semibold px-2 py-0.5 rounded border border-[#E5E5E5]">
              Synchronized Schedule
            </span>
          </div>
          <p className="text-xs text-[#737373] mt-0.5">
            Client sessions, outreach pipeline calls, and internal agency reviews with integrated duration tracking, direct meeting links, and participant messaging.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* View Mode Toggle */}
          <div className="flex items-center bg-[#F4F4F5] p-0.5 rounded border border-[#E5E5E5] text-xs">
            <button
              onClick={() => setViewMode('list')}
              className={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors ${
                viewMode === 'list' ? 'bg-white text-[#171717] shadow-sm font-semibold' : 'text-[#737373] hover:text-[#171717]'
              }`}
            >
              List View
            </button>
            <button
              onClick={() => setViewMode('calendar')}
              className={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors ${
                viewMode === 'calendar' ? 'bg-white text-[#171717] shadow-sm font-semibold' : 'text-[#737373] hover:text-[#171717]'
              }`}
            >
              Calendar
            </button>
            <button
              onClick={() => setViewMode('analytics')}
              className={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors ${
                viewMode === 'analytics' ? 'bg-white text-[#171717] shadow-sm font-semibold' : 'text-[#737373] hover:text-[#171717]'
              }`}
            >
              Analytics
            </button>
          </div>

          {(isAdmin || isChair) && (
            <button
              onClick={() => setIsNewMeetingModalOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-[#171717] hover:bg-black text-white rounded text-xs font-medium transition-colors shadow-sm"
            >
              <Plus size={13} />
              <span>Schedule Meeting</span>
            </button>
          )}
        </div>
      </div>

      {/* KPI Stats Overview */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        <div className="bg-white border border-[#E5E5E5] rounded p-3">
          <div className="text-[11px] font-medium text-[#737373]">Total Meetings</div>
          <div className="text-xl font-bold text-[#171717] mt-0.5">{totalMeetings}</div>
          <div className="text-[10px] text-[#A3A3A3] mt-0.5">{totalScheduledHours}h scheduled</div>
        </div>

        <div className="bg-white border border-[#E5E5E5] rounded p-3">
          <div className="text-[11px] font-medium text-[#737373]">Meetings Today</div>
          <div className="text-xl font-bold text-blue-700 mt-0.5">{meetingsToday}</div>
          <div className="text-[10px] text-[#A3A3A3] mt-0.5">Live agency agenda</div>
        </div>

        <div className="bg-white border border-[#E5E5E5] rounded p-3">
          <div className="text-[11px] font-medium text-[#737373]">Upcoming</div>
          <div className="text-xl font-bold text-amber-700 mt-0.5">{upcomingMeetings}</div>
          <div className="text-[10px] text-[#A3A3A3] mt-0.5">Scheduled & confirmed</div>
        </div>

        <div className="bg-white border border-[#E5E5E5] rounded p-3">
          <div className="text-[11px] font-medium text-[#737373]">Completed</div>
          <div className="text-xl font-bold text-emerald-700 mt-0.5">{completedMeetings}</div>
          <div className="text-[10px] text-[#A3A3A3] mt-0.5">{totalActualHours}h actual spent</div>
        </div>

        <div className="bg-white border border-[#E5E5E5] rounded p-3">
          <div className="text-[11px] font-medium text-[#737373]">Outreach Pipeline</div>
          <div className="text-xl font-bold text-purple-700 mt-0.5">{outreachMeetingsCount}</div>
          <div className="text-[10px] text-[#A3A3A3] mt-0.5">BD & prospect calls</div>
        </div>

        <div className="bg-white border border-[#E5E5E5] rounded p-3">
          <div className="text-[11px] font-medium text-[#737373]">Client Sessions</div>
          <div className="text-xl font-bold text-[#171717] mt-0.5">{clientMeetingsCount}</div>
          <div className="text-[10px] text-[#A3A3A3] mt-0.5">Active partners</div>
        </div>
      </div>

      {/* Category Sub-Tabs & Filter Bar */}
      <div className="bg-white border border-[#E5E5E5] p-3 rounded text-xs space-y-2.5">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-2.5">
          {/* Category Tabs */}
          <div className="flex items-center gap-1 bg-[#F4F4F5] p-1 rounded border border-[#E5E5E5] overflow-x-auto">
            <button
              onClick={() => setActiveCategoryTab('All')}
              className={`px-3 py-1 rounded text-xs font-semibold transition-colors whitespace-nowrap ${
                activeCategoryTab === 'All' ? 'bg-white text-[#171717] shadow-sm' : 'text-[#737373] hover:text-[#171717]'
              }`}
            >
              All Meetings ({totalMeetings})
            </button>
            <button
              onClick={() => setActiveCategoryTab('Client')}
              className={`px-3 py-1 rounded text-xs font-semibold transition-colors whitespace-nowrap ${
                activeCategoryTab === 'Client' ? 'bg-white text-blue-700 shadow-sm' : 'text-[#737373] hover:text-[#171717]'
              }`}
            >
              Client Meetings ({clientMeetingsCount})
            </button>
            <button
              onClick={() => setActiveCategoryTab('Outreach')}
              className={`px-3 py-1 rounded text-xs font-semibold transition-colors whitespace-nowrap ${
                activeCategoryTab === 'Outreach' ? 'bg-white text-purple-700 shadow-sm' : 'text-[#737373] hover:text-[#171717]'
              }`}
            >
              Outreach Schedule ({outreachMeetingsCount})
            </button>
            <button
              onClick={() => setActiveCategoryTab('Team')}
              className={`px-3 py-1 rounded text-xs font-semibold transition-colors whitespace-nowrap ${
                activeCategoryTab === 'Team' ? 'bg-white text-emerald-700 shadow-sm' : 'text-[#737373] hover:text-[#171717]'
              }`}
            >
              Team Meetings ({teamMeetingsCount})
            </button>
          </div>

          {/* Search Input */}
          <div className="relative flex-1 max-w-md">
            <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#A3A3A3]" />
            <input
              type="text"
              placeholder="Search meetings by title, client, prospect, agenda, organizer..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 bg-[#F4F4F5] border border-[#E5E5E5] rounded text-xs focus:outline-none focus:border-[#171717]"
            />
          </div>
        </div>

        {/* Status Filters */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#F4F4F5] text-[11px] text-[#737373]">
          <div className="flex items-center gap-1.5 overflow-x-auto">
            <span className="font-medium text-[#737373]">Status:</span>
            {['All', 'Scheduled', 'In Progress', 'Completed', 'Rescheduled', 'Cancelled'].map(s => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={`px-2 py-0.5 rounded text-[10px] font-medium transition-colors ${
                  statusFilter === s ? 'bg-[#171717] text-white' : 'bg-[#F4F4F5] text-[#525252] hover:bg-[#E5E5E5]'
                }`}
              >
                {s}
              </button>
            ))}
          </div>

          <div className="text-[11px] text-[#A3A3A3]">
            Showing {filteredMeetings.length} of {meetings.length} recorded meetings
          </div>
        </div>
      </div>

      {/* Notifications Banner if unread meeting notifications */}
      {meetingNotifications.filter(n => !n.read).length > 0 && (
        <div className="bg-blue-50 border border-blue-200 rounded p-3 text-xs text-blue-900 space-y-1.5">
          <div className="flex items-center justify-between font-semibold">
            <div className="flex items-center gap-1.5">
              <Sparkles size={14} className="text-blue-700" />
              <span>Pending Meeting Notifications & Dispatch Alerts ({meetingNotifications.filter(n => !n.read).length})</span>
            </div>
            <span className="text-[10px] text-blue-700 bg-white px-2 py-0.5 rounded border border-blue-200">
              In-App Dispatch Channel
            </span>
          </div>
          <div className="space-y-1 max-h-24 overflow-y-auto">
            {meetingNotifications.filter(n => !n.read).slice(0, 3).map(notif => (
              <div key={notif.id} className="flex items-center justify-between bg-white/70 p-1.5 rounded border border-blue-100">
                <div className="truncate min-w-0 pr-2">
                  <span className="font-semibold text-blue-950">[{notif.type}]</span> {notif.message}
                </div>
                <button
                  onClick={() => markMeetingNotificationRead(notif.id)}
                  className="text-[10px] text-blue-700 hover:underline flex-shrink-0 font-medium"
                >
                  Dismiss
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* VIEW MODE 1: LIST VIEW */}
      {viewMode === 'list' && (
        <div className="space-y-3">
          {filteredMeetings.length === 0 ? (
            <div className="bg-white border border-[#E5E5E5] rounded p-12 text-center">
              <CalendarIcon size={32} className="mx-auto text-[#A3A3A3] mb-2" />
              <div className="text-sm font-semibold text-[#171717]">No meetings match your filter</div>
              <p className="text-xs text-[#737373] mt-1">
                Try switching the category tab or adjust your search parameters.
              </p>
            </div>
          ) : (
            filteredMeetings.map(meeting => {
              const isToday = meeting.meetingDate === todayStr;
              const hasLink = !!meeting.meetingLink;

              return (
                <div 
                  key={meeting.id}
                  className={`bg-white border rounded p-4 transition-all hover:shadow-sm ${
                    meeting.status === 'In Progress' 
                      ? 'border-emerald-500 ring-1 ring-emerald-500/30' 
                      : isToday 
                        ? 'border-blue-300' 
                        : 'border-[#E5E5E5]'
                  }`}
                >
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    {/* Left Details */}
                    <div className="space-y-1.5 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border ${
                          meeting.category === 'Client' ? 'bg-blue-50 text-blue-700 border-blue-200' :
                          meeting.category === 'Outreach' ? 'bg-purple-50 text-purple-700 border-purple-200' :
                          'bg-emerald-50 text-emerald-700 border-emerald-200'
                        }`}>
                          {meeting.category}
                        </span>

                        <h3 className="text-sm font-bold text-[#171717] truncate hover:text-black cursor-pointer" onClick={() => setSelectedMeetingDetails(meeting)}>
                          {meeting.title}
                        </h3>

                        {getStatusBadge(meeting.status)}

                        {isToday && (
                          <span className="text-[9px] font-bold bg-amber-100 text-amber-900 px-1.5 py-0.5 rounded border border-amber-300">
                            Today
                          </span>
                        )}
                      </div>

                      {/* Associated Details */}
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#525252]">
                        <div className="flex items-center gap-1">
                          <CalendarIcon size={12} className="text-[#A3A3A3]" />
                          <span>{formatDate(meeting.meetingDate)}</span>
                        </div>

                        <div className="flex items-center gap-1 font-mono">
                          <Clock size={12} className="text-[#A3A3A3]" />
                          <span>{meeting.scheduledStartTime} – {meeting.scheduledEndTime}</span>
                          <span className="text-[#A3A3A3]">({meeting.scheduledDuration}m)</span>
                        </div>

                        {meeting.actualDuration !== undefined && (
                          <div className="flex items-center gap-1 text-emerald-700 font-mono font-medium">
                            <span>Actual: {meeting.actualDuration}m</span>
                            {meeting.actualStartTime && (
                              <span className="text-[10px] text-[#737373]">({meeting.actualStartTime} - {meeting.actualEndTime})</span>
                            )}
                          </div>
                        )}

                        <div className="flex items-center gap-1">
                          <User size={12} className="text-[#A3A3A3]" />
                          <span>Lead: {meeting.organizer || meeting.assignedChair}</span>
                        </div>

                        {meeting.category === 'Client' && meeting.clientName && (
                          <div className="flex items-center gap-1 font-medium text-blue-700">
                            <Building2 size={12} />
                            <span>Client: {meeting.clientName}</span>
                          </div>
                        )}

                        {meeting.category === 'Outreach' && (meeting.companyName || meeting.prospectName) && (
                          <div className="flex items-center gap-1 font-medium text-purple-700">
                            <Target size={12} />
                            <span>Prospect: {meeting.companyName || meeting.prospectName} ({meeting.outreachType})</span>
                          </div>
                        )}
                      </div>

                      {/* Agenda / Description Preview */}
                      {meeting.agenda && (
                        <div className="text-xs text-[#737373] bg-[#FAFAFA] border border-[#F4F4F5] p-2 rounded line-clamp-2 mt-1">
                          <strong className="text-[#171717]">Agenda: </strong>
                          {meeting.agenda}
                        </div>
                      )}
                    </div>

                    {/* Right Action Bar */}
                    <div className="flex flex-wrap items-center gap-1.5 flex-shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-[#F4F4F5]">
                      {/* Join Meeting Action */}
                      {hasLink ? (
                        <a
                          href={meeting.meetingLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1 px-3 py-1.5 bg-[#171717] hover:bg-black text-white rounded text-xs font-semibold transition-colors shadow-sm"
                        >
                          <Video size={13} />
                          <span>Join Meeting</span>
                          <ExternalLink size={10} className="opacity-70" />
                        </a>
                      ) : (
                        <button
                          onClick={() => setMeetingToEdit(meeting)}
                          className="flex items-center gap-1 px-2.5 py-1.5 bg-neutral-100 hover:bg-neutral-200 text-[#525252] rounded text-xs font-medium"
                        >
                          <Plus size={12} />
                          <span>Add Link</span>
                        </button>
                      )}

                      {/* Live Time Tracking Actions */}
                      {meeting.status !== 'Completed' && meeting.status !== 'Cancelled' && (
                        <>
                          {meeting.status === 'In Progress' ? (
                            <button
                              onClick={() => endMeeting(meeting.id)}
                              className="flex items-center gap-1 px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded text-xs font-semibold transition-colors"
                              title="End meeting and calculate actual duration"
                            >
                              <Square size={12} />
                              <span>End Meeting</span>
                            </button>
                          ) : (
                            <button
                              onClick={() => startMeeting(meeting.id)}
                              className="flex items-center gap-1 px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded text-xs font-medium transition-colors"
                              title="Start meeting now (records actual start time)"
                            >
                              <Play size={12} />
                              <span>Start</span>
                            </button>
                          )}
                        </>
                      )}

                      {/* Dispatch Notification / Message */}
                      <button
                        onClick={() => {
                          setMeetingForMessage(meeting);
                          setMessageData({
                            message: `Meeting update regarding "${meeting.title}" scheduled for ${meeting.meetingDate} at ${meeting.scheduledStartTime}. Link: ${meeting.meetingLink || 'To be shared'}.`,
                            type: 'Reminder',
                            selectedRecipients: meeting.participants || []
                          });
                        }}
                        className="p-1.5 text-[#737373] hover:text-[#171717] hover:bg-[#F4F4F5] rounded border border-transparent hover:border-[#E5E5E5]"
                        title="Send Notification / Message to Participants"
                      >
                        <MessageSquare size={13} />
                      </button>

                      {/* Convert Prospect to Client (For Outreach) */}
                      {meeting.category === 'Outreach' && meeting.outreachStatus !== 'Won' && (
                        <button
                          onClick={() => setOutreachToConvert(meeting)}
                          className="flex items-center gap-1 px-2 py-1 bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 rounded text-xs font-medium transition-colors"
                          title="Convert this prospect into an active Client Account"
                        >
                          <UserCheck size={12} />
                          <span>Convert to Client</span>
                        </button>
                      )}

                      {/* Create Follow-up Task */}
                      <button
                        onClick={() => {
                          setMeetingForFollowUpTask(meeting);
                          setFollowUpTaskData({
                            title: `Follow-up on ${meeting.title}`,
                            assignee: currentUser.name,
                            dueDate: new Date().toISOString().split('T')[0],
                            priority: 'High',
                            description: `Action items and outcomes from meeting on ${meeting.meetingDate}.`
                          });
                        }}
                        className="p-1.5 text-[#737373] hover:text-[#171717] hover:bg-[#F4F4F5] rounded border border-transparent hover:border-[#E5E5E5]"
                        title="Create Follow-up Task on Task Board"
                      >
                        <CheckSquare size={13} />
                      </button>

                      {/* Reschedule */}
                      <button
                        onClick={() => {
                          setMeetingToReschedule(meeting);
                          setRescheduleData({
                            newDate: meeting.meetingDate,
                            startTime: meeting.scheduledStartTime,
                            endTime: meeting.scheduledEndTime,
                            reason: ''
                          });
                        }}
                        className="p-1.5 text-[#737373] hover:text-[#171717] hover:bg-[#F4F4F5] rounded border border-transparent hover:border-[#E5E5E5]"
                        title="Reschedule Meeting"
                      >
                        <RotateCcw size={13} />
                      </button>

                      {/* Edit Details */}
                      <button
                        onClick={() => setMeetingToEdit(meeting)}
                        className="p-1.5 text-[#737373] hover:text-[#171717] hover:bg-[#F4F4F5] rounded border border-transparent hover:border-[#E5E5E5]"
                        title="Edit Meeting Details"
                      >
                        <Edit3 size={13} />
                      </button>

                      {/* Soft Delete to Recycle Bin */}
                      {(isAdmin || isChair) && (
                        <button
                          onClick={() => {
                            requestDelete({
                              recordType: 'Meeting Session',
                              recordName: meeting.title,
                              recordSubtitle: `${formatDate(meeting.meetingDate)} (${meeting.scheduledStartTime} - ${meeting.scheduledEndTime}) • ${meeting.clientName || 'Internal Discussion'} • Host: ${meeting.organizer}`,
                              recordId: meeting.id,
                              impactDetails: [
                                'Meeting schedule, notes, and agenda items will safely move to the Recycle Bin.',
                                'Safely held in the Recycle Bin for 10 days with full restoration capability.'
                              ],
                              confirmLabel: 'Move Meeting to Recycle Bin',
                              onConfirm: () => {
                                deleteMeeting(meeting.id);
                              }
                            });
                          }}
                          className="p-1.5 text-rose-600 hover:text-rose-800 hover:bg-rose-50 rounded border border-transparent hover:border-rose-200 transition-colors"
                          title="Delete (Moves to Recycle Bin)"
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* VIEW MODE 2: INTERACTIVE CALENDAR VIEW */}
      {viewMode === 'calendar' && (
        <div className="bg-white border border-[#E5E5E5] rounded p-4 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-[#171717]">
                {selectedMonth.toLocaleString('default', { month: 'long', year: 'numeric' })}
              </h3>
              <span className="text-[10px] text-[#737373] bg-[#F4F4F5] px-2 py-0.5 rounded border border-[#E5E5E5]">
                {filteredMeetings.length} meetings scheduled
              </span>
            </div>

            <div className="flex items-center gap-1">
              <button
                onClick={() => setSelectedMonth(new Date(selectedMonth.getFullYear(), selectedMonth.getMonth() - 1, 1))}
                className="p-1 border border-[#E5E5E5] rounded hover:bg-[#F4F4F5]"
              >
                <ChevronLeft size={14} />
              </button>
              <button
                onClick={() => setSelectedMonth(new Date(2026, 10, 1))}
                className="px-2 py-1 text-xs font-medium border border-[#E5E5E5] rounded hover:bg-[#F4F4F5]"
              >
                Today
              </button>
              <button
                onClick={() => setSelectedMonth(new Date(selectedMonth.getFullYear(), selectedMonth.getMonth() + 1, 1))}
                className="p-1 border border-[#E5E5E5] rounded hover:bg-[#F4F4F5]"
              >
                <ChevronRight size={14} />
              </button>
            </div>
          </div>

          {/* Calendar Grid */}
          <div className="grid grid-cols-7 gap-px bg-[#E5E5E5] border border-[#E5E5E5] rounded overflow-hidden text-xs">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
              <div key={day} className="bg-[#FAFAFA] p-2 text-center font-bold text-[11px] text-[#737373]">
                {day}
              </div>
            ))}

            {/* Leading empty cells */}
            {Array.from({ length: firstDayIndex }).map((_, i) => (
              <div key={`empty-${i}`} className="bg-white/40 min-h-[95px] p-1.5" />
            ))}

            {/* Day Cells */}
            {calendarDays.map(d => {
              const dateStr = d.toISOString().split('T')[0];
              const dayMeetings = filteredMeetings.filter(m => m.meetingDate === dateStr);
              const isToday = dateStr === todayStr;

              return (
                <div 
                  key={dateStr}
                  className={`bg-white min-h-[95px] p-1.5 flex flex-col justify-between transition-colors ${
                    isToday ? 'bg-blue-50/40' : 'hover:bg-[#FAFAFA]'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className={`text-[11px] font-bold rounded-full w-5 h-5 flex items-center justify-center ${
                      isToday ? 'bg-blue-600 text-white' : 'text-[#525252]'
                    }`}>
                      {d.getDate()}
                    </span>
                    {dayMeetings.length > 0 && (
                      <span className="text-[9px] font-medium text-[#737373]">
                        {dayMeetings.length} mtg
                      </span>
                    )}
                  </div>

                  <div className="space-y-1 flex-1 overflow-y-auto max-h-20">
                    {dayMeetings.map(m => (
                      <div
                        key={m.id}
                        onClick={() => setSelectedMeetingDetails(m)}
                        className={`p-1 rounded text-[10px] leading-tight cursor-pointer truncate border ${
                          m.category === 'Client' ? 'bg-blue-50 text-blue-800 border-blue-200' :
                          m.category === 'Outreach' ? 'bg-purple-50 text-purple-800 border-purple-200' :
                          'bg-emerald-50 text-emerald-800 border-emerald-200'
                        }`}
                        title={`${m.title} (${m.scheduledStartTime} - ${m.scheduledEndTime})`}
                      >
                        <span className="font-semibold">{m.scheduledStartTime}</span> {m.title}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* VIEW MODE 3: ANALYTICS & REPORTS */}
      {viewMode === 'analytics' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Category Breakdown Chart */}
            <div className="bg-white border border-[#E5E5E5] rounded p-4">
              <h3 className="text-xs font-bold text-[#171717] mb-1">Meetings by Category</h3>
              <p className="text-[11px] text-[#737373] mb-3">Operational breakdown across Client, Outreach, and Team</p>
              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={[
                        { name: 'Client Meetings', value: clientMeetingsCount, color: '#2563EB' },
                        { name: 'Outreach Schedule', value: outreachMeetingsCount, color: '#9333EA' },
                        { name: 'Team Meetings', value: teamMeetingsCount, color: '#059669' },
                      ]}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={65}
                      label={({ name, percent }: any) => `${name} ${(percent * 100).toFixed(0)}%`}
                    >
                      <Cell fill="#2563EB" />
                      <Cell fill="#9333EA" />
                      <Cell fill="#059669" />
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Scheduled vs Actual Duration */}
            <div className="bg-white border border-[#E5E5E5] rounded p-4">
              <h3 className="text-xs font-bold text-[#171717] mb-1">Scheduled vs Actual Time (Minutes)</h3>
              <p className="text-[11px] text-[#737373] mb-3">Comparing planned schedule against dynamically tracked actuals</p>
              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={meetings.slice(0, 5).map(m => ({
                      name: m.title.substring(0, 15) + '...',
                      Scheduled: m.scheduledDuration || 30,
                      Actual: m.actualDuration || 0
                    }))}
                  >
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="name" textAnchor="end" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 10 }} />
                    <Tooltip />
                    <Bar dataKey="Scheduled" fill="#171717" radius={[2, 2, 0, 0]} />
                    <Bar dataKey="Actual" fill="#10B981" radius={[2, 2, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 1: SCHEDULE NEW MEETING */}
      {isNewMeetingModalOpen && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-lg border border-[#E5E5E5] shadow-2xl max-w-xl w-full p-5 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#E5E5E5] pb-2.5">
              <div>
                <h3 className="text-sm font-bold text-[#171717]">Schedule New Agency Meeting</h3>
                <p className="text-[11px] text-[#737373]">Synchronized across team schedule and participant notifications</p>
              </div>
              <button onClick={() => setIsNewMeetingModalOpen(false)} className="text-[#737373] hover:text-[#171717] p-1">
                <XCircle size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateMeeting} className="space-y-3 text-xs">
              {/* Category Selector */}
              <div>
                <label className="block font-semibold text-[#171717] mb-1">Meeting Category *</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['Client', 'Outreach', 'Team'] as MeetingCategory[]).map(cat => (
                    <button
                      type="button"
                      key={cat}
                      onClick={() => setNewMeetingForm(prev => ({ ...prev, category: cat }))}
                      className={`p-2 rounded text-center border font-semibold text-xs transition-colors ${
                        newMeetingForm.category === cat
                          ? 'bg-[#171717] text-white border-black'
                          : 'bg-[#F4F4F5] text-[#525252] border-[#E5E5E5] hover:bg-[#E5E5E5]'
                      }`}
                    >
                      {cat} Meeting
                    </button>
                  ))}
                </div>
              </div>

              {/* Title */}
              <div>
                <label className="block font-medium text-[#737373] mb-1">Meeting Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Client Name — Project Alignment Call"
                  value={newMeetingForm.title}
                  onChange={(e) => setNewMeetingForm(prev => ({ ...prev, title: e.target.value }))}
                  className="w-full px-3 py-1.5 bg-[#F4F4F5] border border-[#E5E5E5] rounded text-xs focus:outline-none focus:border-[#171717]"
                />
              </div>

              {/* Category Specific Fields */}
              {newMeetingForm.category === 'Client' && (
                <div className="grid grid-cols-2 gap-2 p-2.5 bg-blue-50/50 border border-blue-100 rounded">
                  <div>
                    <label className="block font-medium text-blue-900 mb-1">Associated Client *</label>
                    <select
                      value={newMeetingForm.clientId}
                      onChange={(e) => {
                        const c = clients.find(cl => cl.id === e.target.value);
                        setNewMeetingForm(prev => ({
                          ...prev,
                          clientId: e.target.value,
                          contactPerson: c?.contactPerson || prev.contactPerson
                        }));
                      }}
                      className="w-full px-2 py-1 bg-white border border-blue-200 rounded text-xs text-[#171717]"
                    >
                      {clients.map(c => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-medium text-blue-900 mb-1">Associated Project</label>
                    <select
                      value={newMeetingForm.projectId}
                      onChange={(e) => setNewMeetingForm(prev => ({ ...prev, projectId: e.target.value }))}
                      className="w-full px-2 py-1 bg-white border border-blue-200 rounded text-xs text-[#171717]"
                    >
                      <option value="">None / Agency Retainer</option>
                      {projects.filter(p => !newMeetingForm.clientId || p.clientId === newMeetingForm.clientId).map(p => (
                        <option key={p.id} value={p.id}>{p.title}</option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              {newMeetingForm.category === 'Outreach' && (
                <div className="grid grid-cols-2 gap-2 p-2.5 bg-purple-50/50 border border-purple-100 rounded">
                  <div>
                    <label className="block font-medium text-purple-900 mb-1">Company / Brand Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Zenith Apparel"
                      value={newMeetingForm.companyName}
                      onChange={(e) => setNewMeetingForm(prev => ({ ...prev, companyName: e.target.value }))}
                      className="w-full px-2 py-1 bg-white border border-purple-200 rounded text-xs"
                    />
                  </div>

                  <div>
                    <label className="block font-medium text-purple-900 mb-1">Prospect Contact Person *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Arjun Mehta"
                      value={newMeetingForm.prospectName}
                      onChange={(e) => setNewMeetingForm(prev => ({ ...prev, prospectName: e.target.value }))}
                      className="w-full px-2 py-1 bg-white border border-purple-200 rounded text-xs"
                    />
                  </div>

                  <div>
                    <label className="block font-medium text-purple-900 mb-1">Contact Email</label>
                    <input
                      type="email"
                      placeholder="arjun@zenithapparel.in"
                      value={newMeetingForm.contactEmail}
                      onChange={(e) => setNewMeetingForm(prev => ({ ...prev, contactEmail: e.target.value }))}
                      className="w-full px-2 py-1 bg-white border border-purple-200 rounded text-xs"
                    />
                  </div>

                  <div>
                    <label className="block font-medium text-purple-900 mb-1">Outreach Type</label>
                    <select
                      value={newMeetingForm.outreachType}
                      onChange={(e) => setNewMeetingForm(prev => ({ ...prev, outreachType: e.target.value as any }))}
                      className="w-full px-2 py-1 bg-white border border-purple-200 rounded text-xs"
                    >
                      <option value="Discovery Call">Discovery Call</option>
                      <option value="Partner Pitch">Partner Pitch</option>
                      <option value="Prospect Demo">Prospect Demo</option>
                      <option value="Sales Call">Sales Call</option>
                      <option value="Cold Outreach">Cold Outreach</option>
                      <option value="Follow-up">Follow-up</option>
                    </select>
                  </div>
                </div>
              )}

              {newMeetingForm.category === 'Team' && (
                <div className="grid grid-cols-2 gap-2 p-2.5 bg-emerald-50/50 border border-emerald-100 rounded">
                  <div>
                    <label className="block font-medium text-emerald-900 mb-1">Team Meeting Type</label>
                    <select
                      value={newMeetingForm.teamMeetingType}
                      onChange={(e) => setNewMeetingForm(prev => ({ ...prev, teamMeetingType: e.target.value as any }))}
                      className="w-full px-2 py-1 bg-white border border-emerald-200 rounded text-xs"
                    >
                      <option value="Weekly Review">Weekly Review</option>
                      <option value="Agency All-Hands">Agency All-Hands</option>
                      <option value="Project Sync">Project Sync</option>
                      <option value="Brainstorming">Brainstorming</option>
                      <option value="Creative Review">Creative Review</option>
                      <option value="Strategy">Strategy Session</option>
                      <option value="1-on-1">1-on-1 Sync</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-medium text-emerald-900 mb-1">Participant Scope</label>
                    <select
                      value={newMeetingForm.participantScope}
                      onChange={(e) => setNewMeetingForm(prev => ({ ...prev, participantScope: e.target.value as any }))}
                      className="w-full px-2 py-1 bg-white border border-emerald-200 rounded text-xs"
                    >
                      <option value="All Chairs">All Chairs (Founders & Leadership)</option>
                      <option value="Specific Chairs">Specific Chairs</option>
                      <option value="Specific Employees">Specific Employees</option>
                      <option value="Custom Selected">Custom Selected</option>
                    </select>
                  </div>
                </div>
              )}

              {/* Date & Time */}
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block font-medium text-[#737373] mb-1">Date *</label>
                  <input
                    type="date"
                    required
                    value={newMeetingForm.meetingDate}
                    onChange={(e) => setNewMeetingForm(prev => ({ ...prev, meetingDate: e.target.value }))}
                    className="w-full px-2 py-1.5 bg-[#F4F4F5] border border-[#E5E5E5] rounded text-xs"
                  />
                </div>

                <div>
                  <label className="block font-medium text-[#737373] mb-1">Start Time *</label>
                  <input
                    type="time"
                    required
                    value={newMeetingForm.scheduledStartTime}
                    onChange={(e) => setNewMeetingForm(prev => ({ ...prev, scheduledStartTime: e.target.value }))}
                    className="w-full px-2 py-1.5 bg-[#F4F4F5] border border-[#E5E5E5] rounded text-xs font-mono"
                  />
                </div>

                <div>
                  <label className="block font-medium text-[#737373] mb-1">End Time *</label>
                  <input
                    type="time"
                    required
                    value={newMeetingForm.scheduledEndTime}
                    onChange={(e) => setNewMeetingForm(prev => ({ ...prev, scheduledEndTime: e.target.value }))}
                    className="w-full px-2 py-1.5 bg-[#F4F4F5] border border-[#E5E5E5] rounded text-xs font-mono"
                  />
                </div>
              </div>

              {/* Platform & Link */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-medium text-[#737373] mb-1">Platform</label>
                  <select
                    value={newMeetingForm.platform}
                    onChange={(e) => setNewMeetingForm(prev => ({ ...prev, platform: e.target.value as any }))}
                    className="w-full px-2 py-1.5 bg-[#F4F4F5] border border-[#E5E5E5] rounded text-xs"
                  >
                    <option value="Google Meet">Google Meet</option>
                    <option value="Zoom">Zoom</option>
                    <option value="Microsoft Teams">Microsoft Teams</option>
                    <option value="In-Person">In-Person</option>
                    <option value="Phone Call">Phone Call</option>
                  </select>
                </div>

                <div>
                  <label className="block font-medium text-[#737373] mb-1">Meeting Link (URL)</label>
                  <input
                    type="url"
                    placeholder="https://meet.google.com/..."
                    value={newMeetingForm.meetingLink}
                    onChange={(e) => setNewMeetingForm(prev => ({ ...prev, meetingLink: e.target.value }))}
                    className="w-full px-2 py-1.5 bg-[#F4F4F5] border border-[#E5E5E5] rounded text-xs"
                  />
                </div>
              </div>

              {/* Agenda */}
              <div>
                <label className="block font-medium text-[#737373] mb-1">Meeting Agenda</label>
                <textarea
                  rows={2}
                  placeholder="Outline key agenda items..."
                  value={newMeetingForm.agenda}
                  onChange={(e) => setNewMeetingForm(prev => ({ ...prev, agenda: e.target.value }))}
                  className="w-full px-3 py-1.5 bg-[#F4F4F5] border border-[#E5E5E5] rounded text-xs"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E5E5E5]">
                <button
                  type="button"
                  onClick={() => setIsNewMeetingModalOpen(false)}
                  className="px-3 py-1.5 border border-[#E5E5E5] text-[#525252] hover:bg-[#F4F4F5] rounded text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-[#171717] hover:bg-black text-white rounded text-xs font-semibold shadow-sm"
                >
                  Confirm & Dispatch
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: RESCHEDULE MEETING */}
      {meetingToReschedule && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-lg border border-[#E5E5E5] shadow-2xl max-w-md w-full p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-[#E5E5E5] pb-2">
              <h3 className="text-sm font-bold text-[#171717]">
                Reschedule: {meetingToReschedule.title}
              </h3>
              <button onClick={() => setMeetingToReschedule(null)} className="text-[#737373] hover:text-[#171717]">
                <XCircle size={16} />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-[#737373] mb-1">New Date *</label>
                <input
                  type="date"
                  value={rescheduleData.newDate}
                  onChange={(e) => setRescheduleData(prev => ({ ...prev, newDate: e.target.value }))}
                  className="w-full px-2 py-1.5 bg-[#F4F4F5] border border-[#E5E5E5] rounded text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-medium text-[#737373] mb-1">New Start Time *</label>
                  <input
                    type="time"
                    value={rescheduleData.startTime}
                    onChange={(e) => setRescheduleData(prev => ({ ...prev, startTime: e.target.value }))}
                    className="w-full px-2 py-1.5 bg-[#F4F4F5] border border-[#E5E5E5] rounded text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#737373] mb-1">New End Time *</label>
                  <input
                    type="time"
                    value={rescheduleData.endTime}
                    onChange={(e) => setRescheduleData(prev => ({ ...prev, endTime: e.target.value }))}
                    className="w-full px-2 py-1.5 bg-[#F4F4F5] border border-[#E5E5E5] rounded text-xs font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-[#737373] mb-1">Reason for Rescheduling</label>
                <input
                  type="text"
                  placeholder="e.g. Client requested postponement by 2 days"
                  value={rescheduleData.reason}
                  onChange={(e) => setRescheduleData(prev => ({ ...prev, reason: e.target.value }))}
                  className="w-full px-2 py-1.5 bg-[#F4F4F5] border border-[#E5E5E5] rounded text-xs"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E5E5E5]">
              <button
                type="button"
                onClick={() => setMeetingToReschedule(null)}
                className="px-3 py-1.5 border border-[#E5E5E5] text-[#525252] hover:bg-[#F4F4F5] rounded text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  rescheduleMeeting(
                    meetingToReschedule.id,
                    rescheduleData.newDate,
                    rescheduleData.startTime,
                    rescheduleData.endTime,
                    rescheduleData.reason
                  );
                  setMeetingToReschedule(null);
                }}
                className="px-4 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded text-xs font-semibold"
              >
                Save & Notify Team
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: DISPATCH MESSAGE / NOTIFICATION */}
      {meetingForMessage && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-lg border border-[#E5E5E5] shadow-2xl max-w-md w-full p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-[#E5E5E5] pb-2">
              <h3 className="text-sm font-bold text-[#171717]">
                Dispatch Notification: {meetingForMessage.title}
              </h3>
              <button onClick={() => setMeetingForMessage(null)} className="text-[#737373] hover:text-[#171717]">
                <XCircle size={16} />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-[#737373] mb-1">Notification Type</label>
                <select
                  value={messageData.type}
                  onChange={(e) => setMessageData(prev => ({ ...prev, type: e.target.value as any }))}
                  className="w-full px-2 py-1.5 bg-[#F4F4F5] border border-[#E5E5E5] rounded text-xs"
                >
                  <option value="Reminder">Meeting Reminder</option>
                  <option value="Invitation">Meeting Invitation</option>
                  <option value="Rescheduled">Reschedule Notice</option>
                  <option value="Cancelled">Cancellation Notice</option>
                  <option value="Custom Message">Custom Message</option>
                </select>
              </div>

              <div>
                <label className="block font-medium text-[#737373] mb-1">Message Content *</label>
                <textarea
                  rows={3}
                  value={messageData.message}
                  onChange={(e) => setMessageData(prev => ({ ...prev, message: e.target.value }))}
                  className="w-full px-3 py-1.5 bg-[#F4F4F5] border border-[#E5E5E5] rounded text-xs"
                />
              </div>

              <div className="bg-[#FAFAFA] p-2.5 rounded border border-[#E5E5E5] text-[11px] text-[#737373]">
                <strong className="text-[#171717]">Delivery Channel: </strong>
                ODDHAUSE In-App Dispatch. All selected participants will instantly receive an in-app banner and timeline record.
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E5E5E5]">
              <button
                type="button"
                onClick={() => setMeetingForMessage(null)}
                className="px-3 py-1.5 border border-[#E5E5E5] text-[#525252] hover:bg-[#F4F4F5] rounded text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  sendMeetingMessage(
                    meetingForMessage.id,
                    messageData.message,
                    messageData.type,
                    messageData.selectedRecipients.length > 0 ? messageData.selectedRecipients : [currentUser.name]
                  );
                  setMeetingForMessage(null);
                }}
                className="px-4 py-1.5 bg-[#171717] hover:bg-black text-white rounded text-xs font-semibold flex items-center gap-1.5"
              >
                <Send size={12} />
                <span>Dispatch Notification</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 4: CONVERT OUTREACH PROSPECT TO CLIENT */}
      {outreachToConvert && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-lg border border-purple-200 shadow-2xl max-w-md w-full p-5 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-purple-50 text-purple-700 border border-purple-200 flex items-center justify-center flex-shrink-0">
                <UserCheck size={20} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-[#171717]">
                  Convert Prospect to Client Account
                </h3>
                <p className="text-xs text-[#737373] mt-0.5">
                  Promote outreach prospect to a confirmed client partner.
                </p>
              </div>
            </div>

            <div className="bg-purple-50/70 border border-purple-100 rounded p-3 text-xs space-y-1.5 text-purple-950">
              <div><strong>Company Name:</strong> {outreachToConvert.companyName || outreachToConvert.prospectName}</div>
              <div><strong>Contact Person:</strong> {outreachToConvert.contactPerson || outreachToConvert.prospectName}</div>
              <div><strong>Email:</strong> {outreachToConvert.contactEmail || 'None provided'}</div>
              <div><strong>Outreach Origin:</strong> {outreachToConvert.title}</div>
            </div>

            <p className="text-xs text-[#737373]">
              A new Client workspace will be created in your Clients Directory. You can immediately assign projects, deliverables, and invoices to this partner.
            </p>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E5E5E5]">
              <button
                type="button"
                onClick={() => setOutreachToConvert(null)}
                className="px-3 py-1.5 border border-[#E5E5E5] text-[#525252] hover:bg-[#F4F4F5] rounded text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleConfirmConvertToClient(outreachToConvert)}
                className="px-4 py-1.5 bg-purple-700 hover:bg-purple-800 text-white rounded text-xs font-semibold"
              >
                Confirm & Create Client
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 5: CREATE FOLLOW-UP TASK */}
      {meetingForFollowUpTask && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-lg border border-[#E5E5E5] shadow-2xl max-w-md w-full p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-[#E5E5E5] pb-2">
              <h3 className="text-sm font-bold text-[#171717]">
                Create Follow-up Task: {meetingForFollowUpTask.title}
              </h3>
              <button onClick={() => setMeetingForFollowUpTask(null)} className="text-[#737373] hover:text-[#171717]">
                <XCircle size={16} />
              </button>
            </div>

            <form onSubmit={handleCreateFollowUpTask} className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-[#737373] mb-1">Task Title *</label>
                <input
                  type="text"
                  required
                  value={followUpTaskData.title}
                  onChange={(e) => setFollowUpTaskData(prev => ({ ...prev, title: e.target.value }))}
                  className="w-full px-2 py-1.5 bg-[#F4F4F5] border border-[#E5E5E5] rounded text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-medium text-[#737373] mb-1">Assignee</label>
                  <select
                    value={followUpTaskData.assignee}
                    onChange={(e) => setFollowUpTaskData(prev => ({ ...prev, assignee: e.target.value }))}
                    className="w-full px-2 py-1.5 bg-[#F4F4F5] border border-[#E5E5E5] rounded text-xs"
                  >
                    {users.map(u => (
                      <option key={u.id} value={u.name}>{u.name} ({u.role})</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-medium text-[#737373] mb-1">Due Date</label>
                  <input
                    type="date"
                    value={followUpTaskData.dueDate}
                    onChange={(e) => setFollowUpTaskData(prev => ({ ...prev, dueDate: e.target.value }))}
                    className="w-full px-2 py-1.5 bg-[#F4F4F5] border border-[#E5E5E5] rounded text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-[#737373] mb-1">Task Notes</label>
                <textarea
                  rows={2}
                  value={followUpTaskData.description}
                  onChange={(e) => setFollowUpTaskData(prev => ({ ...prev, description: e.target.value }))}
                  className="w-full px-2 py-1.5 bg-[#F4F4F5] border border-[#E5E5E5] rounded text-xs"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E5E5E5]">
                <button
                  type="button"
                  onClick={() => setMeetingForFollowUpTask(null)}
                  className="px-3 py-1.5 border border-[#E5E5E5] text-[#525252] hover:bg-[#F4F4F5] rounded text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-[#171717] hover:bg-black text-white rounded text-xs font-semibold"
                >
                  Create Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 6: MEETING DETAILS DRAWER */}
      {selectedMeetingDetails && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-lg border border-[#E5E5E5] shadow-2xl max-w-lg w-full p-5 space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#E5E5E5] pb-3">
              <div className="flex items-center gap-2">
                <span className={`text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border ${
                  selectedMeetingDetails.category === 'Client' ? 'bg-blue-50 text-blue-700 border-blue-200' :
                  selectedMeetingDetails.category === 'Outreach' ? 'bg-purple-50 text-purple-700 border-purple-200' :
                  'bg-emerald-50 text-emerald-700 border-emerald-200'
                }`}>
                  {selectedMeetingDetails.category}
                </span>
                <h3 className="text-sm font-bold text-[#171717]">
                  {selectedMeetingDetails.title}
                </h3>
              </div>
              <button onClick={() => setSelectedMeetingDetails(null)} className="text-[#737373] hover:text-[#171717]">
                <XCircle size={18} />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2 bg-[#FAFAFA] p-2.5 rounded border border-[#E5E5E5]">
                <div>
                  <span className="text-[#737373]">Scheduled Date & Time:</span>
                  <div className="font-semibold text-[#171717]">
                    {formatDate(selectedMeetingDetails.meetingDate)} ({selectedMeetingDetails.scheduledStartTime} – {selectedMeetingDetails.scheduledEndTime})
                  </div>
                  <div className="text-[10px] text-[#A3A3A3]">Duration: {selectedMeetingDetails.scheduledDuration} mins</div>
                </div>

                <div>
                  <span className="text-[#737373]">Actual Meeting Time:</span>
                  <div className="font-semibold text-emerald-700">
                    {selectedMeetingDetails.actualStartTime ? `${selectedMeetingDetails.actualStartTime} – ${selectedMeetingDetails.actualEndTime || 'Active'}` : 'Not recorded yet'}
                  </div>
                  {selectedMeetingDetails.actualDuration !== undefined && (
                    <div className="text-[10px] text-emerald-800 font-medium">Actual Duration: {selectedMeetingDetails.actualDuration} mins</div>
                  )}
                </div>

                <div>
                  <span className="text-[#737373]">Platform:</span>
                  <div className="font-medium text-[#171717]">{selectedMeetingDetails.platform}</div>
                </div>

                <div>
                  <span className="text-[#737373]">Status:</span>
                  <div className="mt-0.5">{getStatusBadge(selectedMeetingDetails.status)}</div>
                </div>
              </div>

              {selectedMeetingDetails.meetingLink && (
                <div>
                  <span className="text-[#737373]">Meeting Link:</span>
                  <div className="flex items-center gap-2 mt-0.5">
                    <a
                      href={selectedMeetingDetails.meetingLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:underline font-mono truncate max-w-sm"
                    >
                      {selectedMeetingDetails.meetingLink}
                    </a>
                    <a
                      href={selectedMeetingDetails.meetingLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2 py-0.5 bg-[#171717] text-white text-[10px] font-semibold rounded"
                    >
                      Join
                    </a>
                  </div>
                </div>
              )}

              {selectedMeetingDetails.agenda && (
                <div>
                  <span className="text-[#737373] font-semibold">Agenda:</span>
                  <div className="mt-1 p-2 bg-[#F4F4F5] rounded whitespace-pre-line text-[#171717]">
                    {selectedMeetingDetails.agenda}
                  </div>
                </div>
              )}

              {selectedMeetingDetails.notes && (
                <div>
                  <span className="text-[#737373] font-semibold">Meeting Notes:</span>
                  <div className="mt-1 p-2 bg-[#F4F4F5] rounded whitespace-pre-line text-[#171717]">
                    {selectedMeetingDetails.notes}
                  </div>
                </div>
              )}

              {selectedMeetingDetails.outcomes && (
                <div>
                  <span className="text-[#737373] font-semibold">Meeting Outcomes:</span>
                  <div className="mt-1 p-2 bg-emerald-50 border border-emerald-200 rounded whitespace-pre-line text-emerald-950 font-medium">
                    {selectedMeetingDetails.outcomes}
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end pt-3 border-t border-[#E5E5E5]">
              <button
                onClick={() => setSelectedMeetingDetails(null)}
                className="px-3 py-1.5 bg-[#171717] text-white hover:bg-black rounded text-xs font-semibold"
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

