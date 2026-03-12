export enum BookStatus {
  WantToRead = 0,
  Reading = 1,
  Finished = 2
}

export interface Book {
  id: string;
  title: string;
  author: string;
  status: BookStatus;
  requiredEnergyLevel: number;
  currentChapter?: string;
}

export interface CreateBookRequest {
  title: string;
  author: string;
  status: BookStatus;
  requiredEnergyLevel: number;
}

export interface UpdateBookRequest {
  title: string;
  author: string;
  status: BookStatus;
  requiredEnergyLevel: number;
  currentChapter?: string;
}

export interface BookInsight {
  id: string;
  bookId: string;
  chapterReference: string;
  content: string;
  createdAt: string;
}
