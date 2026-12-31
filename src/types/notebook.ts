import type { Message } from "@/types/chat";

export type SourceStatus = "pending" | "processing" | "ready" | "failed";
export type SourceType = "youtube" | "pdf";

/** Matches backend `NotebookRead` schema (`app/schemas/notebook.py`). */
export interface Notebook {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
}

/** Matches backend `SourceRead` schema (`app/schemas/notebook.py`). */
export interface NotebookSource {
  id: string;
  notebook_id: string;
  source_type: SourceType;
  video_id: string | null;
  url: string | null;
  file_size: number | null;
  page_count: number | null;
  title: string;
  language_code: string | null;
  status: SourceStatus;
  error_message: string | null;
  /** Whether questions use this source. The backend selects each one when it becomes ready, 10 at most. */
  is_selected: boolean;
  created_at: string;
  updated_at: string;
}

/** Matches backend `SourceUrlRead` schema (`app/schemas/notebook.py`). */
export interface NotebookSourceUrl {
  url: string;
  title: string;
  page_count: number | null;
}

/** Matches backend `HighlightRect` (`app/services/pdf_service.py`). */
export interface HighlightRect {
  page: number;
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Matches backend `build_citations` (`app/services/notebook_chat_service.py`). */
export interface Citation {
  number: number;
  source_id: string;
  source_type: SourceType;
  title: string;
  start_seconds: number | null;
  page_number: number | null;
  highlights: HighlightRect[] | null;
  url: string | null;
  text: string;
}

export type NotebookMessage = Message & { citations?: Citation[] };
