import { SupabaseClient } from '@supabase/supabase-js';
import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase';
import { normalizeDateString } from '@/lib/csv';
import {
  AuditLogEntry,
  Client,
  ColdCallProspect,
  CompanyDocument,
  Deliverable,
  ExpenseItem,
  InvestmentRecord,
  Invoice,
  Meeting,
  MeetingNotification,
  Project,
  RecycleBinItem,
  SystemBackup,
  Task,
  Transaction,
  UserProfile,
} from '@/types';

const toNum = (v: unknown, fallback = 0): number => {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
};

export const mapProfile = (r: any): UserProfile => ({
  id: r.id,
  email: r.email,
  name: r.full_name || r.email?.split('@')[0] || 'Team Member',
  role: r.role || 'EMPLOYEE',
  avatar: r.avatar_url || (r.full_name || r.email || 'U').substring(0, 1).toUpperCase(),
  title: r.title || 'Team Member',
  status: r.status || 'Active',
  createdAt: r.created_at,
});

export const mapClient = (r: any): Client => ({
  id: r.id,
  name: r.name,
  slug: r.slug,
  logo: r.logo || 'OH',
  status: r.status || 'Active',
  industry: r.industry || '',
  scopeOfWork: Array.isArray(r.scope_of_work) ? r.scope_of_work : [],
  accountManager: r.account_manager || '',
  contactPerson: r.contact_person || '',
  contactEmail: r.contact_email || '',
  createdAt: r.created_at || new Date().toISOString(),
  activeProjectsCount: 0,
  pendingDeliverablesCount: 0,
  contractValue: toNum(r.contract_value),
  amountReceived: toNum(r.amount_received),
  outstandingBalance: toNum(r.outstanding_balance),
  projectExpenses: toNum(r.project_expenses),
  netEarnings: toNum(r.net_earnings),
  paymentMethod: r.payment_method || undefined,
  paymentStatus: r.payment_status || undefined,
  nextMilestoneDate: r.next_milestone_date || undefined,
  notes: r.notes || undefined,
});

export const mapProject = (r: any): Project => ({
  id: r.id,
  title: r.title,
  clientId: r.client_id,
  clientName: r.client_name,
  serviceCategory: r.service_category,
  status: r.status || 'In Production',
  progress: toNum(r.progress),
  assignedMembers: Array.isArray(r.assigned_members) ? r.assigned_members : [],
  startDate: r.start_date,
  deadline: r.deadline,
  contractValue: toNum(r.contract_value),
  amountReceived: toNum(r.amount_received),
  outstandingAmount: toNum(r.outstanding_amount),
  projectExpenses: toNum(r.project_expenses),
  netEarnings: toNum(r.net_earnings),
  description: r.description || '',
  deliverablesCount: 0,
  completedDeliverablesCount: 0,
  priority: r.priority || 'Medium',
});

export const mapDeliverable = (r: any): Deliverable => ({
  id: r.id,
  projectId: r.project_id,
  projectTitle: r.project_title,
  clientId: r.client_id,
  clientName: r.client_name,
  title: r.title,
  serviceType: r.service_type,
  format: r.format,
  version: r.version || 'v1.0',
  status: r.status || 'Draft',
  assignee: r.assignee,
  dueDate: r.due_date,
  contractValue: r.contract_value !== null && r.contract_value !== undefined ? toNum(r.contract_value) : undefined,
  notes: r.notes || undefined,
  updatedAt: r.updated_at || new Date().toISOString(),
});

export const mapTask = (r: any): Task => ({
  id: r.id,
  title: r.title,
  projectId: r.project_id || undefined,
  projectTitle: r.project_title || undefined,
  clientId: r.client_id || undefined,
  clientName: r.client_name || undefined,
  assignee: r.assignee,
  status: r.status || 'To Do',
  priority: r.priority || 'Medium',
  dueDate: r.due_date,
  description: r.description || undefined,
  createdAt: r.created_at || new Date().toISOString(),
});

