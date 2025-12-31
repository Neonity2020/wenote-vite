export interface Folder {
  id: string;
  name: string;
  isExpanded: boolean;
}

export interface Note {
  id: string;
  title: string;
  content: string; // HTML content
  updatedAt: number;
  folderId?: string; // Optional reference to a folder
  hasCustomTitle?: boolean; // If true, auto-title generation is disabled
}

export interface AiResponse {
  text: string;
  error?: string;
}

export enum EditorMode {
  EDIT = 'EDIT',
  PREVIEW = 'PREVIEW'
}