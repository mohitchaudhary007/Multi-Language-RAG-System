const { MongoClient } = require('mongodb');

class MongoVectorService {
  constructor() {
    this.client = null;
    this.db = null;
    this.collection = null;
    this.collectionName = process.env.MONGODB_COLLECTION_NAME || 'documents';
    this.dbName = process.env.MONGODB_DB_NAME || 'arm';
    this.mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/arm/arm';
    this.initializeConnection();
  }

  async initializeConnection() {
    try {
      this.client = new MongoClient(this.mongoUri);
      await this.client.connect();
      this.db = this.client.db(this.dbName);
      this.collection = this.db.collection(this.collectionName);
      
      // Create indexes for better performance
      await this.collection.createIndex({ language: 1 });
      await this.collection.createIndex({ source: 1 });
      await this.collection.createIndex({ timestamp: -1 });
      
      console.log(`Connected to MongoDB: ${this.dbName}.${this.collectionName}`);
    } catch (error) {
      console.warn('MongoDB connection failed, using fallback storage:', error.message);
      this.useFallback = true;
      this.fallbackStorage = new Map();
    }
  }

  async addDocument(documentId, content, embedding, metadata = {}) {
    try {
      if (this.useFallback) {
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

      const document = {
        _id: documentId,
        content: content,
        embedding: embedding,
        metadata: {
          content: content.substring(0, 1000),
          language: metadata.language || 'en',
          source: metadata.source || 'unknown',
          timestamp: new Date().toISOString(),
          ...metadata
        }
      };

      await this.collection.insertOne(document);
      console.log(`Added document to MongoDB: ${documentId}`);
      
      return { success: true, documentId };
    } catch (error) {
      console.error('Add document error:', error);
      throw new Error(`Failed to add document: ${error.message}`);
    }
  }

  async addBatchDocuments(documents) {
    try {
      if (this.useFallback) {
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

      const documentsToInsert = documents.map(doc => ({
        _id: doc.id,
        content: doc.content,
        embedding: doc.embedding,
        metadata: {
          content: doc.content.substring(0, 1000),
          language: doc.language || 'en',
          source: doc.source || 'unknown',
          timestamp: new Date().toISOString(),
          ...doc.metadata
        }
      }));

      await this.collection.insertMany(documentsToInsert);
      console.log(`Added ${documents.length} documents to MongoDB`);
      
      return { success: true, count: documents.length };
    } catch (error) {
      console.error('Batch add documents error:', error);
      throw new Error(`Failed to add batch documents: ${error.message}`);
    }
  }

  async searchDocuments(queryEmbedding, options = {}) {
    try {
      if (this.useFallback) {
        const {
          topK = parseInt(process.env.TOP_K_RESULTS) || 5,
          filter = {}
        } = options;

        const results = [];
        for (const [id, doc] of this.fallbackStorage.entries()) {
          const similarity = this._calculateCosineSimilarity(queryEmbedding, doc.embedding);
          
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

        results.sort((a, b) => b.similarity - a.similarity);
        const topResults = results.slice(0, topK);

        const threshold = parseFloat(process.env.SIMILARITY_THRESHOLD) || 0.7;
        return topResults.filter(result => result.similarity >= threshold);
      }

      const {
        topK = parseInt(process.env.TOP_K_RESULTS) || 5,
        filter = {}
      } = options;

      // Get all documents and calculate similarity
      let query = {};
      if (filter.language && filter.language.$eq) {
        query['metadata.language'] = filter.language.$eq;
      }

      const documents = await this.collection.find(query).toArray();
      
      const results = documents.map(doc => {
        const similarity = this._calculateCosineSimilarity(queryEmbedding, doc.embedding);
        return {
          id: doc._id,
          content: doc.content,
          metadata: doc.metadata,
          distance: 1 - similarity,
          similarity
        };
      });

      // Sort by similarity and take top K
      results.sort((a, b) => b.similarity - a.similarity);
      const topResults = results.slice(0, topK);

      // Filter by similarity threshold
      const threshold = parseFloat(process.env.SIMILARITY_THRESHOLD) || 0.7;
      return topResults.filter(result => result.similarity >= threshold);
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

      await this.collection.deleteOne({ _id: documentId });
      console.log(`Deleted document from MongoDB: ${documentId}`);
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

      const count = await this.collection.countDocuments();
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

      const documents = await this.collection.find({ 'metadata.language': language }).toArray();
      return documents.map(doc => ({
        id: doc._id,
        content: doc.content,
        metadata: doc.metadata
      }));
    } catch (error) {
      console.error('Get documents by language error:', error);
      throw new Error(`Failed to get documents by language: ${error.message}`);
    }
  }

  async closeConnection() {
    if (this.client) {
      await this.client.close();
      console.log('MongoDB connection closed');
    }
  }
}

module.exports = new MongoVectorService();
