# 🌐 Multi-Language RAG System

A comprehensive Retrieval-Augmented Generation (RAG) system that supports multiple languages with advanced AI/ML capabilities, cultural context preservation, and cross-language information retrieval.

## 🚀 Features

### Core RAG Capabilities
- **Multi-language document processing and indexing**
- **Cross-language information retrieval**
- **Intelligent query processing with context awareness**
- **Vector-based similarity search**
- **Real-time document chunking and embedding generation**

### Language Support
- **7 Supported Languages**: English, Spanish, French, German, Chinese, Japanese, Arabic
- **Automatic language detection**
- **Cultural context preservation in translations**
- **Cross-language query processing**
- **Multi-script text processing**

### AI/ML Features
- **OpenAI GPT-4 integration for response generation**
- **HuggingFace multilingual embeddings**
- **ChromaDB vector database for efficient storage**
- **Advanced similarity scoring and ranking**
- **Context-aware response generation**

### User Experience
- **Modern React.js frontend with Material-UI**
- **Real-time language switching**
- **Interactive document upload with drag-and-drop**
- **Comprehensive analytics dashboard**
- **Responsive design for all devices**

## 🏗️ Architecture

```
multi-language-rag-system/
├── backend/                 # Node.js Express server
│   ├── src/
│   │   ├── controllers/     # Request handlers
│   │   ├── services/        # Business logic
│   │   ├── models/          # Data models
│   │   ├── routes/          # API routes
│   │   ├── middleware/      # Custom middleware
│   │   └── utils/           # Utility functions
│   └── uploads/             # File upload directory
├── frontend/                # React.js application
│   ├── src/
│   │   ├── components/      # Reusable components
│   │   ├── pages/           # Page components
│   │   ├── contexts/        # React contexts
│   │   ├── services/        # API services
│   │   └── locales/         # Translation files
│   └── public/              # Static assets
└── README.md               # Project documentation
```

## 🛠️ Technology Stack

### Backend
- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **OpenAI API** - Language model integration
- **HuggingFace** - Multilingual embeddings
- **ChromaDB** - Vector database
- **Multer** - File upload handling
- **i18next** - Internationalization

### Frontend
- **React.js** - UI framework
- **Material-UI** - Component library
- **React Router** - Navigation
- **Axios** - HTTP client
- **Chart.js** - Data visualization
- **React Dropzone** - File upload
- **i18next** - Internationalization

## 📋 Prerequisites

- Node.js (v16 or higher)
- npm or yarn
- OpenAI API key
- HuggingFace API key (optional)
- ChromaDB (can be run locally or cloud)

## 🚀 Quick Start

### 1. Clone the Repository
```bash
git clone <repository-url>
cd multi-language-rag-system
```

### 2. Backend Setup
```bash
cd backend
npm install
cp .env.example .env
# Edit .env with your API keys
npm run dev
```

### 3. Frontend Setup
```bash
cd frontend
npm install
npm start
```

### 4. Access the Application
- Frontend: http://localhost:3000
- Backend API: http://localhost:5000

## ⚙️ Configuration

### Environment Variables

Create a `.env` file in the backend directory:

```env
# Server Configuration
PORT=5000
NODE_ENV=development
FRONTEND_URL=http://localhost:3000

# OpenAI Configuration
OPENAI_API_KEY=your_openai_api_key_here
OPENAI_MODEL=gpt-4
OPENAI_EMBEDDING_MODEL=text-embedding-3-small

# HuggingFace Configuration
HUGGINGFACE_API_KEY=your_huggingface_api_key_here

# Vector Database Configuration
CHROMA_HOST=localhost
CHROMA_PORT=8000
CHROMA_COLLECTION_NAME=multilingual_documents

# File Upload Configuration
MAX_FILE_SIZE=10485760
ALLOWED_FILE_TYPES=pdf,docx,txt,md

# Language Detection Configuration
DEFAULT_LANGUAGE=en
SUPPORTED_LANGUAGES=en,es,fr,de,zh,ja,ar

# RAG Configuration
CHUNK_SIZE=1000
CHUNK_OVERLAP=200
TOP_K_RESULTS=5
SIMILARITY_THRESHOLD=0.7
```


