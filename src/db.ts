import Dexie, { type Table } from 'dexie';
import type { EntityBase, Id } from './core';

export interface Workspace extends EntityBase {
  name: string;
  icon: string;
  onboardingCompletedAt: number | null;
}

export interface Area extends EntityBase {
  name: string;
  icon: string | null;
  color: string | null;
  description: string | null;
  orderIndex: string;
  archivedAt: number | null;
}

export type PageKind = 'doc' | 'note' | 'dashboard';

export interface Page extends EntityBase {
  areaId: Id | null;
  parentPageId: Id | null;
  kind: PageKind;
  title: string;
  icon: string | null;
  description: string | null;
  orderIndex: string;
  isFavorite: boolean;
  isPinned: boolean;
  archivedAt: number | null;
  blockCount: number;
}

export interface BlockData {
  text?: string;
  level?: number;
  checked?: boolean;
  tone?: 'info' | 'success' | 'warning';
  language?: string;
}

export type BlockType = 'paragraph' | 'heading' | 'checklist' | 'callout' | 'quote' | 'code' | 'divider';

export interface Block extends EntityBase {
  pageId: Id;
  parentBlockId: Id | null;
  type: BlockType;
  orderIndex: string;
  data: BlockData;
  collapsed: boolean;
}

export type TaskStatus = 'inbox' | 'todo' | 'doing' | 'blocked' | 'done' | 'cancelled';
export type Priority = 'none' | 'low' | 'medium' | 'high' | 'urgent';

export interface Task extends EntityBase {
  title: string;
  description: string;
  status: TaskStatus;
  priority: Priority;
  dueDateKey: string | null;
  startDateKey: string | null;
  completedAt: number | null;
  projectId: Id | null;
  areaId: Id | null;
  goalId: Id | null;
  parentTaskId: Id | null;
  orderIndex: string;
  estimateMinutes: number | null;
}

export type ProjectStatus = 'planned' | 'active' | 'paused' | 'done' | 'archived';

export interface Project extends EntityBase {
  name: string;
  description: string;
  status: ProjectStatus;
  priority: Priority;
  areaId: Id | null;
  goalId: Id | null;
  startDateKey: string | null;
  dueDateKey: string | null;
  progressMode: 'tasks' | 'manual';
  manualProgress: number | null;
  orderIndex: string;
}

export interface Goal extends EntityBase {
  title: string;
  description: string;
  category: string | null;
  status: 'active' | 'paused' | 'achieved' | 'missed' | 'archived';
  areaId: Id | null;
  dueDateKey: string | null;
  progressMode: 'manual' | 'tasks' | 'projects';
  targetValue: number | null;
  currentValue: number | null;
  unit: string | null;
  orderIndex: string;
}

export interface Habit extends EntityBase {
  name: string;
  icon: string | null;
  color: string | null;
  areaId: Id | null;
  cadence: 'daily' | 'weekly';
  targetPerPeriod: number;
  startDateKey: string;
  archivedAt: number | null;
}

export interface HabitEntry extends EntityBase {
  habitId: Id;
  dateKey: string;
  value: number;
  note: string | null;
}

export interface CalendarEvent extends EntityBase {
  title: string;
  description: string;
  dateKey: string;
  startTime: string | null;
  endTime: string | null;
  allDay: boolean;
  areaId: Id | null;
  location: string | null;
}

export interface FinanceAccount extends EntityBase {
  name: string;
  type: 'checking' | 'savings' | 'cash' | 'credit' | 'investment' | 'other';
  currency: string;
  openingBalanceMinor: number;
  archivedAt: number | null;
}

export interface FinanceCategory extends EntityBase {
  name: string;
  kind: 'income' | 'expense';
  color: string | null;
}

export interface FinanceTransaction extends EntityBase {
  accountId: Id;
  categoryId: Id | null;
  kind: 'income' | 'expense' | 'transfer';
  amountMinor: number;
  currency: string;
  dateKey: string;
  description: string;
  tags: string[];
}

export interface Budget extends EntityBase {
  categoryId: Id;
  monthKey: string;
  amountMinor: number;
  currency: string;
}

