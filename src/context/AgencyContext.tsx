'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { 
  Client, 
  Project, 
  Deliverable, 
  Task, 
  Transaction, 
  Invoice, 
  UserProfile, 
  OperationalUpdate, 
  SystemBackup, 
  ProjectStatus, 
  TaskStatus, 
  DeliverableStatus,
  ExpenseItem,
  InvestmentRecord,
  RoleType,
  Meeting,
  MeetingNotification,
  RecycleBinItem,
  RecycleBinRecordType,
  ColdCallProspect,
  ColdCallCallLog,
  ColdCallDropdownConfig,
  AuditLogEntry,
  AuditActionType,
  AuditModule,
  FieldChange,
  CompanyDocument,
  DocumentCategory,
  DeleteConfirmationConfig
} from '../types';
import { isSupabaseConfigured, getSupabaseClient } from '@/lib/supabase';
import { loadSupabaseDashboardData, mapProfile, syncStateToSupabase, dbInsert, toAuditLogRow } from '@/lib/supabase-mappers';

const DEFAULT_COLD_CALL_CONFIG: ColdCallDropdownConfig = {
  callStatuses: [
    'Not Started',
    'Done',
    'Follow-Up Required',
    'Not Reachable',
    'No Answer',
    'Completed'
  ],
  responses: [
    'Yes',
    'No',
    'Interested',
    'Not Interested',
    'Call Later',
    'Meeting Scheduled',
    'Proposal Requested'
  ],
  followUpStatuses: [
    'Not Done',
    'Done',
    'Scheduled',
    'Overdue',
    'Not Required'
  ],
  priorities: [
    'High',
    'Medium',
    'Low'
  ],
  industries: [
    'Healthcare & Pharma',
    'Architecture & Luxury Interiors',
    'D2C & E-Commerce',
    'Industrial Automation',
    'Agritech & Organic Food',
    'Logistics & Supply Chain',
    'Fashion & Apparel',
    'Hospitality & F&B',
    'Education & EdTech',
    'FinTech & Banking',
    'Real Estate & Construction',
    'Media & Entertainment'
  ]
};

const EMPTY_USER: UserProfile = {
  id: '',
  email: '',
  name: 'Guest',
  role: 'EMPLOYEE',
  title: 'Unauthenticated',
  status: 'Active',
  avatar: 'G',
};

const TEN_DAYS_MS = 10 * 24 * 60 * 60 * 1000;

function computeDurationMinutes(start?: string, end?: string): number {
  if (!start || !end) return 30;
  const [sh, sm] = start.split(':').map(Number);
  const [eh, em] = end.split(':').map(Number);
  if (isNaN(sh) || isNaN(sm) || isNaN(eh) || isNaN(em)) return 30;
  const startMins = sh * 60 + sm;
  const endMins = eh * 60 + em;
  const diff = endMins - startMins;
  return diff > 0 ? diff : 30;
}

// Master Relationship Synchronizer & Dynamic Metric Engine
function normalizeEntityText(str?: string): string {
  return (str || '').toLowerCase().trim().replace(/[^a-z0-9]/g, '');
}

function matchEntityNames(nameA?: string, nameB?: string): boolean {
  if (!nameA || !nameB) return false;
  const a = normalizeEntityText(nameA);
  const b = normalizeEntityText(nameB);
  if (!a || !b) return false;
  return a === b || a.includes(b) || b.includes(a);
}

function reconcileAllEntities(
  currentClients: Client[],
  currentProjects: Project[],
  currentDeliverables: Deliverable[],
  currentTasks: Task[],
  currentExpenses: ExpenseItem[],
  currentTransactions: Transaction[],
  currentInvoices: Invoice[],
  currentMeetings: Meeting[]
) {
  const clientMap = new Map(currentClients.map(c => [c.id, c.name]));
  const projectMap = new Map(currentProjects.map(p => [p.id, p.title]));
  const activeIncomeTxns = currentTransactions.filter(t => t.type === 'Income');

  // 1. Reconcile Projects: sync names, compute deliverables counts & progress, compute direct expenses, compute verified income
  const syncedProjects: Project[] = currentProjects.map(p => {
    const updatedClientName = clientMap.get(p.clientId) || p.clientName;
    
    const projDeliverables = currentDeliverables.filter(d => d.projectId === p.id);
    const deliverablesCount = projDeliverables.length;
    const completedDeliverablesCount = projDeliverables.filter(d => d.status === 'Completed').length;
    
    let progress = p.progress;
    if (deliverablesCount > 0) {
      progress = Math.round((completedDeliverablesCount / deliverablesCount) * 100);
    } else if (p.status === 'Completed') {
      progress = 100;
    }

    const projExpenses = currentExpenses
      .filter(e => e.projectId === p.id || (!e.projectId && matchEntityNames(e.clientName, updatedClientName)))
      .reduce((sum, e) => sum + (Number(e.amount) || 0), 0);

    // Dynamic Income Transactions matching this project:
    const projTxns = activeIncomeTxns.filter(t => {
      if (t.projectId && t.projectId === p.id) return true;
      if (!t.projectId) {
        if (t.clientId && t.clientId === p.clientId) return true;
        if (matchEntityNames(t.clientOrVendor, p.clientName) || matchEntityNames(t.clientOrVendor, updatedClientName)) return true;
      }
      return false;
    });

    const txnIncomeReceived = projTxns.reduce((sum, t) => 
      sum + (Number(t.paymentReceived !== undefined ? t.paymentReceived : t.amount) || 0), 0
    );

    const txnProjectValue = projTxns.reduce((sum, t) => 
      sum + (Number(t.projectValue) || 0), 0
    );

    const contractValue = Number(p.contractValue) || txnProjectValue || txnIncomeReceived || 0;
    const amountReceived = projTxns.length > 0 ? txnIncomeReceived : (Number(p.amountReceived) || 0);
    const outstandingAmount = Math.max(0, contractValue - amountReceived);
    const netEarnings = amountReceived - projExpenses;

    return {
      ...p,
      clientName: updatedClientName,
      deliverablesCount,
      completedDeliverablesCount,
      progress,
      contractValue,
      amountReceived,
      projectExpenses: projExpenses,
      outstandingAmount,
      netEarnings,
    };
  });

  // 2. Reconcile Deliverables
  const syncedDeliverables: Deliverable[] = currentDeliverables.map(d => {
    const updatedProjectTitle = projectMap.get(d.projectId) || d.projectTitle;
    const updatedClientName = clientMap.get(d.clientId) || d.clientName;
    return {
      ...d,
      projectTitle: updatedProjectTitle,
      clientName: updatedClientName,
    };
  });

  // 3. Reconcile Tasks
  const syncedTasks: Task[] = currentTasks.map(t => {
    const updatedProjectTitle = t.projectId ? (projectMap.get(t.projectId) || t.projectTitle) : t.projectTitle;
    const updatedClientName = t.clientId ? (clientMap.get(t.clientId) || t.clientName) : t.clientName;
    return {
      ...t,
      projectTitle: updatedProjectTitle,
      clientName: updatedClientName,
    };
  });

  // 4. Reconcile Expenses
  const syncedExpenses: ExpenseItem[] = currentExpenses.map(e => {
    const updatedClientName = e.clientId ? (clientMap.get(e.clientId) || e.clientName) : e.clientName;
    return {
      ...e,
      clientName: updatedClientName,
    };
  });

  // 5. Reconcile Invoices
  const syncedInvoices: Invoice[] = currentInvoices.map(i => {
    const updatedClientName = clientMap.get(i.clientId) || i.clientName;
    return {
      ...i,
      clientName: updatedClientName,
    };
  });

  // 6. Reconcile Meetings
  const syncedMeetings: Meeting[] = currentMeetings.map(m => {
    const updatedClientName = m.clientId ? (clientMap.get(m.clientId) || m.clientName) : m.clientName;
    const updatedProjectTitle = m.projectId ? (projectMap.get(m.projectId) || m.projectTitle) : m.projectTitle;
    return {
      ...m,
      clientName: updatedClientName,
      projectTitle: updatedProjectTitle,
    };
  });

  // 7. Reconcile Clients: dynamically derived from actual ledger income transactions & linked projects
  const syncedClients: Client[] = currentClients.map(c => {
    const clientProjects = syncedProjects.filter(p => p.clientId === c.id || matchEntityNames(p.clientName, c.name));
    const activeProjectsCount = clientProjects.filter(p => p.status !== 'Completed').length;

    const clientDeliverables = syncedDeliverables.filter(d => d.clientId === c.id || matchEntityNames(d.clientName, c.name));
    const pendingDeliverablesCount = clientDeliverables.filter(d => d.status !== 'Completed').length;

    const clientExpenses = currentExpenses
      .filter(e => e.clientId === c.id || matchEntityNames(e.clientName, c.name))
      .reduce((sum, e) => sum + (Number(e.amount) || 0), 0);

    // Matching Income Transactions for this client
    const clientTxns = activeIncomeTxns.filter(t => 
      (t.clientId && t.clientId === c.id) ||
      matchEntityNames(t.clientOrVendor, c.name) ||
      matchEntityNames(t.clientOrVendor, c.slug)
    );

    const clientTxnReceived = clientTxns.reduce((sum, t) => 
      sum + (Number(t.paymentReceived !== undefined ? t.paymentReceived : t.amount) || 0), 0
    );

    const clientTxnProjectValue = clientTxns.reduce((sum, t) => 
      sum + (Number(t.projectValue) || 0), 0
    );

    const projectsContractSum = clientProjects.reduce((sum, p) => sum + (Number(p.contractValue) || 0), 0);
    const projectsReceivedSum = clientProjects.reduce((sum, p) => sum + (Number(p.amountReceived) || 0), 0);

    const calculatedContractValue = clientProjects.length > 0
      ? projectsContractSum
      : (Number(c.contractValue) || clientTxnProjectValue || clientTxnReceived || 0);

    const calculatedAmountReceived = clientTxns.length > 0
      ? clientTxnReceived
      : (clientProjects.length > 0 ? projectsReceivedSum : (Number(c.amountReceived) || 0));

    const outstandingBalance = Math.max(0, calculatedContractValue - calculatedAmountReceived);
    const netEarnings = calculatedAmountReceived - clientExpenses;

    let paymentStatus = c.paymentStatus;
    if (calculatedAmountReceived > 0 && outstandingBalance === 0) {
      paymentStatus = 'Paid Fully';
    } else if (calculatedAmountReceived > 0 && outstandingBalance > 0) {
      paymentStatus = 'Installment';
    } else if (calculatedAmountReceived === 0) {
      paymentStatus = 'Pending';
    }

    return {
      ...c,
      activeProjectsCount,
      pendingDeliverablesCount,
      contractValue: calculatedContractValue,
      amountReceived: calculatedAmountReceived,
      outstandingBalance,
      projectExpenses: clientExpenses,
      netEarnings,
      paymentStatus,
    };
  });

  return {
    clients: syncedClients,
    projects: syncedProjects,
    deliverables: syncedDeliverables,
    tasks: syncedTasks,
    expenses: syncedExpenses,
    invoices: syncedInvoices,
    meetings: syncedMeetings,
  };
}

interface AgencyContextType {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  selectedClientId: string | null;
  setSelectedClientId: (id: string | null) => void;
  
  // User Accounts & RBAC
  currentUser: UserProfile;
  switchUserAccount: (userId: string) => void;
  users: UserProfile[];
  employees: UserProfile[];
  isAdmin: boolean;
  isSuperAdmin: boolean;
  isChair: boolean;
  isEmployee: boolean;
  canAccessFinancials: boolean;
  canManageUsers: boolean;
  canManageSystem: boolean;

  // Supabase Auth & Session
  session: any | null;
  isAuthenticated: boolean;
  isLoadingAuth: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  changePassword: (currentPass: string, newPass: string) => Promise<{ success: boolean; error?: string }>;
  updateOwnProfile: (fullName: string, title: string) => Promise<{ success: boolean; error?: string }>;
  resetPasswordForEmail: (email: string) => Promise<{ success: boolean; error?: string }>;
  adminResetUserPassword: (email: string, tempPassword?: string, sendEmail?: boolean) => Promise<{ success: boolean; message?: string; error?: string }>;
  isAccountSettingsOpen: boolean;
  setIsAccountSettingsOpen: (open: boolean) => void;

  // Active Operational Data (Non-deleted)
  clients: Client[];
  projects: Project[];
  deliverables: Deliverable[];
  tasks: Task[];
  transactions: Transaction[];
  invoices: Invoice[];
  expenses: ExpenseItem[];
  investments: InvestmentRecord[];
  meetings: Meeting[];
  meetingNotifications: MeetingNotification[];
  operationalUpdates: OperationalUpdate[];
  backups: SystemBackup[];

  // Cold Call Management
  coldCalls: ColdCallProspect[];
  coldCallConfig: ColdCallDropdownConfig;
  addColdCallProspect: (prospect: Omit<ColdCallProspect, 'id' | 'createdAt' | 'updatedAt'>) => void;
  updateColdCallProspect: (id: string, updates: Partial<ColdCallProspect>) => void;
  deleteColdCallProspect: (id: string) => void;
  deleteColdCallsBulk: (ids: string[]) => void;
  logColdCallAttempt: (prospectId: string, log: Omit<ColdCallCallLog, 'id'>) => void;
  convertColdCallToClient: (prospectId: string) => void;
  updateColdCallConfig: (newConfig: Partial<ColdCallDropdownConfig>) => void;
  importColdCallsFromCSV: (imported: Array<Omit<ColdCallProspect, 'id' | 'createdAt' | 'updatedAt'>>) => void;
  exportColdCallsToCSV: () => void;

  // Activity Audit Log
  auditLogs: AuditLogEntry[];
  logAuditEvent: (entry: {
    actionType: AuditActionType;
    module: AuditModule;
    recordType: string;
    recordId: string;
    recordName: string;
    description: string;
    fieldChanges?: FieldChange[];
    metadata?: Record<string, any>;
  }) => void;
  exportAuditLogsToCSV: () => void;
  
  // Reconciled Metrics
  totalClientContractValue: number;
  totalContractValueWithTGS: number;
  totalPaymentsReceived: number;
  totalOutstandingReceivables: number;
  totalActualExpenses: number;
  totalNetEarnings: number;
  totalCompanyRevenueGenerated: number;
  totalAvailableCashAfterExpenses: number;
  totalInvestedAmount: number;
  totalInvestmentReturns: number;
  totalInvestmentProfit: number;

  // Controls
  timeRange: string;
  setTimeRange: (range: string) => void;
  isCopilotOpen: boolean;
  setIsCopilotOpen: (open: boolean) => void;
  isCommandPaletteOpen: boolean;
  setIsCommandPaletteOpen: (open: boolean) => void;
  activeModal: string | null;
  setActiveModal: (modal: string | null) => void;
  
  // CRUD Actions
  addClient: (client: Omit<Client, 'id' | 'createdAt'>) => void;
  updateClient: (id: string, updates: Partial<Client>) => void;
  deleteClient: (id: string) => void;
  
  addProject: (project: Omit<Project, 'id'>) => void;
  updateProject: (id: string, updates: Partial<Project>) => void;
  deleteProject: (id: string) => void;
  
