import React, { useState, useEffect } from 'react';
import {
  Container,
  Typography,
  TextField,
  Button,
  Box,
  Paper,
  Card,
  CardContent,
  Grid,
  Chip,
  Alert,
  CircularProgress,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Divider,
  LinearProgress,
} from '@mui/material';
import {
  Search as SearchIcon,
  Translate as TranslateIcon,
  ExpandMore as ExpandMoreIcon,
  Language as LanguageIcon,
  ContentCopy as CopyIcon,
} from '@mui/icons-material';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../contexts/LanguageContext';
import { queryAPI } from '../services/api';

const Query = () => {
  const { t } = useTranslation();
  const { currentLanguage, languageOptions } = useLanguage();
  const [query, setQuery] = useState('');
  const [response, setResponse] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selectedLanguage, setSelectedLanguage] = useState(currentLanguage);
  const [suggestions, setSuggestions] = useState([]);
  const [crossLanguageMode, setCrossLanguageMode] = useState(false);
  const [sourceLanguage, setSourceLanguage] = useState(currentLanguage);
  const [targetLanguage, setTargetLanguage] = useState(currentLanguage);

  useEffect(() => {
    loadSuggestions(selectedLanguage);
  }, [selectedLanguage]);

  const loadSuggestions = async (language) => {
    try {
      const response = await queryAPI.getSuggestions(language);
      setSuggestions(response.data.data.suggestions);
    } catch (error) {
      console.error('Failed to load suggestions:', error);
    }
  };

  const handleQuery = async () => {
    if (!query.trim()) return;

    setLoading(true);
    setError(null);
    setResponse(null);

    try {
      let result;
      if (crossLanguageMode) {
        result = await queryAPI.crossLanguageQuery({
          query,
          sourceLanguage,
          targetLanguage,
        });
      } else {
        result = await queryAPI.query({
          query,
          language: selectedLanguage,
        });
      }

      setResponse(result.data.data);
    } catch (error) {
      setError(error.response?.data?.error || 'An error occurred while processing your query');
    } finally {
      setLoading(false);
    }
  };

  const handleSuggestionClick = (suggestion) => {
    setQuery(suggestion);
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
  };

  const formatConfidence = (confidence) => {
    return Math.round(confidence * 100);
  };

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Typography variant="h4" gutterBottom>
        🔍 {t('query.title')}
      </Typography>
      <Typography variant="body1" color="text.secondary" paragraph>
        {t('query.description')}
      </Typography>

      {/* Query Input Section */}
      <Paper sx={{ p: 3, mb: 4 }}>
        <Grid container spacing={3}>
          <Grid item xs={12} md={8}>
            <TextField
              fullWidth
              multiline
              rows={3}
              variant="outlined"
              label={t('query.inputLabel')}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('query.placeholder')}
              disabled={loading}
            />
          </Grid>
          <Grid item xs={12} md={4}>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <FormControl fullWidth>
                <InputLabel>{t('query.language')}</InputLabel>
                <Select
                  value={selectedLanguage}
                  onChange={(e) => setSelectedLanguage(e.target.value)}
                  label={t('query.language')}
                  disabled={loading}
                >
                  {languageOptions.map((lang) => (
                    <MenuItem key={lang.code} value={lang.code}>
                      {lang.flag} {lang.name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              <Button
                variant="contained"
                startIcon={<SearchIcon />}
                onClick={handleQuery}
                disabled={!query.trim() || loading}
                fullWidth
                size="large"
              >
                {loading ? <CircularProgress size={24} /> : t('query.search')}
              </Button>
            </Box>
          </Grid>
        </Grid>

        {/* Cross-language Mode Toggle */}
        <Box sx={{ mt: 2 }}>
          <Button
            variant="outlined"
            startIcon={<TranslateIcon />}
            onClick={() => setCrossLanguageMode(!crossLanguageMode)}
            size="small"
          >
            {crossLanguageMode ? t('query.disableCrossLanguage') : t('query.enableCrossLanguage')}
          </Button>
        </Box>

        {crossLanguageMode && (
          <Box sx={{ mt: 2, display: 'flex', gap: 2, flexWrap: 'wrap' }}>
            <FormControl size="small">
              <InputLabel>{t('query.sourceLanguage')}</InputLabel>
              <Select
                value={sourceLanguage}
                onChange={(e) => setSourceLanguage(e.target.value)}
                label={t('query.sourceLanguage')}
              >
                {languageOptions.map((lang) => (
                  <MenuItem key={lang.code} value={lang.code}>
                    {lang.flag} {lang.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl size="small">
              <InputLabel>{t('query.targetLanguage')}</InputLabel>
              <Select
                value={targetLanguage}
                onChange={(e) => setTargetLanguage(e.target.value)}
                label={t('query.targetLanguage')}
              >
                {languageOptions.map((lang) => (
                  <MenuItem key={lang.code} value={lang.code}>
                    {lang.flag} {lang.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Box>
        )}
      </Paper>

      {/* Query Suggestions */}
      {suggestions.length > 0 && (
        <Paper sx={{ p: 3, mb: 4 }}>
          <Typography variant="h6" gutterBottom>
            💡 {t('query.suggestions')}
          </Typography>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
            {suggestions.map((suggestion, index) => (
              <Chip
                key={index}
                label={suggestion}
                variant="outlined"
                onClick={() => handleSuggestionClick(suggestion)}
                sx={{ cursor: 'pointer' }}
              />
            ))}
          </Box>
        </Paper>
      )}

      {/* Error Display */}
      {error && (
        <Alert severity="error" sx={{ mb: 4 }}>
          {error}
        </Alert>
      )}

      {/* Response Display */}
      {response && (
        <Paper sx={{ p: 3 }}>
          <Typography variant="h5" gutterBottom>
            📝 {t('query.response')}
          </Typography>

          {/* Confidence Score */}
          <Box sx={{ mb: 3 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
              <Typography variant="body2" color="text.secondary">
                {t('query.confidence')}:
              </Typography>
              <Typography variant="body2" fontWeight="bold">
                {formatConfidence(response.confidence)}%
              </Typography>
            </Box>
            <LinearProgress
              variant="determinate"
              value={formatConfidence(response.confidence)}
              sx={{ height: 8, borderRadius: 4 }}
            />
          </Box>

          {/* Answer */}
          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                {t('query.answer')}
              </Typography>
              <Typography variant="body1" paragraph>
                {response.answer}
              </Typography>
              <Button
                startIcon={<CopyIcon />}
                size="small"
                onClick={() => copyToClipboard(response.answer)}
              >
                {t('query.copyAnswer')}
              </Button>
            </CardContent>
          </Card>

          {/* Sources */}
          {response.sources && response.sources.length > 0 && (
            <Accordion>
              <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                <Typography variant="h6">
                  📚 {t('query.sources')} ({response.sources.length})
                </Typography>
              </AccordionSummary>
              <AccordionDetails>
                <Grid container spacing={2}>
                  {response.sources.map((source, index) => (
                    <Grid item xs={12} key={index}>
                      <Card variant="outlined">
                        <CardContent>
                          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
                            <Typography variant="subtitle2" color="primary">
                              {t('query.source')} {index + 1}
                            </Typography>
                            <Chip
                              label={`${formatConfidence(source.similarity)}%`}
                              size="small"
                              color="secondary"
                            />
                          </Box>
                          <Typography variant="body2" color="text.secondary" paragraph>
                            {source.content}
                          </Typography>
                          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                            {source.metadata?.language && (
                              <Chip
                                icon={<LanguageIcon />}
                                label={source.metadata.language.toUpperCase()}
                                size="small"
                                variant="outlined"
                              />
                            )}
                            {source.metadata?.source && (
                              <Chip
                                label={source.metadata.source}
                                size="small"
                                variant="outlined"
                              />
                            )}
                          </Box>
                        </CardContent>
                      </Card>
                    </Grid>
                  ))}
                </Grid>
              </AccordionDetails>
            </Accordion>
          )}

          {/* Query Information */}
          <Divider sx={{ my: 3 }} />
          <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
            <Chip
              icon={<LanguageIcon />}
              label={`${t('query.queryLanguage')}: ${response.queryLanguage?.toUpperCase() || 'N/A'}`}
              variant="outlined"
            />
            <Chip
              icon={<LanguageIcon />}
              label={`${t('query.responseLanguage')}: ${response.language?.toUpperCase() || 'N/A'}`}
              variant="outlined"
            />
            {response.searchResults && (
              <Chip
                label={`${t('query.resultsFound')}: ${response.searchResults.length}`}
                variant="outlined"
              />
            )}
          </Box>
        </Paper>
      )}
    </Container>
  );
};

export default Query;
