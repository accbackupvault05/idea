import axios, { AxiosResponse } from 'axios';
import {
  ChatRequest,
  ChatResponse,
  SessionCreate,
  SessionResponse,
  ChatMessage,
  HealthCheck,
  ApiError
} from '../types';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:12000';

// Create axios instance with default config
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor for logging
apiClient.interceptors.request.use(
  (config) => {
    console.log(`API Request: ${config.method?.toUpperCase()} ${config.url}`);
    return config;
  },
  (error) => {
    console.error('API Request Error:', error);
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
apiClient.interceptors.response.use(
  (response) => {
    console.log(`API Response: ${response.status} ${response.config.url}`);
    return response;
  },
  (error) => {
    console.error('API Response Error:', error.response?.data || error.message);
    
    // Handle network errors
    if (!error.response) {
      throw new Error('Network error - please check your connection');
    }
    
    // Handle API errors
    const apiError: ApiError = error.response.data;
    throw new Error(apiError.detail || apiError.error || 'An error occurred');
  }
);

export class ApiService {
  // Health check
  static async healthCheck(): Promise<HealthCheck> {
    const response: AxiosResponse<HealthCheck> = await apiClient.get('/health');
    return response.data;
  }

  // Session management
  static async createSession(sessionData: SessionCreate): Promise<SessionResponse> {
    const response: AxiosResponse<SessionResponse> = await apiClient.post('/chat/session', sessionData);
    return response.data;
  }

  static async getSessionInfo(sessionId: string): Promise<any> {
    const response = await apiClient.get(`/chat/session/${sessionId}`);
    return response.data;
  }

  static async updatePatientAge(sessionId: string, patientAge: number): Promise<any> {
    const response = await apiClient.put(`/chat/session/${sessionId}/age`, { patient_age: patientAge });
    return response.data;
  }

  static async deleteSession(sessionId: string): Promise<any> {
    const response = await apiClient.delete(`/chat/session/${sessionId}`);
    return response.data;
  }

  // Chat functionality
  static async sendMessage(chatRequest: ChatRequest): Promise<ChatResponse> {
    const response: AxiosResponse<ChatResponse> = await apiClient.post('/chat/message', chatRequest);
    return response.data;
  }

  static async getChatHistory(sessionId: string, limit: number = 50): Promise<ChatMessage[]> {
    const response: AxiosResponse<ChatMessage[]> = await apiClient.get(
      `/chat/history/${sessionId}?limit=${limit}`
    );
    return response.data;
  }

  // PDF management (for admin/testing purposes)
  static async uploadPDF(file: File): Promise<any> {
    const formData = new FormData();
    formData.append('file', file);
    
    const response = await apiClient.post('/pdf/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  }

  static async listUploadedFiles(): Promise<any> {
    const response = await apiClient.get('/pdf/list');
    return response.data;
  }

  static async searchDocuments(query: string, topK: number = 5, minSimilarity: number = 0.3): Promise<any> {
    const response = await apiClient.post('/pdf/search', {
      query,
      top_k: topK,
      min_similarity: minSimilarity,
    });
    return response.data;
  }

  // Statistics
  static async getChatStats(): Promise<any> {
    const response = await apiClient.get('/chat/stats');
    return response.data;
  }

  static async getPDFStats(): Promise<any> {
    const response = await apiClient.get('/pdf/stats');
    return response.data;
  }
}

export default ApiService;