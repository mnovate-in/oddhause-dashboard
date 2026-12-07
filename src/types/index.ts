export type RoleType = 
  | 'SUPER_ADMIN'
  | 'CHAIR'
  | 'ADMIN'
  | 'PROJECT_MANAGER'
  | 'EMPLOYEE'
  | 'CONTRACTOR';

export type UserRole = RoleType;

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: RoleType;
  avatar?: string;
  title?: string;
  status: 'Active' | 'Invited' | 'Deactivated';
  createdAt?: string;
}

export type ClientStatus = 'Active' | 'Onboarding' | 'On Hold' | 'Archived';

export interface Client {
  id: string;
  name: string;
  slug: string;
  logo: string;
  status: ClientStatus;
  industry: string;
  scopeOfWork: string[];
  accountManager: string;
  contactPerson: string;
  contactEmail: string;
  createdAt: string;
  activeProjectsCount: number;
  pendingDeliverablesCount: number;
  contractValue: number;       // Formerly totalCharged
  amountReceived: number;      // Actual cash received
  outstandingBalance: number;  // Outstanding balance
  projectExpenses: number;     // Direct project expenses
  netEarnings: number;         // Amount received minus expenses
  paymentMethod?: string;
  paymentStatus?: 'Paid Fully' | 'Installment' | 'Pending' | 'Unconfirmed';
  nextMilestoneDate?: string;
  notes?: string;
}

export type ProjectStatus = 
  | 'Brief Received'
  | 'Planning'
  | 'Script Development'
  | 'In Production'
  | 'Review'
  | 'Approved'
  | 'Completed';

export type PriorityType = 'Low' | 'Medium' | 'High' | 'Urgent';

export interface Project {
  id: string;
  title: string;
  clientId: string;
  clientName: string;
  serviceCategory: string;
  status: ProjectStatus;
  progress: number; // 0 to 100
  assignedMembers: string[];
  startDate: string;
  deadline: string;
  contractValue: number;       // Client Contract Value (formerly budget)
  amountReceived: number;      // Actual received
  outstandingAmount: number;   // Outstanding amount
  projectExpenses: number;     // Direct project expenses
  netEarnings: number;         // Amount received minus project expenses
  description: string;
  deliverablesCount: number;
  completedDeliverablesCount: number;
  priority: PriorityType;
}

export type DeliverableStatus = 
  | 'Draft'
  | 'Pending'
  | 'Internal Review'
  | 'Client Review'
  | 'Changes Requested'
  | 'Approved'
  | 'Completed';

export interface Deliverable {
  id: string;
  projectId: string;
  projectTitle: string;
  clientId: string;
  clientName: string;
  title: string;
  serviceType: string;
  format: 'Video 4K' | 'Reel 9:16' | 'Static Creative' | 'Carousel' | 'Copy Doc' | 'Poster' | 'Web Architecture' | 'Brand Identity';
  version: string;
  status: DeliverableStatus;
  assignee: string;
  dueDate: string;
  contractValue?: number;
  notes?: string;
  updatedAt: string;
}

export type TaskStatus = 'To Do' | 'In Progress' | 'Under Review' | 'Blocked' | 'Completed';
export type TaskPriority = 'Low' | 'Medium' | 'High' | 'Urgent';

export interface Task {
  id: string;
  title: string;
  projectId?: string;
  projectTitle?: string;
  clientId?: string;
  clientName?: string;
  assignee: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string;
  description?: string;
  createdAt: string;
}

export interface ExpenseItem {
  id: string;
  clientId?: string;
  clientName: string;
  projectId?: string;
  category: string;
  amount: number;
  expenseDate: string;
  notes: string;
  receiptAttachment?: string;
  createdById?: string;
}

export interface InvestmentRecord {
  id: string;
  investmentDate: string;
  investmentType: string;
  investedIn: string;
  investedAmount: number;
  returnsIn: string;
  returnsAmount: number;
  profitAmount: number;
  lossAmount: number;
  paidBy: string;
  status: 'Completed' | 'Active';
}

export interface InvoiceItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

export interface Invoice {
  id: string;
  clientId: string;
  clientName: string;
  issueDate: string;
  dueDate: string;
  items: InvoiceItem[];
  subtotal: number;
  tax: number;
  totalAmount: number;
  amountPaid: number;
  status: 'Draft' | 'Sent' | 'Paid' | 'Overdue' | 'Partially Paid';
  notes?: string;
}

