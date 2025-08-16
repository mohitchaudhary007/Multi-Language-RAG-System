import React, { createContext, useContext, useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';

const LanguageContext = createContext();

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};

export const LanguageProvider = ({ children }) => {
  const { i18n } = useTranslation();
  const [currentLanguage, setCurrentLanguage] = useState('en');
  const [supportedLanguages] = useState({
    en: { name: 'English', flag: '🇺🇸' },
    es: { name: 'Español', flag: '🇪🇸' },
    fr: { name: 'Français', flag: '🇫🇷' },
    de: { name: 'Deutsch', flag: '🇩🇪' },
    zh: { name: '中文', flag: '🇨🇳' },
    ja: { name: '日本語', flag: '🇯🇵' },
    ar: { name: 'العربية', flag: '🇸🇦' },
    hi: { name: 'हिंदी', flag: '🇮🇳' }
  });

  useEffect(() => {
    // Get language from localStorage or browser preference
    const savedLanguage = localStorage.getItem('preferredLanguage');
    const browserLanguage = navigator.language.split('-')[0];
    const defaultLanguage = savedLanguage || browserLanguage || 'en';
    
    // Check if the language is supported
    const language = supportedLanguages[defaultLanguage] ? defaultLanguage : 'en';
    setCurrentLanguage(language);
    i18n.changeLanguage(language);
  }, [i18n, supportedLanguages]);

  const changeLanguage = (languageCode) => {
    if (supportedLanguages[languageCode]) {
      setCurrentLanguage(languageCode);
      i18n.changeLanguage(languageCode);
      localStorage.setItem('preferredLanguage', languageCode);
    }
  };

  const value = {
    currentLanguage,
    changeLanguage,
    supportedLanguages,
    languageOptions: Object.entries(supportedLanguages).map(([code, lang]) => ({
      code,
      ...lang
    }))
  };

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
};

export default LanguageProvider;
