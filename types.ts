export interface AnalysisResult {
  designAnalysis: {
    materials: string;
    style: string;
    shape: string;
    colorPalette: string;
  };
  redesignPrompt: {
    subject: string;
    composition: string;
    lighting: string;
    environment: string;
    fullPrompt: string;
  };
}

export enum AppState {
  IDLE = 'IDLE',
  PROCESSING_CLEANUP = 'PROCESSING_CLEANUP',
  PROCESSING_ANALYSIS = 'PROCESSING_ANALYSIS',
  PROCESSING_REDESIGN = 'PROCESSING_REDESIGN',
  COMPLETE = 'COMPLETE',
  ERROR = 'ERROR',
}

export interface ProcessedImage {
  original: string;
  cleaned: string | null;
  redesigned: string | null;
}