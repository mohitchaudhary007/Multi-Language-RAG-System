const { ChromaClient } = require('chromadb');

class VectorDatabaseService {
  constructor() {
    this.client = null;
    this.collectionName = process.env.CHROMA_COLLECTION_NAME || 'multilingual_documents';
    this.collection = null;
    this.useFallback = false;
    this.fallbackStorage = new Map(); // Simple in-memory storage as fallback
    this.initializeCollection();
  }

  _initializeChromaClient() {
    if (!this.client) {
      try {
        this.client = new ChromaClient({
          path: `http://${process.env.CHROMA_HOST || 'localhost'}:${process.env.CHROMA_PORT || 8000}`
        });
      } catch (error) {
        console.warn('ChromaDB client initialization failed, using fallback storage');
        this.useFallback = true;
      }
    }
  }

  async initializeCollection() {
    try {
      this._initializeChromaClient();
      
      if (this.useFallback) {
        console.log('Using fallback storage (in-memory)');
        return;
      }

      // Check if collection exists, if not create it
      const collections = await this.client.listCollections();
      const collectionExists = collections.some(col => col.name === this.collectionName);
      
      if (!collectionExists) {
        this.collection = await this.client.createCollection({
          name: this.collectionName,
          metadata: {
            description: 'Multi-language document embeddings for RAG system'
          }
        });
        console.log(`Created collection: ${this.collectionName}`);
      } else {
        this.collection = await this.client.getCollection({
          name: this.collectionName
        });
        console.log(`Connected to existing collection: ${this.collectionName}`);
      }
    } catch (error) {
      console.warn('ChromaDB initialization failed, using fallback storage:', error.message);
      this.useFallback = true;
    }
  }

  async addDocument(documentId, content, embedding, metadata = {}) {
    try {
      if (this.useFallback) {
        // Store in fallback storage
        this.fallbackStorage.set(documentId, {
          content,
          embedding,
          metadata: {
            content: content.substring(0, 1000),
            language: metadata.language || 'en',
            source: metadata.source || 'unknown',
            timestamp: new Date().toISOString(),
            ...metadata
          }
        });
        console.log(`Added document to fallback storage: ${documentId}`);
        return { success: true, documentId };
      }

      if (!this.collection) {
        await this.initializeCollection();
      }

      const document = {
        ids: [documentId],
        embeddings: [embedding],
        metadatas: [{
          content: content.substring(0, 1000), // Store truncated content as metadata
          language: metadata.language || 'en',
          source: metadata.source || 'unknown',
          timestamp: new Date().toISOString(),
          ...metadata
        }],
        documents: [content]
      };

      await this.collection.add(document);
      console.log(`Added document: ${documentId}`);
      
      return { success: true, documentId };
    } catch (error) {
      console.error('Add document error:', error);
      throw new Error(`Failed to add document: ${error.message}`);
    }
  }

  async addBatchDocuments(documents) {
    try {
      if (this.useFallback) {
        // Store in fallback storage
        for (const doc of documents) {
          this.fallbackStorage.set(doc.id, {
            content: doc.content,
            embedding: doc.embedding,
            metadata: {
              content: doc.content.substring(0, 1000),
              language: doc.language || 'en',
              source: doc.source || 'unknown',
              timestamp: new Date().toISOString(),
              ...doc.metadata
            }
          });
        }
        console.log(`Added ${documents.length} documents to fallback storage`);
        return { success: true, count: documents.length };
      }

      if (!this.collection) {
        await this.initializeCollection();
      }

      const batchData = {
        ids: documents.map(doc => doc.id),
        embeddings: documents.map(doc => doc.embedding),
        metadatas: documents.map(doc => ({
          content: doc.content.substring(0, 1000),
          language: doc.language || 'en',
          source: doc.source || 'unknown',
          timestamp: new Date().toISOString(),
          ...doc.metadata
        })),
        documents: documents.map(doc => doc.content)
      };

      await this.collection.add(batchData);
      console.log(`Added ${documents.length} documents in batch`);
      
      return { success: true, count: documents.length };
    } catch (error) {
      console.error('Batch add documents error:', error);
      throw new Error(`Failed to add batch documents: ${error.message}`);
    }
  }