export interface StudySubject extends EntityBase {
  name: string;
  color: string | null;
  areaId: Id | null;
  targetMinutesPerWeek: number | null;
  archivedAt: number | null;
}

export interface StudySession extends EntityBase {
  subjectId: Id;
  startAt: number;
  minutes: number;
  topic: string | null;
  notes: string | null;
}

export interface FocusSession extends EntityBase {
  mode: 'work' | 'study' | 'break';
  startedAt: number;
  endedAt: number | null;
  plannedMinutes: number;
  actualMinutes: number | null;
  taskId: Id | null;
  studySessionId: Id | null;
  interruptions: number;
}

export interface Tag extends EntityBase {
  name: string;
  color: string | null;
}

export interface EntityTag {
  id: string;
  entityType: string;
  entityId: Id;
  tagId: Id;
}

export interface EntityLink extends EntityBase {
  fromType: string;
  fromId: Id;
  toType: string;
  toId: Id;
  kind: 'related' | 'mentions' | 'derived-from';
}

export interface FileAsset extends EntityBase {
  name: string;
  mime: string;
  size: number;
  folderId: Id | null;
  dataUrl: string | null;
}

export interface PropertyDef {
  id: Id;
  name: string;
  type: 'text' | 'number' | 'select' | 'date' | 'checkbox';
  options: string[];
}

export interface DatabaseDef extends EntityBase {
  name: string;
  icon: string | null;
  description: string;
  properties: PropertyDef[];
  archivedAt: number | null;
}

export interface DbRecord extends EntityBase {
  databaseId: Id;
  values: Record<string, string>;
  orderIndex: string;
  archivedAt: number | null;
}

export interface TemplateDef extends EntityBase {
  name: string;
  description: string;
  category: string;
  payload: unknown;
}

export interface Automation extends EntityBase {
  name: string;
  description: string;
  enabled: boolean;
  trigger: string;
  actions: string[];
  lastRunAt: number | null;
  failureCount: number;
}

export interface Setting {
  key: string;
  value: unknown;
}

export interface ChangeLogEntry {
  id: string;
  entityType: string;
  entityId: string;
  op: 'create' | 'update' | 'delete' | 'restore';
  rev: number;
  at: number;
  deviceId: string;
  fieldMask: string[];
}

export interface UsageEvent {
  id: string;
  type: string;
  at: number;
  dimension: string | null;
  sessionId: string;
  durationMs: number | null;
}

export interface Finding {
  ruleId: string;
  severity: 'info' | 'attention' | 'warning';
  title: string;
  detail: string;
  evidence: { metric: string; value: number | string; window: string; sampleSize: number; threshold: string }[];
}

export interface ReportMetrics {
  tasksOpen: number;
  tasksCompleted: number;
  tasksOverdue: number;
  projectsActive: number;
  projectsStale: number;
  goalsActive: number;
  habitsActive: number;
  habitCheckIns: number;
  financeExpenseMinor: number;
  studyMinutes: number;
  pagesCreated: number;
  sampleSize: number;
}

export interface WeeklyReport extends EntityBase {
  periodId: string;
  periodStart: string;
  periodEnd: string;
  generatedAt: number;
  status: 'local' | 'enriched' | 'failed';
  metrics: ReportMetrics;
  findings: Finding[];
  narrative: string;
}

export interface Recommendation extends EntityBase {
  reportId: Id | null;
  title: string;
  problem: string;
  evidence: string;
  rationale: string;
  impact: 'low' | 'medium' | 'high';
  difficulty: 'low' | 'medium' | 'high';
  status: 'pending' | 'approved' | 'rejected' | 'applied';
}

export interface AiConversation extends EntityBase {
  title: string;
  scope: string;
}

export interface AiMessage extends EntityBase {
  conversationId: Id;
  role: 'user' | 'assistant' | 'system';
  content: string;
  model: string | null;
}

export interface Notification extends EntityBase {
  category: string;
  title: string;
  body: string;
  readAt: number | null;
  link: string | null;
  dedupeKey: string;
}

