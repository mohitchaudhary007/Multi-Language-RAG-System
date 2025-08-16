const express = require('express');
const ragService = require('../services/ragService');
const translationService = require('../services/translationService');

const router = express.Router();

// Query the RAG system
router.post('/', async (req, res) => {
  try {
    const { query, language, topK, languageFilter } = req.body;

    if (!query) {
      return res.status(400).json({
        success: false,
        error: 'Query is required'
      });
    }

    const userLanguage = language || req.detectedLanguage || 'en';
    const options = {
      topK: topK || parseInt(process.env.TOP_K_RESULTS) || 5,
      languageFilter: languageFilter
    };

    const result = await ragService.query(query, userLanguage, options);

    res.json({
      success: true,
      data: result
    });

  } catch (error) {
    console.error('Query error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Cross-language query
router.post('/cross-language', async (req, res) => {
  try {
    const { query, sourceLanguage, targetLanguage } = req.body;

    if (!query || !sourceLanguage || !targetLanguage) {
      return res.status(400).json({
        success: false,
        error: 'Query, sourceLanguage, and targetLanguage are required'
      });
    }

    const result = await ragService.crossLanguageQuery(query, sourceLanguage, targetLanguage);

    res.json({
      success: true,
      data: result
    });

  } catch (error) {
    console.error('Cross-language query error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Translate query
router.post('/translate', async (req, res) => {
  try {
    const { query, targetLanguage } = req.body;

    if (!query || !targetLanguage) {
      return res.status(400).json({
        success: false,
        error: 'Query and targetLanguage are required'
      });
    }

    const translatedQuery = await translationService.translateQuery(query, targetLanguage);

    res.json({
      success: true,
      data: {
        originalQuery: query,
        translatedQuery: translatedQuery,
        targetLanguage: targetLanguage
      }
    });

  } catch (error) {
    console.error('Query translation error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Detect language of query
router.post('/detect-language', async (req, res) => {
  try {
    const { query } = req.body;

    if (!query) {
      return res.status(400).json({
        success: false,
        error: 'Query is required'
      });
    }

    const detectedLanguage = await translationService.detectLanguage(query);

    res.json({
      success: true,
      data: {
        query: query,
        detectedLanguage: detectedLanguage,
        languageName: translationService.supportedLanguages[detectedLanguage]
      }
    });

  } catch (error) {
    console.error('Language detection error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Get query suggestions based on language
router.get('/suggestions/:language', async (req, res) => {
  try {
    const { language } = req.params;
    const supportedLanguages = translationService.getSupportedLanguages();

    if (!supportedLanguages[language]) {
      return res.status(400).json({
        success: false,
        error: 'Unsupported language'
      });
    }

    // Sample query suggestions for different languages
    const suggestions = {
      en: [
        "What is artificial intelligence?",
        "How does machine learning work?",
        "Explain neural networks",
        "What are the applications of AI?",
        "How to implement a chatbot?"
      ],
      es: [
        "¿Qué es la inteligencia artificial?",
        "¿Cómo funciona el aprendizaje automático?",
        "Explica las redes neuronales",
        "¿Cuáles son las aplicaciones de la IA?",
        "¿Cómo implementar un chatbot?"
      ],
      fr: [
        "Qu'est-ce que l'intelligence artificielle?",
        "Comment fonctionne l'apprentissage automatique?",
        "Expliquez les réseaux de neurones",
        "Quelles sont les applications de l'IA?",
        "Comment implémenter un chatbot?"
      ],
      de: [
        "Was ist künstliche Intelligenz?",
        "Wie funktioniert maschinelles Lernen?",
        "Erklären Sie neuronale Netze",
        "Was sind die Anwendungen von KI?",
        "Wie implementiert man einen Chatbot?"
      ],
      zh: [
        "什么是人工智能？",
        "机器学习是如何工作的？",
        "解释神经网络",
        "人工智能的应用有哪些？",
        "如何实现聊天机器人？"
      ],
      ja: [
        "人工知能とは何ですか？",
        "機械学習はどのように機能しますか？",
        "ニューラルネットワークを説明してください",
        "AIの応用は何ですか？",
        "チャットボットをどのように実装しますか？"
      ],
      ar: [
        "ما هو الذكاء الاصطناعي؟",
        "كيف يعمل التعلم الآلي؟",
        "اشرح الشبكات العصبية",
        "ما هي تطبيقات الذكاء الاصطناعي؟",
        "كيف تنفذ روبوت محادثة؟"
      ]
    };

    res.json({
      success: true,
      data: {
        language: language,
        languageName: supportedLanguages[language],
        suggestions: suggestions[language] || suggestions.en
      }
    });

  } catch (error) {
    console.error('Get suggestions error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

module.exports = router;
