import React, { useState } from 'react';
import {
  Container,
  Typography,
  TextField,
  Button,
  Box,
  Paper,
  Grid,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Chip,
  Alert,
  CircularProgress,
  Card,
  CardContent,
  Switch,
  FormControlLabel,
  Divider,
  IconButton,
} from '@mui/material';
import {
  Translate as TranslateIcon,
  SwapHoriz as SwapIcon,
  ContentCopy as CopyIcon,
  Language as LanguageIcon,
} from '@mui/icons-material';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../contexts/LanguageContext';
import { languageAPI } from '../services/api';

const Translation = () => {
  const { t } = useTranslation();
  const { currentLanguage, languageOptions } = useLanguage();
  const [sourceText, setSourceText] = useState('');
  const [translatedText, setTranslatedText] = useState('');
  const [sourceLanguage, setSourceLanguage] = useState(currentLanguage);
  const [targetLanguage, setTargetLanguage] = useState(currentLanguage);
  const [preserveContext, setPreserveContext] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [detectedLanguage, setDetectedLanguage] = useState(null);

  const handleTranslate = async () => {
    if (!sourceText.trim()) return;

    setLoading(true);
    setError(null);
    setTranslatedText('');

    try {
      const response = await languageAPI.translate({
        text: sourceText,
        sourceLanguage,
        targetLanguage,
        preserveContext,
      });

      setTranslatedText(response.data.data.translatedText);
    } catch (error) {
      setError(error.response?.data?.error || 'Translation failed');
    } finally {
      setLoading(false);
    }
  };

  const handleDetectLanguage = async () => {
    if (!sourceText.trim()) return;

    setLoading(true);
    setError(null);

    try {
      const response = await languageAPI.detect({
        text: sourceText,
      });

      setDetectedLanguage(response.data.data.detectedLanguage);
      setSourceLanguage(response.data.data.detectedLanguage);
    } catch (error) {
      setError(error.response?.data?.error || 'Language detection failed');
    } finally {
      setLoading(false);
    }
  };

  const handleSwapLanguages = () => {
    const temp = sourceLanguage;
    setSourceLanguage(targetLanguage);
    setTargetLanguage(temp);
    setSourceText(translatedText);
    setTranslatedText('');
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
  };

  const clearAll = () => {
    setSourceText('');
    setTranslatedText('');
    setDetectedLanguage(null);
    setError(null);
  };

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Typography variant="h4" gutterBottom>
        🌐 {t('translation.title')}
      </Typography>
      <Typography variant="body1" color="text.secondary" paragraph>
        {t('translation.description')}
      </Typography>

      {/* Language Selection */}
      <Paper sx={{ p: 3, mb: 4 }}>
        <Typography variant="h6" gutterBottom>
          ⚙️ {t('translation.languageSettings')}
        </Typography>
        
        <Grid container spacing={3} alignItems="center">
          <Grid item xs={12} md={4}>
            <FormControl fullWidth>
              <InputLabel>{t('translation.sourceLanguage')}</InputLabel>
              <Select
                value={sourceLanguage}
                onChange={(e) => setSourceLanguage(e.target.value)}
                label={t('translation.sourceLanguage')}
              >
                {languageOptions.map((lang) => (
                  <MenuItem key={lang.code} value={lang.code}>
                    {lang.flag} {lang.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>

          <Grid item xs={12} md={1}>
            <Box sx={{ display: 'flex', justifyContent: 'center' }}>
              <IconButton onClick={handleSwapLanguages} color="primary">
                <SwapIcon />
              </IconButton>
            </Box>
          </Grid>

          <Grid item xs={12} md={4}>
            <FormControl fullWidth>
              <InputLabel>{t('translation.targetLanguage')}</InputLabel>
              <Select
                value={targetLanguage}
                onChange={(e) => setTargetLanguage(e.target.value)}
                label={t('translation.targetLanguage')}
              >
                {languageOptions.map((lang) => (
                  <MenuItem key={lang.code} value={lang.code}>
                    {lang.flag} {lang.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>

          <Grid item xs={12} md={3}>
            <FormControlLabel
              control={
                <Switch
                  checked={preserveContext}
                  onChange={(e) => setPreserveContext(e.target.checked)}
                />
              }
              label={t('translation.preserveContext')}
            />
          </Grid>
        </Grid>

        {detectedLanguage && (
          <Box sx={{ mt: 2 }}>
            <Chip
              icon={<LanguageIcon />}
              label={`${t('translation.detectedLanguage')}: ${languageOptions.find(l => l.code === detectedLanguage)?.name || detectedLanguage}`}
              color="info"
              variant="outlined"
            />
          </Box>
        )}
      </Paper>

      {/* Translation Area */}
      <Grid container spacing={4}>
        {/* Source Text */}
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 3, height: '100%' }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Typography variant="h6">
                📝 {t('translation.sourceText')}
              </Typography>
              <Box sx={{ display: 'flex', gap: 1 }}>
                <Button
                  size="small"
                  variant="outlined"
                  onClick={handleDetectLanguage}
                  disabled={!sourceText.trim() || loading}
                >
                  {t('translation.detectLanguage')}
                </Button>
                <Button
                  size="small"
                  variant="outlined"
                  onClick={() => copyToClipboard(sourceText)}
                  disabled={!sourceText.trim()}
                >
                  <CopyIcon />
                </Button>
              </Box>
            </Box>
            
            <TextField
              fullWidth
              multiline
              rows={12}
              variant="outlined"
              value={sourceText}
              onChange={(e) => setSourceText(e.target.value)}
              placeholder={t('translation.sourcePlaceholder')}
              disabled={loading}
            />
          </Paper>
        </Grid>

        {/* Translated Text */}
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 3, height: '100%' }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Typography variant="h6">
                ✨ {t('translation.translatedText')}
              </Typography>
              <Button
                size="small"
                variant="outlined"
                onClick={() => copyToClipboard(translatedText)}
                disabled={!translatedText.trim()}
              >
                <CopyIcon />
              </Button>
            </Box>
            
            <TextField
              fullWidth
              multiline
              rows={12}
              variant="outlined"
              value={translatedText}
              InputProps={{ readOnly: true }}
              placeholder={t('translation.translatedPlaceholder')}
            />
          </Paper>
        </Grid>
      </Grid>

      {/* Action Buttons */}
      <Box sx={{ display: 'flex', gap: 2, mt: 4, justifyContent: 'center' }}>
        <Button
          variant="contained"
          size="large"
          startIcon={<TranslateIcon />}
          onClick={handleTranslate}
          disabled={!sourceText.trim() || loading || sourceLanguage === targetLanguage}
        >
          {loading ? <CircularProgress size={24} /> : t('translation.translate')}
        </Button>
        
        <Button
          variant="outlined"
          size="large"
          onClick={clearAll}
          disabled={loading}
        >
          {t('translation.clear')}
        </Button>
      </Box>

      {/* Error Display */}
      {error && (
        <Alert severity="error" sx={{ mt: 4 }}>
          {error}
        </Alert>
      )}

      {/* Translation Info */}
      {translatedText && (
        <Paper sx={{ p: 3, mt: 4 }}>
          <Typography variant="h6" gutterBottom>
            ℹ️ {t('translation.translationInfo')}
          </Typography>
          
          <Grid container spacing={2}>
            <Grid item xs={12} md={6}>
              <Card variant="outlined">
                <CardContent>
                  <Typography variant="subtitle2" color="primary" gutterBottom>
                    {t('translation.sourceInfo')}
                  </Typography>
                  <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                    <Chip
                      icon={<LanguageIcon />}
                      label={languageOptions.find(l => l.code === sourceLanguage)?.name || sourceLanguage}
                      size="small"
                    />
                    <Chip
                      label={`${sourceText.length} ${t('translation.characters')}`}
                      size="small"
                      variant="outlined"
                    />
                  </Box>
                </CardContent>
              </Card>
            </Grid>
            
            <Grid item xs={12} md={6}>
              <Card variant="outlined">
                <CardContent>
                  <Typography variant="subtitle2" color="primary" gutterBottom>
                    {t('translation.targetInfo')}
                  </Typography>
                  <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                    <Chip
                      icon={<LanguageIcon />}
                      label={languageOptions.find(l => l.code === targetLanguage)?.name || targetLanguage}
                      size="small"
                    />
                    <Chip
                      label={`${translatedText.length} ${t('translation.characters')}`}
                      size="small"
                      variant="outlined"
                    />
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          </Grid>
          
          <Divider sx={{ my: 2 }} />
          
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
            <Chip
              label={preserveContext ? t('translation.contextPreserved') : t('translation.contextNotPreserved')}
              color={preserveContext ? 'success' : 'warning'}
              size="small"
            />
            {detectedLanguage && (
              <Chip
                label={t('translation.autoDetected')}
                color="info"
                size="small"
              />
            )}
          </Box>
        </Paper>
      )}
    </Container>
  );
};

export default Translation;
