import { GoogleGenAI, Type } from "@google/genai";
import { BirthData, PredictionReport, FiveYearPrediction, Language } from "../types";

export class GeminiService {
  private ai: GoogleGenAI;

  constructor() {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY is missing");
    }
    this.ai = new GoogleGenAI({ apiKey });
  }

  async generateAstrologicalReport(data: BirthData): Promise<PredictionReport> {
    const prompt = `
      Act as a high-precision Vedic and Western Astrologer. 
      Generate a detailed 100% accurate (simulated for the user context) astrological prediction based on:
      Name: ${data.name}
      DOB: ${data.dob}
      Time of Birth: ${data.time}
      Place of Birth: ${data.place}

      Provide the analysis in the following JSON structure:
      - personality: Deep analysis of traits.
      - lifePredictions: Long-term life path.
      - careerGoals: Future and career analysis.
      - financialStability: Economic outlook.
      - healthGuidance: Health predictions for the coming years and guidance.
      - remedies: Specific remedies for hard days and progress.
      - dailyAffirmation: A personalized affirmation.
      - weeklyForecast: What to expect this week.
      - monthlyForecast: Monthly overview.

      Format the long text fields using Markdown for better readability.
    `;

    const response = await this.ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            personality: { type: Type.STRING },
            lifePredictions: { type: Type.STRING },
            careerGoals: { type: Type.STRING },
            financialStability: { type: Type.STRING },
            healthGuidance: { type: Type.STRING },
            remedies: { type: Type.STRING },
            dailyAffirmation: { type: Type.STRING },
            weeklyForecast: { type: Type.STRING },
            monthlyForecast: { type: Type.STRING },
          },
          required: [
            "personality", "lifePredictions", "careerGoals", "financialStability", 
            "healthGuidance", "remedies", "dailyAffirmation", "weeklyForecast", "monthlyForecast"
          ],
        },
      },
    });

    return JSON.parse(response.text) as PredictionReport;
  }

  async generateFiveYearPrediction(data: BirthData, language: Language): Promise<FiveYearPrediction> {
    const langMap = {
      en: "English",
      hi: "Hindi (हिंदी)",
      mr: "Marathi (मराठी)"
    };

    const prompt = `
      Act as an expert Vedic Astrologer.
      Generate a highly detailed, personalized, and deep 5-Year Astrology Prediction (yearly breakdown) for:
      Name: ${data.name}
      DOB: ${data.dob}
      Time of Birth: ${data.time}
      Place of Birth: ${data.place}

      IMPORTANT: You MUST write the ENTIRE prediction and all fields in the specified language: ${langMap[language]}. Use native script, elegant, natural phrasing and vocabulary suitable for professional astrology.

      Provide the response in the following JSON structure:
      - year1: Detailed prophecy for Year 1 (specifically detailing Career, Finances, Health, and Personal shifts).
      - year2: Prophecy for Year 2.
      - year3: Prophecy for Year 3.
      - year4: Prophecy for Year 4.
      - year5: Prophecy for Year 5.
      - summary: Comprehensive 5-year celestial summary summarizing planetary periods (Dasha / transits like Saturn, Jupiter).
      - remedies: Customized remedial advice (fasts, mantras, gemstone options) that the native can use to overcome obstacles during these 5 years.

      Format all text values using beautiful Markdown styling.
    `;

    const response = await this.ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            year1: { type: Type.STRING },
            year2: { type: Type.STRING },
            year3: { type: Type.STRING },
            year4: { type: Type.STRING },
            year5: { type: Type.STRING },
            summary: { type: Type.STRING },
            remedies: { type: Type.STRING },
          },
          required: ["year1", "year2", "year3", "year4", "year5", "summary", "remedies"],
        }
      }
    });

    const parsed = JSON.parse(response.text);
    return {
      ...parsed,
      language
    } as FiveYearPrediction;
  }

  async generateFiveYearAudio(data: BirthData, prediction: FiveYearPrediction, language: Language): Promise<{ audioBase64: string; scriptText: string }> {
    const langMap = {
      en: "English",
      hi: "Hindi (हिंदी)",
      mr: "Marathi (मराठी)"
    };

    const scriptPrompt = `
      You are an expert spiritual astrologer and celestial voice narrator.
      Generate a short, powerful, and beautiful oral prophecy narration script (about 110-140 words) based on this 5-year prediction of the native:
      Name: ${data.name}
      Summary: ${prediction.summary}
      Year 1 Outlook: ${prediction.year1.substring(0, 100)}...
      Year 3 Outlook: ${prediction.year3.substring(0, 100)}...
      Year 5 Outlook: ${prediction.year5.substring(0, 100)}...
      Remedies: ${prediction.remedies.substring(0, 100)}...

      The script is meant to be spoken aloud to the user as their "5-Year Audio Prophecy Guidance". It should sound comforting, celestial, magical, and encouraging.
      
      REQUIREMENTS:
      1. Write the script entirely in ${langMap[language]} using the native script (Devanagari for Hindi/Marathi, Latin for English).
      2. Keep it to 110-140 words.
      3. CRITICAL: Do NOT include any markdown symbols, stars (*), hashes (#), list bullets or formatting tags. Write only plain, flowing paragraphs.
      4. Start directly with a warm, welcoming astrological greeting, such as:
         "Greetings ${data.name}, welcome to your 5-year celestial audio prophecy..." (translated elegantly into the selected language).
    `;

    const txtResponse = await this.ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: scriptPrompt
    });

    const scriptText = (txtResponse.text || `Welcome to your celestial prophecy.`).replace(/[\*#_`>]/g, '');

    let voiceName = 'Zephyr'; // Default spiritual voice
    if (language === 'hi' || language === 'mr') {
      voiceName = 'Kore'; // Clearer pronunciation for Indian languages
    }

    const ttsResponse = await this.ai.models.generateContent({
      model: "gemini-3.1-flash-tts-preview",
      contents: [{ parts: [{ text: scriptText }] }],
      config: {
        responseModalities: ["AUDIO"],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName }
          }
        }
      }
    });

    const base64Audio = ttsResponse.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) {
      throw new Error("Could not synthesize the astrological text back into audio format.");
    }

    return {
      audioBase64: base64Audio,
      scriptText
    };
  }
}

export const geminiService = new GeminiService();
