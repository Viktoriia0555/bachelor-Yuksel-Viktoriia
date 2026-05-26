const DEFAULT_LANGUAGE = 'en';
const SUPPORTED_LANGUAGES = new Set(['en', 'uk']);

function normalizeLanguage(language) {
  const value = String(language || '').toLowerCase().split(',')[0].trim().slice(0, 2);
  return SUPPORTED_LANGUAGES.has(value) ? value : DEFAULT_LANGUAGE;
}

function getRequestLanguage(req) {
  return normalizeLanguage(
    req.headers['x-language'] ||
      req.headers['x-locale'] ||
      req.query?.language ||
      req.query?.lang ||
      req.headers['accept-language'],
  );
}

module.exports = {
  DEFAULT_LANGUAGE,
  getRequestLanguage,
  normalizeLanguage,
};