  addDeliverable: (deliverable: Omit<Deliverable, 'id' | 'updatedAt'>) => void;
  updateDeliverable: (id: string, updates: Partial<Deliverable>) => void;
  updateDeliverableStatus: (id: string, status: DeliverableStatus, notes?: string) => void;
  deleteDeliverable: (id: string) => void;
  
  addTask: (task: Omit<Task, 'id' | 'createdAt'>) => void;
  updateTask: (id: string, updates: Partial<Task>) => void;
  updateTaskStatus: (id: string, status: TaskStatus) => void;
  deleteTask: (id: string) => void;
  
  addExpense: (expense: Omit<ExpenseItem, 'id'>) => void;
  updateExpense: (id: string, updates: Partial<ExpenseItem>) => void;
  deleteExpense: (id: string) => void;
  
  addTransaction: (transaction: Omit<Transaction, 'id'>) => void;
  updateTransaction: (id: string, updates: Partial<Transaction>) => void;
  deleteTransaction: (id: string) => void;
  
  addInvoice: (invoice: Omit<Invoice, 'id'>) => void;
  updateInvoice: (id: string, updates: Partial<Invoice>) => void;
  updateInvoiceStatus: (id: string, status: Invoice['status']) => void;
  deleteInvoice: (id: string) => void;
  
  addInvestment: (investment: Omit<InvestmentRecord, 'id'>) => void;
  updateInvestment: (id: string, updates: Partial<InvestmentRecord>) => void;
  deleteInvestment: (id: string) => void;
  
  dismissOperationalUpdate: (id: string) => void;
  
  // Meetings Module
  addMeeting: (meeting: Omit<Meeting, 'id' | 'createdAt' | 'updatedAt' | 'scheduledDuration'>) => void;
  updateMeeting: (id: string, updates: Partial<Meeting>) => void;
  deleteMeeting: (id: string) => void;
  rescheduleMeeting: (id: string, newDate: string, startTime: string, endTime: string, reason?: string) => void;
  startMeeting: (id: string) => void;
  endMeeting: (id: string) => void;
  correctMeetingTimes: (id: string, actualStartTime: string, actualEndTime: string) => void;
  cancelMeeting: (id: string, reason?: string) => void;
  sendMeetingMessage: (meetingId: string, message: string, type: MeetingNotification['type'], recipients: string[]) => void;
  markMeetingNotificationRead: (id: string) => void;

  // Global Recycle Bin & Recovery System
  recycleBin: RecycleBinItem[];
  restoreRecycleBinItem: (binItemId: string) => void;
  permanentlyDeleteRecycleBinItem: (binItemId: string) => void;
  emptyRecycleBin: () => void;
  
  // Company Documents, Agreements & SOPs
  documents: CompanyDocument[];
  addDocument: (document: Omit<CompanyDocument, 'id' | 'uploadDate'>) => void;
  updateDocument: (id: string, updates: Partial<CompanyDocument>) => void;
  deleteDocument: (id: string) => void;
  
  // Role & Employee Management (Admin only)
  changeUserRole: (userId: string, newRole: RoleType) => void;
  inviteEmployee: (
    email: string,
    name: string,
    role: RoleType,
    title?: string,
    temporaryPassword?: string
  ) => Promise<{ success: boolean; error?: string }>;
  updateEmployee: (id: string, updates: Partial<UserProfile>) => void;
  deactivateEmployee: (id: string) => void;
  deleteEmployee: (id: string) => void;

  // Themed Delete Confirmation Popup System
  deleteConfirmConfig: DeleteConfirmationConfig | null;
  requestDelete: (config: Omit<DeleteConfirmationConfig, 'isOpen'>) => void;
  closeDeleteConfirm: () => void;

  // Backups & Export
  createBackup: () => void;
  restoreFromJSON: (jsonString: string) => boolean;
  exportTransactionsToCSV: () => void;
  resetToInitialData: () => void;
}

const AgencyContext = createContext<AgencyContextType | undefined>(undefined);

const STORAGE_KEY = 'oddhause_os_actual_data_v6';