export interface LifeEvent extends EntityBase {
  title: string;
  description: string;
  dateKey: string;
  kind: 'milestone' | 'achievement' | 'memory' | 'event';
}

export class PersonalDb extends Dexie {
  workspaces!: Table<Workspace, string>;
  areas!: Table<Area, string>;
  pages!: Table<Page, string>;
  blocks!: Table<Block, string>;
  tasks!: Table<Task, string>;
  projects!: Table<Project, string>;
  goals!: Table<Goal, string>;
  habits!: Table<Habit, string>;
  habitEntries!: Table<HabitEntry, string>;
  events!: Table<CalendarEvent, string>;
  financeAccounts!: Table<FinanceAccount, string>;
  financeCategories!: Table<FinanceCategory, string>;
  financeTransactions!: Table<FinanceTransaction, string>;
  budgets!: Table<Budget, string>;
  studySubjects!: Table<StudySubject, string>;
  studySessions!: Table<StudySession, string>;
  focusSessions!: Table<FocusSession, string>;
  tags!: Table<Tag, string>;
  entityTags!: Table<EntityTag, string>;
  entityLinks!: Table<EntityLink, string>;
  files!: Table<FileAsset, string>;
  databases!: Table<DatabaseDef, string>;
  dbRecords!: Table<DbRecord, string>;
  templates!: Table<TemplateDef, string>;
  automations!: Table<Automation, string>;
  settings!: Table<Setting, string>;
  changeLog!: Table<ChangeLogEntry, string>;
  usageEvents!: Table<UsageEvent, string>;
  reports!: Table<WeeklyReport, string>;
  recommendations!: Table<Recommendation, string>;
  aiConversations!: Table<AiConversation, string>;
  aiMessages!: Table<AiMessage, string>;
  notifications!: Table<Notification, string>;
  lifeEvents!: Table<LifeEvent, string>;

  constructor() {
    super('personal-os');
    // v1 had bad index declarations for reports/notifications (&periodId duplicated in index list).
    // v2 fixes schema; no data transform needed.
    this.version(1).stores({
      workspaces: 'id',
      areas: 'id, orderIndex, archivedAt, name',
      pages: 'id, areaId, parentPageId, kind, orderIndex, isFavorite, archivedAt, updatedAt',
      blocks: 'id, pageId, parentBlockId, type, [pageId+orderIndex]',
      tasks: 'id, status, priority, projectId, areaId, goalId, dueDateKey, updatedAt, [status+dueDateKey]',
      projects: 'id, status, areaId, dueDateKey, updatedAt',
      goals: 'id, status, areaId, dueDateKey',
      habits: 'id, archivedAt, areaId',
      habitEntries: 'id, habitId, dateKey, &[habitId+dateKey]',
      events: 'id, dateKey, startTime, areaId',
      financeAccounts: 'id, archivedAt',
      financeCategories: 'id, kind',
      financeTransactions: 'id, accountId, categoryId, kind, dateKey, [dateKey+kind]',
      budgets: 'id, categoryId, monthKey, &[categoryId+monthKey]',
      studySubjects: 'id, archivedAt',
      studySessions: 'id, subjectId, startAt',
      focusSessions: 'id, startedAt',
      tags: 'id, &name',
      entityTags: 'id, tagId, [entityType+entityId]',
      entityLinks: 'id, fromType, fromId, toType, toId',
      files: 'id, name',
      databases: 'id, archivedAt, updatedAt',
      dbRecords: 'id, databaseId, orderIndex',
      templates: 'id, category',
      automations: 'id, enabled',
      settings: 'key',
      changeLog: 'id, entityType, entityId, at',
      usageEvents: 'id, type, at, [type+at]',
      reports: 'id, generatedAt, &periodId',
      recommendations: 'id, reportId, status',
      aiConversations: 'id, updatedAt',
      aiMessages: 'id, conversationId, createdAt',
      notifications: 'id, readAt, &dedupeKey',
      lifeEvents: 'id, dateKey',
    });
    this.version(2).stores({
      reports: 'id, generatedAt, &periodId',
      notifications: 'id, readAt, &dedupeKey',
    });
  }
}

export const db = new PersonalDb();