  async searchDocuments(queryEmbedding, options = {}) {
    try {
      if (this.useFallback) {
        // Simple similarity search in fallback storage
        const {
          topK = parseInt(process.env.TOP_K_RESULTS) || 5,
          filter = {}
        } = options;

        const results = [];
        for (const [id, doc] of this.fallbackStorage.entries()) {
          // Simple cosine similarity calculation
          const similarity = this._calculateCosineSimilarity(queryEmbedding, doc.embedding);
          
          // Apply language filter if specified
          if (filter.language && filter.language.$eq && doc.metadata.language !== filter.language.$eq) {
            continue;
          }

          results.push({
            id,
            content: doc.content,
            metadata: doc.metadata,
            distance: 1 - similarity,
            similarity
          });
        }

        // Sort by similarity and take top K
        results.sort((a, b) => b.similarity - a.similarity);
        const topResults = results.slice(0, topK);

        // Filter by similarity threshold
        const threshold = parseFloat(process.env.SIMILARITY_THRESHOLD) || 0.7;
        const filteredResults = topResults.filter(result => result.similarity >= threshold);

        return filteredResults;
      }

      if (!this.collection) {
        await this.initializeCollection();
      }

      const {
        topK = parseInt(process.env.TOP_K_RESULTS) || 5,
        filter = {},
        includeMetadata = true,
        includeDocuments = true
      } = options;

      const searchResults = await this.collection.query({
        queryEmbeddings: [queryEmbedding],
        nResults: topK,
        where: filter,
        include: ['metadatas', 'documents', 'distances']
      });

      const results = searchResults.ids[0].map((id, index) => ({
        id,
        content: searchResults.documents[0][index],
        metadata: searchResults.metadatas[0][index],
        distance: searchResults.distances[0][index],
        similarity: 1 - searchResults.distances[0][index] // Convert distance to similarity
      }));

      // Filter by similarity threshold
      const threshold = parseFloat(process.env.SIMILARITY_THRESHOLD) || 0.7;
      const filteredResults = results.filter(result => result.similarity >= threshold);

      return filteredResults;
    } catch (error) {
      console.error('Search documents error:', error);
      throw new Error(`Failed to search documents: ${error.message}`);
    }
  }

  async searchByLanguage(queryEmbedding, language, options = {}) {
    try {
      const filter = { language: { $eq: language } };
      return await this.searchDocuments(queryEmbedding, { ...options, filter });
    } catch (error) {
      console.error('Language-specific search error:', error);
      throw new Error(`Failed to search by language: ${error.message}`);
    }
  }

  async deleteDocument(documentId) {
    try {
      if (this.useFallback) {
        this.fallbackStorage.delete(documentId);
        console.log(`Deleted document from fallback storage: ${documentId}`);
        return { success: true, documentId };
      }

      if (!this.collection) {
        await this.initializeCollection();
      }

      await this.collection.delete({
        ids: [documentId]
      });
      
      console.log(`Deleted document: ${documentId}`);
      return { success: true, documentId };
    } catch (error) {
      console.error('Delete document error:', error);
      throw new Error(`Failed to delete document: ${error.message}`);
    }
  }

  _calculateCosineSimilarity(vec1, vec2) {
    if (!vec1 || !vec2 || vec1.length !== vec2.length) {
      return 0;
    }

    let dotProduct = 0;
    let norm1 = 0;
    let norm2 = 0;

    for (let i = 0; i < vec1.length; i++) {
      dotProduct += vec1[i] * vec2[i];
      norm1 += vec1[i] * vec1[i];
      norm2 += vec2[i] * vec2[i];
    }

    if (norm1 === 0 || norm2 === 0) {
      return 0;
    }

    return dotProduct / (Math.sqrt(norm1) * Math.sqrt(norm2));
  }

  async getCollectionStats() {
    try {
      if (this.useFallback) {
        return {
          totalDocuments: this.fallbackStorage.size,
          collectionName: this.collectionName
        };
      }

      if (!this.collection) {
        await this.initializeCollection();
      }

      const count = await this.collection.count();
      return {
        totalDocuments: count,
        collectionName: this.collectionName
      };
    } catch (error) {
      console.error('Get collection stats error:', error);
      throw new Error(`Failed to get collection stats: ${error.message}`);
    }
  }

  async getDocumentsByLanguage(language) {
    try {
      if (this.useFallback) {
        const results = [];
        for (const [id, doc] of this.fallbackStorage.entries()) {
          if (doc.metadata.language === language) {
            results.push({
              id,
              content: doc.content,
              metadata: doc.metadata
            });
          }
        }
        return results;
      }

      if (!this.collection) {
        await this.initializeCollection();
      }

      const results = await this.collection.get({
        where: { language: { $eq: language } },
        include: ['metadatas', 'documents']
      });

      return results.ids.map((id, index) => ({
        id,
        content: results.documents[index],
        metadata: results.metadatas[index]
      }));
    } catch (error) {
      console.error('Get documents by language error:', error);
      throw new Error(`Failed to get documents by language: ${error.message}`);
    }
  }
}

module.exports = new VectorDatabaseService();
