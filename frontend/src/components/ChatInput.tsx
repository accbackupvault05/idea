import React, { useState, useRef } from 'react';
import styled from 'styled-components';
import { validateMessage, isEmergencyKeyword } from '../utils/helpers';

interface ChatInputProps {
  onSendMessage: (message: string) => void;
  isLoading: boolean;
  disabled?: boolean;
}

const InputContainer = styled.div`
  display: flex;
  align-items: flex-end;
  gap: 12px;
  padding: 16px;
  background-color: white;
  border-top: 1px solid #e9ecef;
  box-shadow: 0 -2px 10px rgba(0, 0, 0, 0.1);
`;

const InputWrapper = styled.div`
  flex: 1;
  position: relative;
`;

const TextArea = styled.textarea<{ hasError: boolean }>`
  width: 100%;
  min-height: 44px;
  max-height: 120px;
  padding: 12px 16px;
  border: 2px solid ${props => props.hasError ? '#dc3545' : '#e9ecef'};
  border-radius: 22px;
  font-size: 14px;
  font-family: inherit;
  resize: none;
  outline: none;
  transition: border-color 0.2s ease;
  
  &:focus {
    border-color: ${props => props.hasError ? '#dc3545' : '#007bff'};
  }
  
  &::placeholder {
    color: #6c757d;
  }
  
  &:disabled {
    background-color: #f8f9fa;
    cursor: not-allowed;
  }
`;

const SendButton = styled.button<{ isLoading: boolean }>`
  width: 44px;
  height: 44px;
  border: none;
  border-radius: 50%;
  background-color: #007bff;
  color: white;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  transition: all 0.2s ease;
  flex-shrink: 0;
  
  &:hover:not(:disabled) {
    background-color: #0056b3;
    transform: scale(1.05);
  }
  
  &:disabled {
    background-color: #6c757d;
    cursor: not-allowed;
    transform: none;
  }
  
  ${props => props.isLoading && `
    animation: pulse 1.5s infinite;
    
    @keyframes pulse {
      0% { opacity: 1; }
      50% { opacity: 0.5; }
      100% { opacity: 1; }
    }
  `}
`;

const ErrorMessage = styled.div`
  position: absolute;
  bottom: -20px;
  left: 16px;
  font-size: 12px;
  color: #dc3545;
`;

const EmergencyWarning = styled.div`
  position: absolute;
  bottom: -40px;
  left: 16px;
  right: 16px;
  background-color: #fff3cd;
  border: 1px solid #ffeaa7;
  border-radius: 8px;
  padding: 8px 12px;
  font-size: 12px;
  color: #856404;
  display: flex;
  align-items: center;
  gap: 8px;
  
  &::before {
    content: '⚠️';
    font-size: 14px;
  }
`;

const CharacterCount = styled.div<{ isNearLimit: boolean }>`
  position: absolute;
  bottom: 4px;
  right: 16px;
  font-size: 11px;
  color: ${props => props.isNearLimit ? '#dc3545' : '#6c757d'};
  pointer-events: none;
`;

const ChatInput: React.FC<ChatInputProps> = ({ onSendMessage, isLoading, disabled = false }) => {
  const [message, setMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [showEmergencyWarning, setShowEmergencyWarning] = useState(false);
  const textAreaRef = useRef<HTMLTextAreaElement>(null);

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value;
    setMessage(value);
    setError(null);
    
    // Check for emergency keywords
    setShowEmergencyWarning(isEmergencyKeyword(value));
    
    // Auto-resize textarea
    if (textAreaRef.current) {
      textAreaRef.current.style.height = 'auto';
      textAreaRef.current.style.height = `${textAreaRef.current.scrollHeight}px`;
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleSendMessage = () => {
    const validation = validateMessage(message);
    
    if (!validation.isValid) {
      setError(validation.error || 'Invalid message');
      return;
    }
    
    onSendMessage(message.trim());
    setMessage('');
    setError(null);
    setShowEmergencyWarning(false);
    
    // Reset textarea height
    if (textAreaRef.current) {
      textAreaRef.current.style.height = 'auto';
    }
  };

  const isNearCharacterLimit = message.length > 800;
  const canSend = message.trim().length > 0 && !isLoading && !disabled;

  return (
    <InputContainer>
      <InputWrapper>
        <TextArea
          ref={textAreaRef}
          value={message}
          onChange={handleInputChange}
          onKeyPress={handleKeyPress}
          placeholder={disabled ? "Chat is disabled" : "Type your health question here..."}
          disabled={disabled || isLoading}
          hasError={!!error}
          maxLength={1000}
        />
        
        {isNearCharacterLimit && (
          <CharacterCount isNearLimit={message.length > 900}>
            {message.length}/1000
          </CharacterCount>
        )}
        
        {error && <ErrorMessage>{error}</ErrorMessage>}
        
        {showEmergencyWarning && (
          <EmergencyWarning>
            If this is a medical emergency, please call emergency services immediately (911 in the US) or go to the nearest emergency room.
          </EmergencyWarning>
        )}
      </InputWrapper>
      
      <SendButton
        onClick={handleSendMessage}
        disabled={!canSend}
        isLoading={isLoading}
        title={isLoading ? "Sending..." : "Send message"}
      >
        {isLoading ? '⏳' : '➤'}
      </SendButton>
    </InputContainer>
  );
};

export default ChatInput;