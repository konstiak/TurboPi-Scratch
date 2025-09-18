// Internationalization system for TurboPi Scratch App
class I18n {
    constructor() {
        this.currentLanguage = localStorage.getItem('turbopi-language') || 'en';
        this.translations = {};
        this.loadedLanguages = new Set();
        
        // Initialize with default language
        this.loadLanguage(this.currentLanguage);
    }

    async loadLanguage(lang) {
        if (this.loadedLanguages.has(lang)) {
            this.currentLanguage = lang;
            await this.loadBlocklyMessages(lang);
            this.updateUI();
            return;
        }

        try {
            const response = await fetch(`/locales/${lang}.json`);
            if (!response.ok) {
                throw new Error(`Failed to load language: ${lang}`);
            }
            
            const translations = await response.json();
            this.translations[lang] = translations;
            this.loadedLanguages.add(lang);
            this.currentLanguage = lang;
            
            // Save to localStorage
            localStorage.setItem('turbopi-language', lang);
            
            // Load Blockly message file for the language
            await this.loadBlocklyMessages(lang);
            
            this.updateUI();
            console.log(`✅ Language loaded: ${lang}`);
        } catch (error) {
            console.error(`❌ Failed to load language ${lang}:`, error);
            
            // Fallback to English if not already trying English
            if (lang !== 'en') {
                console.log('Falling back to English...');
                await this.loadLanguage('en');
            }
        }
    }

    async loadBlocklyMessages(lang) {
        try {
            // Remove existing Blockly message script if any
            const existingScript = document.querySelector('script[data-blockly-messages]');
            if (existingScript) {
                existingScript.remove();
            }

            // Load new Blockly message file
            const script = document.createElement('script');
            script.src = `/blockly/msg/${lang}.js`;
            script.setAttribute('data-blockly-messages', lang);
            
            // Wait for script to load
            await new Promise((resolve, reject) => {
                script.onload = resolve;
                script.onerror = () => {
                    console.warn(`Blockly messages for ${lang} not found, keeping current messages`);
                    resolve(); // Don't reject, just continue with current messages
                };
                document.head.appendChild(script);
            });
            
            console.log(`✅ Blockly messages loaded: ${lang}`);
        } catch (error) {
            console.warn(`⚠️ Could not load Blockly messages for ${lang}:`, error);
        }
    }

    // Get translation with nested key support (e.g., 'header.title')
    t(key, fallback = null) {
        const keys = key.split('.');
        let value = this.translations[this.currentLanguage];
        
        for (const k of keys) {
            if (value && typeof value === 'object' && k in value) {
                value = value[k];
            } else {
                // Try fallback to English
                if (this.currentLanguage !== 'en' && this.translations.en) {
                    let englishValue = this.translations.en;
                    for (const ek of keys) {
                        if (englishValue && typeof englishValue === 'object' && ek in englishValue) {
                            englishValue = englishValue[ek];
                        } else {
                            englishValue = null;
                            break;
                        }
                    }
                    if (englishValue) return englishValue;
                }
                
                return fallback || key;
            }
        }
        
        return value || fallback || key;
    }

    // Update all UI elements with data-i18n attributes
    updateUI() {
        // Update elements with data-i18n attribute
        document.querySelectorAll('[data-i18n]').forEach(element => {
            const key = element.getAttribute('data-i18n');
            const translation = this.t(key);
            
            if (element.tagName === 'INPUT' && element.type === 'button') {
                element.value = translation;
            } else if (element.tagName === 'INPUT' && element.placeholder !== undefined) {
                element.placeholder = translation;
            } else {
                // Preserve any HTML structure while updating text
                const htmlContent = element.innerHTML;
                const hasHTML = htmlContent !== element.textContent;
                
                if (hasHTML && element.getAttribute('data-i18n-html') === 'true') {
                    // For elements that should preserve HTML
                    const tempDiv = document.createElement('div');
                    tempDiv.innerHTML = translation;
                    element.innerHTML = tempDiv.innerHTML;
                } else {
                    element.textContent = translation;
                }
            }
        });

        // Update elements with data-i18n-title attribute (tooltips)
        document.querySelectorAll('[data-i18n-title]').forEach(element => {
            const key = element.getAttribute('data-i18n-title');
            element.title = this.t(key);
        });

        // Update elements with data-i18n-category attribute (Blockly toolbox categories)
        document.querySelectorAll('[data-i18n-category]').forEach(element => {
            const key = element.getAttribute('data-i18n-category');
            const translation = this.t(key);
            if (element.getAttribute && element.setAttribute) {
                element.setAttribute('name', translation);
            }
        });

        // Update page title
        const titleElement = document.querySelector('title');
        if (titleElement) {
            titleElement.textContent = this.t('app.title');
        }

        // Update language selector
        this.updateLanguageSelector();
        
        // Trigger custom event for other components to update
        window.dispatchEvent(new CustomEvent('languageChanged', { 
            detail: { language: this.currentLanguage } 
        }));
    }

    updateLanguageSelector() {
        const selector = document.getElementById('languageSelect');
        if (selector) {
            selector.value = this.currentLanguage;
        }
    }

    // Switch language
    async switchLanguage(lang) {
        if (lang !== this.currentLanguage) {
            await this.loadLanguage(lang);
        }
    }

    // Get current language
    getCurrentLanguage() {
        return this.currentLanguage;
    }

    // Get available languages
    getAvailableLanguages() {
        return [
            { code: 'en', name: 'English', flag: '🇺🇸' },
            { code: 'sk', name: 'Slovenčina', flag: '🇸🇰' }
        ];
    }
}

// Create global i18n instance
window.i18n = new I18n();

// Utility function for easy access
window.t = (key, fallback) => window.i18n.t(key, fallback);