export const mapExpense = (r: any): ExpenseItem => ({
  id: r.id,
  clientId: r.client_id || undefined,
  clientName: r.client_name,
  projectId: r.project_id || undefined,
  category: r.category,
  amount: toNum(r.amount),
  expenseDate: r.expense_date,
  notes: r.notes || '',
  receiptAttachment: r.receipt_attachment || undefined,
  createdById: r.created_by_id || undefined,
});

export const mapTransaction = (r: any): Transaction => ({
  id: r.id,
  clientOrVendor: r.client_or_vendor,
  paidBy: r.paid_by || undefined,
  serviceProvided: r.service_provided || r.description || undefined,
  projectValue: r.project_value !== null && r.project_value !== undefined ? toNum(r.project_value) : toNum(r.amount),
  paymentReceived: r.payment_received !== null && r.payment_received !== undefined ? toNum(r.payment_received) : toNum(r.amount),
  paymentStatus: r.payment_status || undefined,
  dueAmount: r.due_amount !== null && r.due_amount !== undefined ? toNum(r.due_amount) : 0,
  notes: r.notes || undefined,
  description: r.description || '',
  category: r.category || 'General',
  type: r.type,
  entity: r.entity || 'ODDHAUSE',
  status: r.status || 'Completed',
  date: r.date,
  amount: toNum(r.amount),
  paymentMethod: r.payment_method || 'UPI',
  isConfirmedScreenshot: Boolean(r.is_confirmed_screenshot),
});

export const mapInvoice = (r: any): Invoice => ({
  id: r.id,
  clientId: r.client_id,
  clientName: r.client_name,
  issueDate: r.issue_date,
  dueDate: r.due_date,
  items: [],
  subtotal: toNum(r.subtotal),
  tax: toNum(r.tax),
  totalAmount: toNum(r.total_amount),
  amountPaid: toNum(r.amount_paid),
  status: r.status || 'Draft',
  notes: r.notes || undefined,
});

export const mapInvestment = (r: any): InvestmentRecord => ({
  id: r.id,
  investmentDate: r.investment_date,
  investmentType: r.investment_type,
  investedIn: r.invested_in,
  investedAmount: toNum(r.invested_amount),
  returnsIn: r.returns_in,
  returnsAmount: toNum(r.returns_amount),
  profitAmount: toNum(r.profit_amount),
  lossAmount: toNum(r.loss_amount),
  paidBy: r.paid_by,
  status: r.status === 'Active' ? 'Active' : 'Completed',
});

export const mapMeeting = (r: any): Meeting => ({
  id: r.id,
  title: r.title,
  category: r.category,
  status: r.status || 'Scheduled',
  meetingDate: r.meeting_date,
  scheduledStartTime: r.scheduled_start_time,
  scheduledEndTime: r.scheduled_end_time,
  scheduledDuration: toNum(r.scheduled_duration, 30),
  actualStartTime: r.actual_start_time || undefined,
  actualEndTime: r.actual_end_time || undefined,
  actualDuration: r.actual_duration !== null && r.actual_duration !== undefined ? toNum(r.actual_duration) : undefined,
  platform: r.platform || 'Google Meet',
  meetingLink: r.meeting_link || undefined,
  location: r.location || undefined,
  agenda: r.agenda || undefined,
  description: r.description || undefined,
  organizer: r.organizer,
  assignedChair: r.assigned_chair || undefined,
  participants: Array.isArray(r.participants) ? r.participants : [],
  clientId: r.client_id || undefined,
  clientName: r.client_name || undefined,
  contactPerson: r.contact_person || undefined,
  projectId: r.project_id || undefined,
  projectTitle: r.project_title || undefined,
  nextMeetingDate: r.next_meeting_date || undefined,
  prospectName: r.prospect_name || undefined,
  companyName: r.company_name || undefined,
  contactEmail: r.contact_email || undefined,
  contactNumber: r.contact_number || undefined,
  outreachType: r.outreach_type || undefined,
  outreachStatus: r.outreach_status || undefined,
  followUpDate: r.follow_up_date || undefined,
  followUpActions: r.follow_up_actions || undefined,
  teamMeetingType: r.team_meeting_type || undefined,
  participantScope: r.participant_scope || undefined,
  actionItems: Array.isArray(r.action_items) ? r.action_items : [],
  notes: r.notes || undefined,
  outcomes: r.outcomes || undefined,
  createdAt: r.created_at || new Date().toISOString(),
  updatedAt: r.updated_at || new Date().toISOString(),
});

