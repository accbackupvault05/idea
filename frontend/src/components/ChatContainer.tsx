import React, { useState, useEffect, useRef } from 'react';
import styled from 'styled-components';
import ChatMessage from './ChatMessage';
import ChatInput from './ChatInput';
import AgePrompt from './AgePrompt';
import { ChatMessage as ChatMessageType, ChatRequest, AppState } from '../types';
import { ApiService } from '../services/api';
import { StorageService } from '../utils/storage';
import { scrollToBottom } from '../utils/helpers';

const Container = styled.div`
  display: flex;
  flex-direction: column;
  height: 100vh;
  max-width: 800px;
  margin: 0 auto;
  background-color: white;
  box-shadow: 0 0 20px rgba(0, 0, 0, 0.1);
`;

const Header = styled.div`
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  padding: 20px;
  text-align: center;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
`;

const Title = styled.h1`
  margin: 0;
  font-size: 24px;
  font-weight: 600;
`;

const Subtitle = styled.p`
  margin: 8px 0 0 0;
  opacity: 0.9;
  font-size: 14px;
`;

const MessagesContainer = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: 20px;
  background-color: #f8f9fa;
  scroll-behavior: smooth;
`;

const LoadingIndicator = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  color: #6c757d;
  font-style: italic;
`;

const ErrorMessage = styled.div`
  background-color: #f8d7da;
  color: #721c24;
  padding: 12px 16px;
  margin: 16px 20px;
  border-radius: 8px;
  border: 1px solid #f5c6cb;
  display: flex;
  align-items: center;
  gap: 8px;
  
  &::before {
    content: '⚠️';
    font-size: 16px;
  }
`;

const ConnectionStatus = styled.div<{ isConnected: boolean }>`
  background-color: ${props => props.isConnected ? '#d4edda' : '#f8d7da'};
  color: ${props => props.isConnected ? '#155724' : '#721c24'};
  padding: 8px 16px;
  text-align: center;
  font-size: 12px;
  border-bottom: 1px solid ${props => props.isConnected ? '#c3e6cb' : '#f5c6cb'};
`;

const WelcomeMessage = styled.div`
  background-color: white;
  border-radius: 12px;
  padding: 20px;
  margin-bottom: 20px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  border-left: 4px solid #007bff;
`;

const DisclaimerBanner = styled.div`
  background-color: #fff3cd;
  color: #856404;
  padding: 12px 20px;
  text-align: center;
  font-size: 12px;
  border-bottom: 1px solid #ffeaa7;
  line-height: 1.4;
`;

