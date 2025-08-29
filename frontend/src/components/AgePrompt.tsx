import React, { useState } from 'react';
import styled from 'styled-components';
import { validateAge } from '../utils/helpers';

interface AgePromptProps {
  onAgeSubmit: (age: number) => void;
  onSkip: () => void;
  isLoading?: boolean;
}

const PromptOverlay = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  animation: fadeIn 0.3s ease-in;

  @keyframes fadeIn {
    from { opacity: 0; }
    to { opacity: 1; }
  }
`;

const PromptCard = styled.div`
  background-color: white;
  border-radius: 16px;
  padding: 32px;
  max-width: 400px;
  width: 90%;
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.2);
  animation: slideUp 0.3s ease-out;

  @keyframes slideUp {
    from { 
      opacity: 0; 
      transform: translateY(20px); 
    }
    to { 
      opacity: 1; 
      transform: translateY(0); 
    }
  }
`;

const Title = styled.h2`
  color: #333;
  margin-bottom: 16px;
  text-align: center;
  font-size: 24px;
  font-weight: 600;
`;

const Description = styled.p`
  color: #666;
  margin-bottom: 24px;
  text-align: center;
  line-height: 1.5;
`;

const InputGroup = styled.div`
  margin-bottom: 20px;
`;

const Label = styled.label`
  display: block;
  margin-bottom: 8px;
  color: #333;
  font-weight: 500;
`;

const AgeInput = styled.input<{ hasError: boolean }>`
  width: 100%;
  padding: 12px 16px;
  border: 2px solid ${props => props.hasError ? '#dc3545' : '#e9ecef'};
  border-radius: 8px;
  font-size: 16px;
  transition: border-color 0.2s ease;
  
  &:focus {
    outline: none;
    border-color: ${props => props.hasError ? '#dc3545' : '#007bff'};
  }
  
  &::placeholder {
    color: #6c757d;
  }
`;

const ErrorMessage = styled.div`
  color: #dc3545;
  font-size: 14px;
  margin-top: 8px;
`;

const ButtonGroup = styled.div`
  display: flex;
  gap: 12px;
  justify-content: center;
`;

const Button = styled.button<{ variant?: 'primary' | 'secondary' }>`
  padding: 12px 24px;
  border: none;
  border-radius: 8px;
  font-size: 16px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
  min-width: 100px;
  
  ${props => props.variant === 'primary' ? `
    background-color: #007bff;
    color: white;
    
    &:hover:not(:disabled) {
      background-color: #0056b3;
      transform: translateY(-1px);
    }
  ` : `
    background-color: #f8f9fa;
    color: #6c757d;
    border: 1px solid #e9ecef;
    
    &:hover:not(:disabled) {
      background-color: #e9ecef;
    }
  `}
  
  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
    transform: none;
  }
`;

const BenefitsText = styled.div`
  background-color: #f8f9fa;
  border-radius: 8px;
  padding: 16px;
  margin-bottom: 20px;
  font-size: 14px;
  color: #495057;
`;

const BenefitItem = styled.div`
  display: flex;
  align-items: center;
  margin-bottom: 8px;
  
  &:before {
    content: '✓';
    color: #28a745;
    font-weight: bold;
    margin-right: 8px;
  }
  
  &:last-child {
    margin-bottom: 0;
  }
`;

const AgePrompt: React.FC<AgePromptProps> = ({ onAgeSubmit, onSkip, isLoading = false }) => {
  const [age, setAge] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleAgeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setAge(value);
    setError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const validation = validateAge(age);
    if (!validation.isValid) {
      setError(validation.error || 'Invalid age');
      return;
    }
    
    onAgeSubmit(parseInt(age, 10));
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSubmit(e);
    }
  };

  return (
    <PromptOverlay>
      <PromptCard>
        <Title>👋 Welcome to Healthcare Assistant</Title>
        
        <Description>
          To provide you with more personalized and accurate health information, 
          we'd like to know your age. This is completely optional.
        </Description>
        
        <BenefitsText>
          <BenefitItem>Age-appropriate health recommendations</BenefitItem>
          <BenefitItem>More relevant medical information</BenefitItem>
          <BenefitItem>Better understanding of your health context</BenefitItem>
        </BenefitsText>
        
        <form onSubmit={handleSubmit}>
          <InputGroup>
            <Label htmlFor="age">Your Age (optional)</Label>
            <AgeInput
              id="age"
              type="number"
              value={age}
              onChange={handleAgeChange}
              onKeyPress={handleKeyPress}
              placeholder="Enter your age"
              min="0"
              max="150"
              hasError={!!error}
              disabled={isLoading}
            />
            {error && <ErrorMessage>{error}</ErrorMessage>}
          </InputGroup>
          
          <ButtonGroup>
            <Button
              type="button"
              variant="secondary"
              onClick={onSkip}
              disabled={isLoading}
            >
              Skip
            </Button>
            <Button
              type="submit"
              variant="primary"
              disabled={isLoading || !age.trim()}
            >
              {isLoading ? 'Setting up...' : 'Continue'}
            </Button>
          </ButtonGroup>
        </form>
      </PromptCard>
    </PromptOverlay>
  );
};

export default AgePrompt;