export const mapMeetingNotification = (r: any): MeetingNotification => ({
  id: r.id,
  meetingId: r.meeting_id,
  meetingTitle: r.meeting_title,
  recipientEmail: r.recipient_email,
  recipientName: r.recipient_name,
  type: r.notification_type,
  message: r.message,
  channel: r.channel || 'In-App Dispatch',
  sentAt: r.sent_at || new Date().toISOString(),
  read: Boolean(r.is_read),
});

export const mapColdCall = (r: any): ColdCallProspect => ({
  id: r.id,
  date: r.date,
  companyName: r.company_name,
  contactPerson: r.contact_person,
  designation: r.designation || '',
  phoneNumber: r.phone_number || '',
  whatsappNumber: r.whatsapp_number || '',
  industry: r.industry || '',
  location: r.location || '',
  requirementNeed: r.requirement_need || '',
  callStatus: r.call_status || 'Not Started',
  response: r.response || 'Call Later',
  followUpDate: r.follow_up_date || '',
  followUpStatus: r.follow_up_status || 'Not Done',
  priority: r.priority || 'Medium',
  remarks: r.remarks || '',
  assignedChair: r.assigned_chair || undefined,
  assignedToEmail: r.assigned_to_email || undefined,
  isConvertedToClient: Boolean(r.is_converted_to_client),
  convertedClientId: r.converted_client_id || undefined,
  convertedAt: r.converted_at || undefined,
  callLogs: Array.isArray(r.call_logs) ? r.call_logs : [],
  createdAt: r.created_at || new Date().toISOString(),
  updatedAt: r.updated_at || new Date().toISOString(),
});

export const mapRecycleBinItem = (r: any): RecycleBinItem => ({
  id: r.id,
  recordId: r.record_id,
  recordType: r.record_type,
  recordName: r.record_name,
  originalLocation: r.original_location,
  deletedAt: r.deleted_at,
  deletedBy: r.deleted_by,
  deletedById: r.deleted_by_id || '',
  expiresAt: r.expires_at,
  originalData: r.original_data,
  parentRecordId: r.parent_record_id || undefined,
  parentRecordType: r.parent_record_type || undefined,
  associatedItemIds: Array.isArray(r.associated_item_ids) ? r.associated_item_ids : [],
});

export const mapAuditLog = (r: any): AuditLogEntry => ({
  id: r.id,
  timestamp: r.timestamp || r.created_at || new Date().toISOString(),
  userId: r.user_id,
  userName: r.user_name,
  userEmail: r.user_email,
  userRole: r.user_role,
  actionType: r.action_type,
  module: r.module,
  recordType: r.record_type,
  recordId: r.record_id,
  recordName: r.record_name,
  description: r.description,
  fieldChanges: Array.isArray(r.field_changes) ? r.field_changes : [],
  metadata: r.metadata || {},
  ipAddress: r.ip_address || undefined,
});

export const mapBackup = (r: any): SystemBackup => ({
  id: r.id,
  filename: r.filename,
  createdAt: r.created_at || new Date().toISOString(),
  size: r.size_bytes || '0 KB',
  tablesCount: toNum(r.tables_count),
  recordCount: toNum(r.records_count),
  status: r.status === 'In Progress' ? 'In Progress' : 'Completed',
});

