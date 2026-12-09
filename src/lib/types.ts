export interface Option { id: string; text: string }
export interface Question {
  id: string; domain: string; text: string; options: Option[]; correct: string[]; explanation: string;
}
export interface Exam { id: string; name: string; provider: string }
export interface Quiz {
  id: string; title: string; description: string; exam: Exam;
  passingScore: number; durationMinutes: number; domains: string[]; questions: Question[];
}
export type Mode = 'practice' | 'drill';
export type AttemptStatus = 'in_progress' | 'paused' | 'finished';
export interface Attempt {
  id: string; quizId: string; mode: Mode; status: AttemptStatus;
  startedAt: number; finishedAt?: number;
  order: string[];
  answers: Record<string, string[]>;
  checked: Record<string, boolean>;
  marked: Record<string, boolean>;
  index: number;
  elapsedMs: number;
  resumedAt: number | null;
  durationMs: number;
  timedOut?: boolean;
}
export interface AppState {
  version: 1; registered: string[]; completed: string[]; lastMode: Mode;
  /** Set once the built-in certifications have been registered by default. */
  seeded?: boolean;
  attempts: Record<string, Attempt>;
}
