export type ScheduleSourceType = 'Task' | 'Video' | 'Book' | 'Rest' | 'DeepWork';

export interface AiScheduleSlot {
  startTime: string;
  endTime: string;
  title: string;
  description: string;
  sourceId: string | null;
  sourceType: ScheduleSourceType;
}

export interface AiScheduleResponse {
  slots: AiScheduleSlot[];
  aiCommentary: string;
}
