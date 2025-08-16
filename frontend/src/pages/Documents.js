import React, { useState, useEffect } from 'react';
import {
  Container,
  Typography,
  Box,
  Paper,
  Grid,
  Card,
  CardContent,
  Button,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Chip,
  Alert,
  CircularProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  IconButton,
  Divider,
  LinearProgress,
} from '@mui/material';
import {
  Upload as UploadIcon,
  Add as AddIcon,
  Delete as DeleteIcon,
  Language as LanguageIcon,
  Description as DocumentIcon,
  CloudUpload as CloudUploadIcon,
} from '@mui/icons-material';
import { useDropzone } from 'react-dropzone';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../contexts/LanguageContext';
import { documentAPI } from '../services/api';

const Documents = () => {
  const { t } = useTranslation();
  const { currentLanguage, languageOptions } = useLanguage();
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [selectedLanguage, setSelectedLanguage] = useState(currentLanguage);
  const [textContent, setTextContent] = useState('');
  const [source, setSource] = useState('');
  const [description, setDescription] = useState('');
  const [showTextDialog, setShowTextDialog] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  useEffect(() => {
    loadDocuments();
  }, []);

  const loadDocuments = async () => {
    setLoading(true);
    try {
      const response = await documentAPI.getStats();
      // In a real implementation, you would fetch actual documents
      // For now, we'll use the stats to show the system status
      setDocuments([]);
    } catch (error) {
      setError('Failed to load documents');
    } finally {
      setLoading(false);
    }
  };

  const onDrop = async (acceptedFiles) => {
    setUploading(true);
    setError(null);
    setSuccess(null);
    setUploadProgress(0);

    try {
      for (let i = 0; i < acceptedFiles.length; i++) {
        const file = acceptedFiles[i];
        const formData = new FormData();
        formData.append('document', file);
        formData.append('language', selectedLanguage);
        formData.append('source', source || file.name);
        formData.append('description', description);

        // Simulate upload progress
        const progressInterval = setInterval(() => {
          setUploadProgress(prev => Math.min(prev + 10, 90));
        }, 200);

        await documentAPI.upload(formData);
        
        clearInterval(progressInterval);
        setUploadProgress(100);
        
        // Reset form
        setSource('');
        setDescription('');
      }

      setSuccess(`${acceptedFiles.length} document(s) uploaded successfully`);
      loadDocuments();
    } catch (error) {
      setError(error.response?.data?.error || 'Upload failed');
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'text/plain': ['.txt'],
      'text/markdown': ['.md'],
    },
    multiple: true,
  });

  const handleTextUpload = async () => {
    if (!textContent.trim()) return;

    setUploading(true);
    setError(null);
    setSuccess(null);

    try {
      await documentAPI.uploadText({
        content: textContent,
        language: selectedLanguage,
        source: source || 'Text Input',
        description: description,
      });

      setSuccess('Text content uploaded successfully');
      setTextContent('');
      setSource('');
      setDescription('');
      setShowTextDialog(false);
      loadDocuments();
    } catch (error) {
      setError(error.response?.data?.error || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteDocument = async (documentId) => {
    try {
      await documentAPI.delete(documentId);
      setSuccess('Document deleted successfully');
      loadDocuments();
    } catch (error) {
      setError('Failed to delete document');
    }
  };

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Typography variant="h4" gutterBottom>
        📄 {t('documents.title')}
      </Typography>
      <Typography variant="body1" color="text.secondary" paragraph>
        {t('documents.description')}
      </Typography>

      {/* Upload Section */}
      <Grid container spacing={4}>
        {/* File Upload */}
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              📁 {t('documents.fileUpload')}
            </Typography>
            
            <Box
              {...getRootProps()}
              sx={{
                border: '2px dashed',
                borderColor: isDragActive ? 'primary.main' : 'grey.300',
                borderRadius: 2,
                p: 4,
                textAlign: 'center',
                cursor: 'pointer',
                backgroundColor: isDragActive ? 'action.hover' : 'background.paper',
                transition: 'all 0.2s',
                '&:hover': {
                  borderColor: 'primary.main',
                  backgroundColor: 'action.hover',
                },
              }}
            >
              <input {...getInputProps()} />
              <CloudUploadIcon sx={{ fontSize: 48, color: 'primary.main', mb: 2 }} />
              <Typography variant="h6" gutterBottom>
                {isDragActive ? t('documents.dropHere') : t('documents.dragDrop')}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {t('documents.supportedFormats')}
              </Typography>
            </Box>

            {uploading && (
              <Box sx={{ mt: 2 }}>
                <LinearProgress variant="determinate" value={uploadProgress} />
                <Typography variant="body2" sx={{ mt: 1 }}>
                  Uploading... {uploadProgress}%
                </Typography>
              </Box>
            )}
          </Paper>
        </Grid>

        {/* Text Upload */}
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              ✏️ {t('documents.textUpload')}
            </Typography>
            
            <Button
              variant="outlined"
              startIcon={<AddIcon />}
              onClick={() => setShowTextDialog(true)}
              fullWidth
              size="large"
            >
              {t('documents.addText')}
            </Button>
          </Paper>
        </Grid>
      </Grid>

      {/* Language and Metadata Selection */}
      <Paper sx={{ p: 3, mt: 4 }}>
        <Typography variant="h6" gutterBottom>
          ⚙️ {t('documents.uploadSettings')}
        </Typography>
        
        <Grid container spacing={3}>
          <Grid item xs={12} md={4}>
            <FormControl fullWidth>
              <InputLabel>{t('documents.language')}</InputLabel>
              <Select
                value={selectedLanguage}
                onChange={(e) => setSelectedLanguage(e.target.value)}
                label={t('documents.language')}
              >
                {languageOptions.map((lang) => (
                  <MenuItem key={lang.code} value={lang.code}>
                    {lang.flag} {lang.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          
          <Grid item xs={12} md={4}>
            <TextField
              fullWidth
              label={t('documents.source')}
              value={source}
              onChange={(e) => setSource(e.target.value)}
              placeholder={t('documents.sourcePlaceholder')}
            />
          </Grid>
          
          <Grid item xs={12} md={4}>
            <TextField
              fullWidth
              label={t('documents.description')}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t('documents.descriptionPlaceholder')}
            />
          </Grid>
        </Grid>
      </Paper>

      {/* Status Messages */}
      {error && (
        <Alert severity="error" sx={{ mt: 4 }}>
          {error}
        </Alert>
      )}
      
      {success && (
        <Alert severity="success" sx={{ mt: 4 }}>
          {success}
        </Alert>
      )}

      {/* Documents List */}
      <Paper sx={{ p: 3, mt: 4 }}>
        <Typography variant="h6" gutterBottom>
          📚 {t('documents.uploadedDocuments')}
        </Typography>
        
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
            <CircularProgress />
          </Box>
        ) : documents.length === 0 ? (
          <Box sx={{ textAlign: 'center', p: 4 }}>
            <DocumentIcon sx={{ fontSize: 64, color: 'grey.400', mb: 2 }} />
            <Typography variant="h6" color="text.secondary" gutterBottom>
              {t('documents.noDocuments')}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {t('documents.uploadFirst')}
            </Typography>
          </Box>
        ) : (
          <List>
            {documents.map((doc, index) => (
              <React.Fragment key={doc.id}>
                <ListItem>
                  <ListItemText
                    primary={doc.metadata?.source || 'Unknown Source'}
                    secondary={
                      <Box>
                        <Typography variant="body2" color="text.secondary">
                          {doc.metadata?.description || 'No description'}
                        </Typography>
                        <Box sx={{ display: 'flex', gap: 1, mt: 1 }}>
                          <Chip
                            icon={<LanguageIcon />}
                            label={doc.metadata?.language?.toUpperCase() || 'N/A'}
                            size="small"
                            variant="outlined"
                          />
                          <Chip
                            label={new Date(doc.metadata?.timestamp).toLocaleDateString()}
                            size="small"
                            variant="outlined"
                          />
                        </Box>
                      </Box>
                    }
                  />
                  <ListItemSecondaryAction>
                    <IconButton
                      edge="end"
                      onClick={() => handleDeleteDocument(doc.id)}
                      color="error"
                    >
                      <DeleteIcon />
                    </IconButton>
                  </ListItemSecondaryAction>
                </ListItem>
                {index < documents.length - 1 && <Divider />}
              </React.Fragment>
            ))}
          </List>
        )}
      </Paper>

      {/* Text Upload Dialog */}
      <Dialog
        open={showTextDialog}
        onClose={() => setShowTextDialog(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>{t('documents.addTextContent')}</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            multiline
            rows={8}
            label={t('documents.textContent')}
            value={textContent}
            onChange={(e) => setTextContent(e.target.value)}
            placeholder={t('documents.textPlaceholder')}
            sx={{ mt: 2 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowTextDialog(false)}>
            {t('common.cancel')}
          </Button>
          <Button
            onClick={handleTextUpload}
            variant="contained"
            disabled={!textContent.trim() || uploading}
          >
            {uploading ? <CircularProgress size={24} /> : t('documents.upload')}
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default Documents;
