// Utility functions for the healthcare chatbot

export const formatTimestamp = (timestamp: string): string => {
  try {
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { 
      hour: '2-digit', 
      minute: '2-digit',
      hour12: true 
    });
  } catch (error) {
    return '';
  }
};

export const formatDate = (timestamp: string): string => {
  try {
    const date = new Date(timestamp);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) {
      return 'Today';
    } else if (date.toDateString() === yesterday.toDateString()) {
      return 'Yesterday';
    } else {
      return date.toLocaleDateString();
    }
  } catch (error) {
    return '';
  }
};

export const validateAge = (age: string): { isValid: boolean; error?: string } => {
  const numAge = parseInt(age, 10);
  
  if (isNaN(numAge)) {
    return { isValid: false, error: 'Please enter a valid number' };
  }
  
  if (numAge < 0) {
    return { isValid: false, error: 'Age cannot be negative' };
  }
  
  if (numAge > 150) {
    return { isValid: false, error: 'Please enter a realistic age' };
  }
  
  return { isValid: true };
};

export const validateMessage = (message: string): { isValid: boolean; error?: string } => {
  if (!message.trim()) {
    return { isValid: false, error: 'Message cannot be empty' };
  }
  
  if (message.length > 1000) {
    return { isValid: false, error: 'Message is too long (max 1000 characters)' };
  }
  
  return { isValid: true };
};

export const truncateText = (text: string, maxLength: number): string => {
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength) + '...';
};

export const formatSourcePages = (pages?: number[]): string => {
  if (!pages || pages.length === 0) return '';
  
  const sortedPages = [...pages].sort((a, b) => a - b);
  
  if (sortedPages.length === 1) {
    return `Page ${sortedPages[0]}`;
  } else if (sortedPages.length === 2) {
    return `Pages ${sortedPages[0]} and ${sortedPages[1]}`;
  } else {
    const lastPage = sortedPages.pop();
    return `Pages ${sortedPages.join(', ')}, and ${lastPage}`;
  }
};

export const getConfidenceColor = (score?: number): string => {
  if (!score) return '#6b7280'; // gray
  
  if (score >= 0.8) return '#10b981'; // green
  if (score >= 0.6) return '#f59e0b'; // yellow
  return '#ef4444'; // red
};

export const getConfidenceText = (score?: number): string => {
  if (!score) return 'Unknown confidence';
  
  if (score >= 0.8) return 'High confidence';
  if (score >= 0.6) return 'Medium confidence';
  return 'Low confidence';
};

export const isEmergencyKeyword = (message: string): boolean => {
  const emergencyKeywords = [
    'emergency', 'urgent', 'severe', 'chest pain', 'difficulty breathing',
    'heart attack', 'stroke', 'bleeding', 'unconscious', 'overdose',
    'suicide', 'allergic reaction', 'can\'t breathe', 'choking'
  ];
  
  const lowerMessage = message.toLowerCase();
  return emergencyKeywords.some(keyword => lowerMessage.includes(keyword));
};

export const generateSessionId = (): string => {
  return Math.random().toString(36).substring(2) + Date.now().toString(36);
};

export const debounce = <T extends (...args: any[]) => any>(
  func: T,
  wait: number
): ((...args: Parameters<T>) => void) => {
  let timeout: NodeJS.Timeout;
  
  return (...args: Parameters<T>) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
};

export const scrollToBottom = (element: HTMLElement | null): void => {
  if (element) {
    element.scrollTop = element.scrollHeight;
  }
};

export const copyToClipboard = async (text: string): Promise<boolean> => {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    } else {
      // Fallback for older browsers
      const textArea = document.createElement('textarea');
      textArea.value = text;
      textArea.style.position = 'fixed';
      textArea.style.left = '-999999px';
      textArea.style.top = '-999999px';
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      const result = document.execCommand('copy');
      textArea.remove();
      return result;
    }
  } catch (error) {
    console.error('Failed to copy text:', error);
    return false;
  }
};