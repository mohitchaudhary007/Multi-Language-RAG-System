const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs').promises;
const ragService = require('../services/ragService');
const { validateLanguage } = require('../middleware/languageMiddleware');

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE) || 10 * 1024 * 1024 // 10MB default
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = (process.env.ALLOWED_FILE_TYPES || 'pdf,docx,txt,md').split(',');
    const fileExtension = path.extname(file.originalname).toLowerCase().substring(1);
    
    if (allowedTypes.includes(fileExtension)) {
      cb(null, true);
    } else {
      cb(new Error(`File type .${fileExtension} is not allowed. Allowed types: ${allowedTypes.join(', ')}`));
    }
  }
});

// Upload and process document
router.post('/upload', upload.single('document'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'No file uploaded'
      });
    }

    const { language, source, description } = req.body;
    
    // Read file content
    let content;
    const fileExtension = path.extname(req.file.originalname).toLowerCase();
    
    if (fileExtension === '.txt' || fileExtension === '.md') {
      content = await fs.readFile(req.file.path, 'utf8');
    } else {
      // For PDF and DOCX, you would need additional libraries like pdf-parse or mammoth
      // For now, we'll return an error for unsupported formats
      return res.status(400).json({
        success: false,
        error: 'File format not yet supported. Please use .txt or .md files.'
      });
    }

    // Process document
    const metadata = {
      language: language || req.detectedLanguage,
      source: source || req.file.originalname,
      description: description || '',
      filename: req.file.originalname,
      filepath: req.file.path,
      uploadDate: new Date().toISOString()
    };

    const result = await ragService.processDocument(content, metadata);

    res.json({
      success: true,
      message: 'Document processed successfully',
      data: result
    });

  } catch (error) {
    console.error('Document upload error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Upload text content directly
router.post('/text', async (req, res) => {
  try {
    const { content, language, source, description } = req.body;

    if (!content) {
      return res.status(400).json({
        success: false,
        error: 'Content is required'
      });
    }

    const metadata = {
      language: language || req.detectedLanguage,
      source: source || 'text_input',
      description: description || '',
      uploadDate: new Date().toISOString()
    };

    const result = await ragService.processDocument(content, metadata);

    res.json({
      success: true,
      message: 'Text content processed successfully',
      data: result
    });

  } catch (error) {
    console.error('Text upload error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Get system statistics
router.get('/stats', async (req, res) => {
  try {
    const stats = await ragService.getSystemStats();
    
    res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Get documents by language
router.get('/language/:language', validateLanguage, async (req, res) => {
  try {
    const { language } = req.params;
    const vectorDatabaseService = require('../services/vectorDatabaseService');
    const documents = await vectorDatabaseService.getDocumentsByLanguage(language);
    
    res.json({
      success: true,
      data: {
        language,
        count: documents.length,
        documents: documents.map(doc => ({
          id: doc.id,
          content: doc.content.substring(0, 200) + '...',
          metadata: doc.metadata
        }))
      }
    });
  } catch (error) {
    console.error('Get documents by language error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Delete document
router.delete('/:documentId', async (req, res) => {
  try {
    const { documentId } = req.params;
    const vectorDatabaseService = require('../services/vectorDatabaseService');
    const result = await vectorDatabaseService.deleteDocument(documentId);
    
    res.json({
      success: true,
      message: 'Document deleted successfully',
      data: result
    });
  } catch (error) {
    console.error('Delete document error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

module.exports = router;