export const mapDocument = (r: any): CompanyDocument => ({
  id: r.id,
  title: r.title,
  category: r.category,
  fileName: r.file_name,
  fileSize: r.file_size || '0 KB',
  fileUrl: r.file_url || undefined,
  fileType: r.file_type || 'application/pdf',
  clientId: r.client_id || undefined,
  clientName: r.client_name || undefined,
  projectId: r.project_id || undefined,
  projectTitle: r.project_title || undefined,
  uploadedBy: r.uploaded_by,
  uploadDate: r.upload_date || new Date().toISOString().split('T')[0],
  notes: r.notes || undefined,
  tags: Array.isArray(r.tags) ? r.tags : [],
  assignedEmployeeIds: Array.isArray(r.assigned_employee_ids) ? r.assigned_employee_ids : [],
  isArchived: Boolean(r.is_archived),
});

export async function loadSupabaseDashboardData(supabase: SupabaseClient) {
  const [
    profilesRes,
    clientsRes,
    projectsRes,
    deliverablesRes,
    tasksRes,
    expensesRes,
    transactionsRes,
    invoicesRes,
    investmentsRes,
    meetingsRes,
    notificationsRes,
    coldCallsRes,
    recycleBinRes,
    auditLogsRes,
    backupsRes,
    documentsRes,
  ] = await Promise.all([
    supabase.from('profiles').select('*').order('created_at', { ascending: false }),
    supabase.from('clients').select('*').order('created_at', { ascending: false }),
    supabase.from('projects').select('*').order('created_at', { ascending: false }),
    supabase.from('deliverables').select('*').order('due_date', { ascending: true }),
    supabase.from('tasks').select('*').order('due_date', { ascending: true }),
    supabase.from('expenses').select('*').order('expense_date', { ascending: false }),
    supabase.from('transactions').select('*').order('date', { ascending: false }),
    supabase.from('invoices').select('*').order('issue_date', { ascending: false }),
    supabase.from('investments').select('*').order('investment_date', { ascending: false }),
    supabase.from('meetings').select('*').eq('is_deleted', false).order('meeting_date', { ascending: true }),
    supabase.from('meeting_notifications').select('*').order('sent_at', { ascending: false }),
    supabase.from('cold_calls').select('*').eq('is_deleted', false).order('date', { ascending: false }),
    supabase.from('recycle_bin').select('*').eq('is_restored', false).order('deleted_at', { ascending: false }),
    supabase.from('audit_logs').select('*').order('timestamp', { ascending: false }).limit(200),
    supabase.from('backups').select('*').order('created_at', { ascending: false }),
    supabase.from('documents').select('*').order('created_at', { ascending: false }),
  ]);

  return {
    users: (profilesRes.data || []).map(mapProfile),
    clients: (clientsRes.data || []).map(mapClient),
    projects: (projectsRes.data || []).map(mapProject),
    deliverables: (deliverablesRes.data || []).map(mapDeliverable),
    tasks: (tasksRes.data || []).map(mapTask),
    expenses: (expensesRes.data || []).map(mapExpense),
    transactions: (transactionsRes.data || []).map(mapTransaction),
    invoices: (invoicesRes.data || []).map(mapInvoice),
    investments: (investmentsRes.data || []).map(mapInvestment),
    meetings: (meetingsRes.data || []).map(mapMeeting),
    meetingNotifications: (notificationsRes.data || []).map(mapMeetingNotification),
    coldCalls: (coldCallsRes.data || []).map(mapColdCall),
    recycleBin: (recycleBinRes.data || []).map(mapRecycleBinItem),
    auditLogs: (auditLogsRes.data || []).map(mapAuditLog),
    backups: (backupsRes.data || []).map(mapBackup),
    documents: (documentsRes.data || []).map(mapDocument),
  };
}