export interface Transaction {
  id: string;
  clientOrVendor: string;
  clientId?: string;
  projectId?: string;
  paidBy?: string;
  serviceProvided?: string;
  projectValue?: number;
  paymentReceived?: number;
  paymentStatus?: string;
  dueAmount?: number;
  totalAmountAfterExpenses?: number;
  notes?: string;
  description: string;
  category: string;
  type: 'Income' | 'Expense';
  entity: 'ODDHAUSE';
  status: 'Completed' | 'Pending' | 'In progress' | 'Unconfirmed';
  date: string;
  amount: number;
  paymentMethod: 'UPI' | 'Wire Transfer' | 'Unconfirmed';
  isConfirmedScreenshot: boolean;
}

export interface OperationalUpdate {
  id: string;
  type: 'Project' | 'Task' | 'Client' | 'Deadline' | 'Approval';
  title: string;
  description: string;
  entityName: string;
  timestamp: string;
  severity: 'info' | 'warning' | 'danger' | 'success';
}

export interface SystemBackup {
  id: string;
  filename: string;
  createdAt: string;
  size: string;
  tablesCount: number;
  recordCount: number;
  status: 'Completed' | 'In Progress';
}

// =============================================================================
// RECYCLE BIN SYSTEM TYPES
// =============================================================================
export type RecycleBinRecordType = 
  | 'Client' 
  | 'Project' 
  | 'Deliverable' 
  | 'Task' 
  | 'Invoice' 
  | 'Transaction' 
  | 'Expense' 
  | 'Investment' 
  | 'Meeting'
  | 'ColdCall'
  | 'Document';

export interface RecycleBinItem {
  id: string;
  recordId: string;
  recordType: RecycleBinRecordType;
  recordName: string;
  originalLocation: string;
  deletedAt: string;
  deletedBy: string;
  deletedById: string;
  expiresAt: string; // 10 days from deletion
  originalData: any; // Complete snapshot for flawless restoration
  parentRecordId?: string;
  parentRecordType?: RecycleBinRecordType;
  associatedItemIds?: string[]; // IDs of child records moved with it
}

// =============================================================================
// MEETINGS MODULE TYPES
// =============================================================================
export type MeetingCategory = 'Client' | 'Outreach' | 'Team';

export type MeetingStatus = 
  | 'Scheduled' 
  | 'In Progress' 
  | 'Completed' 
  | 'Cancelled' 
  | 'Rescheduled' 
  | 'Missed';

export type MeetingPlatform = 
  | 'Google Meet' 
  | 'Zoom' 
  | 'Microsoft Teams' 
  | 'In-Person' 
  | 'Phone Call' 
  | 'Other';

export interface Meeting {
  id: string;
  title: string;
  category: MeetingCategory;
  status: MeetingStatus;
  
  // Timing
  meetingDate: string; // YYYY-MM-DD
  scheduledStartTime: string; // HH:mm
  scheduledEndTime: string; // HH:mm
  scheduledDuration: number; // in minutes (auto-calculated)
  actualStartTime?: string; // HH:mm or ISO
  actualEndTime?: string; // HH:mm or ISO
  actualDuration?: number; // in minutes (auto-calculated from actuals)
  
  // Platform & Links
  platform: MeetingPlatform;
  meetingLink?: string;
  location?: string;
  agenda?: string;
  description?: string;
  
  // Leadership & Attendees
  organizer: string;
  assignedChair?: string;
  participants: string[];
  participantUserIds?: string[];
  
  // Category A: Client Meeting Specifics
  clientId?: string;
  clientName?: string;
  contactPerson?: string;
  projectId?: string;
  projectTitle?: string;
  nextMeetingDate?: string;
  
  // Category B: Outreach Schedule Specifics
  prospectName?: string;
  companyName?: string;
  contactEmail?: string;
  contactNumber?: string;
  outreachType?: 'Cold Outreach' | 'Business Development' | 'Prospect Demo' | 'Discovery Call' | 'Partner Pitch' | 'Sales Call' | 'Partnership' | 'Follow-up' | 'Consultation';
  outreachStatus?: 'Lead' | 'Contacted' | 'Meeting Scheduled' | 'Qualified' | 'Proposal Sent' | 'Won' | 'Lost';
  followUpDate?: string;
  followUpActions?: string;
  
  // Category C: Team Meeting Specifics
  teamMeetingType?: 'Weekly Review' | 'Project Sync' | 'Brainstorming' | 'Creative Review' | 'Strategy' | '1-on-1' | 'Agency All-Hands';
  participantScope?: 'All Chairs' | 'Specific Chairs' | 'Specific Employees' | 'Custom Selected' | 'Individual';
  actionItems?: string[];
  
  // Post-Meeting
  notes?: string;
  outcomes?: string;
  
  createdAt: string;
  updatedAt: string;
}

export interface MeetingNotification {
  id: string;
  meetingId: string;
  meetingTitle: string;
  recipientEmail: string;
  recipientName: string;
  type: 'Invitation' | 'Rescheduled' | 'Cancelled' | 'Reminder' | 'Custom Message';
  message: string;
  channel: 'In-App Dispatch' | 'Email Simulation';
  sentAt: string;
  read: boolean;
}

