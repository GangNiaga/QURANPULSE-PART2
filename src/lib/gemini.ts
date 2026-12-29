import { GoogleGenAI } from '@google/genai'

/**
 * Shared server-side Gemini client for text, embeddings & grounding interactions.
 */
export const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
})

/**
 * Dedicated server-side Gemini client on v1beta for TTS and audio transcription.
 */
export const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
})

/**
 * Dedicated server-side Gemini client on v1beta for Live API (BidiGenerateContent):
 * gemini-4-live, gemini-4-live-translate, and gemini-3.5-transcribe-live.
 */
export const liveAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
})