// =============================================================================
// REVERSE MAPPERS (Model -> Supabase Row) & WRITE HELPERS
// =============================================================================

export const toClientRow = (c: Client) => ({
  id: c.id,
  name: c.name,
  slug: c.slug,
  logo: c.logo || 'OH',
  status: c.status,
  industry: c.industry || 'General',
  scope_of_work: c.scopeOfWork || [],
  account_manager: c.accountManager || 'Admin',
  contact_person: c.contactPerson || null,
  contact_email: c.contactEmail || null,
  contract_value: toNum(c.contractValue),
  amount_received: toNum(c.amountReceived),
  outstanding_balance: toNum(c.outstandingBalance),
  project_expenses: toNum(c.projectExpenses),
  net_earnings: toNum(c.netEarnings),
  payment_method: c.paymentMethod || null,
  payment_status: c.paymentStatus || null,
  next_milestone_date: c.nextMilestoneDate || null,
  notes: c.notes || null,
});

export const toProjectRow = (p: Project) => ({
  id: p.id,
  title: p.title,
  client_id: p.clientId,
  client_name: p.clientName,
  service_category: p.serviceCategory,
  status: p.status,
  progress: toNum(p.progress),
  assigned_members: p.assignedMembers || [],
  start_date: p.startDate || new Date().toISOString().split('T')[0],
  deadline: p.deadline || new Date().toISOString().split('T')[0],
  contract_value: toNum(p.contractValue),
  amount_received: toNum(p.amountReceived),
  outstanding_amount: toNum(p.outstandingAmount),
  project_expenses: toNum(p.projectExpenses),
  net_earnings: toNum(p.netEarnings),
  description: p.description || null,
  priority: p.priority || 'Medium',
});

export const toDeliverableRow = (d: Deliverable) => ({
  id: d.id,
  project_id: d.projectId,
  project_title: d.projectTitle,
  client_id: d.clientId,
  client_name: d.clientName,
  title: d.title,
  service_type: d.serviceType,
  format: d.format,
  version: d.version || 'v1.0',
  status: d.status,
  assignee: d.assignee,
  due_date: d.dueDate,
  contract_value: toNum(d.contractValue),
  notes: d.notes || null,
  updated_at: d.updatedAt || new Date().toISOString(),
});

export const toTaskRow = (t: Task) => ({
  id: t.id,
  project_id: t.projectId || null,
  project_title: t.projectTitle || null,
  client_id: t.clientId || null,
  client_name: t.clientName || null,
  assignee: t.assignee,
  title: t.title,
  description: t.description || null,
  status: t.status,
  priority: t.priority || 'Medium',
  due_date: t.dueDate,
});

export const toExpenseRow = (e: ExpenseItem) => ({
  id: e.id,
  client_id: e.clientId || null,
  client_name: e.clientName,
  project_id: e.projectId || null,
  category: e.category,
  amount: toNum(e.amount),
  expense_date: e.expenseDate,
  notes: e.notes || null,
  receipt_attachment: e.receiptAttachment || null,
  created_by_id: e.createdById || null,
});

export const toTransactionRow = (t: Transaction) => ({
  id: t.id,
  client_or_vendor: t.clientOrVendor,
  paid_by: t.paidBy || null,
  service_provided: t.serviceProvided || t.description || null,
  project_value: t.projectValue !== undefined ? toNum(t.projectValue) : toNum(t.amount),
  payment_received: t.paymentReceived !== undefined ? toNum(t.paymentReceived) : toNum(t.amount),
  payment_status: t.paymentStatus || null,
  due_amount: t.dueAmount !== undefined ? toNum(t.dueAmount) : 0,
  notes: t.notes || null,
  description: t.description || t.serviceProvided || '',
  category: t.category || 'General',
  type: t.type,
  entity: t.entity || 'ODDHAUSE',
  status: t.status === 'In progress' ? 'Pending' : t.status,
  date: normalizeDateString(t.date, new Date().toISOString().split('T')[0]),
  amount: toNum(t.amount),
  payment_method: t.paymentMethod || 'UPI',
  is_confirmed_screenshot: Boolean(t.isConfirmedScreenshot),
});

