const GEMINI_MODEL = 'gemini-2.5-flash-lite';
const GEMINI_TIMEOUT_MS = Number(process.env.GEMINI_TIMEOUT_MS) || 5000;

let cachedGoogleGenAI = null;
let cachedClient = null;

function getGoogleGenAIClass() {
  if (cachedGoogleGenAI !== null) {
    return cachedGoogleGenAI;
  }

  try {
    ({ GoogleGenAI: cachedGoogleGenAI } = require('@google/genai'));
  } catch (_error) {
    cachedGoogleGenAI = undefined;
  }

  return cachedGoogleGenAI;
}

function getGeminiClient() {
  if (cachedClient !== null) {
    return cachedClient;
  }

  if (process.env.NODE_ENV === 'test') {
    cachedClient = undefined;
    return cachedClient;
  }

  const apiKey = process.env.GEMINI_API_KEY;
  const GoogleGenAI = getGoogleGenAIClass();

  if (!apiKey || !GoogleGenAI) {
    cachedClient = undefined;
    return cachedClient;
  }

  cachedClient = new GoogleGenAI({ apiKey });
  return cachedClient;
}

function normalizeGeminiText(text) {
  return String(text || '')
    .replace(/\r/g, '')
    .replace(/\s+/g, ' ')
    .replace(/^(sure|certainly|of course|here'?s|i can see)\s*[,:-]?\s*/i, '')
    .trim();
}

function extractResponseText(response) {
  if (!response) {
    return '';
  }

  if (typeof response.text === 'function') {
    return response.text();
  }

  return response.text || '';
}

function createTimeoutPromise(timeoutMs) {
  return new Promise((_, reject) => {
    setTimeout(() => reject(new Error(`Gemini timeout after ${timeoutMs}ms`)), timeoutMs);
  });
}

async function generateConciseEnglishText(prompt, language = 'en') {
  const client = getGeminiClient();

  if (!client) {
    return null;
  }

  const fullPrompt = [
    language === 'uk' ? 'Відповідай українською мовою.' : 'Respond in English.',
    'Be concise, direct, and specific.',
    'Do not use greetings, disclaimers, apologies, or filler phrases such as "of course", "here is the result", or "I can see".',
    'Use no more than 2-3 short sentences.',
    'Do not use formatting, bullet points, or multiple paragraphs. Return plain linear text only.',
    prompt
  ].join('\n');

  try {
    const response = await Promise.race([
      client.models.generateContent({
        model: GEMINI_MODEL,
        contents: fullPrompt
      }),
      createTimeoutPromise(GEMINI_TIMEOUT_MS)
    ]);

    const text = normalizeGeminiText(extractResponseText(response));
    return text || null;
  } catch (error) {
    console.error('Gemini request failed:', error.message);
    return null;
  }
}

module.exports = {
  GEMINI_MODEL,
  generateConciseEnglishText
};
