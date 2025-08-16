const express = require('express');
const translationService = require('../services/translationService');

const router = express.Router();

// Get supported languages
router.get('/supported', (req, res) => {
  try {
    const supportedLanguages = translationService.getSupportedLanguages();
    
    res.json({
      success: true,
      data: {
        languages: supportedLanguages,
        count: Object.keys(supportedLanguages).length
      }
    });
  } catch (error) {
    console.error('Get supported languages error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Detect language
router.post('/detect', async (req, res) => {
  try {
    const { text } = req.body;

    if (!text) {
      return res.status(400).json({
        success: false,
        error: 'Text is required'
      });
    }

    const detectedLanguage = await translationService.detectLanguage(text);
    const supportedLanguages = translationService.getSupportedLanguages();

    res.json({
      success: true,
      data: {
        text: text,
        detectedLanguage: detectedLanguage,
        languageName: supportedLanguages[detectedLanguage],
        confidence: 'high' // In a real implementation, you might get confidence scores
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

// Translate text
router.post('/translate', async (req, res) => {
  try {
    const { text, sourceLanguage, targetLanguage, preserveContext } = req.body;

    if (!text || !sourceLanguage || !targetLanguage) {
      return res.status(400).json({
        success: false,
        error: 'Text, sourceLanguage, and targetLanguage are required'
      });
    }

    const translatedText = await translationService.translateText(
      text, 
      sourceLanguage, 
      targetLanguage, 
      preserveContext !== false
    );

    const supportedLanguages = translationService.getSupportedLanguages();

    res.json({
      success: true,
      data: {
        originalText: text,
        translatedText: translatedText,
        sourceLanguage: {
          code: sourceLanguage,
          name: supportedLanguages[sourceLanguage]
        },
        targetLanguage: {
          code: targetLanguage,
          name: supportedLanguages[targetLanguage]
        },
        preserveContext: preserveContext !== false
      }
    });

  } catch (error) {
    console.error('Translation error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Batch translate
router.post('/translate/batch', async (req, res) => {
  try {
    const { texts, sourceLanguage, targetLanguage, preserveContext } = req.body;

    if (!texts || !Array.isArray(texts) || !sourceLanguage || !targetLanguage) {
      return res.status(400).json({
        success: false,
        error: 'Texts array, sourceLanguage, and targetLanguage are required'
      });
    }

    const translations = [];
    const supportedLanguages = translationService.getSupportedLanguages();

    for (const text of texts) {
      try {
        const translatedText = await translationService.translateText(
          text, 
          sourceLanguage, 
          targetLanguage, 
          preserveContext !== false
        );
        
        translations.push({
          originalText: text,
          translatedText: translatedText,
          success: true
        });
      } catch (error) {
        translations.push({
          originalText: text,
          error: error.message,
          success: false
        });
      }
    }

    res.json({
      success: true,
      data: {
        translations: translations,
        sourceLanguage: {
          code: sourceLanguage,
          name: supportedLanguages[sourceLanguage]
        },
        targetLanguage: {
          code: targetLanguage,
          name: supportedLanguages[targetLanguage]
        },
        totalTexts: texts.length,
        successfulTranslations: translations.filter(t => t.success).length
      }
    });

  } catch (error) {
    console.error('Batch translation error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Get language information
router.get('/info/:languageCode', (req, res) => {
  try {
    const { languageCode } = req.params;
    const supportedLanguages = translationService.getSupportedLanguages();

    if (!supportedLanguages[languageCode]) {
      return res.status(404).json({
        success: false,
        error: 'Language not supported'
      });
    }

    // Additional language information
    const languageInfo = {
      en: {
        name: 'English',
        nativeName: 'English',
        direction: 'ltr',
        script: 'Latin',
        family: 'Indo-European'
      },
      es: {
        name: 'Spanish',
        nativeName: 'Español',
        direction: 'ltr',
        script: 'Latin',
        family: 'Indo-European'
      },
      fr: {
        name: 'French',
        nativeName: 'Français',
        direction: 'ltr',
        script: 'Latin',
        family: 'Indo-European'
      },
      de: {
        name: 'German',
        nativeName: 'Deutsch',
        direction: 'ltr',
        script: 'Latin',
        family: 'Indo-European'
      },
      zh: {
        name: 'Chinese',
        nativeName: '中文',
        direction: 'ltr',
        script: 'Han',
        family: 'Sino-Tibetan'
      },
      ja: {
        name: 'Japanese',
        nativeName: '日本語',
        direction: 'ltr',
        script: 'Hiragana/Katakana/Kanji',
        family: 'Japonic'
      },
      ar: {
        name: 'Arabic',
        nativeName: 'العربية',
        direction: 'rtl',
        script: 'Arabic',
        family: 'Afro-Asiatic'
      }
    };

    res.json({
      success: true,
      data: {
        code: languageCode,
        name: supportedLanguages[languageCode],
        info: languageInfo[languageCode] || {}
      }
    });

  } catch (error) {
    console.error('Get language info error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

module.exports = router;
