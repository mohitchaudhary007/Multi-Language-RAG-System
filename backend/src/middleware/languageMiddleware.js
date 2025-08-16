const { NlpManager } = require('node-nlp');

const manager = new NlpManager({ languages: ['en', 'es', 'fr', 'de', 'zh', 'ja', 'ar'] });

const languageDetection = async (req, res, next) => {
  try {
    // Get language from query parameter, header, or detect from content
    let detectedLanguage = req.query.lang || req.headers['accept-language']?.split(',')[0]?.split('-')[0] || 'en';
    
    // Validate if language is supported
    const supportedLanguages = process.env.SUPPORTED_LANGUAGES?.split(',') || ['en', 'es', 'fr', 'de', 'zh', 'ja', 'ar'];
    
    if (!supportedLanguages.includes(detectedLanguage)) {
      detectedLanguage = 'en'; // Default to English
    }

    // Detect language from content if provided
    if (req.body.content || req.body.query) {
      const content = req.body.content || req.body.query;
      const languageResult = await manager.guesser.guess(content);
      if (languageResult && languageResult.language && supportedLanguages.includes(languageResult.language)) {
        detectedLanguage = languageResult.language;
      }
    }

    req.detectedLanguage = detectedLanguage;
    req.supportedLanguages = supportedLanguages;
    
    next();
  } catch (error) {
    console.error('Language detection error:', error);
    req.detectedLanguage = 'en';
    req.supportedLanguages = ['en', 'es', 'fr', 'de', 'zh', 'ja', 'ar'];
    next();
  }
};

const validateLanguage = (req, res, next) => {
  const { language } = req.params;
  const supportedLanguages = req.supportedLanguages || ['en', 'es', 'fr', 'de', 'zh', 'ja', 'ar'];
  
  if (!supportedLanguages.includes(language)) {
    return res.status(400).json({
      success: false,
      error: 'Unsupported language',
      supportedLanguages
    });
  }
  
  next();
};

module.exports = {
  languageDetection,
  validateLanguage
};