// =============================================================================
// COLD CALL MANAGEMENT TYPES
// =============================================================================
export type CallStatus = 
  | 'Not Started' 
  | 'Done' 
  | 'Follow-Up Required' 
  | 'Not Reachable' 
  | 'No Answer' 
  | 'Completed';

export type CallResponse = 
  | 'Yes' 
  | 'No' 
  | 'Interested' 
  | 'Not Interested' 
  | 'Call Later' 
  | 'Meeting Scheduled' 
  | 'Proposal Requested';

export type FollowUpStatus = 
  | 'Not Done' 
  | 'Done' 
  | 'Scheduled' 
  | 'Overdue' 
  | 'Not Required';

export type PriorityLevel = 'High' | 'Medium' | 'Low';

export interface ColdCallCallLog {
  id: string;
  callDate: string; // YYYY-MM-DD
  callTime?: string; // HH:mm
  callerName: string;
  callStatus: CallStatus;
  response: CallResponse;
  remarks: string;
  followUpDate?: string;
  followUpStatus?: FollowUpStatus;
}

export interface ColdCallProspect {
  id: string;
  date: string; // YYYY-MM-DD
  companyName: string;
  contactPerson: string;
  designation: string;
  phoneNumber: string;
  whatsappNumber: string;
  industry: string;
  location: string;
  requirementNeed: string;
  callStatus: CallStatus;
  response: CallResponse;
  followUpDate?: string;
  followUpStatus: FollowUpStatus;
  priority: PriorityLevel;
  remarks: string;
  assignedChair?: string;
  assignedToEmail?: string;
  isConvertedToClient?: boolean;
  convertedClientId?: string;
  convertedAt?: string;
  callLogs?: ColdCallCallLog[];
  createdAt: string;
  updatedAt: string;
}

export interface ColdCallDropdownConfig {
  callStatuses: string[];
  responses: string[];
  followUpStatuses: string[];
  priorities: string[];
  industries: string[];
}

// =============================================================================
// ACTIVITY AUDIT LOG TYPES
// =============================================================================
export type AuditActionType = 
  | 'CREATE' 
  | 'UPDATE' 
  | 'DELETE' 
  | 'RESTORE' 
  | 'PERMANENT_DELETE' 
  | 'STATUS_CHANGE' 
  | 'ROLE_CHANGE' 
  | 'CONVERT'
  | 'DISPATCH'
  | 'EXPORT'
  | 'LOGIN';

export type AuditModule = 
  | 'Cold Calls' 
  | 'Clients' 
  | 'Projects' 
  | 'Deliverables' 
  | 'Tasks' 
  | 'Finance' 
  | 'Invoices'
  | 'Expenses'
  | 'Transactions'
  | 'Investments'
  | 'Meetings' 
  | 'Documents'
  | 'Recycle Bin' 
  | 'Admin'
  | 'Roles'
  | 'Employees'
  | 'Settings'
  | 'Backups'
  | 'System';

// =============================================================================
// PDF DOCUMENTS, AGREEMENTS & SOPS
// =============================================================================
export type DocumentCategory = 'Invoice' | 'Agreement' | 'SOP' | 'Other';

export interface CompanyDocument {
  id: string;
  title: string;
  category: DocumentCategory;
  fileName: string;
  fileSize: string;
  fileUrl?: string;
  fileType: string;
  clientId?: string;
  clientName?: string;
  projectId?: string;
  projectTitle?: string;
  uploadedBy: string;
  uploadDate: string;
  version?: string;
  notes?: string;
  tags?: string[];
  assignedEmployeeIds?: string[];
  isArchived?: boolean;
}

export interface FieldChange {
  field: string;
  fieldName?: string;
  fieldLabel?: string;
  previousValue: any;
  newValue: any;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string; // ISO string
  userId: string;
  userName: string;
  userEmail: string;
  userRole: RoleType;
  actionType: AuditActionType;
  action?: AuditActionType;
  module: AuditModule;
  recordType?: string;
  recordId: string;
  recordName: string;
  description: string;
  fieldChanges?: FieldChange[];
  metadata?: Record<string, any>;
  ipAddress?: string;
}

// =============================================================================
// DELETE CONFIRMATION POPUP SYSTEM
// =============================================================================
export interface DeleteConfirmationConfig {
  isOpen?: boolean;
  title?: string;
  recordType: string;
  recordName: string;
  recordSubtitle?: string;
  recordId?: string;
  impactDetails?: string[];
  confirmLabel?: string;
  cancelLabel?: string;
  isPermanent?: boolean;
  onConfirm: () => void;
  onCancel?: () => void;
}



