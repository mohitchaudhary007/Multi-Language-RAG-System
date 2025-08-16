const OpenAI = require('openai');
const { HfInference } = require('@huggingface/inference');

class EmbeddingService {
  constructor() {
    this.openai = null;
    this.hf = null;
    
    // Multi-language embedding models
    this.embeddingModels = {
      en: 'text-embedding-3-small',
      es: 'sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2',
      fr: 'sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2',
      de: 'sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2',
      zh: 'sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2',
      ja: 'sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2',
      ar: 'sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2',
      hi: 'sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2'
    };
  }

  _initializeOpenAI() {
    if (!this.openai && process.env.OPENAI_API_KEY) {
      this.openai = new OpenAI({
        apiKey: process.env.OPENAI_API_KEY,
      });
    }
  }

  _initializeHuggingFace() {
    if (!this.hf && process.env.HUGGINGFACE_API_KEY) {
      this.hf = new HfInference(process.env.HUGGINGFACE_API_KEY);
    }
  }

  async generateEmbedding(text, language = 'en') {
    try {
      if (language === 'en') {
        // Use OpenAI for English
        this._initializeOpenAI();
        if (!this.openai) {
          throw new Error('OpenAI API key not configured');
        }
        const response = await this.openai.embeddings.create({
          model: this.embeddingModels.en,
          input: text,
          encoding_format: 'float',
        });
        return response.data[0].embedding;
      } else {
        // Use HuggingFace for other languages
        this._initializeHuggingFace();
        if (!this.hf) {
          throw new Error('HuggingFace API key not configured');
        }
        const model = this.embeddingModels[language];
        const response = await this.hf.featureExtraction({
          model: model,
          inputs: text,
        });
        return response;
      }
    } catch (error) {
      console.error('Embedding generation error:', error);
      throw new Error(`Failed to generate embedding: ${error.message}`);
    }
  }

  async generateBatchEmbeddings(texts, language = 'en') {
    try {
      const embeddings = [];
      
      for (const text of texts) {
        const embedding = await this.generateEmbedding(text, language);
        embeddings.push(embedding);
      }
      
      return embeddings;
    } catch (error) {
      console.error('Batch embedding generation error:', error);
      throw new Error(`Failed to generate batch embeddings: ${error.message}`);
    }
  }

  calculateSimilarity(embedding1, embedding2) {
    try {
      const dotProduct = embedding1.reduce((sum, val, i) => sum + val * embedding2[i], 0);
      const magnitude1 = Math.sqrt(embedding1.reduce((sum, val) => sum + val * val, 0));
      const magnitude2 = Math.sqrt(embedding2.reduce((sum, val) => sum + val * val, 0));
      
      return dotProduct / (magnitude1 * magnitude2);
    } catch (error) {
      console.error('Similarity calculation error:', error);
      return 0;
    }
  }

  async alignEmbeddings(sourceEmbedding, targetLanguage) {
    try {
      // Simple alignment strategy - in production, you might use more sophisticated methods
      // like cross-lingual alignment matrices or specialized models
      return sourceEmbedding;
    } catch (error) {
      console.error('Embedding alignment error:', error);
      throw new Error(`Failed to align embeddings: ${error.message}`);
    }
  }
}

module.exports = new EmbeddingService();
