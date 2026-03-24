export interface CalendarEvent {
  id: string;
  summary: string;
  description: string;
  start: string;
  end: string;
  htmlLink: string;
}

export interface UpdateEventRequest {
  summary: string;
  description: string;
  start: string;
  end: string;
}
