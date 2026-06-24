export type Theme = 'light' | 'dark';
export type Language = 'en' | 'hi' | 'mr';

export interface BirthData {
  dob: string;
  time: string;
  place: string;
  name: string;
}

export interface PredictionReport {
  personality: string;
  lifePredictions: string;
  careerGoals: string;
  financialStability: string;
  healthGuidance: string;
  remedies: string;
  dailyAffirmation: string;
  weeklyForecast: string;
  monthlyForecast: string;
  timestamp: number;
}

export interface FiveYearPrediction {
  year1: string;
  year2: string;
  year3: string;
  year4: string;
  year5: string;
  summary: string;
  remedies: string;
  language: Language;
}

export interface Goal {
  id: string;
  title: string;
  progress: number;
  category: 'career' | 'health' | 'finance' | 'personal';
}

export interface JournalEntry {
  id: string;
  content: string;
  date: number;
  mood: string;
}
