import { CODE_CATEGORIES, YKS_CATEGORIES, StudyMode } from '../constants/taxonomy';

export type { StudyMode };

export type CodeCategory = (typeof CODE_CATEGORIES)[number];
export type YksCategory = (typeof YKS_CATEGORIES)[number];
export type MistakeCategory = CodeCategory | YksCategory;

export type YksChoice = 'A' | 'B' | 'C' | 'D' | 'E';

export const YKS_CHOICES: readonly YksChoice[] = ['A', 'B', 'C', 'D', 'E'] as const;

export interface UserProfile {
  id: number;
  name: string;
  default_mode: StudyMode;
  avatar_color: string;
  created_at?: string;
}

export interface CreateUserPayload {
  name: string;
  default_mode: StudyMode;
  avatar_color?: string;
}

export interface HealthResponse {
  status: string;
  sqlite_wal?: boolean;
  sqlite_vec?: boolean;
  [key: string]: unknown;
}

export interface NetworkInfoResponse {
  local_ip: string;
  port: number;
  pc_url: string;
  lan_url: string;
  has_production_bundle: boolean;
}

export interface TaxonomyResponse {
  code: string[];
  yks: string[];
}

export interface OcrUploadResponse {
  image_url: string;
  extracted_text: string;
  latex_preview?: string;
  choices?: Partial<Record<YksChoice, string>>;
  suggested_category?: string;
  confidence?: number;
}

export interface SocraticHint {
  level: 1 | 2 | 3;
  hint: string;
  created_at?: string;
}

export interface SimilarMistake {
  id: number;
  title?: string | null;
  question_text: string;
  category: string;
  mode?: StudyMode;
  similarity?: number;
  distance?: number;
  created_at?: string;
}

export interface MistakeItem {
  id: number;
  user_id: number;
  mode: StudyMode;
  category: string;
  title?: string | null;
  question_text: string;
  code_snippet?: string | null;
  image_url?: string | null;
  user_wrong_choice?: YksChoice | null;
  correct_choice?: YksChoice | null;
  user_answer_code?: string | null;
  hint_level: number;
  hints?: SocraticHint[];
  solution_revealed: boolean;
  solution_text?: string | null;
  solution_code?: string | null;
  is_resolved?: boolean;
  created_at: string;
}

export interface MistakeDetail extends MistakeItem {
  hints: SocraticHint[];
  similar_mistakes?: SimilarMistake[];
}

export interface CreateMistakePayload {
  mode: StudyMode;
  category: string;
  title?: string;
  question_text: string;
  code_snippet?: string;
  image_url?: string;
  user_wrong_choice?: YksChoice;
  correct_choice?: YksChoice;
  user_answer_code?: string;
  expected_output?: string;
}

export interface SocraticHintResponse {
  mistake_id: number;
  level: 1 | 2 | 3;
  hint: string;
  hints: SocraticHint[];
  remaining_hints: number;
  jailbreak_detected?: boolean;
  error_category?: string;
}

export interface RevealSolutionResponse {
  mistake_id: number;
  solution_revealed: boolean;
  solution_text: string;
  solution_code?: string | null;
}

export interface CategoryRiskItem {
  category: string;
  mode: StudyMode;
  risk_score: number;
  mistake_count: number;
  correct_review_count: number;
  updated_at?: string;
}

export interface ChronicAnalyticsResponse {
  user_id: number;
  weakest_three: CategoryRiskItem[];
  categories: CategoryRiskItem[];
  total_mistakes: number;
  average_risk: number;
}

export interface MiniQuizQuestion {
  question_id: string | number;
  mistake_id?: number;
  mode: StudyMode;
  category: string;
  question_text: string;
  code_snippet?: string | null;
  choices: Record<YksChoice, string> | string[];
  correct_choice?: YksChoice;
}

export interface GenerateMiniQuizResponse {
  quiz_id: string;
  user_id: number;
  target_categories: string[];
  questions: MiniQuizQuestion[];
}

export interface MiniQuizAnswerInput {
  question_id: string | number;
  selected_choice: YksChoice;
}

export interface SubmitMiniQuizPayload {
  quiz_id: string;
  answers: MiniQuizAnswerInput[];
}

export interface QuizCategoryDelta {
  category: string;
  mode?: StudyMode;
  before_risk: number;
  after_risk: number;
  delta: number;
  correct_count: number;
  total_count: number;
}

export interface QuizQuestionResult {
  question_id: string | number;
  category: string;
  selected_choice: YksChoice;
  correct_choice: YksChoice;
  is_correct: boolean;
  explanation?: string;
}

export interface SubmitMiniQuizResponse {
  quiz_id: string;
  total_questions: number;
  correct_count: number;
  wrong_count: number;
  score_percent: number;
  results: QuizQuestionResult[];
  risk_updates: QuizCategoryDelta[];
}
