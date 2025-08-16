const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');
const i18next = require('i18next');
const i18nextMiddleware = require('i18next-http-middleware');

// Import routes
const documentRoutes = require('./src/routes/documentRoutes');
const queryRoutes = require('./src/routes/queryRoutes');
const languageRoutes = require('./src/routes/languageRoutes');

// Import middleware
const { errorHandler } = require('./src/middleware/errorMiddleware');
const { languageDetection } = require('./src/middleware/languageMiddleware');

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Initialize i18next for internationalization
i18next
  .use(i18nextMiddleware.LanguageDetector)
  .init({
    fallbackLng: 'en',
    preload: ['en', 'es', 'fr', 'de', 'zh', 'ja', 'ar', 'hi'],
    ns: ['common'],
    defaultNS: 'common',
    backend: {
      loadPath: path.join(__dirname, 'locales/{{lng}}/{{ns}}.json'),
    },
  });

// Middleware
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true
}));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));
app.use(i18nextMiddleware.handle(i18next));
app.use(languageDetection);

// Static files
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Routes
app.use('/api/documents', documentRoutes);
app.use('/api/query', queryRoutes);
app.use('/api/languages', languageRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    message: 'Multi-Language RAG System is running',
    timestamp: new Date().toISOString()
  });
});

// Error handling middleware
app.use(errorHandler);

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ 
    error: 'Route not found',
    message: req.t('errors.routeNotFound')
  });
});

app.listen(PORT, () => {
  console.log(`🚀 Multi-Language RAG System backend running on port ${PORT}`);
  console.log(`📚 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`🌐 Supported languages: en, es, fr, de, zh, ja, ar, hi`);
});

module.exports = app;