export const toInvoiceRow = (i: Invoice) => ({
  id: i.id,
  client_id: i.clientId,
  client_name: i.clientName,
  issue_date: i.issueDate,
  due_date: i.dueDate,
  subtotal: toNum(i.subtotal),
  tax: toNum(i.tax),
  total_amount: toNum(i.totalAmount),
  amount_paid: toNum(i.amountPaid),
  status: i.status,
  notes: i.notes || null,
});

export const toInvestmentRow = (inv: InvestmentRecord) => ({
  id: inv.id,
  investment_date: inv.investmentDate,
  investment_type: inv.investmentType,
  invested_in: inv.investedIn,
  invested_amount: toNum(inv.investedAmount),
  returns_in: inv.returnsIn,
  returns_amount: toNum(inv.returnsAmount),
  profit_amount: toNum(inv.profitAmount),
  loss_amount: toNum(inv.lossAmount),
  paid_by: inv.paidBy,
  status: inv.status,
});

export const toMeetingRow = (m: Meeting) => ({
  id: m.id,
  title: m.title,
  category: m.category,
  status: m.status,
  meeting_date: m.meetingDate,
  scheduled_start_time: m.scheduledStartTime,
  scheduled_end_time: m.scheduledEndTime,
  scheduled_duration: toNum(m.scheduledDuration, 30),
  actual_start_time: m.actualStartTime || null,
  actual_end_time: m.actualEndTime || null,
  actual_duration: m.actualDuration !== undefined ? toNum(m.actualDuration) : null,
  platform: m.platform || 'Google Meet',
  meeting_link: m.meetingLink || null,
  location: m.location || null,
  agenda: m.agenda || null,
  description: m.description || null,
  organizer: m.organizer,
  assigned_chair: m.assignedChair || null,
  participants: m.participants || [],
  client_id: m.clientId || null,
  client_name: m.clientName || null,
  contact_person: m.contactPerson || null,
  project_id: m.projectId || null,
  project_title: m.projectTitle || null,
  next_meeting_date: m.nextMeetingDate || null,
  prospect_name: m.prospectName || null,
  company_name: m.companyName || null,
  contact_email: m.contactEmail || null,
  contact_number: m.contactNumber || null,
  outreach_type: m.outreachType || null,
  outreach_status: m.outreachStatus || null,
  follow_up_date: m.followUpDate || null,
  follow_up_actions: m.followUpActions || null,
  team_meeting_type: m.teamMeetingType || null,
  participant_scope: m.participantScope || null,
  action_items: m.actionItems || [],
  notes: m.notes || null,
  outcomes: m.outcomes || null,
  is_deleted: false,
});

export const toMeetingNotificationRow = (n: MeetingNotification) => ({
  id: n.id,
  meeting_id: n.meetingId,
  meeting_title: n.meetingTitle,
  recipient_email: n.recipientEmail,
  recipient_name: n.recipientName,
  notification_type: n.type,
  message: n.message,
  channel: n.channel || 'In-App Dispatch',
  sent_at: n.sentAt,
  is_read: Boolean(n.read),
});

