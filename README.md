# AI-Powered Healthcare Chatbot

A comprehensive healthcare chatbot system built with FastAPI backend and React frontend, featuring PDF document processing, vector search, and AI-powered responses.

## Features

- **PDF Document Processing**: Upload and extract text from healthcare PDFs with page number tracking
- **Vector Search**: Intelligent document search using embeddings and similarity matching
- **AI-Powered Responses**: Integration with Hugging Face API for fallback answers
- **Session Management**: User session handling and conversation history
- **Responsive UI**: Modern React-based chat interface
- **Security**: Input validation, error handling, and secure data management

## Architecture

### Backend (FastAPI)
- RESTful API endpoints
- PDF processing and text extraction
- Vector database for document search
- Hugging Face API integration
- Session management
- Input validation and security

### Frontend (React)
- Responsive chat interface
- Real-time messaging
- Session persistence
- Error handling
- Age input and patient data management

## Getting Started

### Backend Setup
```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

### Frontend Setup
```bash
cd frontend
npm install
npm start
```

## Environment Variables

Create `.env` files in both backend and frontend directories:

### Backend `.env`
```
HUGGINGFACE_API_KEY=your_huggingface_api_key
SECRET_KEY=your_secret_key
CORS_ORIGINS=http://localhost:3000
```

### Frontend `.env`
```
REACT_APP_API_URL=http://localhost:8000
```

## Security Considerations

- All sensitive data is handled via environment variables
- Input validation on all endpoints
- CORS configuration for secure cross-origin requests
- Session management with secure tokens
- Error handling without exposing sensitive information

## License

This project is for educational and healthcare purposes.