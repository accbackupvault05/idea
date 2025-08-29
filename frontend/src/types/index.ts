export interface ChatMessage {
  id: string;
  session_id: string;
  message: string;
  is_user: boolean;
  timestamp: string;
  source_pages?: number[];
  confidence_score?: number;
}

export interface ChatRequest {
  message: string;
  session_id: string;
  patient_age?: number;
}

export interface ChatResponse {
  message: string;
  source_pages?: number[];
  confidence_score?: number;
  is_from_pdf: boolean;
  disclaimer?: string;
  timestamp: string;
}

export interface SessionResponse {
  session_id: string;
  created_at: string;
  patient_age?: number;
}

export interface SessionCreate {
  patient_age?: number;
}

export interface ApiError {
  error: string;
  detail?: string;
  timestamp: string;
}

export interface HealthCheck {
  status: string;
  timestamp: string;
  version: string;
}

export interface AppState {
  sessionId: string | null;
  messages: ChatMessage[];
  isLoading: boolean;
  error: string | null;
  patientAge: number | null;
  isConnected: boolean;
}