export const toColdCallRow = (c: ColdCallProspect) => {
  const todayStr = new Date().toISOString().split('T')[0];
  const normalizedDate = normalizeDateString(c.date, todayStr);
  const normalizedFollowUp = normalizeDateString(c.followUpDate, '');
  return {
    id: c.id,
    date: normalizedDate,
    company_name: c.companyName,
    contact_person: c.contactPerson,
    designation: c.designation || null,
    phone_number: c.phoneNumber || null,
    whatsapp_number: c.whatsappNumber || null,
    industry: c.industry || null,
    location: c.location || null,
    requirement_need: c.requirementNeed || null,
    call_status: c.callStatus || 'Not Started',
    response: c.response || 'Call Later',
    follow_up_date: normalizedFollowUp || null,
    follow_up_status: c.followUpStatus || 'Not Done',
    priority: c.priority || 'Medium',
    remarks: c.remarks || null,
    assigned_chair: c.assignedChair || null,
    assigned_to_email: c.assignedToEmail || null,
    is_converted_to_client: Boolean(c.isConvertedToClient),
    converted_client_id: c.convertedClientId || null,
    converted_at: c.convertedAt || null,
    call_logs: c.callLogs || [],
    is_deleted: false,
  };
};

export const toRecycleBinRow = (b: RecycleBinItem) => ({
  id: b.id,
  record_id: b.recordId,
  record_type: b.recordType,
  record_name: b.recordName,
  original_location: b.originalLocation,
  deleted_at: b.deletedAt,
  deleted_by: b.deletedBy,
  deleted_by_id: b.deletedById || null,
  expires_at: b.expiresAt,
  original_data: b.originalData,
  parent_record_id: b.parentRecordId || null,
  parent_record_type: b.parentRecordType || null,
  associated_item_ids: b.associatedItemIds || [],
  is_restored: false,
});

export const toBackupRow = (b: SystemBackup) => ({
  id: b.id,
  filename: b.filename,
  size_bytes: b.size,
  tables_count: toNum(b.tablesCount),
  records_count: toNum(b.recordCount),
  status: b.status,
});

export const toDocumentRow = (d: CompanyDocument) => ({
  id: d.id,
  title: d.title,
  category: d.category,
  file_name: d.fileName,
  file_size: d.fileSize || '0 KB',
  file_url: d.fileUrl || null,
  file_type: d.fileType || 'application/pdf',
  client_id: d.clientId || null,
  client_name: d.clientName || null,
  project_id: d.projectId || null,
  project_title: d.projectTitle || null,
  uploaded_by: d.uploadedBy,
  upload_date: normalizeDateString(d.uploadDate, new Date().toISOString().split('T')[0]),
  notes: d.notes || null,
  tags: d.tags || [],
  assigned_employee_ids: d.assignedEmployeeIds || [],
  is_archived: Boolean(d.isArchived),
});

const VALID_AUDIT_ACTIONS = new Set([
  'CREATE',
  'UPDATE',
  'DELETE',
  'RESTORE',
  'PERMANENT_DELETE',
  'STATUS_CHANGE',
  'ROLE_CHANGE',
  'CONVERT',
  'DISPATCH',
]);

export const toAuditLogRow = (a: AuditLogEntry) => {
  if (!VALID_AUDIT_ACTIONS.has(a.actionType)) return null;
  return {
    timestamp: a.timestamp,
    user_id: a.userId || 'system',
    user_name: a.userName || 'System',
    user_email: a.userEmail || 'system@oddhause.com',
    user_role: a.userRole || 'ADMIN',
    action_type: a.actionType,
    module: a.module,
    record_type: a.recordType,
    record_id: a.recordId,
    record_name: a.recordName,
    description: a.description,
    field_changes: a.fieldChanges || [],
    metadata: a.metadata || {},
    ip_address: a.ipAddress || null,
  };
};

export async function dbUpsert(table: string, row: Record<string, any> | Record<string, any>[]) {
  if (!isSupabaseConfigured()) return;
  try {
    const supabase = getSupabaseClient();
    const { error } = await supabase.from(table).upsert(row);
    if (error) console.error(`[Supabase upsert ${table}]`, error.message);
  } catch (err) {
    console.error(`[Supabase upsert ${table}]`, err);
  }
}

export async function dbInsert(table: string, row: Record<string, any> | Record<string, any>[]) {
  if (!isSupabaseConfigured()) return;
  try {
    const supabase = getSupabaseClient();
    const { error } = await supabase.from(table).insert(row);
    if (error) console.error(`[Supabase insert ${table}]`, error.message);
  } catch (err) {
    console.error(`[Supabase insert ${table}]`, err);
  }
}

