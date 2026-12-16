import { translations } from './translations'

let currentLanguage = 'es'

export const i18n = {
  setLanguage(language) {
    currentLanguage = language
  },
  getLanguage() {
    return currentLanguage
  },
  t(key, options) {
    const dict = translations[currentLanguage] || translations.es || {}
    let text = dict[key] || translations.es?.[key] || key

    if (options) {
      Object.keys(options).forEach((k) => {
        text = text.replace(`{{${k}}}`, String(options[k]))
      })
    }

    return text
  },
}
