
import React from 'react';
import { useLocalization } from '../i18n/LanguageProvider';

export const LanguageToggle: React.FC = () => {
    const { language, setLanguage } = useLocalization();

    const toggleLanguage = () => {
        setLanguage(language === 'en' ? 'te' : 'en');
    };

    return (
        <button
            onClick={toggleLanguage}
            className="flex items-center justify-center w-24 h-9 rounded-full bg-gray-200 p-1 relative"
            aria-label={`Switch language, current is ${language === 'en' ? 'English' : 'Telugu'}`}
        >
            <span 
                className={`absolute left-1.5 transition-transform duration-300 ease-in-out ${language === 'en' ? 'translate-x-0' : 'translate-x-[80%]' } w-10 h-7 bg-white rounded-full shadow-md`}
            ></span>
            <span className={`z-10 w-1/2 font-semibold text-sm ${language === 'en' ? 'text-primary' : 'text-gray-500'}`}>EN</span>
            <span className={`z-10 w-1/2 font-semibold text-sm ${language === 'te' ? 'text-primary' : 'text-gray-500'}`}>తె</span>
        </button>
    );
};