export async function dbUpdate(table: string, id: string, patch: Record<string, any>) {
  if (!isSupabaseConfigured()) return;
  try {
    const supabase = getSupabaseClient();
    const { error } = await supabase.from(table).update(patch).eq('id', id);
    if (error) console.error(`[Supabase update ${table}]`, error.message);
  } catch (err) {
    console.error(`[Supabase update ${table}]`, err);
  }
}

export async function dbDelete(table: string, id: string) {
  if (!isSupabaseConfigured()) return;
  try {
    const supabase = getSupabaseClient();
    const { error } = await supabase.from(table).delete().eq('id', id);
    if (error) console.error(`[Supabase delete ${table}]`, error.message);
  } catch (err) {
    console.error(`[Supabase delete ${table}]`, err);
  }
}

export async function dbDeleteMany(table: string, ids: string[]) {
  if (!isSupabaseConfigured() || ids.length === 0) return;
  try {
    const supabase = getSupabaseClient();
    const { error } = await supabase.from(table).delete().in('id', ids);
    if (error) console.error(`[Supabase deleteMany ${table}]`, error.message);
  } catch (err) {
    console.error(`[Supabase deleteMany ${table}]`, err);
  }
}

const TABLE_SYNC_CONFIG = [
  { key: 'clients', table: 'clients', mapper: toClientRow },
  { key: 'projects', table: 'projects', mapper: toProjectRow },
  { key: 'deliverables', table: 'deliverables', mapper: toDeliverableRow },
  { key: 'tasks', table: 'tasks', mapper: toTaskRow },
  { key: 'expenses', table: 'expenses', mapper: toExpenseRow },
  { key: 'transactions', table: 'transactions', mapper: toTransactionRow },
  { key: 'invoices', table: 'invoices', mapper: toInvoiceRow },
  { key: 'investments', table: 'investments', mapper: toInvestmentRow },
  { key: 'meetings', table: 'meetings', mapper: toMeetingRow },
  { key: 'meetingNotifications', table: 'meeting_notifications', mapper: toMeetingNotificationRow },
  { key: 'coldCalls', table: 'cold_calls', mapper: toColdCallRow },
  { key: 'documents', table: 'documents', mapper: toDocumentRow },
  { key: 'recycleBin', table: 'recycle_bin', mapper: toRecycleBinRow },
  { key: 'backups', table: 'backups', mapper: toBackupRow },
] as const;

export async function syncStateToSupabase(
  newState: Record<string, any>,
  prevIdsMap: Record<string, Set<string>>
) {
  if (!isSupabaseConfigured()) return;

  // 1. Delete removed records in reverse (child-before-parent) order to respect FKs
  for (let i = TABLE_SYNC_CONFIG.length - 1; i >= 0; i--) {
    const { key, table } = TABLE_SYNC_CONFIG[i];
    const items = newState[key];
    if (!Array.isArray(items)) continue;

    const currentIds = new Set<string>(items.map((item: any) => item.id).filter(Boolean));
    const prevIds = prevIdsMap[table] || new Set<string>();
    const removedIds = Array.from(prevIds).filter((id) => !currentIds.has(id));

    if (removedIds.length > 0) {
      await dbDeleteMany(table, removedIds);
    }
  }

  // 2. Upsert current records in forward (parent-before-child) order
  for (const { key, table, mapper } of TABLE_SYNC_CONFIG) {
    const items = newState[key];
    if (!Array.isArray(items)) continue;

    const currentIds = new Set<string>(items.map((item: any) => item.id).filter(Boolean));
    if (items.length > 0) {
      await dbUpsert(table, items.map((item: any) => mapper(item)));
    }
    prevIdsMap[table] = currentIds;
  }
}
