import React from 'react';
import styled from 'styled-components';
import { ChatMessage as ChatMessageType } from '../types';
import { formatTimestamp, formatSourcePages, getConfidenceColor, getConfidenceText } from '../utils/helpers';

interface ChatMessageProps {
  message: ChatMessageType;
  showTimestamp?: boolean;
}

const MessageContainer = styled.div<{ isUser: boolean }>`
  display: flex;
  justify-content: ${props => props.isUser ? 'flex-end' : 'flex-start'};
  margin-bottom: 16px;
  animation: fadeIn 0.3s ease-in;

  @keyframes fadeIn {
    from { opacity: 0; transform: translateY(10px); }
    to { opacity: 1; transform: translateY(0); }
  }
`;

const MessageBubble = styled.div<{ isUser: boolean }>`
  max-width: 70%;
  padding: 12px 16px;
  border-radius: 18px;
  background-color: ${props => props.isUser ? '#007bff' : '#f8f9fa'};
  color: ${props => props.isUser ? 'white' : '#333'};
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  position: relative;
  word-wrap: break-word;
  
  ${props => props.isUser ? `
    border-bottom-right-radius: 4px;
  ` : `
    border-bottom-left-radius: 4px;
  `}
`;

const MessageText = styled.div`
  line-height: 1.4;
  white-space: pre-wrap;
`;

const MessageMeta = styled.div`
  margin-top: 8px;
  font-size: 12px;
  opacity: 0.7;
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
`;

const SourcePages = styled.span`
  background-color: rgba(0, 123, 255, 0.1);
  color: #007bff;
  padding: 2px 6px;
  border-radius: 10px;
  font-size: 11px;
  font-weight: 500;
`;

const ConfidenceScore = styled.span<{ score: number }>`
  background-color: ${props => props.score >= 0.8 ? 'rgba(16, 185, 129, 0.1)' : 
                              props.score >= 0.6 ? 'rgba(245, 158, 11, 0.1)' : 
                              'rgba(239, 68, 68, 0.1)'};
  color: ${props => getConfidenceColor(props.score)};
  padding: 2px 6px;
  border-radius: 10px;
  font-size: 11px;
  font-weight: 500;
`;

const Disclaimer = styled.div`
  margin-top: 8px;
  padding: 8px 12px;
  background-color: rgba(255, 193, 7, 0.1);
  border-left: 3px solid #ffc107;
  border-radius: 4px;
  font-size: 12px;
  color: #856404;
  line-height: 1.3;
`;

const Timestamp = styled.div<{ isUser: boolean }>`
  font-size: 11px;
  color: #6c757d;
  margin-top: 4px;
  text-align: ${props => props.isUser ? 'right' : 'left'};
`;

const Avatar = styled.div<{ isUser: boolean }>`
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background-color: ${props => props.isUser ? '#007bff' : '#28a745'};
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  font-size: 14px;
  font-weight: bold;
  margin: ${props => props.isUser ? '0 0 0 8px' : '0 8px 0 0'};
  flex-shrink: 0;
`;

const MessageWrapper = styled.div`
  display: flex;
  align-items: flex-start;
  max-width: 100%;
`;

const ChatMessageComponent: React.FC<ChatMessageProps> = ({ message, showTimestamp = true }) => {
  const hasSourcePages = message.source_pages && message.source_pages.length > 0;
  const hasConfidenceScore = message.confidence_score !== undefined && message.confidence_score !== null;

  return (
    <MessageContainer isUser={message.is_user}>
      <MessageWrapper>
        {!message.is_user && (
          <Avatar isUser={false}>
            🏥
          </Avatar>
        )}
        
        <div>
          <MessageBubble isUser={message.is_user}>
            <MessageText>{message.message}</MessageText>
            
            {(!message.is_user && (hasSourcePages || hasConfidenceScore)) && (
              <MessageMeta>
                {hasSourcePages && (
                  <SourcePages>
                    📄 {formatSourcePages(message.source_pages)}
                  </SourcePages>
                )}
                {hasConfidenceScore && (
                  <ConfidenceScore score={message.confidence_score!}>
                    {getConfidenceText(message.confidence_score)}
                  </ConfidenceScore>
                )}
              </MessageMeta>
            )}
          </MessageBubble>
          
          {showTimestamp && (
            <Timestamp isUser={message.is_user}>
              {formatTimestamp(message.timestamp)}
            </Timestamp>
          )}
        </div>
        
        {message.is_user && (
          <Avatar isUser={true}>
            👤
          </Avatar>
        )}
      </MessageWrapper>
    </MessageContainer>
  );
};

export default ChatMessageComponent;