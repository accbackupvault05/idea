// Local storage utilities for session persistence

export class StorageService {
  private static readonly SESSION_KEY = 'healthcare_chatbot_session';
  private static readonly PATIENT_AGE_KEY = 'healthcare_chatbot_patient_age';
  private static readonly MESSAGES_KEY = 'healthcare_chatbot_messages';

  // Session ID management
  static saveSessionId(sessionId: string): void {
    try {
      localStorage.setItem(this.SESSION_KEY, sessionId);
    } catch (error) {
      console.warn('Failed to save session ID to localStorage:', error);
    }
  }

  static getSessionId(): string | null {
    try {
      return localStorage.getItem(this.SESSION_KEY);
    } catch (error) {
      console.warn('Failed to get session ID from localStorage:', error);
      return null;
    }
  }

  static clearSessionId(): void {
    try {
      localStorage.removeItem(this.SESSION_KEY);
    } catch (error) {
      console.warn('Failed to clear session ID from localStorage:', error);
    }
  }

  // Patient age management
  static savePatientAge(age: number): void {
    try {
      localStorage.setItem(this.PATIENT_AGE_KEY, age.toString());
    } catch (error) {
      console.warn('Failed to save patient age to localStorage:', error);
    }
  }

  static getPatientAge(): number | null {
    try {
      const age = localStorage.getItem(this.PATIENT_AGE_KEY);
      return age ? parseInt(age, 10) : null;
    } catch (error) {
      console.warn('Failed to get patient age from localStorage:', error);
      return null;
    }
  }

  static clearPatientAge(): void {
    try {
      localStorage.removeItem(this.PATIENT_AGE_KEY);
    } catch (error) {
      console.warn('Failed to clear patient age from localStorage:', error);
    }
  }

  // Messages cache (for offline viewing)
  static saveMessages(sessionId: string, messages: any[]): void {
    try {
      const messagesData = {
        sessionId,
        messages,
        timestamp: Date.now(),
      };
      localStorage.setItem(this.MESSAGES_KEY, JSON.stringify(messagesData));
    } catch (error) {
      console.warn('Failed to save messages to localStorage:', error);
    }
  }

  static getMessages(sessionId: string): any[] | null {
    try {
      const data = localStorage.getItem(this.MESSAGES_KEY);
      if (!data) return null;

      const messagesData = JSON.parse(data);
      
      // Check if messages are for the current session and not too old (24 hours)
      if (
        messagesData.sessionId === sessionId &&
        Date.now() - messagesData.timestamp < 24 * 60 * 60 * 1000
      ) {
        return messagesData.messages;
      }
      
      return null;
    } catch (error) {
      console.warn('Failed to get messages from localStorage:', error);
      return null;
    }
  }

  static clearMessages(): void {
    try {
      localStorage.removeItem(this.MESSAGES_KEY);
    } catch (error) {
      console.warn('Failed to clear messages from localStorage:', error);
    }
  }

  // Clear all stored data
  static clearAll(): void {
    this.clearSessionId();
    this.clearPatientAge();
    this.clearMessages();
  }

  // Check if localStorage is available
  static isAvailable(): boolean {
    try {
      const test = '__localStorage_test__';
      localStorage.setItem(test, test);
      localStorage.removeItem(test);
      return true;
    } catch {
      return false;
    }
  }
}

export default StorageService;