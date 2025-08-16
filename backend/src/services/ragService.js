const OpenAI = require('openai');
const embeddingService = require('./embeddingService');
const vectorDatabaseService = require('./mongoVectorService');
const translationService = require('./translationService');

class RAGService {
  constructor() {
    this.openai = null;
    this.chunkSize = parseInt(process.env.CHUNK_SIZE) || 1000;
    this.chunkOverlap = parseInt(process.env.CHUNK_OVERLAP) || 200;
  }

  _initializeOpenAI() {
    if (!this.openai && process.env.OPENAI_API_KEY) {
      this.openai = new OpenAI({
        apiKey: process.env.OPENAI_API_KEY,
      });
    }
  }

  async processDocument(content, metadata = {}) {
    try {
      // Detect language if not provided
      if (!metadata.language) {
        metadata.language = await translationService.detectLanguage(content);
      }

      // Chunk the document
      const chunks = this.chunkText(content);
      
      // Generate embeddings for each chunk
      const documents = [];
      for (let i = 0; i < chunks.length; i++) {
        const chunk = chunks[i];
        const embedding = await embeddingService.generateEmbedding(chunk, metadata.language);
        
        const documentId = `${metadata.source || 'unknown'}_${metadata.language}_${Date.now()}_${i}`;
        
        documents.push({
          id: documentId,
          content: chunk,
          embedding,
          language: metadata.language,
          source: metadata.source || 'unknown',
          chunkIndex: i,
          totalChunks: chunks.length,
          metadata: {
            ...metadata,
            chunkIndex: i,
            totalChunks: chunks.length
          }
        });
      }

      // Store in vector database
      await vectorDatabaseService.addBatchDocuments(documents);
      
      return {
        success: true,
        chunksProcessed: chunks.length,
        language: metadata.language,
        source: metadata.source
      };
    } catch (error) {
      console.error('Document processing error:', error);
      throw new Error(`Failed to process document: ${error.message}`);
    }
  }

  async query(query, userLanguage = 'en', options = {}) {
    try {
      // Detect query language
      const queryLanguage = await translationService.detectLanguage(query);
      
      // Generate query embedding
      const queryEmbedding = await embeddingService.generateEmbedding(query, queryLanguage);
      
      // Search for relevant documents
      const searchOptions = {
        topK: options.topK || parseInt(process.env.TOP_K_RESULTS) || 5,
        filter: options.languageFilter ? { language: { $eq: options.languageFilter } } : {}
      };
      
      const searchResults = await vectorDatabaseService.searchDocuments(queryEmbedding, searchOptions);
      
      if (searchResults.length === 0) {
        return {
          answer: "I couldn't find any relevant information in the documents.",
          sources: [],
          confidence: 0,
          language: userLanguage
        };
      }

      // Prepare context from search results
      const context = searchResults.map(result => result.content).join('\n\n');
      
      // Generate response
      const response = await this.generateResponse(query, context, userLanguage, searchResults);
      
      return {
        answer: response.answer,
        sources: response.sources,
        confidence: response.confidence,
        language: userLanguage,
        queryLanguage: queryLanguage,
        searchResults: searchResults.map(result => ({
          id: result.id,
          similarity: result.similarity,
          metadata: result.metadata
        }))
      };
    } catch (error) {
      console.error('Query processing error:', error);
      throw new Error(`Failed to process query: ${error.message}`);
    }
  }

  async generateResponse(query, context, userLanguage, searchResults) {
    try {
      this._initializeOpenAI();
      if (!this.openai) {
        throw new Error('OpenAI API key not configured');
      }

      const systemPrompt = `You are a helpful assistant that answers questions based on the provided context. 
                           Answer in ${translationService.supportedLanguages[userLanguage] || 'English'}.
                           Use only the information provided in the context.
                           If the answer cannot be found in the context, say so.
                           Provide accurate and helpful responses.
                           Cite sources when possible.`;

      const userPrompt = `Context:\n${context}\n\nQuestion: ${query}\n\nAnswer:`;

      const response = await this.openai.chat.completions.create({
        model: process.env.OPENAI_MODEL || 'gpt-4',
        messages: [
          {
            role: 'system',
            content: systemPrompt
          },
          {
            role: 'user',
            content: userPrompt
          }
        ],
        temperature: 0.3,
        max_tokens: 1000
      });

      const answer = response.choices[0].message.content.trim();
      
      // Calculate confidence based on search result similarities
      const avgSimilarity = searchResults.reduce((sum, result) => sum + result.similarity, 0) / searchResults.length;
      
      // Prepare sources
      const sources = searchResults.map(result => ({
        id: result.id,
        content: result.content.substring(0, 200) + '...',
        similarity: result.similarity,
        metadata: result.metadata
      }));

      return {
        answer,
        sources,
        confidence: avgSimilarity
      };
    } catch (error) {
      console.error('Response generation error:', error);
      throw new Error(`Failed to generate response: ${error.message}`);
    }
  }

  chunkText(text) {
    const chunks = [];
    let start = 0;
    
    while (start < text.length) {
      const end = Math.min(start + this.chunkSize, text.length);
      
      // Try to break at sentence boundary
      let chunkEnd = end;
      if (end < text.length) {
        const lastPeriod = text.lastIndexOf('.', end);
        const lastNewline = text.lastIndexOf('\n', end);
        const breakPoint = Math.max(lastPeriod, lastNewline);
        
        if (breakPoint > start + this.chunkSize * 0.5) {
          chunkEnd = breakPoint + 1;
        }
      }
      
      chunks.push(text.substring(start, chunkEnd).trim());
      start = chunkEnd - this.chunkOverlap;
      
      if (start >= text.length) break;
    }
    
    return chunks.filter(chunk => chunk.length > 0);
  }

  async crossLanguageQuery(query, sourceLanguage, targetLanguage) {
    try {
      // Translate query to target language for better retrieval
      const translatedQuery = await translationService.translateQuery(query, targetLanguage);
      
      // Search in target language
      const queryEmbedding = await embeddingService.generateEmbedding(translatedQuery, targetLanguage);
      const searchResults = await vectorDatabaseService.searchByLanguage(queryEmbedding, targetLanguage);
      
      if (searchResults.length === 0) {
        return {
          answer: "No relevant information found in the target language.",
          sources: [],
          confidence: 0,
          language: targetLanguage
        };
      }

      // Generate response in target language
      const context = searchResults.map(result => result.content).join('\n\n');
      const response = await this.generateResponse(translatedQuery, context, targetLanguage, searchResults);
      
      return {
        answer: response.answer,
        sources: response.sources,
        confidence: response.confidence,
        language: targetLanguage,
        originalQuery: query,
        translatedQuery: translatedQuery
      };
    } catch (error) {
      console.error('Cross-language query error:', error);
      throw new Error(`Failed to process cross-language query: ${error.message}`);
    }
  }

  async getSystemStats() {
    try {
      const stats = await vectorDatabaseService.getCollectionStats();
      const languages = ['en', 'es', 'fr', 'de', 'zh', 'ja', 'ar'];
      const languageStats = {};
      
      for (const lang of languages) {
        const docs = await vectorDatabaseService.getDocumentsByLanguage(lang);
        languageStats[lang] = docs.length;
      }
      
      return {
        totalDocuments: stats.totalDocuments,
        languageDistribution: languageStats,
        collectionName: stats.collectionName
      };
    } catch (error) {
      console.error('Get system stats error:', error);
      throw new Error(`Failed to get system stats: ${error.message}`);
    }
  }
}

module.exports = new RAGService();