export const AgencyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [timeRange, setTimeRange] = useState<string>('30d');
  const [isCopilotOpen, setIsCopilotOpen] = useState<boolean>(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState<boolean>(false);
  const [activeModal, setActiveModal] = useState<string | null>(null);

  // Users & Active Account
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [currentUser, setCurrentUser] = useState<UserProfile>(EMPTY_USER);
  const [employees, setEmployees] = useState<UserProfile[]>([]);

  // Active Core Data
  const [clients, setClients] = useState<Client[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [deliverables, setDeliverables] = useState<Deliverable[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [expenses, setExpenses] = useState<ExpenseItem[]>([]);
  const [investments, setInvestments] = useState<InvestmentRecord[]>([]);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [meetingNotifications, setMeetingNotifications] = useState<MeetingNotification[]>([]);
  const [dismissedUpdateIds, setDismissedUpdateIds] = useState<string[]>([]);
  const [backups, setBackups] = useState<SystemBackup[]>([]);

  // Cold Calls & Audit Logs
  const [coldCalls, setColdCalls] = useState<ColdCallProspect[]>([]);
  const [coldCallConfig, setColdCallConfig] = useState<ColdCallDropdownConfig>(DEFAULT_COLD_CALL_CONFIG);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);

  // Documents, Agreements & SOPs
  const [documents, setDocuments] = useState<CompanyDocument[]>([]);

  // Global Recycle Bin
  const [recycleBin, setRecycleBin] = useState<RecycleBinItem[]>([]);

  // Real Auth State
  const [session, setSession] = useState<any | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [isLoadingAuth, setIsLoadingAuth] = useState<boolean>(true);
  const [isAccountSettingsOpen, setIsAccountSettingsOpen] = useState<boolean>(false);

  // Themed Delete Confirmation Popup System
  const [deleteConfirmConfig, setDeleteConfirmConfig] = useState<DeleteConfirmationConfig | null>(null);

  const requestDelete = useCallback((config: Omit<DeleteConfirmationConfig, 'isOpen'>) => {
    setDeleteConfirmConfig({
      ...config,
      isOpen: true
    });
  }, []);

  const closeDeleteConfirm = useCallback(() => {
    if (deleteConfirmConfig?.onCancel) {
      deleteConfirmConfig.onCancel();
    }
    setDeleteConfirmConfig(null);
  }, [deleteConfirmConfig]);


  // RBAC Flags
  const isAdmin = currentUser.role === 'ADMIN' || currentUser.role === 'SUPER_ADMIN';
  const isSuperAdmin = isAdmin;
  const isChair = currentUser.role === 'CHAIR';
  const isEmployee = currentUser.role === 'EMPLOYEE' || currentUser.role === 'PROJECT_MANAGER' || currentUser.role === 'CONTRACTOR';
  const canAccessFinancials = isAdmin || isChair;
  const canManageUsers = isAdmin;
  const canManageSystem = isAdmin;

  // Guard: Restrict Chairs and Employees from unauthorized tabs
  useEffect(() => {
    if (isChair && (activeTab === 'employees' || activeTab === 'roles' || activeTab === 'settings' || activeTab === 'backups' || activeTab === 'integrations')) {
      setActiveTab('dashboard');
    }
    if (isEmployee && (
      activeTab === 'transactions' || 
      activeTab === 'expenses' || 
      activeTab === 'investments' || 
      activeTab === 'invoices' || 
      activeTab === 'finance-analytics' || 
      activeTab === 'employees' || 
      activeTab === 'roles' || 
      activeTab === 'settings' || 
      activeTab === 'backups' ||
      activeTab === 'audit-logs'
    )) {
      setActiveTab('dashboard');
    }
  }, [isChair, isEmployee, activeTab]);

  // Purge expired recycle bin records (> 10 days)
  const purgeExpiredRecycleBin = useCallback((currentBin: RecycleBinItem[]) => {
    const now = Date.now();
    return currentBin.filter(item => {
      const exp = new Date(item.expiresAt).getTime();
      return !isNaN(exp) && exp > now;
    });
  }, []);

  const prevSyncedIdsRef = useRef<Record<string, Set<string>>>({});

  // Persist state changes directly to Supabase
  const persistState = useCallback((newState?: Partial<{
    users: UserProfile[];
    currentUserId: string;
    employees: UserProfile[];
    clients: Client[];
    projects: Project[];
    deliverables: Deliverable[];
    tasks: Task[];
    transactions: Transaction[];
    invoices: Invoice[];
    expenses: ExpenseItem[];
    investments: InvestmentRecord[];
    meetings: Meeting[];
    meetingNotifications: MeetingNotification[];
    documents: CompanyDocument[];
    recycleBin: RecycleBinItem[];
    coldCalls: ColdCallProspect[];
    coldCallConfig: ColdCallDropdownConfig;
    auditLogs: AuditLogEntry[];
    operationalUpdates: OperationalUpdate[];
    backups: SystemBackup[];
  }>) => {
    if (newState) {
      void syncStateToSupabase(newState, prevSyncedIdsRef.current);
    }
  }, []);

  // Unified Audit Logging Engine
  const logAuditEvent = useCallback((entry: {
    actionType: AuditActionType;
    module: AuditModule;
    recordType: string;
    recordId: string;
    recordName: string;
    description: string;
    fieldChanges?: FieldChange[];
    metadata?: Record<string, any>;
  }) => {
    const newEntry: AuditLogEntry = {
      id: `aud-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      timestamp: new Date().toISOString(),
      userId: currentUser.id,
      userName: currentUser.name,
      userEmail: currentUser.email,
      userRole: currentUser.role,
      actionType: entry.actionType,
      module: entry.module,
      recordType: entry.recordType,
      recordId: entry.recordId,
      recordName: entry.recordName,
      description: entry.description,
      fieldChanges: entry.fieldChanges || [],
      metadata: entry.metadata || {},
      ipAddress: '127.0.0.1 (Local)'
    };

    setAuditLogs(prev => {
      const updated = [newEntry, ...prev];
      return updated;
    });

    const auditRow = toAuditLogRow(newEntry);
    if (auditRow) {
      void dbInsert('audit_logs', auditRow);
    }
  }, [currentUser]);

  const refreshFromSupabase = useCallback(async () => {
    if (!isSupabaseConfigured()) return;
    try {
      const supabase = getSupabaseClient();
      const loaded = await loadSupabaseDashboardData(supabase);

      prevSyncedIdsRef.current = {
        clients: new Set(loaded.clients.map((i) => i.id)),
        projects: new Set(loaded.projects.map((i) => i.id)),
        deliverables: new Set(loaded.deliverables.map((i) => i.id)),
        tasks: new Set(loaded.tasks.map((i) => i.id)),
        expenses: new Set(loaded.expenses.map((i) => i.id)),
        transactions: new Set(loaded.transactions.map((i) => i.id)),
        invoices: new Set(loaded.invoices.map((i) => i.id)),
        investments: new Set(loaded.investments.map((i) => i.id)),
        meetings: new Set(loaded.meetings.map((i) => i.id)),
        meeting_notifications: new Set(loaded.meetingNotifications.map((i) => i.id)),
        cold_calls: new Set(loaded.coldCalls.map((i) => i.id)),
        documents: new Set(loaded.documents.map((i) => i.id)),
        recycle_bin: new Set(loaded.recycleBin.map((i) => i.id)),
        backups: new Set(loaded.backups.map((i) => i.id)),
      };

      const reconciled = reconcileAllEntities(
        loaded.clients,
        loaded.projects,
        loaded.deliverables,
        loaded.tasks,
        loaded.expenses,
        loaded.transactions,
        loaded.invoices,
        loaded.meetings
      );

      setUsers(loaded.users);
      setEmployees(loaded.users.filter((u) => u.role === 'EMPLOYEE' || u.role === 'PROJECT_MANAGER' || u.role === 'CONTRACTOR'));
      setClients(reconciled.clients);
      setProjects(reconciled.projects);
      setDeliverables(reconciled.deliverables);
      setTasks(reconciled.tasks);
      setExpenses(reconciled.expenses);
      setTransactions(loaded.transactions);
      setInvoices(reconciled.invoices);
      setInvestments(loaded.investments);
      setMeetings(reconciled.meetings);
      setMeetingNotifications(loaded.meetingNotifications);
      setRecycleBin(purgeExpiredRecycleBin(loaded.recycleBin));
      setColdCalls(loaded.coldCalls);
      setDocuments(loaded.documents);
      setAuditLogs(loaded.auditLogs);
      setBackups(loaded.backups);
    } catch (err) {
      console.error('Failed to load dashboard data from Supabase:', err);
    }
  }, [purgeExpiredRecycleBin]);

  // Periodic Auto-Expiry check for Recycle Bin (every 60s)
  useEffect(() => {
    const timer = setInterval(() => {
      setRecycleBin(prevBin => {
        const cleaned = purgeExpiredRecycleBin(prevBin);
        if (cleaned.length !== prevBin.length) {
          persistState({ recycleBin: cleaned });
        }
        return cleaned;
      });
    }, 60000);
    return () => clearInterval(timer);
  }, [purgeExpiredRecycleBin, persistState]);

  // Keyboard shortcut listener for Ctrl+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setIsCommandPaletteOpen(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Initialize Auth & Session Persistence strictly via Supabase Auth
  useEffect(() => {
    if (!isSupabaseConfigured()) {
      setIsAuthenticated(false);
      setIsLoadingAuth(false);
      return;
    }

    const supabase = getSupabaseClient();

    const syncSessionUser = async (activeSession: any | null) => {
      if (!activeSession?.user) {
        setSession(null);
        setCurrentUser(EMPTY_USER);
        setIsAuthenticated(false);
        return;
      }

      const email = activeSession.user.email?.toLowerCase() || '';
      const { data: profileById } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', activeSession.user.id)
        .maybeSingle();

      const profile =
        profileById ||
        (
          await supabase
            .from('profiles')
            .select('*')
            .eq('email', email)
            .maybeSingle()
        ).data;

      if (!profile || profile.status === 'Deactivated') {
        await supabase.auth.signOut();
        setSession(null);
        setCurrentUser(EMPTY_USER);
        setIsAuthenticated(false);
        return;
      }

      setSession(activeSession);
      setCurrentUser(mapProfile(profile));
      setIsAuthenticated(true);
      await refreshFromSupabase();
    };

    const initAuth = async () => {
      try {
        localStorage.removeItem('oddhause_auth_session');
        localStorage.removeItem(STORAGE_KEY);
        const { data } = await supabase.auth.getSession();
        await syncSessionUser(data.session);
      } catch (err) {
        console.warn('Session verification notice:', err);
        setIsAuthenticated(false);
      } finally {
        setIsLoadingAuth(false);
      }
    };

    initAuth();

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      syncSessionUser(nextSession);
    });

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, [refreshFromSupabase]);

  // Auth Operations
  const login = async (email: string, password: string) => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      const data = await res.json();
      if (!res.ok || !data.success || !data.session) {
        return { success: false, error: data.error || 'Authentication failed' };
      }

      if (isSupabaseConfigured() && data.session.access_token && data.session.refresh_token) {
        const supabase = getSupabaseClient();
        await supabase.auth.setSession({
          access_token: data.session.access_token,
          refresh_token: data.session.refresh_token,
        });
      }

      setSession(data.session);
      setCurrentUser(data.user);
      setIsAuthenticated(true);
      await refreshFromSupabase();

      logAuditEvent({
        actionType: 'LOGIN',
        module: 'System',
        recordType: 'Session',
        recordId: data.user.id,
        recordName: data.user.email,
        description: `User "${data.user.name}" (${data.user.role}) authenticated successfully.`
      });

      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message || 'Network error during authentication' };
    }
  };

  const logout = async () => {
    try {
      if (isSupabaseConfigured()) {
        const supabase = getSupabaseClient();
        await supabase.auth.signOut();
      }
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // Ignore network errors on logout
    } finally {
      localStorage.removeItem('oddhause_auth_session');
      localStorage.removeItem(STORAGE_KEY);
      setSession(null);
      setCurrentUser(EMPTY_USER);
      setIsAuthenticated(false);
      if (typeof window !== 'undefined') {
        window.location.href = '/login';
      }
    }
  };

  const changePassword = async (currentPass: string, newPass: string) => {
    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: currentUser.email,
          currentPassword: currentPass,
          newPassword: newPass
        })
      });

      const data = await res.json();
      if (!res.ok) {
        return { success: false, error: data.error };
      }

      logAuditEvent({
        actionType: 'UPDATE',
        module: 'Admin',
        recordType: 'Credentials',
        recordId: currentUser.id,
        recordName: currentUser.email,
        description: `User "${currentUser.name}" successfully updated their account password.`
      });

      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message || 'Error updating password' };
    }
  };

  const updateOwnProfile = async (fullName: string, title: string) => {
    try {
      const res = await fetch('/api/auth/update-profile', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {}),
        },
        body: JSON.stringify({ fullName, title }),
      });

      const data = await res.json();
      if (!res.ok || !data.success || !data.user) {
        return { success: false, error: data.error || 'Failed to update profile.' };
      }

      const updated = mapProfile(data.user);
      setCurrentUser(updated);
      setUsers(prev => prev.map(u => u.id === updated.id ? updated : u));
      setEmployees(prev => prev.map(e => e.id === updated.id ? updated : e));

      logAuditEvent({
        actionType: 'UPDATE',
        module: 'Admin',
        recordType: 'UserProfile',
        recordId: updated.id,
        recordName: updated.name,
        description: `User "${updated.name}" updated their own profile details.`
      });

      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message || 'Network error updating profile.' };
    }
  };

  const resetPasswordForEmail = async (email: string) => {
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      const data = await res.json();
      if (!res.ok) return { success: false, error: data.error };
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  };

  const adminResetUserPassword = async (email: string, tempPassword?: string, sendEmail?: boolean) => {
    if (!isAdmin) {
      return { success: false, error: 'Access Denied: Only Super Admin can initiate password resets for other accounts.' };
    }

    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (session?.access_token) {
        headers['Authorization'] = `Bearer ${session.access_token}`;
      }
      const res = await fetch('/api/admin/reset-password', {
        method: 'POST',
        headers,
        body: JSON.stringify({ email, temporaryPassword: tempPassword, sendResetEmail: sendEmail })
      });

      const data = await res.json();
      if (!res.ok) return { success: false, error: data.error };

      logAuditEvent({
        actionType: 'UPDATE',
        module: 'Admin',
        recordType: 'Credentials',
        recordId: email,
        recordName: email,
        description: `Administrator initiated password reset for account "${email}".`
      });

      return { success: true, message: data.message };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  };

  // Switch User Account (for administrative testing when authorized)
  const switchUserAccount = (userId: string) => {
    const target = users.find(u => u.id === userId);
    if (target) {
      setCurrentUser(target);
      persistState({ currentUserId: target.id });
    }
  };

  // Reconciled Dynamic Financial Metrics (Derived directly from verified ledger transactions & investments)
  const totalVerifiedIncomeFromTransactions = transactions
    .filter(t => t.type === 'Income')
    .reduce((sum, t) => sum + (Number(t.paymentReceived !== undefined ? t.paymentReceived : t.amount) || 0), 0);

  const totalClientContractValue = clients.reduce((sum, c) => sum + (Number(c.contractValue) || 0), 0);
  const totalContractValueWithTGS = totalClientContractValue;
  const totalPaymentsReceived = totalVerifiedIncomeFromTransactions > 0 
    ? totalVerifiedIncomeFromTransactions 
    : clients.reduce((sum, c) => sum + (Number(c.amountReceived) || 0), 0);
  const totalOutstandingReceivables = clients.reduce((sum, c) => sum + (Number(c.outstandingBalance) || 0), 0);
  const totalActualExpenses = expenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
  const totalInvestedAmount = investments.reduce((sum, i) => sum + (Number(i.investedAmount) || 0), 0);
  const totalInvestmentReturns = investments.reduce((sum, i) => sum + (Number(i.returnsAmount) || 0), 0);
  const totalInvestmentProfit = investments.reduce((sum, i) => sum + (Number(i.profitAmount) || 0), 0);

  const totalCompanyRevenueGenerated = totalPaymentsReceived + totalInvestmentProfit;
  const totalAvailableCashAfterExpenses = totalCompanyRevenueGenerated - totalActualExpenses;
  const totalNetEarnings = totalAvailableCashAfterExpenses;

  // Apply state change with master reconciliation
  const applyReconciliation = (
    nextClients = clients,
    nextProjects = projects,
    nextDeliverables = deliverables,
    nextTasks = tasks,
    nextExpenses = expenses,
    nextTransactions = transactions,
    nextInvoices = invoices,
    nextMeetings = meetings,
    extraState: Record<string, any> = {}
  ) => {
    const reconciled = reconcileAllEntities(
      nextClients,
      nextProjects,
      nextDeliverables,
      nextTasks,
      nextExpenses,
      nextTransactions,
      nextInvoices,
      nextMeetings
    );

    setClients(reconciled.clients);
    setProjects(reconciled.projects);
    setDeliverables(reconciled.deliverables);
    setTasks(reconciled.tasks);
    setExpenses(reconciled.expenses);
    setTransactions(nextTransactions);
    setInvoices(reconciled.invoices);
    setMeetings(reconciled.meetings);

    persistState({
      clients: reconciled.clients,
      projects: reconciled.projects,
      deliverables: reconciled.deliverables,
      tasks: reconciled.tasks,
      expenses: reconciled.expenses,
      transactions: nextTransactions,
      invoices: reconciled.invoices,
      meetings: reconciled.meetings,
      ...extraState,
    });
  };

  // =============================================================================
  // CLIENT ACTIONS
  // =============================================================================
  const addClient = (newClientData: Omit<Client, 'id' | 'createdAt'>) => {
    const newClient: Client = {
      ...newClientData,
      id: `client-${Date.now()}`,
      createdAt: new Date().toISOString().split('T')[0],
      activeProjectsCount: newClientData.activeProjectsCount || 0,
      pendingDeliverablesCount: newClientData.pendingDeliverablesCount || 0,
      contractValue: newClientData.contractValue || 0,
      amountReceived: newClientData.amountReceived || 0,
      outstandingBalance: newClientData.outstandingBalance || 0,
      projectExpenses: newClientData.projectExpenses || 0,
      netEarnings: (newClientData.amountReceived || 0) - (newClientData.projectExpenses || 0),
    };
    applyReconciliation([...clients, newClient]);

    logAuditEvent({
      actionType: 'CREATE',
      module: 'Clients',
      recordType: 'Client',
      recordId: newClient.id,
      recordName: newClient.name,
      description: `Created new client profile "${newClient.name}".`,
      metadata: { industry: newClient.industry }
    });
  };

  const updateClient = (id: string, updates: Partial<Client>) => {
    const existing = clients.find(c => c.id === id);
    const updated = clients.map(c => c.id === id ? { ...c, ...updates } : c);
    applyReconciliation(updated);

    if (existing) {
      const changes: FieldChange[] = Object.keys(updates).map(k => ({
        field: k,
        fieldLabel: k,
        previousValue: (existing as any)[k],
        newValue: (updates as any)[k]
      }));

      logAuditEvent({
        actionType: 'UPDATE',
        module: 'Clients',
        recordType: 'Client',
        recordId: id,
        recordName: updates.name || existing.name,
        description: `Updated client "${updates.name || existing.name}".`,
        fieldChanges: changes
      });
    }
  };

  const deleteClient = (id: string) => {
    const clientToDelete = clients.find(c => c.id === id);
    if (!clientToDelete) return;

    const deletedAt = new Date().toISOString();
    const expiresAt = new Date(Date.now() + TEN_DAYS_MS).toISOString();

    const assocProjects = projects.filter(p => p.clientId === id);
    const assocProjectIds = assocProjects.map(p => p.id);
    const assocDeliverables = deliverables.filter(d => d.clientId === id || assocProjectIds.includes(d.projectId));
    const assocTasks = tasks.filter(t => t.clientId === id || (t.projectId && assocProjectIds.includes(t.projectId)));
    const assocInvoices = invoices.filter(i => i.clientId === id);
    const assocExpenses = expenses.filter(e => e.clientId === id || (e.projectId && assocProjectIds.includes(e.projectId)));
    const assocTransactions = transactions.filter(t => (t.clientId && t.clientId === id) || matchEntityNames(t.clientOrVendor, clientToDelete.name) || matchEntityNames(t.clientOrVendor, clientToDelete.slug));
    const assocMeetings = meetings.filter(m => m.clientId === id || (m.projectId && assocProjectIds.includes(m.projectId)));
    const assocDocuments = documents.filter(d => d.clientId === id);

    const binItems: RecycleBinItem[] = [
      {
        id: `bin-cl-${Date.now()}-${clientToDelete.id}`,
        recordId: clientToDelete.id,
        recordType: 'Client',
        recordName: clientToDelete.name,
        originalLocation: 'Clients Master',
        deletedAt,
        deletedBy: currentUser.name,
        deletedById: currentUser.id,
        expiresAt,
        originalData: clientToDelete,
        associatedItemIds: [
          ...assocProjects.map(p => p.id),
          ...assocDeliverables.map(d => d.id),
          ...assocTasks.map(t => t.id),
          ...assocInvoices.map(i => i.id),
          ...assocExpenses.map(e => e.id),
          ...assocTransactions.map(t => t.id),
          ...assocMeetings.map(m => m.id),
          ...assocDocuments.map(doc => doc.id),
        ]
      },
      ...assocProjects.map(p => ({
        id: `bin-pr-${Date.now()}-${p.id}`,
        recordId: p.id,
        recordType: 'Project' as const,
        recordName: p.title,
        originalLocation: `Projects (${clientToDelete.name})`,
        deletedAt,
        deletedBy: currentUser.name,
        deletedById: currentUser.id,
        expiresAt,
        originalData: p,
        parentRecordId: clientToDelete.id,
        parentRecordType: 'Client' as const
      })),
      ...assocDeliverables.map(d => ({
        id: `bin-del-${Date.now()}-${d.id}`,
        recordId: d.id,
        recordType: 'Deliverable' as const,
        recordName: d.title,
        originalLocation: `Deliverables (${d.projectTitle})`,
        deletedAt,
        deletedBy: currentUser.name,
        deletedById: currentUser.id,
        expiresAt,
        originalData: d,
        parentRecordId: clientToDelete.id,
        parentRecordType: 'Client' as const
      })),
      ...assocTasks.map(t => ({
        id: `bin-tsk-${Date.now()}-${t.id}`,
        recordId: t.id,
        recordType: 'Task' as const,
        recordName: t.title,
        originalLocation: `Tasks (${clientToDelete.name})`,
        deletedAt,
        deletedBy: currentUser.name,
        deletedById: currentUser.id,
        expiresAt,
        originalData: t,
        parentRecordId: clientToDelete.id,
        parentRecordType: 'Client' as const
      })),
      ...assocInvoices.map(i => ({
        id: `bin-inv-${Date.now()}-${i.id}`,
        recordId: i.id,
        recordType: 'Invoice' as const,
        recordName: `Invoice #${i.id}`,
        originalLocation: `Invoices (${clientToDelete.name})`,
        deletedAt,
        deletedBy: currentUser.name,
        deletedById: currentUser.id,
        expiresAt,
        originalData: i,
        parentRecordId: clientToDelete.id,
        parentRecordType: 'Client' as const
      })),
      ...assocExpenses.map(e => ({
        id: `bin-exp-${Date.now()}-${e.id}`,
        recordId: e.id,
        recordType: 'Expense' as const,
        recordName: `${e.category} (₹${e.amount})`,
        originalLocation: `Expenses (${clientToDelete.name})`,
        deletedAt,
        deletedBy: currentUser.name,
        deletedById: currentUser.id,
        expiresAt,
        originalData: e,
        parentRecordId: clientToDelete.id,
        parentRecordType: 'Client' as const
      })),
      ...assocTransactions.map(t => ({
        id: `bin-txn-${Date.now()}-${t.id}`,
        recordId: t.id,
        recordType: 'Transaction' as const,
        recordName: `${t.description} (₹${t.amount})`,
        originalLocation: `Ledger (${clientToDelete.name})`,
        deletedAt,
        deletedBy: currentUser.name,
        deletedById: currentUser.id,
        expiresAt,
        originalData: t,
        parentRecordId: clientToDelete.id,
        parentRecordType: 'Client' as const
      })),
      ...assocMeetings.map(m => ({
        id: `bin-mtg-${Date.now()}-${m.id}`,
        recordId: m.id,
        recordType: 'Meeting' as const,
        recordName: m.title,
        originalLocation: `Meetings (${clientToDelete.name})`,
        deletedAt,
        deletedBy: currentUser.name,
        deletedById: currentUser.id,
        expiresAt,
        originalData: m,
        parentRecordId: clientToDelete.id,
        parentRecordType: 'Client' as const
      })),
      ...assocDocuments.map(doc => ({
        id: `bin-doc-${Date.now()}-${doc.id}`,
        recordId: doc.id,
        recordType: 'Document' as const,
        recordName: `${doc.title} (${doc.category})`,
        originalLocation: `Documents (${clientToDelete.name})`,
        deletedAt,
        deletedBy: currentUser.name,
        deletedById: currentUser.id,
        expiresAt,
        originalData: doc,
        parentRecordId: clientToDelete.id,
        parentRecordType: 'Client' as const
      }))
    ];

    const remainingClients = clients.filter(c => c.id !== id);
    const remainingProjects = projects.filter(p => p.clientId !== id);
    const remainingDeliverables = deliverables.filter(d => d.clientId !== id && !assocProjectIds.includes(d.projectId));
    const remainingTasks = tasks.filter(t => t.clientId !== id && (!t.projectId || !assocProjectIds.includes(t.projectId)));
    const remainingInvoices = invoices.filter(i => i.clientId !== id);
    const remainingExpenses = expenses.filter(e => e.clientId !== id && (!e.projectId || !assocProjectIds.includes(e.projectId)));
    const remainingTransactions = transactions.filter(t => t.clientOrVendor.toLowerCase() !== clientToDelete.name.toLowerCase());
    const remainingMeetings = meetings.filter(m => m.clientId !== id && (!m.projectId || !assocProjectIds.includes(m.projectId)));
    const remainingDocuments = documents.filter(d => d.clientId !== id);

    const updatedBin = [...binItems, ...recycleBin];
    setDocuments(remainingDocuments);
    setRecycleBin(updatedBin);

    applyReconciliation(
      remainingClients,
      remainingProjects,
      remainingDeliverables,
      remainingTasks,
      remainingExpenses,
      remainingTransactions,
      remainingInvoices,
      remainingMeetings,
      { recycleBin: updatedBin }
    );

    logAuditEvent({
      actionType: 'DELETE',
      module: 'Clients',
      recordType: 'Client',
      recordId: clientToDelete.id,
      recordName: clientToDelete.name,
      description: `Moved client "${clientToDelete.name}" and all associated child records to Recycle Bin.`,
      metadata: { cascadedCount: binItems.length }
    });
  };

  // =============================================================================
  // PROJECT ACTIONS
  // =============================================================================
  const addProject = (projectData: Omit<Project, 'id'>) => {
    const newProject: Project = {
      ...projectData,
      id: `proj-${Date.now()}`,
    };
    applyReconciliation(clients, [newProject, ...projects]);

    logAuditEvent({
      actionType: 'CREATE',
      module: 'Projects',
      recordType: 'Project',
      recordId: newProject.id,
      recordName: newProject.title,
      description: `Created project "${newProject.title}" for client "${newProject.clientName}".`
    });
  };

  const updateProject = (id: string, updates: Partial<Project>) => {
    const existing = projects.find(p => p.id === id);
    const updated = projects.map(p => p.id === id ? { ...p, ...updates } : p);
    applyReconciliation(clients, updated);

    if (existing) {
      const changes: FieldChange[] = Object.keys(updates).map(k => ({
        field: k,
        fieldLabel: k,
        previousValue: (existing as any)[k],
        newValue: (updates as any)[k]
      }));

      logAuditEvent({
        actionType: 'UPDATE',
        module: 'Projects',
        recordType: 'Project',
        recordId: id,
        recordName: updates.title || existing.title,
        description: `Updated project "${updates.title || existing.title}".`,
        fieldChanges: changes
      });
    }
  };

  const deleteProject = (id: string) => {
    const projToDelete = projects.find(p => p.id === id);
    if (!projToDelete) return;

    const deletedAt = new Date().toISOString();
    const expiresAt = new Date(Date.now() + TEN_DAYS_MS).toISOString();

    const assocDeliverables = deliverables.filter(d => d.projectId === id);
    const assocTasks = tasks.filter(t => t.projectId === id);
    const assocExpenses = expenses.filter(e => e.projectId === id);
    const assocMeetings = meetings.filter(m => m.projectId === id);

    const binItems: RecycleBinItem[] = [
      {
        id: `bin-pr-${Date.now()}-${projToDelete.id}`,
        recordId: projToDelete.id,
        recordType: 'Project',
        recordName: projToDelete.title,
        originalLocation: `Projects (${projToDelete.clientName})`,
        deletedAt,
        deletedBy: currentUser.name,
        deletedById: currentUser.id,
        expiresAt,
        originalData: projToDelete,
        associatedItemIds: [
          ...assocDeliverables.map(d => d.id),
          ...assocTasks.map(t => t.id),
          ...assocExpenses.map(e => e.id),
          ...assocMeetings.map(m => m.id)
        ]
      },
      ...assocDeliverables.map(d => ({
        id: `bin-del-${Date.now()}-${d.id}`,
        recordId: d.id,
        recordType: 'Deliverable' as const,
        recordName: d.title,
        originalLocation: `Deliverables (${projToDelete.title})`,
        deletedAt,
        deletedBy: currentUser.name,
        deletedById: currentUser.id,
        expiresAt,
        originalData: d,
        parentRecordId: projToDelete.id,
        parentRecordType: 'Project' as const
      })),
      ...assocTasks.map(t => ({
        id: `bin-tsk-${Date.now()}-${t.id}`,
        recordId: t.id,
        recordType: 'Task' as const,
        recordName: t.title,
        originalLocation: `Tasks (${projToDelete.title})`,
        deletedAt,
        deletedBy: currentUser.name,
        deletedById: currentUser.id,
        expiresAt,
        originalData: t,
        parentRecordId: projToDelete.id,
        parentRecordType: 'Project' as const
      })),
      ...assocExpenses.map(e => ({
        id: `bin-exp-${Date.now()}-${e.id}`,
        recordId: e.id,
        recordType: 'Expense' as const,
        recordName: `${e.category} (₹${e.amount})`,
        originalLocation: `Expenses (${projToDelete.title})`,
        deletedAt,
        deletedBy: currentUser.name,
        deletedById: currentUser.id,
        expiresAt,
        originalData: e,
        parentRecordId: projToDelete.id,
        parentRecordType: 'Project' as const
      })),
      ...assocMeetings.map(m => ({
        id: `bin-mtg-${Date.now()}-${m.id}`,
        recordId: m.id,
        recordType: 'Meeting' as const,
        recordName: m.title,
        originalLocation: `Meetings (${projToDelete.title})`,
        deletedAt,
        deletedBy: currentUser.name,
        deletedById: currentUser.id,
        expiresAt,
        originalData: m,
        parentRecordId: projToDelete.id,
        parentRecordType: 'Project' as const
      }))
    ];

    const remainingProjects = projects.filter(p => p.id !== id);
    const remainingDeliverables = deliverables.filter(d => d.projectId !== id);
    const remainingTasks = tasks.filter(t => t.projectId !== id);
    const remainingExpenses = expenses.filter(e => e.projectId !== id);
    const remainingMeetings = meetings.filter(m => m.projectId !== id);

    const updatedBin = [...binItems, ...recycleBin];
    setRecycleBin(updatedBin);

    applyReconciliation(
      clients,
      remainingProjects,
      remainingDeliverables,
      remainingTasks,
      remainingExpenses,
      transactions,
      invoices,
      remainingMeetings,
      { recycleBin: updatedBin }
    );

    logAuditEvent({
      actionType: 'DELETE',
      module: 'Projects',
      recordType: 'Project',
      recordId: projToDelete.id,
      recordName: projToDelete.title,
      description: `Moved project "${projToDelete.title}" and related deliverables to Recycle Bin.`
    });
  };

  // =============================================================================
  // DELIVERABLES ACTIONS
  // =============================================================================
  const addDeliverable = (deliverableData: Omit<Deliverable, 'id' | 'updatedAt'>) => {
    const newDeliverable: Deliverable = {
      ...deliverableData,
      id: `del-${Date.now()}`,
      updatedAt: new Date().toISOString().split('T')[0],
    };
    applyReconciliation(clients, projects, [newDeliverable, ...deliverables]);

    logAuditEvent({
      actionType: 'CREATE',
      module: 'Deliverables',
      recordType: 'Deliverable',
      recordId: newDeliverable.id,
      recordName: newDeliverable.title,
      description: `Added deliverable "${newDeliverable.title}" (${newDeliverable.serviceType}).`
    });
  };

  const updateDeliverable = (id: string, updates: Partial<Deliverable>) => {
    const existing = deliverables.find(d => d.id === id);
    const updated = deliverables.map(d => d.id === id ? { 
      ...d, 
      ...updates, 
      updatedAt: new Date().toISOString().split('T')[0] 
    } : d);
    applyReconciliation(clients, projects, updated);

    if (existing) {
      logAuditEvent({
        actionType: 'UPDATE',
        module: 'Deliverables',
        recordType: 'Deliverable',
        recordId: id,
        recordName: updates.title || existing.title,
        description: `Updated deliverable "${updates.title || existing.title}".`
      });
    }
  };

  const updateDeliverableStatus = (id: string, status: DeliverableStatus, notes?: string) => {
    const existing = deliverables.find(d => d.id === id);
    const updated = deliverables.map(d => {
      if (d.id === id) {
        return {
          ...d,
          status,
          notes: notes || d.notes,
          updatedAt: new Date().toISOString().split('T')[0]
        };
      }
      return d;
    });
    applyReconciliation(clients, projects, updated);

    if (existing) {
      logAuditEvent({
        actionType: 'STATUS_CHANGE',
        module: 'Deliverables',
        recordType: 'Deliverable',
        recordId: id,
        recordName: existing.title,
        description: `Changed deliverable status to "${status}".`,
        fieldChanges: [
          {
            field: 'status',
            fieldLabel: 'Deliverable Status',
            previousValue: existing.status,
            newValue: status
          }
        ]
      });
    }
  };

  const deleteDeliverable = (id: string) => {
    const delivToDelete = deliverables.find(d => d.id === id);
    if (!delivToDelete) return;

    const binItem: RecycleBinItem = {
      id: `bin-del-${Date.now()}-${delivToDelete.id}`,
      recordId: delivToDelete.id,
      recordType: 'Deliverable',
      recordName: delivToDelete.title,
      originalLocation: `Deliverables (${delivToDelete.projectTitle})`,
      deletedAt: new Date().toISOString(),
      deletedBy: currentUser.name,
      deletedById: currentUser.id,
      expiresAt: new Date(Date.now() + TEN_DAYS_MS).toISOString(),
      originalData: delivToDelete,
      parentRecordId: delivToDelete.projectId,
      parentRecordType: 'Project'
    };

    const remaining = deliverables.filter(d => d.id !== id);
    const updatedBin = [binItem, ...recycleBin];
    setRecycleBin(updatedBin);

    applyReconciliation(clients, projects, remaining, tasks, expenses, transactions, invoices, meetings, { recycleBin: updatedBin });

    logAuditEvent({
      actionType: 'DELETE',
      module: 'Deliverables',
      recordType: 'Deliverable',
      recordId: delivToDelete.id,
      recordName: delivToDelete.title,
      description: `Moved deliverable "${delivToDelete.title}" to Recycle Bin.`
    });
  };

  // =============================================================================
  // TASKS ACTIONS
  // =============================================================================
  const addTask = (taskData: Omit<Task, 'id' | 'createdAt'>) => {
    const newTask: Task = {
      ...taskData,
      id: `task-${Date.now()}`,
      createdAt: new Date().toISOString().split('T')[0],
    };
    applyReconciliation(clients, projects, deliverables, [newTask, ...tasks]);

    logAuditEvent({
      actionType: 'CREATE',
      module: 'Tasks',
      recordType: 'Task',
      recordId: newTask.id,
      recordName: newTask.title,
      description: `Created task "${newTask.title}" assigned to ${newTask.assignee}.`
    });
  };

  const updateTask = (id: string, updates: Partial<Task>) => {
    const existing = tasks.find(t => t.id === id);
    const updated = tasks.map(t => t.id === id ? { ...t, ...updates } : t);
    applyReconciliation(clients, projects, deliverables, updated);

    if (existing) {
      logAuditEvent({
        actionType: 'UPDATE',
        module: 'Tasks',
        recordType: 'Task',
        recordId: id,
        recordName: updates.title || existing.title,
        description: `Updated task "${updates.title || existing.title}".`
      });
    }
  };

  const updateTaskStatus = (id: string, status: TaskStatus) => {
    const existing = tasks.find(t => t.id === id);
    const updated = tasks.map(t => t.id === id ? { ...t, status } : t);
    applyReconciliation(clients, projects, deliverables, updated);

    if (existing) {
      logAuditEvent({
        actionType: 'STATUS_CHANGE',
        module: 'Tasks',
        recordType: 'Task',
        recordId: id,
        recordName: existing.title,
        description: `Changed task status to "${status}".`,
        fieldChanges: [
          {
            field: 'status',
            fieldLabel: 'Task Status',
            previousValue: existing.status,
            newValue: status
          }
        ]
      });
    }
  };

  const deleteTask = (id: string) => {
    const taskToDelete = tasks.find(t => t.id === id);
    if (!taskToDelete) return;

    const binItem: RecycleBinItem = {
      id: `bin-tsk-${Date.now()}-${taskToDelete.id}`,
      recordId: taskToDelete.id,
      recordType: 'Task',
      recordName: taskToDelete.title,
      originalLocation: `Tasks (${taskToDelete.clientName || 'General'})`,
      deletedAt: new Date().toISOString(),
      deletedBy: currentUser.name,
      deletedById: currentUser.id,
      expiresAt: new Date(Date.now() + TEN_DAYS_MS).toISOString(),
      originalData: taskToDelete,
      parentRecordId: taskToDelete.projectId,
      parentRecordType: 'Project'
    };

    const remaining = tasks.filter(t => t.id !== id);
    const updatedBin = [binItem, ...recycleBin];
    setRecycleBin(updatedBin);

    applyReconciliation(clients, projects, deliverables, remaining, expenses, transactions, invoices, meetings, { recycleBin: updatedBin });

    logAuditEvent({
      actionType: 'DELETE',
      module: 'Tasks',
      recordType: 'Task',
      recordId: taskToDelete.id,
      recordName: taskToDelete.title,
      description: `Moved task "${taskToDelete.title}" to Recycle Bin.`
    });
  };

  // =============================================================================
  // EXPENSES & TRANSACTIONS
  // =============================================================================
  const addExpense = (expenseData: Omit<ExpenseItem, 'id'>) => {
    const newExp: ExpenseItem = {
      ...expenseData,
      id: `EXP-OH-${Date.now().toString().slice(-4)}`,
      createdById: currentUser.id
    };
    applyReconciliation(clients, projects, deliverables, tasks, [newExp, ...expenses]);

    logAuditEvent({
      actionType: 'CREATE',
      module: 'Finance',
      recordType: 'ExpenseItem',
      recordId: newExp.id,
      recordName: `${newExp.category} (₹${newExp.amount})`,
      description: `Logged direct project expense of ₹${newExp.amount} for "${newExp.clientName}".`
    });
  };

  const updateExpense = (id: string, updates: Partial<ExpenseItem>) => {
    const updated = expenses.map(e => e.id === id ? { ...e, ...updates } : e);
    applyReconciliation(clients, projects, deliverables, tasks, updated);
  };

  const deleteExpense = (id: string) => {
    const expToDelete = expenses.find(e => e.id === id);
    if (!expToDelete) return;

    const binItem: RecycleBinItem = {
      id: `bin-exp-${Date.now()}-${expToDelete.id}`,
      recordId: expToDelete.id,
      recordType: 'Expense',
      recordName: `${expToDelete.category} (₹${expToDelete.amount})`,
      originalLocation: `Expenses (${expToDelete.clientName})`,
      deletedAt: new Date().toISOString(),
      deletedBy: currentUser.name,
      deletedById: currentUser.id,
      expiresAt: new Date(Date.now() + TEN_DAYS_MS).toISOString(),
      originalData: expToDelete,
      parentRecordId: expToDelete.clientId,
      parentRecordType: 'Client'
    };

    const remaining = expenses.filter(e => e.id !== id);
    const updatedBin = [binItem, ...recycleBin];
    setRecycleBin(updatedBin);

    applyReconciliation(clients, projects, deliverables, tasks, remaining, transactions, invoices, meetings, { recycleBin: updatedBin });

    logAuditEvent({
      actionType: 'DELETE',
      module: 'Finance',
      recordType: 'ExpenseItem',
      recordId: expToDelete.id,
      recordName: `${expToDelete.category} (₹${expToDelete.amount})`,
      description: `Moved expense to Recycle Bin.`
    });
  };

  const addTransaction = (txnData: Omit<Transaction, 'id'>) => {
    const newTxn: Transaction = {
      ...txnData,
      id: `TXN-OH-${Date.now().toString().slice(-4)}`,
    };

    let nextClients = [...clients];
    let nextProjects = [...projects];

    if (newTxn.type === 'Income') {
      const companyName = (newTxn.clientOrVendor || '').trim() || 'New Client';
      const receivedAmt = Number(newTxn.paymentReceived !== undefined ? newTxn.paymentReceived : newTxn.amount) || 0;
      const projVal = Number(newTxn.projectValue) || receivedAmt;
      const dueAmt = Number(newTxn.dueAmount !== undefined ? newTxn.dueAmount : Math.max(0, projVal - receivedAmt));

      // 1. Check if client workspace exists
      let existingClient = nextClients.find(c => 
        (newTxn.clientId && c.id === newTxn.clientId) ||
        matchEntityNames(c.name, companyName) ||
        matchEntityNames(c.slug, companyName)
      );

      let targetClientId: string;

      if (!existingClient) {
        // Auto-create client workspace
        targetClientId = newTxn.clientId || `client-${Date.now().toString().slice(-4)}`;
        const newClient: Client = {
          id: targetClientId,
          name: companyName,
          slug: companyName.toLowerCase().replace(/\s+/g, '-'),
          logo: companyName.substring(0, 2).toUpperCase() || 'OH',
          status: 'Active',
          createdAt: new Date().toISOString(),
          industry: newTxn.category || 'Creative Agency Client',
          scopeOfWork: [newTxn.serviceProvided || newTxn.description || 'Production & Creative Management'],
          accountManager: newTxn.paidBy || currentUser.name || 'Admin',
          contactPerson: newTxn.paidBy || 'Account Lead',
          contactEmail: 'contact@client.com',
          notes: newTxn.notes || `Client workspace created from verified ledger income of ₹${receivedAmt.toLocaleString('en-IN')}.`,
          activeProjectsCount: 1,
          pendingDeliverablesCount: 0,
          contractValue: projVal,
          amountReceived: receivedAmt,
          outstandingBalance: dueAmt,
          projectExpenses: 0,
          netEarnings: receivedAmt,
          paymentMethod: newTxn.paymentMethod || 'UPI',
          paymentStatus: dueAmt === 0 ? 'Paid Fully' : 'Installment',
          nextMilestoneDate: 'In Production'
        };

        nextClients = [newClient, ...nextClients];
        existingClient = newClient;
      } else {
        targetClientId = existingClient.id;
      }

      newTxn.clientId = targetClientId;

      // 2. Check if project exists for this client
      let existingProject = nextProjects.find(p => 
        (newTxn.projectId && p.id === newTxn.projectId) ||
        (p.clientId === targetClientId && (
          (newTxn.serviceProvided && matchEntityNames(p.title, newTxn.serviceProvided)) ||
          (newTxn.serviceProvided && matchEntityNames(p.serviceCategory, newTxn.serviceProvided))
        ))
      );

      if (!existingProject) {
        // Find if this client has any primary project
        const clientPrimaryProject = nextProjects.find(p => p.clientId === targetClientId);

        if (clientPrimaryProject && (!newTxn.serviceProvided || matchEntityNames(clientPrimaryProject.title, newTxn.serviceProvided))) {
          existingProject = clientPrimaryProject;
          newTxn.projectId = clientPrimaryProject.id;
        } else {
          // Auto-create dedicated project
          const targetProjectId = newTxn.projectId || `proj-${Date.now().toString().slice(-4)}`;
          const newProject: Project = {
            id: targetProjectId,
            title: newTxn.serviceProvided 
              ? `${companyName} — ${newTxn.serviceProvided}` 
              : `${companyName} — Creative Management`,
            clientId: targetClientId,
            clientName: companyName,
            serviceCategory: newTxn.category || newTxn.serviceProvided || 'Creative Management',
            status: dueAmt === 0 ? 'Completed' : 'In Production',
            progress: dueAmt === 0 ? 100 : 50,
            assignedMembers: [currentUser.name || 'Admin'],
            startDate: newTxn.date || new Date().toISOString().split('T')[0],
            deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
            contractValue: projVal,
            amountReceived: receivedAmt,
            outstandingAmount: dueAmt,
            projectExpenses: 0,
            netEarnings: receivedAmt,
            description: newTxn.notes || `Project created from ledger income entry (${newTxn.serviceProvided || 'Production'}).`,
            deliverablesCount: 1,
            completedDeliverablesCount: dueAmt === 0 ? 1 : 0,
            priority: 'Medium'
          };

          nextProjects = [newProject, ...nextProjects];
          newTxn.projectId = targetProjectId;
        }
      } else {
        newTxn.projectId = existingProject.id;
      }
    }

    const nextTxns = [newTxn, ...transactions];
    applyReconciliation(nextClients, nextProjects, deliverables, tasks, expenses, nextTxns);

    logAuditEvent({
      actionType: 'CREATE',
      module: 'Finance',
      recordType: 'Transaction',
      recordId: newTxn.id,
      recordName: `${newTxn.type} - ₹${newTxn.amount}`,
      description: `Recorded ledger transaction: ₹${newTxn.amount} (${newTxn.clientOrVendor}) via ${newTxn.paymentMethod}.`
    });
  };

  const updateTransaction = (id: string, updates: Partial<Transaction>) => {
    const updated = transactions.map(t => t.id === id ? { ...t, ...updates } : t);
    applyReconciliation(clients, projects, deliverables, tasks, expenses, updated);
  };

  const deleteTransaction = (id: string) => {
    const txnToDelete = transactions.find(t => t.id === id);
    if (!txnToDelete) return;

    const binItem: RecycleBinItem = {
      id: `bin-txn-${Date.now()}-${txnToDelete.id}`,
      recordId: txnToDelete.id,
      recordType: 'Transaction',
      recordName: `${txnToDelete.description} (₹${txnToDelete.amount})`,
      originalLocation: `Ledger (${txnToDelete.clientOrVendor})`,
      deletedAt: new Date().toISOString(),
      deletedBy: currentUser.name,
      deletedById: currentUser.id,
      expiresAt: new Date(Date.now() + TEN_DAYS_MS).toISOString(),
      originalData: txnToDelete,
    };

    const remaining = transactions.filter(t => t.id !== id);
    const updatedBin = [binItem, ...recycleBin];
    setRecycleBin(updatedBin);

    applyReconciliation(clients, projects, deliverables, tasks, expenses, remaining, invoices, meetings, { recycleBin: updatedBin });

    logAuditEvent({
      actionType: 'DELETE',
      module: 'Finance',
      recordType: 'Transaction',
      recordId: txnToDelete.id,
      recordName: txnToDelete.description,
      description: `Moved financial transaction of ₹${txnToDelete.amount} to Recycle Bin.`
    });
  };

  const addInvoice = (invoiceData: Omit<Invoice, 'id'>) => {
    const newInv: Invoice = {
      ...invoiceData,
      id: `INV-OH-${Date.now().toString().slice(-4)}`,
    };
    applyReconciliation(clients, projects, deliverables, tasks, expenses, transactions, [newInv, ...invoices]);
  };

  const updateInvoice = (id: string, updates: Partial<Invoice>) => {
    const updated = invoices.map(i => i.id === id ? { ...i, ...updates } : i);
    applyReconciliation(clients, projects, deliverables, tasks, expenses, transactions, updated);
  };

  const updateInvoiceStatus = (id: string, status: Invoice['status']) => {
    const updated = invoices.map(i => i.id === id ? { ...i, status } : i);
    applyReconciliation(clients, projects, deliverables, tasks, expenses, transactions, updated);
  };

  const deleteInvoice = (id: string) => {
    const invToDelete = invoices.find(i => i.id === id);
    if (!invToDelete) return;

    const binItem: RecycleBinItem = {
      id: `bin-inv-${Date.now()}-${invToDelete.id}`,
      recordId: invToDelete.id,
      recordType: 'Invoice',
      recordName: `Invoice #${invToDelete.id} (${invToDelete.clientName})`,
      originalLocation: `Invoices (${invToDelete.clientName})`,
      deletedAt: new Date().toISOString(),
      deletedBy: currentUser.name,
      deletedById: currentUser.id,
      expiresAt: new Date(Date.now() + TEN_DAYS_MS).toISOString(),
      originalData: invToDelete,
      parentRecordId: invToDelete.clientId,
      parentRecordType: 'Client'
    };

    const remaining = invoices.filter(i => i.id !== id);
    const updatedBin = [binItem, ...recycleBin];
    setRecycleBin(updatedBin);

    applyReconciliation(clients, projects, deliverables, tasks, expenses, transactions, remaining, meetings, { recycleBin: updatedBin });
  };

  const addInvestment = (invData: Omit<InvestmentRecord, 'id'>) => {
    const newInv: InvestmentRecord = {
      ...invData,
      id: `INV-OH-${Date.now().toString().slice(-4)}`,
    };
    const updated = [newInv, ...investments];
    setInvestments(updated);
    persistState({ investments: updated });

    logAuditEvent({
      actionType: 'CREATE',
      module: 'Finance',
      recordType: 'InvestmentRecord',
      recordId: newInv.id,
      recordName: newInv.investedIn,
      description: `Logged capital investment in "${newInv.investedIn}" for ₹${newInv.investedAmount}.`
    });
  };

  const updateInvestment = (id: string, updates: Partial<InvestmentRecord>) => {
    const updated = investments.map(i => i.id === id ? { ...i, ...updates } : i);
    setInvestments(updated);
    persistState({ investments: updated });
  };

  const deleteInvestment = (id: string) => {
    const invToDelete = investments.find(i => i.id === id);
    if (!invToDelete) return;

    const binItem: RecycleBinItem = {
      id: `bin-invest-${Date.now()}-${invToDelete.id}`,
      recordId: invToDelete.id,
      recordType: 'Investment',
      recordName: `${invToDelete.investedIn} (₹${invToDelete.investedAmount})`,
      originalLocation: `Investments (${invToDelete.investmentType})`,
      deletedAt: new Date().toISOString(),
      deletedBy: currentUser.name,
      deletedById: currentUser.id,
      expiresAt: new Date(Date.now() + TEN_DAYS_MS).toISOString(),
      originalData: invToDelete,
    };

    const remaining = investments.filter(i => i.id !== id);
    const updatedBin = [binItem, ...recycleBin];
    setInvestments(remaining);
    setRecycleBin(updatedBin);
    persistState({ investments: remaining, recycleBin: updatedBin });
  };

  const operationalUpdates = useMemo<OperationalUpdate[]>(() => {
    const items: OperationalUpdate[] = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // 1. Overdue or upcoming project deadlines (within 7 days)
    projects.forEach((p) => {
      if (p.status === 'Completed' || !p.deadline) return;
      const due = new Date(p.deadline);
      if (isNaN(due.getTime())) return;
      const diffDays = Math.ceil((due.getTime() - today.getTime()) / 86400000);
      if (diffDays <= 7) {
        items.push({
          id: `op-proj-${p.id}`,
          type: 'Deadline',
          title: diffDays < 0 ? `Overdue Project: ${p.title}` : `Upcoming Deadline: ${p.title}`,
          description:
            diffDays < 0
              ? `Deadline passed ${Math.abs(diffDays)} day(s) ago (${p.deadline}). Current progress: ${p.progress}%.`
              : diffDays === 0
              ? `Due today (${p.deadline}). Current status: ${p.status} (${p.progress}%).`
              : `Due in ${diffDays} day(s) (${p.deadline}). Status: ${p.status} (${p.progress}%).`,
          entityName: p.clientName || p.title,
          timestamp: p.deadline,
          severity: diffDays < 0 ? 'danger' : 'warning',
        });
      }
    });

    // 2. Blocked or high/urgent priority tasks
    tasks.forEach((t) => {
      if (t.status === 'Completed') return;
      if (t.status === 'Blocked' || t.priority === 'Urgent' || t.priority === 'High') {
        items.push({
          id: `op-task-${t.id}`,
          type: 'Task',
          title: t.status === 'Blocked' ? `Blocked Task: ${t.title}` : `${t.priority} Priority Task: ${t.title}`,
          description: `Assigned to ${t.assignee || 'Unassigned'} • Due ${t.dueDate || 'TBD'} • Status: ${t.status}.`,
          entityName: t.clientName || t.projectTitle || 'Team Task',
          timestamp: t.dueDate || 'Active',
          severity: t.status === 'Blocked' ? 'danger' : 'warning',
        });
      }
    });

    // 3. Deliverables in review or needing changes
    deliverables.forEach((d) => {
      if (d.status === 'Client Review' || d.status === 'Internal Review' || d.status === 'Changes Requested') {
        items.push({
          id: `op-deliv-${d.id}`,
          type: 'Approval',
          title: `${d.status}: ${d.title}`,
          description: `${d.format} (${d.version}) assigned to ${d.assignee} • Due ${d.dueDate}.`,
          entityName: d.clientName || d.projectTitle,
          timestamp: d.dueDate,
          severity: d.status === 'Changes Requested' ? 'warning' : 'info',
        });
      }
    });

    // 4. Clients with outstanding balances
    clients.forEach((c) => {
      if (c.outstandingBalance > 0) {
        items.push({
          id: `op-client-${c.id}`,
          type: 'Client',
          title: `Pending Receivable: ${c.name}`,
          description: `₹${c.outstandingBalance.toLocaleString('en-IN')} balance remaining out of ₹${c.contractValue.toLocaleString('en-IN')} contract.`,
          entityName: c.name,
          timestamp: c.paymentStatus || 'Pending',
          severity: 'warning',
        });
      }
    });

    // 5. Scheduled upcoming meetings
    meetings.forEach((m) => {
      if (m.status === 'Scheduled' || m.status === 'In Progress') {
        items.push({
          id: `op-meet-${m.id}`,
          type: 'Project',
          title: `Scheduled Meeting: ${m.title}`,
          description: `${m.meetingDate} at ${m.scheduledStartTime} via ${m.platform} (Organizer: ${m.organizer}).`,
          entityName: m.clientName || m.companyName || 'Team',
          timestamp: m.meetingDate,
          severity: 'info',
        });
      }
    });

    return items.filter((item) => !dismissedUpdateIds.includes(item.id));
  }, [projects, tasks, deliverables, clients, meetings, dismissedUpdateIds]);

  const dismissOperationalUpdate = (id: string) => {
    setDismissedUpdateIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  };

  // =============================================================================
  // MEETINGS ACTIONS
  // =============================================================================
  const addMeeting = (meetingData: Omit<Meeting, 'id' | 'createdAt' | 'updatedAt' | 'scheduledDuration'>) => {
    const scheduledDuration = computeDurationMinutes(meetingData.scheduledStartTime, meetingData.scheduledEndTime);
    const newMeeting: Meeting = {
      ...meetingData,
      id: `meet-${Date.now().toString().slice(-6)}`,
      scheduledDuration,
      createdAt: new Date().toISOString().split('T')[0],
      updatedAt: new Date().toISOString().split('T')[0],
    };

    const newNotifications: MeetingNotification[] = (meetingData.participants || []).map((p, idx) => ({
      id: `notif-${Date.now()}-${idx}`,
      meetingId: newMeeting.id,
      meetingTitle: newMeeting.title,
      recipientEmail: p.includes('@') ? p : `${p.toLowerCase().replace(/\s+/g, '.')}@oddhause.com`,
      recipientName: p,
      type: 'Invitation',
      message: `You are scheduled for "${newMeeting.title}" on ${newMeeting.meetingDate} from ${newMeeting.scheduledStartTime} to ${newMeeting.scheduledEndTime}. Join Link: ${newMeeting.meetingLink || 'To be shared'}. Organizer: ${newMeeting.organizer}.`,
      channel: 'In-App Dispatch',
      sentAt: new Date().toLocaleString(),
      read: false,
    }));

    const updatedNotifs = [...newNotifications, ...meetingNotifications];
    setMeetingNotifications(updatedNotifs);

    applyReconciliation(
      clients,
      projects,
      deliverables,
      tasks,
      expenses,
      transactions,
      invoices,
      [newMeeting, ...meetings],
      { meetingNotifications: updatedNotifs }
    );

    logAuditEvent({
      actionType: 'CREATE',
      module: 'Meetings',
      recordType: 'Meeting',
      recordId: newMeeting.id,
      recordName: newMeeting.title,
      description: `Scheduled ${newMeeting.category} meeting "${newMeeting.title}" on ${newMeeting.meetingDate}.`
    });
  };

  const updateMeeting = (id: string, updates: Partial<Meeting>) => {
    const existing = meetings.find(m => m.id === id);
    const updated = meetings.map(m => {
      if (m.id === id) {
        const scheduledDuration = computeDurationMinutes(
          updates.scheduledStartTime || m.scheduledStartTime,
          updates.scheduledEndTime || m.scheduledEndTime
        );
        return {
          ...m,
          ...updates,
          scheduledDuration,
          updatedAt: new Date().toISOString().split('T')[0]
        };
      }
      return m;
    });
    applyReconciliation(clients, projects, deliverables, tasks, expenses, transactions, invoices, updated);

    if (existing) {
      logAuditEvent({
        actionType: 'UPDATE',
        module: 'Meetings',
        recordType: 'Meeting',
        recordId: id,
        recordName: updates.title || existing.title,
        description: `Updated meeting "${updates.title || existing.title}".`
      });
    }
  };

  const deleteMeeting = (id: string) => {
    const mtgToDelete = meetings.find(m => m.id === id);
    if (!mtgToDelete) return;

    const binItem: RecycleBinItem = {
      id: `bin-mtg-${Date.now()}-${mtgToDelete.id}`,
      recordId: mtgToDelete.id,
      recordType: 'Meeting',
      recordName: mtgToDelete.title,
      originalLocation: `Meetings (${mtgToDelete.category})`,
      deletedAt: new Date().toISOString(),
      deletedBy: currentUser.name,
      deletedById: currentUser.id,
      expiresAt: new Date(Date.now() + TEN_DAYS_MS).toISOString(),
      originalData: mtgToDelete,
      parentRecordId: mtgToDelete.clientId || mtgToDelete.projectId,
      parentRecordType: mtgToDelete.clientId ? 'Client' : mtgToDelete.projectId ? 'Project' : undefined
    };

    const remaining = meetings.filter(m => m.id !== id);
    const updatedBin = [binItem, ...recycleBin];
    setRecycleBin(updatedBin);

    applyReconciliation(
      clients,
      projects,
      deliverables,
      tasks,
      expenses,
      transactions,
      invoices,
      remaining,
      { recycleBin: updatedBin }
    );

    logAuditEvent({
      actionType: 'DELETE',
      module: 'Meetings',
      recordType: 'Meeting',
      recordId: mtgToDelete.id,
      recordName: mtgToDelete.title,
      description: `Moved meeting "${mtgToDelete.title}" to Recycle Bin.`
    });
  };

  const startMeeting = (id: string) => {
    const now = new Date();
    const actualStartTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    updateMeeting(id, {
      actualStartTime,
      status: 'In Progress'
    });
  };

  const endMeeting = (id: string) => {
    const target = meetings.find(m => m.id === id);
    if (!target) return;
    const now = new Date();
    const actualEndTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const startTimeToUse = target.actualStartTime || target.scheduledStartTime;
    const actualDuration = computeDurationMinutes(startTimeToUse, actualEndTime);
    updateMeeting(id, {
      actualEndTime,
      actualDuration,
      status: 'Completed'
    });
  };

  const correctMeetingTimes = (id: string, actualStartTime: string, actualEndTime: string) => {
    const actualDuration = computeDurationMinutes(actualStartTime, actualEndTime);
    updateMeeting(id, {
      actualStartTime,
      actualEndTime,
      actualDuration
    });
  };

  const rescheduleMeeting = (id: string, newDate: string, startTime: string, endTime: string, reason?: string) => {
    const target = meetings.find(m => m.id === id);
    if (!target) return;

    const scheduledDuration = computeDurationMinutes(startTime, endTime);
    const updatedNotes = reason ? `${target.notes ? target.notes + '\n' : ''}[Rescheduled to ${newDate} ${startTime}]: ${reason}` : target.notes;

    const updated = meetings.map(m => m.id === id ? {
      ...m,
      meetingDate: newDate,
      scheduledStartTime: startTime,
      scheduledEndTime: endTime,
      scheduledDuration,
      status: 'Rescheduled' as const,
      notes: updatedNotes,
      updatedAt: new Date().toISOString().split('T')[0]
    } : m);

    const notifs: MeetingNotification[] = (target.participants || []).map((p, idx) => ({
      id: `notif-${Date.now()}-${idx}`,
      meetingId: target.id,
      meetingTitle: target.title,
      recipientEmail: p.includes('@') ? p : `${p.toLowerCase().replace(/\s+/g, '.')}@oddhause.com`,
      recipientName: p,
      type: 'Rescheduled',
      message: `"${target.title}" has been rescheduled to ${newDate} from ${startTime} to ${endTime}. Reason: ${reason || 'Schedule update'}.`,
      channel: 'In-App Dispatch',
      sentAt: new Date().toLocaleString(),
      read: false
    }));

    const updatedNotifs = [...notifs, ...meetingNotifications];
    setMeetingNotifications(updatedNotifs);

    applyReconciliation(clients, projects, deliverables, tasks, expenses, transactions, invoices, updated, {
      meetingNotifications: updatedNotifs
    });

    logAuditEvent({
      actionType: 'STATUS_CHANGE',
      module: 'Meetings',
      recordType: 'Meeting',
      recordId: target.id,
      recordName: target.title,
      description: `Rescheduled meeting to ${newDate} (${startTime} - ${endTime}). Reason: ${reason || 'Updated'}.`
    });
  };

  const cancelMeeting = (id: string, reason?: string) => {
    const target = meetings.find(m => m.id === id);
    if (!target) return;

    const updatedNotes = reason ? `${target.notes ? target.notes + '\n' : ''}[Cancelled]: ${reason}` : target.notes;
    const updated = meetings.map(m => m.id === id ? {
      ...m,
      status: 'Cancelled' as const,
      notes: updatedNotes,
      updatedAt: new Date().toISOString().split('T')[0]
    } : m);

    const notifs: MeetingNotification[] = (target.participants || []).map((p, idx) => ({
      id: `notif-${Date.now()}-${idx}`,
      meetingId: target.id,
      meetingTitle: target.title,
      recipientEmail: p.includes('@') ? p : `${p.toLowerCase().replace(/\s+/g, '.')}@oddhause.com`,
      recipientName: p,
      type: 'Cancelled',
      message: `"${target.title}" originally scheduled on ${target.meetingDate} has been cancelled. Reason: ${reason || 'Cancelled by organizer'}.`,
      channel: 'In-App Dispatch',
      sentAt: new Date().toLocaleString(),
      read: false
    }));

    const updatedNotifs = [...notifs, ...meetingNotifications];
    setMeetingNotifications(updatedNotifs);

    applyReconciliation(clients, projects, deliverables, tasks, expenses, transactions, invoices, updated, {
      meetingNotifications: updatedNotifs
    });

    logAuditEvent({
      actionType: 'STATUS_CHANGE',
      module: 'Meetings',
      recordType: 'Meeting',
      recordId: target.id,
      recordName: target.title,
      description: `Cancelled meeting "${target.title}". Reason: ${reason || 'Cancelled by organizer'}.`
    });
  };

  const sendMeetingMessage = (meetingId: string, message: string, type: MeetingNotification['type'], recipients: string[]) => {
    const target = meetings.find(m => m.id === meetingId);
    if (!target) return;

    const notifs: MeetingNotification[] = recipients.map((r, idx) => ({
      id: `notif-${Date.now()}-${idx}`,
      meetingId: target.id,
      meetingTitle: target.title,
      recipientEmail: r.includes('@') ? r : `${r.toLowerCase().replace(/\s+/g, '.')}@oddhause.com`,
      recipientName: r,
      type,
      message,
      channel: 'In-App Dispatch',
      sentAt: new Date().toLocaleString(),
      read: false
    }));

    const updated = [...notifs, ...meetingNotifications];
    setMeetingNotifications(updated);
    persistState({ meetingNotifications: updated });

    logAuditEvent({
      actionType: 'DISPATCH',
      module: 'Meetings',
      recordType: 'MeetingNotification',
      recordId: target.id,
      recordName: target.title,
      description: `Dispatched ${type} notification to ${recipients.length} participants.`
    });
  };

  const markMeetingNotificationRead = (id: string) => {
    const updated = meetingNotifications.map(n => n.id === id ? { ...n, read: true } : n);
    setMeetingNotifications(updated);
    persistState({ meetingNotifications: updated });
  };

  // =============================================================================
  // COLD CALL MANAGEMENT ACTIONS
  // =============================================================================
  const addColdCallProspect = (prospectData: Omit<ColdCallProspect, 'id' | 'createdAt' | 'updatedAt'>) => {
    const newProspect: ColdCallProspect = {
      ...prospectData,
      id: `cc-${Date.now()}`,
      createdAt: new Date().toISOString().split('T')[0],
      updatedAt: new Date().toISOString().split('T')[0],
      callLogs: prospectData.callLogs || []
    };

    const updated = [newProspect, ...coldCalls];
    setColdCalls(updated);
    persistState({ coldCalls: updated });

    logAuditEvent({
      actionType: 'CREATE',
      module: 'Cold Calls',
      recordType: 'ColdCallProspect',
      recordId: newProspect.id,
      recordName: newProspect.companyName,
      description: `Added cold call prospect "${newProspect.companyName}" (${newProspect.contactPerson}).`,
      metadata: { industry: newProspect.industry, priority: newProspect.priority }
    });
  };

  const updateColdCallProspect = (id: string, updates: Partial<ColdCallProspect>) => {
    const existing = coldCalls.find(c => c.id === id);
    const updated = coldCalls.map(c => c.id === id ? {
      ...c,
      ...updates,
      updatedAt: new Date().toISOString().split('T')[0]
    } : c);

    setColdCalls(updated);
    persistState({ coldCalls: updated });

    if (existing) {
      const changes: FieldChange[] = Object.keys(updates).map(k => ({
        field: k,
        fieldLabel: k,
        previousValue: (existing as any)[k],
        newValue: (updates as any)[k]
      }));

      logAuditEvent({
        actionType: 'UPDATE',
        module: 'Cold Calls',
        recordType: 'ColdCallProspect',
        recordId: id,
        recordName: updates.companyName || existing.companyName,
        description: `Updated prospect "${updates.companyName || existing.companyName}".`,
        fieldChanges: changes
      });
    }
  };

  const deleteColdCallProspect = (id: string) => {
    const prospectToDelete = coldCalls.find(c => c.id === id);
    if (!prospectToDelete) return;

    const binItem: RecycleBinItem = {
      id: `bin-cc-${Date.now()}-${prospectToDelete.id}`,
      recordId: prospectToDelete.id,
      recordType: 'ColdCall' as any,
      recordName: prospectToDelete.companyName,
      originalLocation: `Cold Calls (${prospectToDelete.industry || 'General'})`,
      deletedAt: new Date().toISOString(),
      deletedBy: currentUser.name,
      deletedById: currentUser.id,
      expiresAt: new Date(Date.now() + TEN_DAYS_MS).toISOString(),
      originalData: prospectToDelete,
    };

    const remaining = coldCalls.filter(c => c.id !== id);
    const updatedBin = [binItem, ...recycleBin];
    setColdCalls(remaining);
    setRecycleBin(updatedBin);
    persistState({ coldCalls: remaining, recycleBin: updatedBin });

    logAuditEvent({
      actionType: 'DELETE',
      module: 'Cold Calls',
      recordType: 'ColdCallProspect',
      recordId: prospectToDelete.id,
      recordName: prospectToDelete.companyName,
      description: `Moved cold call prospect "${prospectToDelete.companyName}" to Recycle Bin.`
    });
  };

  const deleteColdCallsBulk = (ids: string[]) => {
    if (ids.length === 0) return;
    const idSet = new Set(ids);
    const toDelete = coldCalls.filter(c => idSet.has(c.id));
    if (toDelete.length === 0) return;

    const now = new Date().toISOString();
    const exp = new Date(Date.now() + TEN_DAYS_MS).toISOString();
    const binItems: RecycleBinItem[] = toDelete.map((p, idx) => ({
      id: `bin-cc-${Date.now()}-${idx}-${p.id}`,
      recordId: p.id,
      recordType: 'ColdCall' as any,
      recordName: p.companyName || p.contactPerson || p.id,
      originalLocation: `Cold Calls (${p.industry || 'General'})`,
      deletedAt: now,
      deletedBy: currentUser.name,
      deletedById: currentUser.id,
      expiresAt: exp,
      originalData: p,
    }));

    const remaining = coldCalls.filter(c => !idSet.has(c.id));
    const updatedBin = [...binItems, ...recycleBin];
    setColdCalls(remaining);
    setRecycleBin(updatedBin);
    persistState({ coldCalls: remaining, recycleBin: updatedBin });

    logAuditEvent({
      actionType: 'DELETE',
      module: 'Cold Calls',
      recordType: 'ColdCallProspect',
      recordId: 'bulk-delete',
      recordName: `${toDelete.length} prospects`,
      description: `Bulk moved ${toDelete.length} cold call prospect(s) to Recycle Bin.`
    });
  };

  const logColdCallAttempt = (prospectId: string, logData: Omit<ColdCallCallLog, 'id'>) => {
    const target = coldCalls.find(c => c.id === prospectId);
    if (!target) return;

    const newLog: ColdCallCallLog = {
      ...logData,
      id: `cl-${Date.now()}`
    };

    const existingLogs = target.callLogs || [];
    const updatedLogs = [newLog, ...existingLogs];

    const updatedProspect: Partial<ColdCallProspect> = {
      callStatus: logData.callStatus,
      response: logData.response,
      remarks: logData.remarks || target.remarks,
      followUpDate: logData.followUpDate || target.followUpDate,
      followUpStatus: logData.followUpStatus || target.followUpStatus,
      callLogs: updatedLogs
    };

    updateColdCallProspect(prospectId, updatedProspect);

    logAuditEvent({
      actionType: 'UPDATE',
      module: 'Cold Calls',
      recordType: 'ColdCallProspect',
      recordId: target.id,
      recordName: target.companyName,
      description: `Logged call attempt: Status "${logData.callStatus}", Response "${logData.response}".`
    });
  };

  const convertColdCallToClient = (prospectId: string) => {
    const prospect = coldCalls.find(c => c.id === prospectId);
    if (!prospect) return;

    // Check if client already created
    const existingClient = clients.find(c => 
      c.name.toLowerCase() === prospect.companyName.toLowerCase() ||
      c.id === prospect.convertedClientId
    );

    if (existingClient) {
      alert(`Client profile for "${prospect.companyName}" already exists!`);
      return;
    }

    const newClient: Client = {
      id: `client-${Date.now()}`,
      name: prospect.companyName || prospect.contactPerson,
      slug: (prospect.companyName || prospect.contactPerson).toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      logo: (prospect.companyName || prospect.contactPerson).substring(0, 2).toUpperCase(),
      status: 'Active',
      industry: prospect.industry || 'General Corporate',
      scopeOfWork: prospect.requirementNeed ? [prospect.requirementNeed] : ['Commercial Retainer'],
      accountManager: prospect.assignedChair || currentUser.name,
      contactPerson: prospect.contactPerson,
      contactEmail: '',
      createdAt: new Date().toISOString().split('T')[0],
      activeProjectsCount: 0,
      pendingDeliverablesCount: 0,
      contractValue: 0,
      amountReceived: 0,
      outstandingBalance: 0,
      projectExpenses: 0,
      netEarnings: 0,
      notes: `Converted from Cold Call Prospect on ${new Date().toLocaleDateString()}.\nPhone: ${prospect.phoneNumber}\nWhatsApp: ${prospect.whatsappNumber}\nLocation: ${prospect.location}\nNeeds: ${prospect.requirementNeed}\nRemarks: ${prospect.remarks}`
    };

    // Update prospect
    const updatedCalls = coldCalls.map(c => c.id === prospectId ? {
      ...c,
      isConvertedToClient: true,
      convertedClientId: newClient.id,
      convertedAt: new Date().toISOString()
    } : c);

    setColdCalls(updatedCalls);
    applyReconciliation([...clients, newClient], projects, deliverables, tasks, expenses, transactions, invoices, meetings, {
      coldCalls: updatedCalls
    });

    logAuditEvent({
      actionType: 'CONVERT',
      module: 'Cold Calls',
      recordType: 'ColdCallProspect',
      recordId: prospect.id,
      recordName: prospect.companyName,
      description: `Converted prospect "${prospect.companyName}" to client partner account "${newClient.name}".`
    });
  };

  const updateColdCallConfig = (newConfig: Partial<ColdCallDropdownConfig>) => {
    const updated = {
      ...coldCallConfig,
      ...newConfig
    };
    setColdCallConfig(updated);
    persistState({ coldCallConfig: updated });

    logAuditEvent({
      actionType: 'UPDATE',
      module: 'Cold Calls',
      recordType: 'ColdCallDropdownConfig',
      recordId: 'config-master',
      recordName: 'Dropdown Config',
      description: `Updated Cold Call configurable dropdown options.`
    });
  };

  const importColdCallsFromCSV = (imported: Array<Omit<ColdCallProspect, 'id' | 'createdAt' | 'updatedAt'>>) => {
    const newItems: ColdCallProspect[] = imported.map((item, idx) => ({
      ...item,
      id: `cc-imp-${Date.now()}-${idx}`,
      createdAt: new Date().toISOString().split('T')[0],
      updatedAt: new Date().toISOString().split('T')[0],
      callLogs: item.callLogs || []
    }));

    const updated = [...newItems, ...coldCalls];
    setColdCalls(updated);
    persistState({ coldCalls: updated });

    logAuditEvent({
      actionType: 'CREATE',
      module: 'Cold Calls',
      recordType: 'ColdCallProspect',
      recordId: 'bulk-import',
      recordName: 'CSV Batch Import',
      description: `Imported ${newItems.length} cold call prospects from CSV/Excel.`
    });
  };

  const exportColdCallsToCSV = () => {
    const headers = [
      'Date',
      'Company Name',
      'Contact Person',
      'Designation',
      'Phone Number',
      'WhatsApp',
      'Industry',
      'Location',
      'Requirement / Need',
      'Call Status',
      'Response',
      'Follow-Up Date',
      'Follow-Up Status',
      'Priority',
      'Remarks',
      'Assigned Chair',
      'Converted to Client'
    ];

    const rows = coldCalls.map(c => [
      c.date,
      `"${c.companyName}"`,
      `"${c.contactPerson}"`,
      `"${c.designation}"`,
      `"${c.phoneNumber}"`,
      `"${c.whatsappNumber}"`,
      `"${c.industry}"`,
      `"${c.location}"`,
      `"${c.requirementNeed}"`,
      c.callStatus,
      c.response,
      c.followUpDate || '',
      c.followUpStatus,
      c.priority,
      `"${c.remarks}"`,
      `"${c.assignedChair || ''}"`,
      c.isConvertedToClient ? 'YES' : 'NO'
    ]);

    const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `oddhause_cold_calls_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportAuditLogsToCSV = () => {
    const headers = [
      'Timestamp',
      'User Name',
      'User Email',
      'User Role',
      'Action Type',
      'Module',
      'Record Type',
      'Record Name',
      'Description',
      'Field Changes'
    ];

    const rows = auditLogs.map(a => [
      a.timestamp,
      `"${a.userName}"`,
      `"${a.userEmail}"`,
      a.userRole,
      a.actionType,
      a.module,
      a.recordType,
      `"${a.recordName}"`,
      `"${a.description}"`,
      `"${(a.fieldChanges || []).map(f => `${f.field}: ${f.previousValue} -> ${f.newValue}`).join('; ')}"`
    ]);

    const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `oddhause_activity_audit_log_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // =============================================================================
  // PDF DOCUMENTS, AGREEMENTS & SOPS
  // =============================================================================
  const addDocument = (docData: Omit<CompanyDocument, 'id' | 'uploadDate'>) => {
    const newDoc: CompanyDocument = {
      ...docData,
      id: `doc-${Date.now()}`,
      uploadDate: new Date().toISOString().split('T')[0]
    };
    const updated = [newDoc, ...documents];
    setDocuments(updated);
    persistState({ documents: updated });

    logAuditEvent({
      actionType: 'CREATE',
      module: 'Documents',
      recordType: 'CompanyDocument',
      recordId: newDoc.id,
      recordName: newDoc.title,
      description: `Uploaded PDF document "${newDoc.title}" (${newDoc.category}) [${newDoc.fileName} - ${newDoc.fileSize}].`,
      metadata: { category: newDoc.category, client: newDoc.clientName, fileName: newDoc.fileName }
    });
  };

  const updateDocument = (id: string, updates: Partial<CompanyDocument>) => {
    const existing = documents.find(d => d.id === id);
    const updated = documents.map(d => d.id === id ? { ...d, ...updates } : d);
    setDocuments(updated);
    persistState({ documents: updated });

    logAuditEvent({
      actionType: 'UPDATE',
      module: 'Documents',
      recordType: 'CompanyDocument',
      recordId: id,
      recordName: updates.title || existing?.title || 'Document',
      description: `Updated document metadata for "${updates.title || existing?.title || id}".`
    });
  };

  const deleteDocument = (id: string) => {
    const docToDelete = documents.find(d => d.id === id);
    if (!docToDelete) return;

    const binItem: RecycleBinItem = {
      id: `bin-doc-${Date.now()}-${docToDelete.id}`,
      recordId: docToDelete.id,
      recordType: 'Document',
      recordName: `${docToDelete.title} (${docToDelete.category})`,
      originalLocation: 'Document Vault / PDF Invoices, Agreements & SOPs',
      deletedAt: new Date().toISOString(),
      deletedBy: currentUser.name,
      deletedById: currentUser.id,
      expiresAt: new Date(Date.now() + TEN_DAYS_MS).toISOString(),
      originalData: docToDelete,
      parentRecordId: docToDelete.clientId,
      parentRecordType: docToDelete.clientId ? 'Client' : undefined
    };

    const nextDocs = documents.filter(d => d.id !== id);
    const nextBin = [binItem, ...recycleBin];
    setDocuments(nextDocs);
    setRecycleBin(nextBin);
    persistState({ documents: nextDocs, recycleBin: nextBin });

    logAuditEvent({
      actionType: 'DELETE',
      module: 'Documents',
      recordType: 'CompanyDocument',
      recordId: docToDelete.id,
      recordName: docToDelete.title,
      description: `Moved document "${docToDelete.title}" to Recycle Bin (10-day retention).`
    });
  };

  // =============================================================================
  // RECYCLE BIN ACTIONS (Restore & Permanent Deletion)
  // =============================================================================
  const restoreRecycleBinItem = (binItemId: string) => {
    const itemToRestore = recycleBin.find(b => b.id === binItemId);
    if (!itemToRestore) return;

    if (itemToRestore.recordType === 'Client') {
      const restoredClient = itemToRestore.originalData as Client;
      const childItems = recycleBin.filter(b => b.parentRecordId === itemToRestore.recordId && b.parentRecordType === 'Client');

      const restoredProjects: Project[] = [];
      const restoredDeliverables: Deliverable[] = [];
      const restoredTasks: Task[] = [];
      const restoredInvoices: Invoice[] = [];
      const restoredExpenses: ExpenseItem[] = [];
      const restoredTransactions: Transaction[] = [];
      const restoredMeetings: Meeting[] = [];

      childItems.forEach(child => {
        if (child.recordType === 'Project') restoredProjects.push(child.originalData);
        else if (child.recordType === 'Deliverable') restoredDeliverables.push(child.originalData);
        else if (child.recordType === 'Task') restoredTasks.push(child.originalData);
        else if (child.recordType === 'Invoice') restoredInvoices.push(child.originalData);
        else if (child.recordType === 'Expense') restoredExpenses.push(child.originalData);
        else if (child.recordType === 'Transaction') restoredTransactions.push(child.originalData);
        else if (child.recordType === 'Meeting') restoredMeetings.push(child.originalData);
      });

      const nextClients = [...clients, restoredClient];
      const nextProjects = [...restoredProjects, ...projects];
      const nextDeliverables = [...restoredDeliverables, ...deliverables];
      const nextTasks = [...restoredTasks, ...tasks];
      const nextInvoices = [...restoredInvoices, ...invoices];
      const nextExpenses = [...restoredExpenses, ...expenses];
      const nextTransactions = [...restoredTransactions, ...transactions];
      const nextMeetings = [...restoredMeetings, ...meetings];

      const childIds = new Set([itemToRestore.id, ...childItems.map(c => c.id)]);
      const nextBin = recycleBin.filter(b => !childIds.has(b.id));

      setRecycleBin(nextBin);
      applyReconciliation(
        nextClients,
        nextProjects,
        nextDeliverables,
        nextTasks,
        nextExpenses,
        nextTransactions,
        nextInvoices,
        nextMeetings,
        { recycleBin: nextBin }
      );

      logAuditEvent({
        actionType: 'RESTORE',
        module: 'Recycle Bin',
        recordType: 'Client',
        recordId: restoredClient.id,
        recordName: restoredClient.name,
        description: `Restored client "${restoredClient.name}" and all child records from Recycle Bin.`
      });
    } else if (itemToRestore.recordType === 'Project') {
      const restoredProject = itemToRestore.originalData as Project;
      const childItems = recycleBin.filter(b => b.parentRecordId === itemToRestore.recordId && b.parentRecordType === 'Project');

      const restoredDeliverables: Deliverable[] = [];
      const restoredTasks: Task[] = [];
      const restoredExpenses: ExpenseItem[] = [];
      const restoredMeetings: Meeting[] = [];

      childItems.forEach(child => {
        if (child.recordType === 'Deliverable') restoredDeliverables.push(child.originalData);
        else if (child.recordType === 'Task') restoredTasks.push(child.originalData);
        else if (child.recordType === 'Expense') restoredExpenses.push(child.originalData);
        else if (child.recordType === 'Meeting') restoredMeetings.push(child.originalData);
      });

      const nextProjects = [restoredProject, ...projects];
      const nextDeliverables = [...restoredDeliverables, ...deliverables];
      const nextTasks = [...restoredTasks, ...tasks];
      const nextExpenses = [...restoredExpenses, ...expenses];
      const nextMeetings = [...restoredMeetings, ...meetings];

      const childIds = new Set([itemToRestore.id, ...childItems.map(c => c.id)]);
      const nextBin = recycleBin.filter(b => !childIds.has(b.id));

      setRecycleBin(nextBin);
      applyReconciliation(
        clients,
        nextProjects,
        nextDeliverables,
        nextTasks,
        nextExpenses,
        transactions,
        invoices,
        nextMeetings,
        { recycleBin: nextBin }
      );

      logAuditEvent({
        actionType: 'RESTORE',
        module: 'Recycle Bin',
        recordType: 'Project',
        recordId: restoredProject.id,
        recordName: restoredProject.title,
        description: `Restored project "${restoredProject.title}" from Recycle Bin.`
      });
    } else if (itemToRestore.recordType === 'Deliverable') {
      const restored = itemToRestore.originalData as Deliverable;
      const nextDeliverables = [restored, ...deliverables];
      const nextBin = recycleBin.filter(b => b.id !== binItemId);
      setRecycleBin(nextBin);
      applyReconciliation(clients, projects, nextDeliverables, tasks, expenses, transactions, invoices, meetings, { recycleBin: nextBin });
    } else if (itemToRestore.recordType === 'Task') {
      const restored = itemToRestore.originalData as Task;
      const nextTasks = [restored, ...tasks];
      const nextBin = recycleBin.filter(b => b.id !== binItemId);
      setRecycleBin(nextBin);
      applyReconciliation(clients, projects, deliverables, nextTasks, expenses, transactions, invoices, meetings, { recycleBin: nextBin });
    } else if (itemToRestore.recordType === 'Expense') {
      const restored = itemToRestore.originalData as ExpenseItem;
      const nextExpenses = [restored, ...expenses];
      const nextBin = recycleBin.filter(b => b.id !== binItemId);
      setRecycleBin(nextBin);
      applyReconciliation(clients, projects, deliverables, tasks, nextExpenses, transactions, invoices, meetings, { recycleBin: nextBin });
    } else if (itemToRestore.recordType === 'Transaction') {
      const restored = itemToRestore.originalData as Transaction;
      const nextTransactions = [restored, ...transactions];
      const nextBin = recycleBin.filter(b => b.id !== binItemId);
      setRecycleBin(nextBin);
      applyReconciliation(clients, projects, deliverables, tasks, expenses, nextTransactions, invoices, meetings, { recycleBin: nextBin });
    } else if (itemToRestore.recordType === 'Invoice') {
      const restored = itemToRestore.originalData as Invoice;
      const nextInvoices = [restored, ...invoices];
      const nextBin = recycleBin.filter(b => b.id !== binItemId);
      setRecycleBin(nextBin);
      applyReconciliation(clients, projects, deliverables, tasks, expenses, transactions, nextInvoices, meetings, { recycleBin: nextBin });
    } else if (itemToRestore.recordType === 'Meeting') {
      const restored = itemToRestore.originalData as Meeting;
      const nextMeetings = [restored, ...meetings];
      const nextBin = recycleBin.filter(b => b.id !== binItemId);
      setRecycleBin(nextBin);
      applyReconciliation(clients, projects, deliverables, tasks, expenses, transactions, invoices, nextMeetings, { recycleBin: nextBin });
    } else if (itemToRestore.recordType === 'Investment') {
      const restored = itemToRestore.originalData as InvestmentRecord;
      const nextInvestments = [restored, ...investments];
      const nextBin = recycleBin.filter(b => b.id !== binItemId);
      setInvestments(nextInvestments);
      setRecycleBin(nextBin);
      persistState({ investments: nextInvestments, recycleBin: nextBin });
    } else if (itemToRestore.recordType === ('ColdCall' as any)) {
      const restored = itemToRestore.originalData as ColdCallProspect;
      const nextColdCalls = [restored, ...coldCalls];
      const nextBin = recycleBin.filter(b => b.id !== binItemId);
      setColdCalls(nextColdCalls);
      setRecycleBin(nextBin);
      persistState({ coldCalls: nextColdCalls, recycleBin: nextBin });

      logAuditEvent({
        actionType: 'RESTORE',
        module: 'Recycle Bin',
        recordType: 'ColdCallProspect',
        recordId: restored.id,
        recordName: restored.companyName,
        description: `Restored cold call prospect "${restored.companyName}" from Recycle Bin.`
      });
    } else if (itemToRestore.recordType === 'Document') {
      const restored = itemToRestore.originalData as CompanyDocument;
      const nextDocs = [restored, ...documents];
      const nextBin = recycleBin.filter(b => b.id !== binItemId);
      setDocuments(nextDocs);
      setRecycleBin(nextBin);
      persistState({ documents: nextDocs, recycleBin: nextBin });

      logAuditEvent({
        actionType: 'RESTORE',
        module: 'Recycle Bin',
        recordType: 'CompanyDocument',
        recordId: restored.id,
        recordName: restored.title,
        description: `Restored PDF document "${restored.title}" from Recycle Bin.`
      });
    }
  };

  const permanentlyDeleteRecycleBinItem = (binItemId: string) => {
    const itemToDelete = recycleBin.find(b => b.id === binItemId);
    if (!itemToDelete) return;

    let itemsToRemove = new Set([binItemId]);
    if (itemToDelete.recordType === 'Client') {
      recycleBin.filter(b => b.parentRecordId === itemToDelete.recordId && b.parentRecordType === 'Client')
        .forEach(child => itemsToRemove.add(child.id));
    } else if (itemToDelete.recordType === 'Project') {
      recycleBin.filter(b => b.parentRecordId === itemToDelete.recordId && b.parentRecordType === 'Project')
        .forEach(child => itemsToRemove.add(child.id));
    }

    const updatedBin = recycleBin.filter(b => !itemsToRemove.has(b.id));
    setRecycleBin(updatedBin);
    persistState({ recycleBin: updatedBin });

    logAuditEvent({
      actionType: 'PERMANENT_DELETE',
      module: 'Recycle Bin',
      recordType: itemToDelete.recordType,
      recordId: itemToDelete.recordId,
      recordName: itemToDelete.recordName,
      description: `Permanently wiped ${itemToDelete.recordType} "${itemToDelete.recordName}" from system storage.`
    });
  };

  const emptyRecycleBin = () => {
    const count = recycleBin.length;
    setRecycleBin([]);
    persistState({ recycleBin: [] });

    logAuditEvent({
      actionType: 'PERMANENT_DELETE',
      module: 'Recycle Bin',
      recordType: 'RecycleBin',
      recordId: 'all',
      recordName: 'All Records',
      description: `Emptied entire Recycle Bin (${count} records permanently purged).`
    });
  };

  // =============================================================================
  // ROLE & EMPLOYEE MANAGEMENT
  // =============================================================================
  const changeUserRole = (userId: string, newRole: RoleType) => {
    if (!isAdmin) {
      alert('Only Admin can change user roles.');
      return;
    }
    const targetUser = users.find(u => u.id === userId);
    const oldRole = targetUser?.role;

    let updatedUsers = users.map(u => {
      if (u.id === userId) {
        return { 
          ...u, 
          role: newRole, 
          title: newRole === 'CHAIR' ? 'Chair Member' : newRole === 'EMPLOYEE' ? 'Staff Specialist' : u.title 
        };
      }
      return u;
    });

    let updatedEmployees = employees.map(e => {
      if (e.id === userId) {
        return { 
          ...e, 
          role: newRole, 
          title: newRole === 'CHAIR' ? 'Chair Member' : e.title 
        };
      }
      return e;
    });

    const promotedFromEmp = employees.find(e => e.id === userId);
    if (promotedFromEmp && newRole === 'CHAIR' && !users.some(u => u.id === userId)) {
      updatedUsers = [...updatedUsers, { ...promotedFromEmp, role: 'CHAIR', title: 'Chair Member' }];
    }

    setUsers(updatedUsers);
    setEmployees(updatedEmployees);
    if (currentUser.id === userId) {
      setCurrentUser(prev => ({ ...prev, role: newRole }));
    }

    if (session?.access_token) {
      void fetch('/api/admin/users', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          userId,
          role: newRole,
          title: newRole === 'CHAIR' ? 'Chair Member' : undefined,
        }),
      });
    }

    logAuditEvent({
      actionType: 'ROLE_CHANGE',
      module: 'Admin',
      recordType: 'UserProfile',
      recordId: userId,
      recordName: targetUser?.name || userId,
      description: `Changed role from ${oldRole} to ${newRole}.`,
      fieldChanges: [
        {
          field: 'role',
          fieldLabel: 'User Role',
          previousValue: oldRole,
          newValue: newRole
        }
      ]
    });
  };

  const inviteEmployee = async (
    email: string,
    name: string,
    role: RoleType,
    title?: string,
    temporaryPassword?: string
  ): Promise<{ success: boolean; error?: string }> => {
    if (!isAdmin) {
      return { success: false, error: 'Only Super Admin can create or invite users.' };
    }

    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {}),
        },
        body: JSON.stringify({
          email,
          fullName: name,
          role,
          title: title || 'Team Specialist',
          temporaryPassword: temporaryPassword?.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success || !data.user) {
        return { success: false, error: data.error || 'Failed to create user.' };
      }

      const createdUser = mapProfile(data.user);
      setUsers(prev => [createdUser, ...prev.filter(u => u.id !== createdUser.id)]);
      if (createdUser.role === 'EMPLOYEE' || createdUser.role === 'PROJECT_MANAGER' || createdUser.role === 'CONTRACTOR') {
        setEmployees(prev => [createdUser, ...prev.filter(e => e.id !== createdUser.id)]);
      }

      logAuditEvent({
        actionType: 'CREATE',
        module: 'Admin',
        recordType: 'UserProfile',
        recordId: createdUser.id,
        recordName: createdUser.name,
        description: `Provisioned user "${createdUser.name}" (${createdUser.email}) with role ${createdUser.role}.`
      });

      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message || 'Network error while creating user.' };
    }
  };

  const updateEmployee = (id: string, updates: Partial<UserProfile>) => {
    if (!isAdmin) {
      alert('Only Admin can edit employee accounts.');
      return;
    }
    setEmployees(prev => prev.map(e => e.id === id ? { ...e, ...updates } : e));
    setUsers(prev => prev.map(u => u.id === id ? { ...u, ...updates } : u));

    if (session?.access_token) {
      void fetch('/api/admin/users', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          userId: id,
          role: updates.role,
          status: updates.status,
          title: updates.title,
        }),
      });
    }
  };

  const deactivateEmployee = (id: string) => {
    if (!isAdmin) {
      alert('Only Admin can deactivate employees.');
      return;
    }
    setEmployees(prev => prev.map(e => e.id === id ? { ...e, status: 'Deactivated' as const } : e));
    setUsers(prev => prev.map(u => u.id === id ? { ...u, status: 'Deactivated' as const } : u));

    if (session?.access_token) {
      void fetch('/api/admin/users', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ userId: id, status: 'Deactivated' }),
      });
    }

    logAuditEvent({
      actionType: 'STATUS_CHANGE',
      module: 'Admin',
      recordType: 'UserProfile',
      recordId: id,
      recordName: id,
      description: `Deactivated employee account.`
    });
  };

  const deleteEmployee = (id: string) => {
    if (!isAdmin) {
      alert('Only Admin can delete employees.');
      return;
    }
    setEmployees(prev => prev.filter(e => e.id !== id));
    setUsers(prev => prev.filter(u => u.id !== id));

    if (session?.access_token) {
      void fetch(`/api/admin/users?userId=${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });
    }
  };

  // Backups
  const createBackup = () => {
    if (!isAdmin) {
      alert('Only Admin can generate system backups.');
      return;
    }
    const backup: SystemBackup = {
      id: `bak-${Date.now()}`,
      filename: `oddhause_state_${new Date().toISOString().replace(/[-:T]/g, '').substring(0, 14)}.json`,
      createdAt: new Date().toISOString().replace('T', ' ').substring(0, 19),
      size: '1.4 MB',
      tablesCount: 24,
      recordCount: clients.length + projects.length + deliverables.length + tasks.length + transactions.length + expenses.length + investments.length + meetings.length + coldCalls.length + auditLogs.length,
      status: 'Completed'
    };
    const updated = [backup, ...backups];
    setBackups(updated);
    persistState({ backups: updated });

    logAuditEvent({
      actionType: 'CREATE',
      module: 'Admin',
      recordType: 'SystemBackup',
      recordId: backup.id,
      recordName: backup.filename,
      description: `Created snapshot system backup (${backup.filename}).`
    });
  };

  const restoreFromJSON = (jsonString: string): boolean => {
    if (!isAdmin) {
      alert('Only Admin can restore system backups.');
      return false;
    }
    try {
      const data = JSON.parse(jsonString);
      if (data.clients) setClients(data.clients);
      if (data.projects) setProjects(data.projects);
      if (data.deliverables) setDeliverables(data.deliverables);
      if (data.tasks) setTasks(data.tasks);
      if (data.transactions) setTransactions(data.transactions);
      if (data.invoices) setInvoices(data.invoices);
      if (data.expenses) setExpenses(data.expenses);
      if (data.investments) setInvestments(data.investments);
      if (data.meetings) setMeetings(data.meetings);
      if (data.recycleBin) setRecycleBin(data.recycleBin);
      if (data.coldCalls) setColdCalls(data.coldCalls);
      if (data.coldCallConfig) setColdCallConfig(data.coldCallConfig);
      if (data.auditLogs) setAuditLogs(data.auditLogs);
      if (data.employees) setEmployees(data.employees);
      if (data.backups) setBackups(data.backups);
      localStorage.setItem(STORAGE_KEY, jsonString);
      return true;
    } catch (err) {
      console.error('Failed to parse backup JSON:', err);
      return false;
    }
  };

  const exportTransactionsToCSV = () => {
    const headers = ['Transaction ID', 'Client/Vendor', 'Description', 'Category', 'Type', 'Entity', 'Status', 'Date', 'Amount (INR)', 'Payment Method', 'Screenshot Verified'];
    const rows = transactions.map(t => [
      t.id,
      `"${t.clientOrVendor}"`,
      `"${t.description}"`,
      `"${t.category}"`,
      t.type,
      t.entity,
      t.status,
      t.date,
      t.amount,
      t.paymentMethod,
      t.isConfirmedScreenshot ? 'YES' : 'NO'
    ]);
    const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `oddhause_transactions_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const resetToInitialData = () => {
    setUsers([]);
    setCurrentUser(EMPTY_USER);
    setEmployees([]);
    setClients([]);
    setProjects([]);
    setDeliverables([]);
    setTasks([]);
    setTransactions([]);
    setInvoices([]);
    setExpenses([]);
    setInvestments([]);
    setMeetings([]);
    setMeetingNotifications([]);
    setRecycleBin([]);
    setColdCalls([]);
    setColdCallConfig(DEFAULT_COLD_CALL_CONFIG);
    setAuditLogs([]);
    setDocuments([]);
    setDismissedUpdateIds([]);
    setBackups([]);
    localStorage.removeItem(STORAGE_KEY);
  };

  return (
    <AgencyContext.Provider
      value={{
        activeTab,
        setActiveTab,
        selectedClientId,
        setSelectedClientId,
        currentUser,
        switchUserAccount,
        users,
        employees,
        isAdmin,
        isSuperAdmin,
        isChair,
        isEmployee,
        canAccessFinancials,
        canManageUsers,
        canManageSystem,
        session,
        isAuthenticated,
        isLoadingAuth,
        login,
        logout,
        changePassword,
        updateOwnProfile,
        resetPasswordForEmail,
        adminResetUserPassword,
        isAccountSettingsOpen,
        setIsAccountSettingsOpen,
        clients,
        projects,
        deliverables,
        tasks,
        transactions,
        invoices,
        expenses,
        investments,
        meetings,
        meetingNotifications,
        recycleBin,
        coldCalls,
        coldCallConfig,
        addColdCallProspect,
        updateColdCallProspect,
        deleteColdCallProspect,
        deleteColdCallsBulk,
        logColdCallAttempt,
        convertColdCallToClient,
        updateColdCallConfig,
        importColdCallsFromCSV,
        exportColdCallsToCSV,
        auditLogs,
        logAuditEvent,
        exportAuditLogsToCSV,
        operationalUpdates,
        backups,
        totalClientContractValue,
        totalContractValueWithTGS,
        totalPaymentsReceived,
        totalOutstandingReceivables,
        totalActualExpenses,
        totalNetEarnings,
        totalCompanyRevenueGenerated,
        totalAvailableCashAfterExpenses,
        totalInvestedAmount,
        totalInvestmentReturns,
        totalInvestmentProfit,
        timeRange,
        setTimeRange,
        isCopilotOpen,
        setIsCopilotOpen,
        isCommandPaletteOpen,
        setIsCommandPaletteOpen,
        activeModal,
        setActiveModal,
        addClient,
        updateClient,
        deleteClient,
        addProject,
        updateProject,
        deleteProject,
        addDeliverable,
        updateDeliverable,
        updateDeliverableStatus,
        deleteDeliverable,
        addTask,
        updateTask,
        updateTaskStatus,
        deleteTask,
        addExpense,
        updateExpense,
        deleteExpense,
        addTransaction,
        updateTransaction,
        deleteTransaction,
        addInvoice,
        updateInvoice,
        updateInvoiceStatus,
        deleteInvoice,
        addInvestment,
        updateInvestment,
        deleteInvestment,
        dismissOperationalUpdate,
        addMeeting,
        updateMeeting,
        deleteMeeting,
        rescheduleMeeting,
        startMeeting,
        endMeeting,
        correctMeetingTimes,
        cancelMeeting,
        sendMeetingMessage,
        markMeetingNotificationRead,
        restoreRecycleBinItem,
        permanentlyDeleteRecycleBinItem,
        emptyRecycleBin,
        documents,
        addDocument,
        updateDocument,
        deleteDocument,
        changeUserRole,
        inviteEmployee,
        updateEmployee,
        deactivateEmployee,
        deleteEmployee,
        createBackup,
        restoreFromJSON,
        exportTransactionsToCSV,
        resetToInitialData,
        deleteConfirmConfig,
        requestDelete,
        closeDeleteConfirm,
      }}
    >
      {children}
    </AgencyContext.Provider>
  );
};

export const useAgency = () => {
  const context = useContext(AgencyContext);
  if (!context) {
    throw new Error('useAgency must be used within an AgencyProvider');
  }
  return context;
};
