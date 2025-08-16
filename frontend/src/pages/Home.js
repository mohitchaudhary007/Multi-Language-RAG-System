import React, { useState, useEffect } from 'react';
import {
  Container,
  Typography,
  Grid,
  Card,
  CardContent,
  CardActions,
  Button,
  Box,
  Paper,
  Chip,
  Alert,
  CircularProgress,
} from '@mui/material';
import {
  Search as SearchIcon,
  Upload as UploadIcon,
  Translate as TranslateIcon,
  Analytics as AnalyticsIcon,
  CheckCircle as CheckCircleIcon,
  Error as ErrorIcon,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { healthCheck, documentAPI } from '../services/api';

const Home = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [systemStatus, setSystemStatus] = useState('checking');
  const [stats, setStats] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    checkSystemStatus();
    loadStats();
  }, []);

  const checkSystemStatus = async () => {
    try {
      console.log('Checking system status...');
      const response = await healthCheck();
      console.log('Health check response:', response);
      setSystemStatus('online');
      setError(null);
    } catch (error) {
      console.error('Health check failed:', error);
      setSystemStatus('offline');
      setError(`Backend service is not available: ${error.message}`);
    }
  };

  const loadStats = async () => {
    try {
      const response = await documentAPI.getStats();
      setStats(response.data.data);
    } catch (error) {
      console.error('Failed to load stats:', error);
    }
  };

  const features = [
    {
      title: t('home.features.query.title'),
      description: t('home.features.query.description'),
      icon: <SearchIcon sx={{ fontSize: 40 }} />,
      color: '#1976d2',
      path: '/query',
    },
    {
      title: t('home.features.documents.title'),
      description: t('home.features.documents.description'),
      icon: <UploadIcon sx={{ fontSize: 40 }} />,
      color: '#2e7d32',
      path: '/documents',
    },
    {
      title: t('home.features.translation.title'),
      description: t('home.features.translation.description'),
      icon: <TranslateIcon sx={{ fontSize: 40 }} />,
      color: '#ed6c02',
      path: '/translation',
    },
    {
      title: t('home.features.analytics.title'),
      description: t('home.features.analytics.description'),
      icon: <AnalyticsIcon sx={{ fontSize: 40 }} />,
      color: '#9c27b0',
      path: '/analytics',
    },
  ];

  const supportedLanguages = [
    { code: 'en', name: 'English', flag: '🇺🇸' },
    { code: 'es', name: 'Español', flag: '🇪🇸' },
    { code: 'fr', name: 'Français', flag: '🇫🇷' },
    { code: 'de', name: 'Deutsch', flag: '🇩🇪' },
    { code: 'zh', name: '中文', flag: '🇨🇳' },
    { code: 'ja', name: '日本語', flag: '🇯🇵' },
    { code: 'ar', name: 'العربية', flag: '🇸🇦' },
    { code: 'hi', name: 'हिंदी', flag: '🇮🇳' },
  ];

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      {/* Header */}
      <Box sx={{ textAlign: 'center', mb: 6 }}>
        <Typography variant="h3" component="h1" gutterBottom>
          🌐 {t('home.title')}
        </Typography>
        <Typography variant="h6" color="text.secondary" paragraph>
          {t('home.subtitle')}
        </Typography>
        
        {/* System Status */}
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 1, mb: 2 }}>
          {systemStatus === 'checking' && <CircularProgress size={20} />}
          {systemStatus === 'online' && <CheckCircleIcon color="success" />}
          {systemStatus === 'offline' && <ErrorIcon color="error" />}
          <Typography variant="body2" color={systemStatus === 'online' ? 'success.main' : 'error.main'}>
            {systemStatus === 'online' ? t('home.status.online') : t('home.status.offline')}
          </Typography>
        </Box>

        {error && (
          <Alert severity="warning" sx={{ maxWidth: 600, mx: 'auto', mb: 3 }}>
            {error}
          </Alert>
        )}
      </Box>

      {/* Features Grid */}
      <Grid container spacing={4} sx={{ mb: 6 }}>
        {features.map((feature, index) => (
          <Grid item xs={12} sm={6} md={3} key={index}>
            <Card
              sx={{
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                transition: 'transform 0.2s, box-shadow 0.2s',
                '&:hover': {
                  transform: 'translateY(-4px)',
                  boxShadow: 4,
                },
              }}
            >
              <CardContent sx={{ flexGrow: 1, textAlign: 'center' }}>
                <Box sx={{ color: feature.color, mb: 2 }}>
                  {feature.icon}
                </Box>
                <Typography gutterBottom variant="h6" component="h2">
                  {feature.title}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {feature.description}
                </Typography>
              </CardContent>
              <CardActions sx={{ justifyContent: 'center', pb: 2 }}>
                <Button
                  size="small"
                  variant="outlined"
                  onClick={() => navigate(feature.path)}
                  sx={{ color: feature.color, borderColor: feature.color }}
                >
                  {t('home.getStarted')}
                </Button>
              </CardActions>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Stats Section */}
      {stats && (
        <Paper sx={{ p: 3, mb: 6 }}>
          <Typography variant="h5" gutterBottom>
            {t('home.systemStats')}
          </Typography>
          <Grid container spacing={3}>
            <Grid item xs={12} md={4}>
              <Box sx={{ textAlign: 'center' }}>
                <Typography variant="h4" color="primary">
                  {stats.totalDocuments}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {t('home.stats.totalDocuments')}
                </Typography>
              </Box>
            </Grid>
            <Grid item xs={12} md={8}>
              <Typography variant="h6" gutterBottom>
                {t('home.stats.languageDistribution')}
              </Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                {Object.entries(stats.languageDistribution).map(([lang, count]) => (
                  <Chip
                    key={lang}
                    label={`${supportedLanguages.find(l => l.code === lang)?.flag || lang} ${count}`}
                    variant="outlined"
                    size="small"
                  />
                ))}
              </Box>
            </Grid>
          </Grid>
        </Paper>
      )}

      {/* Supported Languages */}
      <Paper sx={{ p: 3 }}>
        <Typography variant="h5" gutterBottom>
          {t('home.supportedLanguages')}
        </Typography>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
          {supportedLanguages.map((lang) => (
            <Chip
              key={lang.code}
              label={`${lang.flag} ${lang.name}`}
              variant="outlined"
              size="medium"
            />
          ))}
        </Box>
      </Paper>
    </Container>
  );
};

export default Home;
