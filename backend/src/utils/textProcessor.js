class TextProcessor {
  constructor() {
    this.chunkSize = parseInt(process.env.CHUNK_SIZE) || 1000;
    this.chunkOverlap = parseInt(process.env.CHUNK_OVERLAP) || 200;
  }

  /**
   * Clean and preprocess text
   */
  cleanText(text) {
    if (!text || typeof text !== 'string') {
      return '';
    }

    return text
      .replace(/\s+/g, ' ') // Replace multiple spaces with single space
      .replace(/\n+/g, '\n') // Replace multiple newlines with single newline
      .trim();
  }

  /**
   * Split text into sentences
   */
  splitIntoSentences(text) {
    const sentences = text.match(/[^.!?]+[.!?]+/g) || [];
    return sentences.map(sentence => sentence.trim()).filter(sentence => sentence.length > 0);
  }

  /**
   * Split text into chunks with overlap
   */
  chunkText(text, chunkSize = this.chunkSize, overlap = this.chunkOverlap) {
    const cleanedText = this.cleanText(text);
    const sentences = this.splitIntoSentences(cleanedText);
    const chunks = [];
    let currentChunk = '';
    let currentLength = 0;

    for (let i = 0; i < sentences.length; i++) {
      const sentence = sentences[i];
      const sentenceLength = sentence.length;

      // If adding this sentence would exceed chunk size
      if (currentLength + sentenceLength > chunkSize && currentChunk.length > 0) {
        chunks.push(currentChunk.trim());
        
        // Start new chunk with overlap
        const overlapText = this.getOverlapText(currentChunk, overlap);
        currentChunk = overlapText + ' ' + sentence;
        currentLength = overlapText.length + sentenceLength + 1;
      } else {
        currentChunk += (currentChunk ? ' ' : '') + sentence;
        currentLength += sentenceLength + (currentChunk ? 1 : 0);
      }
    }

    // Add the last chunk if it has content
    if (currentChunk.trim().length > 0) {
      chunks.push(currentChunk.trim());
    }

    return chunks;
  }

  /**
   * Get overlap text from the end of a chunk
   */
  getOverlapText(text, overlapSize) {
    if (text.length <= overlapSize) {
      return text;
    }

    const words = text.split(/\s+/);
    let overlapText = '';
    let currentLength = 0;

    // Start from the end and work backwards
    for (let i = words.length - 1; i >= 0; i--) {
      const word = words[i];
      if (currentLength + word.length + 1 <= overlapSize) {
        overlapText = word + (overlapText ? ' ' + overlapText : '');
        currentLength += word.length + (overlapText.includes(' ') ? 1 : 0);
      } else {
        break;
      }
    }

    return overlapText;
  }

  /**
   * Extract metadata from text
   */
  extractMetadata(text, filename = '') {
    const metadata = {
      filename: filename,
      length: text.length,
      wordCount: text.split(/\s+/).length,
      sentenceCount: this.splitIntoSentences(text).length,
      chunkCount: this.chunkText(text).length,
      createdAt: new Date().toISOString(),
      language: null // Will be detected separately
    };

    // Extract potential title from first few sentences
    const sentences = this.splitIntoSentences(text);
    if (sentences.length > 0) {
      const firstSentence = sentences[0];
      if (firstSentence.length < 200) {
        metadata.potentialTitle = firstSentence;
      }
    }

    return metadata;
  }

  /**
   * Remove special characters and normalize text
   */
  normalizeText(text) {
    return text
      .replace(/[^\w\s\u00C0-\u017F\u4E00-\u9FFF\u3040-\u309F\u30A0-\u30FF\u0600-\u06FF]/g, ' ') // Keep alphanumeric, spaces, and Unicode characters for various languages
      .replace(/\s+/g, ' ')
      .trim();
  }

  /**
   * Calculate text similarity using Jaccard similarity
   */
  calculateSimilarity(text1, text2) {
    const words1 = new Set(text1.toLowerCase().split(/\s+/));
    const words2 = new Set(text2.toLowerCase().split(/\s+/));

    const intersection = new Set([...words1].filter(x => words2.has(x)));
    const union = new Set([...words1, ...words2]);

    return intersection.size / union.size;
  }

  /**
   * Extract keywords from text
   */
  extractKeywords(text, maxKeywords = 10) {
    const words = text.toLowerCase().split(/\s+/);
    const wordFreq = {};

    // Count word frequencies
    words.forEach(word => {
      if (word.length > 3) { // Filter out short words
        wordFreq[word] = (wordFreq[word] || 0) + 1;
      }
    });

    // Sort by frequency and return top keywords
    return Object.entries(wordFreq)
      .sort(([,a], [,b]) => b - a)
      .slice(0, maxKeywords)
      .map(([word]) => word);
  }
}

module.exports = new TextProcessor();
