const OpenAI = require('openai');

class TranslationService {
  constructor() {
    this.openai = null;
    
    this.supportedLanguages = {
      en: 'English',
      es: 'Spanish',
      fr: 'French',
      de: 'German',
      zh: 'Chinese',
      ja: 'Japanese',
      ar: 'Arabic',
      hi: 'Hindi'
    };
  }

  _initializeOpenAI() {
    if (!this.openai && process.env.OPENAI_API_KEY) {
      this.openai = new OpenAI({
        apiKey: process.env.OPENAI_API_KEY,
      });
    }
  }

  async translateText(text, sourceLanguage, targetLanguage, preserveContext = true) {
    try {
      this._initializeOpenAI();
      if (!this.openai) {
        throw new Error('OpenAI API key not configured');
      }

      if (sourceLanguage === targetLanguage) {
        return text;
      }

      const systemPrompt = preserveContext 
        ? `You are a professional translator with expertise in cultural context preservation. 
           Translate the following text from ${this.supportedLanguages[sourceLanguage]} to ${this.supportedLanguages[targetLanguage]}. 
           Maintain the original meaning, tone, and cultural nuances. 
           If there are cultural references that might not translate well, provide context or an equivalent that makes sense in the target culture.`
        : `Translate the following text from ${this.supportedLanguages[sourceLanguage]} to ${this.supportedLanguages[targetLanguage]}. 
           Provide a direct, accurate translation.`;

      const response = await this.openai.chat.completions.create({
        model: process.env.OPENAI_MODEL || 'gpt-4',
        messages: [
          {
            role: 'system',
            content: systemPrompt
          },
          {
            role: 'user',
            content: text
          }
        ],
        temperature: 0.3,
        max_tokens: 2000
      });

      return response.choices[0].message.content.trim();
    } catch (error) {
      console.error('Translation error:', error);
      throw new Error(`Translation failed: ${error.message}`);
    }
  }

  async translateQuery(query, targetLanguage) {
    try {
      this._initializeOpenAI();
      if (!this.openai) {
        throw new Error('OpenAI API key not configured');
      }

      const systemPrompt = `You are a query translator for a multilingual RAG system. 
                           Translate the following search query to ${this.supportedLanguages[targetLanguage]}. 
                           Maintain the search intent and key terms. 
                           If the query contains proper nouns or technical terms, preserve them appropriately.`;

      const response = await this.openai.chat.completions.create({
        model: process.env.OPENAI_MODEL || 'gpt-4',
        messages: [
          {
            role: 'system',
            content: systemPrompt
          },
          {
            role: 'user',
            content: query
          }
        ],
        temperature: 0.2,
        max_tokens: 500
      });

      return response.choices[0].message.content.trim();
    } catch (error) {
      console.error('Query translation error:', error);
      throw new Error(`Query translation failed: ${error.message}`);
    }
  }

  async translateResponse(response, targetLanguage) {
    try {
      this._initializeOpenAI();
      if (!this.openai) {
        throw new Error('OpenAI API key not configured');
      }

      const systemPrompt = `You are translating a response from a RAG system to ${this.supportedLanguages[targetLanguage]}. 
                           Maintain the technical accuracy and provide a natural, fluent translation. 
                           Preserve any citations, references, or structured information.`;

      const response_text = await this.openai.chat.completions.create({
        model: process.env.OPENAI_MODEL || 'gpt-4',
        messages: [
          {
            role: 'system',
            content: systemPrompt
          },
          {
            role: 'user',
            content: response
          }
        ],
        temperature: 0.3,
        max_tokens: 2000
      });

      return response_text.choices[0].message.content.trim();
    } catch (error) {
      console.error('Response translation error:', error);
      throw new Error(`Response translation failed: ${error.message}`);
    }
  }

  async detectLanguage(text) {
    try {
      this._initializeOpenAI();
      if (!this.openai) {
        // Fallback to simple language detection
        return this._simpleLanguageDetection(text);
      }

      const response = await this.openai.chat.completions.create({
        model: process.env.OPENAI_MODEL || 'gpt-4',
        messages: [
          {
            role: 'system',
            content: 'Detect the language of the following text and respond with only the ISO 639-1 language code (e.g., en, es, fr, de, zh, ja, ar).'
          },
          {
            role: 'user',
            content: text
          }
        ],
        temperature: 0,
        max_tokens: 10
      });

      const detectedLanguage = response.choices[0].message.content.trim().toLowerCase();
      
      // Validate against supported languages
      if (this.supportedLanguages[detectedLanguage]) {
        return detectedLanguage;
      }
      
      return 'en'; // Default to English
    } catch (error) {
      console.error('Language detection error:', error);
      return 'en';
    }
  }

  getSupportedLanguages() {
    return this.supportedLanguages;
  }

  _simpleLanguageDetection(text) {
    // Simple regex-based language detection
    const patterns = {
      es: /[áéíóúñ¿¡]/i,
      fr: /[àâäéèêëïîôöùûüÿç]/i,
      de: /[äöüß]/i,
      zh: /[\u4e00-\u9fff]/,
      ja: /[\u3040-\u309f\u30a0-\u30ff]/,
      ar: /[\u0600-\u06ff]/,
      hi: /[\u0900-\u097F]/
    };

    for (const [lang, pattern] of Object.entries(patterns)) {
      if (pattern.test(text)) {
        return lang;
      }
    }

    return 'en'; // Default to English
  }
}

module.exports = new TranslationService();
