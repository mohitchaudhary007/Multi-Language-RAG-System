import React, { useState, useEffect } from 'react';
import {
  Container,
  Typography,
  Box,
  Paper,
  Grid,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Alert,
} from '@mui/material';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { useTranslation } from 'react-i18next';
import { documentAPI } from '../services/api';

const Analytics = () => {
  const { t } = useTranslation();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadAnalytics();
  }, []);

  const loadAnalytics = async () => {
    try {
      const response = await documentAPI.getStats();
      setStats(response.data.data);
    } catch (error) {
      setError('Failed to load analytics data');
    } finally {
      setLoading(false);
    }
  };

  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8', '#82CA9D', '#FFC658'];

  const languageData = stats?.languageDistribution ? 
    Object.entries(stats.languageDistribution).map(([lang, count]) => ({
      name: lang.toUpperCase(),
      value: count,
    })) : [];

  const barData = stats?.languageDistribution ?
    Object.entries(stats.languageDistribution).map(([lang, count]) => ({
      language: lang.toUpperCase(),
      documents: count,
    })) : [];

  if (loading) {
    return (
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
          <CircularProgress />
        </Box>
      </Container>
    );
  }

  if (error) {
    return (
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Alert severity="error">{error}</Alert>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Typography variant="h4" gutterBottom>
        📊 {t('analytics.title')}
      </Typography>
      <Typography variant="body1" color="text.secondary" paragraph>
        {t('analytics.description')}
      </Typography>

      {/* Summary Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} md={4}>
          <Card>
            <CardContent>
              <Typography variant="h3" color="primary" gutterBottom>
                {stats?.totalDocuments || 0}
              </Typography>
              <Typography variant="h6" color="text.secondary">
                {t('analytics.totalDocuments')}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        
        <Grid item xs={12} md={4}>
          <Card>
            <CardContent>
              <Typography variant="h3" color="secondary" gutterBottom>
                {Object.keys(stats?.languageDistribution || {}).length}
              </Typography>
              <Typography variant="h6" color="text.secondary">
                {t('analytics.supportedLanguages')}
              </Typography>
            </CardContent>
          </Card>
        
        </Grid>
        
        <Grid item xs={12} md={4}>
          <Card>
            <CardContent>
              <Typography variant="h3" color="success.main" gutterBottom>
                {stats?.collectionName || 'N/A'}
              </Typography>
              <Typography variant="h6" color="text.secondary">
                {t('analytics.collectionName')}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Language Distribution Charts */}
      <Grid container spacing={4}>
        {/* Bar Chart */}
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              📈 {t('analytics.languageDistribution')}
            </Typography>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={barData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="language" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="documents" fill="#8884d8" />
              </BarChart>
            </ResponsiveContainer>
          </Paper>
        </Grid>

        {/* Pie Chart */}
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              🥧 {t('analytics.languageBreakdown')}
            </Typography>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={languageData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {languageData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </Paper>
        </Grid>
      </Grid>

      {/* Language Details */}
      {stats?.languageDistribution && (
        <Paper sx={{ p: 3, mt: 4 }}>
          <Typography variant="h6" gutterBottom>
            🌐 {t('analytics.languageDetails')}
          </Typography>
          <Grid container spacing={2}>
            {Object.entries(stats.languageDistribution).map(([lang, count]) => (
              <Grid item xs={12} sm={6} md={3} key={lang}>
                <Card variant="outlined">
                  <CardContent>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Typography variant="h6">
                        {lang.toUpperCase()}
                      </Typography>
                      <Chip
                        label={count}
                        color="primary"
                        size="small"
                      />
                    </Box>
                    <Typography variant="body2" color="text.secondary">
                      {((count / stats.totalDocuments) * 100).toFixed(1)}% of total
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        </Paper>
      )}

      {/* System Information */}
      <Paper sx={{ p: 3, mt: 4 }}>
        <Typography variant="h6" gutterBottom>
          ⚙️ {t('analytics.systemInfo')}
        </Typography>
        <Grid container spacing={2}>
          <Grid item xs={12} md={6}>
            <Typography variant="subtitle2" color="primary">
              {t('analytics.collectionName')}
            </Typography>
            <Typography variant="body1">
              {stats?.collectionName || 'N/A'}
            </Typography>
          </Grid>
          <Grid item xs={12} md={6}>
            <Typography variant="subtitle2" color="primary">
              {t('analytics.totalDocuments')}
            </Typography>
            <Typography variant="body1">
              {stats?.totalDocuments || 0}
            </Typography>
          </Grid>
        </Grid>
      </Paper>
    </Container>
  );
};

export default Analytics;
