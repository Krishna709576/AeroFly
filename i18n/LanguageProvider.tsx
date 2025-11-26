
import React, { createContext, useState, useContext, ReactNode, useCallback } from 'react';
import { translations } from '../screens/farmer/locales';

type Language = 'en' | 'te';

interface LanguageContextType {
  language: Language;
  setLanguage: (language: Language) => void;
  t: (key: string, replacements?: { [key: string]: string | number }) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [language, setLanguage] = useState<Language>('te'); // Default to Telugu

  const t = useCallback((key: string, replacements?: { [key: string]: string | number }) => {
    let text = translations[language][key] || translations.en[key] || key;
    
    if (replacements) {
      Object.keys(replacements).forEach(placeholder => {
        text = text.replace(`{{${placeholder}}}`, String(replacements[placeholder]));
      });
    }
    
    return text;
  }, [language]);

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLocalization = () => {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error('useLocalization must be used within a LanguageProvider');
  }
  return context;
};