const ChatContainer: React.FC = () => {
  const [appState, setAppState] = useState<AppState>({
    sessionId: null,
    messages: [],
    isLoading: false,
    error: null,
    patientAge: null,
    isConnected: true
  });

  const [showAgePrompt, setShowAgePrompt] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);

  // Initialize session on component mount
  useEffect(() => {
    initializeSession();
    checkConnection();
  }, []);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    scrollToBottom(messagesContainerRef.current);
  }, [appState.messages]);

  const initializeSession = async () => {
    try {
      setAppState(prev => ({ ...prev, isLoading: true, error: null }));

      // Try to restore existing session
      const savedSessionId = StorageService.getSessionId();
      const savedAge = StorageService.getPatientAge();

      if (savedSessionId) {
        try {
          // Verify session is still valid
          await ApiService.getSessionInfo(savedSessionId);
          
          // Load cached messages
          const cachedMessages = StorageService.getMessages(savedSessionId);
          
          setAppState(prev => ({
            ...prev,
            sessionId: savedSessionId,
            patientAge: savedAge,
            messages: cachedMessages || [],
            isLoading: false
          }));

          // If no cached messages, load from server
          if (!cachedMessages || cachedMessages.length === 0) {
            const messages = await ApiService.getChatHistory(savedSessionId, 50);
            setAppState(prev => ({ ...prev, messages }));
            StorageService.saveMessages(savedSessionId, messages);
          }

          return;
        } catch (error) {
          // Session expired or invalid, create new one
          StorageService.clearAll();
        }
      }

      // Create new session
      const sessionResponse = await ApiService.createSession({});
      const messages = await ApiService.getChatHistory(sessionResponse.session_id, 50);

      setAppState(prev => ({
        ...prev,
        sessionId: sessionResponse.session_id,
        messages,
        isLoading: false
      }));

      StorageService.saveSessionId(sessionResponse.session_id);
      StorageService.saveMessages(sessionResponse.session_id, messages);

      // Show age prompt for new sessions
      if (!savedAge) {
        setTimeout(() => setShowAgePrompt(true), 1000);
      }

    } catch (error) {
      console.error('Failed to initialize session:', error);
      setAppState(prev => ({
        ...prev,
        error: 'Failed to connect to the healthcare assistant. Please refresh the page.',
        isLoading: false,
        isConnected: false
      }));
    }
  };

  const checkConnection = async () => {
    try {
      await ApiService.healthCheck();
      setAppState(prev => ({ ...prev, isConnected: true }));
    } catch (error) {
      setAppState(prev => ({ ...prev, isConnected: false }));
    }
  };

  const handleSendMessage = async (message: string) => {
    if (!appState.sessionId || appState.isLoading) return;

    try {
      setAppState(prev => ({ ...prev, isLoading: true, error: null }));

      const chatRequest: ChatRequest = {
        message,
        session_id: appState.sessionId,
        patient_age: appState.patientAge || undefined
      };

      const response = await ApiService.sendMessage(chatRequest);

      // Create user message
      const userMessage: ChatMessageType = {
        id: Date.now().toString(),
        session_id: appState.sessionId,
        message,
        is_user: true,
        timestamp: new Date().toISOString()
      };

      // Create bot response message
      const botMessage: ChatMessageType = {
        id: (Date.now() + 1).toString(),
        session_id: appState.sessionId,
        message: response.message,
        is_user: false,
        timestamp: response.timestamp,
        source_pages: response.source_pages,
        confidence_score: response.confidence_score
      };

      const newMessages = [...appState.messages, userMessage, botMessage];

      setAppState(prev => ({
        ...prev,
        messages: newMessages,
        isLoading: false,
        isConnected: true
      }));

      // Cache messages
      StorageService.saveMessages(appState.sessionId, newMessages);

    } catch (error) {
      console.error('Failed to send message:', error);
      setAppState(prev => ({
        ...prev,
        error: error instanceof Error ? error.message : 'Failed to send message',
        isLoading: false,
        isConnected: false
      }));
    }
  };

  const handleAgeSubmit = async (age: number) => {
    if (!appState.sessionId) return;

    try {
      await ApiService.updatePatientAge(appState.sessionId, age);
      
      setAppState(prev => ({ ...prev, patientAge: age }));
      StorageService.savePatientAge(age);
      setShowAgePrompt(false);

    } catch (error) {
      console.error('Failed to update age:', error);
      setAppState(prev => ({
        ...prev,
        error: 'Failed to update age information'
      }));
    }
  };

  const handleSkipAge = () => {
    setShowAgePrompt(false);
  };

  const clearError = () => {
    setAppState(prev => ({ ...prev, error: null }));
  };

  return (
    <Container>
      <Header>
        <Title>🏥 Healthcare Assistant</Title>
        <Subtitle>
          AI-powered medical information and guidance
          {appState.patientAge && ` • Patient Age: ${appState.patientAge}`}
        </Subtitle>
      </Header>

      <DisclaimerBanner>
        ⚠️ This chatbot provides general health information only and should not replace professional medical advice. 
        Always consult with healthcare professionals for medical concerns.
      </DisclaimerBanner>

      {!appState.isConnected && (
        <ConnectionStatus isConnected={false}>
          Connection lost. Trying to reconnect...
        </ConnectionStatus>
      )}

      <MessagesContainer ref={messagesContainerRef}>
        {appState.messages.length === 0 && !appState.isLoading && (
          <WelcomeMessage>
            <h3>👋 Welcome to your Healthcare Assistant!</h3>
            <p>I'm here to help you with health-related questions and provide information based on medical documents. You can ask me about:</p>
            <ul>
              <li>Symptoms and their possible causes</li>
              <li>General health information</li>
              <li>Medical procedures and treatments</li>
              <li>Medication information</li>
              <li>Preventive care and wellness tips</li>
            </ul>
            <p><strong>How can I assist you today?</strong></p>
          </WelcomeMessage>
        )}

        {appState.messages.map((message) => (
          <ChatMessage
            key={message.id}
            message={message}
            showTimestamp={true}
          />
        ))}

        {appState.isLoading && (
          <LoadingIndicator>
            🤔 Thinking... Please wait while I process your question.
          </LoadingIndicator>
        )}

        <div ref={messagesEndRef} />
      </MessagesContainer>

      {appState.error && (
        <ErrorMessage onClick={clearError}>
          {appState.error}
          <span style={{ marginLeft: 'auto', cursor: 'pointer' }}>✕</span>
        </ErrorMessage>
      )}

      <ChatInput
        onSendMessage={handleSendMessage}
        isLoading={appState.isLoading}
        disabled={!appState.sessionId || !appState.isConnected}
      />

      {showAgePrompt && (
        <AgePrompt
          onAgeSubmit={handleAgeSubmit}
          onSkip={handleSkipAge}
          isLoading={appState.isLoading}
        />
      )}
    </Container>
  );
};

export default ChatContainer;