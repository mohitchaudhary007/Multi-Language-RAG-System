const { ChromaClient } = require('chromadb');

class DatabaseConfig {
  constructor() {
    this.client = null;
    this.collection = null;
    this.isConnected = false;
  }

  async connect() {
    try {
      const host = process.env.CHROMA_HOST || 'localhost';
      const port = process.env.CHROMA_PORT || 8000;
      
      this.client = new ChromaClient({
        path: `http://${host}:${port}`
      });

      // Test connection
      await this.client.heartbeat();
      this.isConnected = true;
      
      console.log('✅ Connected to ChromaDB successfully');
      
      // Initialize collection
      await this.initializeCollection();
      
      return true;
    } catch (error) {
      console.error('❌ Failed to connect to ChromaDB:', error.message);
      this.isConnected = false;
      return false;
    }
  }

  async initializeCollection() {
    try {
      const collectionName = process.env.CHROMA_COLLECTION_NAME || 'multilingual_documents';
      
      // Check if collection exists
      const collections = await this.client.listCollections();
      const collectionExists = collections.some(col => col.name === collectionName);
      
      if (!collectionExists) {
        // Create new collection
        this.collection = await this.client.createCollection({
          name: collectionName,
          metadata: {
            description: 'Multi-language document embeddings for RAG system',
            created_at: new Date().toISOString()
          }
        });
        console.log(`✅ Created new collection: ${collectionName}`);
      } else {
        // Get existing collection
        this.collection = await this.client.getCollection({
          name: collectionName
        });
        console.log(`✅ Connected to existing collection: ${collectionName}`);
      }
      
      return this.collection;
    } catch (error) {
      console.error('❌ Failed to initialize collection:', error.message);
      throw error;
    }
  }

  async disconnect() {
    try {
      if (this.client) {
        // ChromaDB doesn't have a disconnect method, but we can clean up references
        this.client = null;
        this.collection = null;
        this.isConnected = false;
        console.log('✅ Disconnected from ChromaDB');
      }
    } catch (error) {
      console.error('❌ Error disconnecting from ChromaDB:', error.message);
    }
  }

  getClient() {
    return this.client;
  }

  getCollection() {
    return this.collection;
  }

  isDatabaseConnected() {
    return this.isConnected;
  }
}

// Create singleton instance
const databaseConfig = new DatabaseConfig();

module.exports = databaseConfig;
