export type PlanItemType = 'Note' | 'TodoList';

export interface ChecklistItem {
  text: string;
  done: boolean;
}

export interface PlanItem {
  id: string;
  title: string;
  type: PlanItemType;
  content?: string;
  checklist?: ChecklistItem[];
  color?: string;
  isPinned: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreatePlanItemRequest {
  title: string;
  type: PlanItemType;
  content?: string;
  checklist?: ChecklistItem[];
  color?: string;
  isPinned?: boolean;
}

export interface UpdatePlanItemRequest {
  title: string;
  type: PlanItemType;
  content?: string;
  checklist?: ChecklistItem[];
  color?: string;
  isPinned: boolean;
}
