import type { Message } from "@/types/chat";

export type SourceStatus = "pending" | "processing" | "ready" | "failed";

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
  video_id: string;
  url: string;
  title: string;
  language_code: string | null;
  status: SourceStatus;
  error_message: string | null;
  /** Whether questions use this video. The backend selects each one when it becomes ready, 10 at most. */
  is_selected: boolean;
  created_at: string;
  updated_at: string;
}

/** Matches backend `build_citations` (`app/services/notebook_chat_service.py`). */
export interface Citation {
  number: number;
  source_id: string;
  title: string;
  start_seconds: number;
  url: string;
  text: string;
}

export type NotebookMessage = Message & { citations?: Citation[] };
