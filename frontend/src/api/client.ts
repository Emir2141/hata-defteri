import type {
  CategoryRiskItem,
  ChronicAnalyticsResponse,
  CreateMistakePayload,
  CreateUserPayload,
  GenerateMiniQuizResponse,
  HealthResponse,
  MistakeDetail,
  MistakeItem,
  NetworkInfoResponse,
  OcrUploadResponse,
  QuizCategoryDelta,
  QuizQuestionResult,
  RevealSolutionResponse,
  SimilarMistake,
  SocraticHint,
  SocraticHintResponse,
  StudyMode,
  SubmitMiniQuizPayload,
  SubmitMiniQuizResponse,
  TaxonomyResponse,
  UserProfile,
  YksChoice,
} from '../types';

const API_BASE = (import.meta.env.VITE_API_BASE || '/api').replace(/\/$/, '');

const AVATAR_COLORS = [
  '#6366f1',
  '#10b981',
  '#f59e0b',
  '#ec4899',
  '#06b6d4',
  '#8b5cf6',
] as const;

const GEMINI_KEY_STORAGE = 'hata_defteri_gemini_api_key';
const API_SETUP_DONE_STORAGE = 'hata_defteri_api_setup_done';

let currentUserId: number | null = null;

export function getStoredGeminiApiKey(): string {
  try {
    return (localStorage.getItem(GEMINI_KEY_STORAGE) || '').trim();
  } catch {
    return '';
  }
}

export function setStoredGeminiApiKey(key: string): void {
  try {
    const cleaned = key.trim();
    if (cleaned) {
      localStorage.setItem(GEMINI_KEY_STORAGE, cleaned);
    } else {
      localStorage.removeItem(GEMINI_KEY_STORAGE);
    }
    localStorage.setItem(API_SETUP_DONE_STORAGE, '1');
  } catch {
    // localStorage erişilemezse sessizce geç
  }
}

export function hasCompletedApiSetup(): boolean {
  try {
    return localStorage.getItem(API_SETUP_DONE_STORAGE) === '1';
  } catch {
    return false;
  }
}

export function markApiSetupCompleted(): void {
  try {
    localStorage.setItem(API_SETUP_DONE_STORAGE, '1');
  } catch {
    // ignore
  }
}

export function setApiUserId(userId: number | null): void {
  currentUserId = userId;
}

export function getApiUserId(): number | null {
  return currentUserId;
}

export class ApiError extends Error {
  status: number;
  detail: string;

  constructor(status: number, detail: string) {
    super(detail);
    this.name = 'ApiError';
    this.status = status;
    this.detail = detail;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers || {});

  if (currentUserId !== null) {
    headers.set('X-User-Id', String(currentUserId));
  }

  const userGeminiKey = getStoredGeminiApiKey();
  if (userGeminiKey) {
    headers.set('X-Gemini-Api-Key', userGeminiKey);
  }

  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
  if (!isFormData && options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const url = `${API_BASE}${path.startsWith('/') ? path : `/${path}`}`;
  const response = await fetch(url, {
    ...options,
    headers,
  });

  if (!response.ok) {
    let detail = `Sunucu hatası (${response.status})`;
    try {
      const data = await response.json();
      if (typeof data?.detail === 'string') {
        detail = data.detail;
      } else if (typeof data?.message === 'string') {
        detail = data.message;
      }
    } catch {
      // JSON parse edilemezse varsayılan hata mesajı korunur
    }
    throw new ApiError(response.status, detail);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

function mapBackendUser(raw: {
  id: number;
  name: string;
  preferred_mode?: StudyMode;
  default_mode?: StudyMode;
  avatar_color?: string;
  created_at?: string;
}): UserProfile {
  return {
    id: raw.id,
    name: raw.name,
    default_mode: raw.default_mode ?? raw.preferred_mode ?? 'code',
    avatar_color:
      raw.avatar_color ?? AVATAR_COLORS[Math.abs(raw.id) % AVATAR_COLORS.length],
    created_at: raw.created_at,
  };
}

interface BackendSocraticMessage {
  id: number;
  mistake_id: number;
  role: 'user' | 'assistant';
  content: string;
  hint_level?: number | null;
  guiding_question?: string | null;
  jailbreak_flagged?: boolean;
  created_at?: string;
}

function mapMessagesToHints(messages?: BackendSocraticMessage[]): SocraticHint[] {
  if (!Array.isArray(messages)) return [];
  return messages
    .filter((m) => m.role === 'assistant')
    .map((m, idx) => {
      const rawLevel = m.hint_level ?? idx + 1;
      const level = (rawLevel <= 1 ? 1 : rawLevel === 2 ? 2 : 3) as 1 | 2 | 3;
      const text = m.guiding_question
        ? `${m.content}\n\n**Yönlendirici Soru:** ${m.guiding_question}`
        : m.content;
      return {
        level,
        hint: text,
        created_at: m.created_at,
      };
    });
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapMistakeSummary(raw: any): MistakeItem {
  return {
    id: raw.id,
    user_id: raw.user_id,
    mode: raw.mode,
    category: raw.category,
    title: raw.title ?? null,
    question_text: raw.prompt_text ?? raw.question_text ?? raw.title ?? '',
    code_snippet: raw.broken_code ?? raw.code_snippet ?? null,
    image_url: raw.image_url ?? null,
    user_wrong_choice: raw.user_choice ?? raw.user_wrong_choice ?? null,
    correct_choice: raw.correct_choice ?? null,
    user_answer_code: raw.user_answer ?? raw.user_answer_code ?? null,
    hint_level: raw.current_hint_level ?? raw.hint_level ?? 1,
    solution_revealed: Boolean(raw.solution_revealed),
    solution_text: raw.solution_text ?? null,
    solution_code: raw.fixed_code ?? raw.solution_code ?? null,
    is_resolved: Boolean(raw.is_resolved),
    created_at: raw.created_at,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapMistakeDetail(raw: any): MistakeDetail {
  const base = mapMistakeSummary(raw);
  const hints = mapMessagesToHints(raw.socratic_messages);
  const similar: SimilarMistake[] = Array.isArray(raw.similar_mistakes)
    ? // eslint-disable-next-line @typescript-eslint/no-explicit-any
      raw.similar_mistakes.map((s: any) => ({
        id: s.id,
        title: s.title ?? null,
        question_text: s.question_text ?? s.title ?? '',
        category: s.category,
        mode: raw.mode,
        similarity:
          typeof s.distance === 'number'
            ? Math.max(0, Math.min(1, 1 - s.distance / 2))
            : s.similarity,
        distance: s.distance,
        created_at: s.created_at,
      }))
    : [];

  return {
    ...base,
    hints,
    similar_mistakes: similar,
  };
}

export function getHealth(): Promise<HealthResponse> {
  return request<HealthResponse>('/health');
}

export function getNetworkInfo(): Promise<NetworkInfoResponse> {
  return request<NetworkInfoResponse>('/network-info');
}

export async function getUsers(): Promise<UserProfile[]> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const rows = await request<any[]>('/users');
  return rows.map(mapBackendUser);
}

export async function createUser(payload: CreateUserPayload): Promise<UserProfile> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const raw = await request<any>('/users', {
    method: 'POST',
    body: JSON.stringify({
      name: payload.name,
      preferred_mode: payload.default_mode,
    }),
  });
  return mapBackendUser(raw);
}

export function getTaxonomy(): Promise<TaxonomyResponse> {
  return request<TaxonomyResponse>('/taxonomy');
}

export async function uploadYksOcr(file: File): Promise<OcrUploadResponse> {
  const formData = new FormData();
  formData.append('file', file);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const raw = await request<any>('/yks/ocr', {
    method: 'POST',
    body: formData,
  });
  return {
    image_url: raw.image_path ?? raw.image_url ?? '',
    extracted_text: raw.extracted_text ?? '',
    latex_preview: raw.latex_preview ?? raw.extracted_text ?? '',
    choices: raw.choices,
    suggested_category: raw.suggested_category,
  };
}

export async function getMistakes(params?: {
  mode?: StudyMode;
  category?: string;
}): Promise<MistakeItem[]> {
  const search = new URLSearchParams();
  if (params?.mode) search.set('mode', params.mode);
  const qs = search.toString();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const rows = await request<any[]>(`/mistakes${qs ? `?${qs}` : ''}`);
  const mapped = rows.map(mapMistakeSummary);
  if (params?.category) {
    return mapped.filter((m) => m.category === params.category);
  }
  return mapped;
}

export async function createMistake(
  payload: CreateMistakePayload
): Promise<MistakeDetail> {
  const title =
    payload.title?.trim() ||
    payload.question_text.trim().slice(0, 80) ||
    'Hata Kaydı';

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const raw = await request<any>('/mistakes', {
    method: 'POST',
    body: JSON.stringify({
      mode: payload.mode,
      category: payload.category,
      title,
      prompt_text: payload.question_text,
      broken_code: payload.code_snippet ?? null,
      language: 'python',
      user_answer: payload.expected_output || payload.user_answer_code || null,
      correct_choice: payload.correct_choice ?? null,
      user_choice: payload.user_wrong_choice ?? null,
      image_url: payload.image_url ?? null,
    }),
  });
  return mapMistakeDetail(raw);
}

export async function getMistakeDetail(mistakeId: number): Promise<MistakeDetail> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const raw = await request<any>(`/mistakes/${mistakeId}`);
  return mapMistakeDetail(raw);
}

export async function requestSocraticHint(
  mistakeId: number,
  userAttempt?: string
): Promise<SocraticHintResponse> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const raw = await request<any>(`/mistakes/${mistakeId}/hint`, {
    method: 'POST',
    body: JSON.stringify({
      student_message: userAttempt ?? '',
      request_next_level: true,
    }),
  });
  const hints = mapMessagesToHints(raw.messages);
  const levelRaw = raw.current_hint_level ?? raw.hint?.hint_level ?? 1;
  const level = (levelRaw <= 1 ? 1 : levelRaw === 2 ? 2 : 3) as 1 | 2 | 3;
  const hintText = raw.hint?.guiding_question
    ? `${raw.hint.hint_text}\n\n**Yönlendirici Soru:** ${raw.hint.guiding_question}`
    : raw.hint?.hint_text ?? '';

  return {
    mistake_id: mistakeId,
    level,
    hint: hintText,
    hints,
    remaining_hints: Math.max(0, 3 - level),
    jailbreak_detected: Boolean(raw.hint?.jailbreak_detected),
    error_category: raw.hint?.error_category,
  };
}

export async function revealSolution(
  mistakeId: number
): Promise<RevealSolutionResponse> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const raw = await request<any>(`/mistakes/${mistakeId}/reveal-solution`, {
    method: 'POST',
    body: JSON.stringify({}),
  });
  return {
    mistake_id: raw.mistake_id ?? mistakeId,
    solution_revealed: Boolean(raw.solution_revealed ?? true),
    solution_text: raw.solution_text ?? '',
    solution_code: raw.fixed_code ?? raw.solution_code ?? null,
  };
}

export async function getChronicAnalytics(
  mode: StudyMode = 'code'
): Promise<ChronicAnalyticsResponse> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const raw = await request<any>(`/analytics/chronic?mode=${encodeURIComponent(mode)}`);
  const resolvedMode: StudyMode = (raw.mode as StudyMode) ?? mode;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const mapStat = (item: any): CategoryRiskItem => ({
    category: item.category,
    mode: resolvedMode,
    risk_score: Number(item.risk_score ?? 0),
    mistake_count: Number(item.mistake_count ?? 0),
    correct_review_count: Number(item.correct_review_count ?? 0),
    updated_at: item.updated_at,
  });

  const categories: CategoryRiskItem[] = Array.isArray(raw.all_categories)
    ? raw.all_categories.map(mapStat)
    : [];
  const weakestThree: CategoryRiskItem[] = Array.isArray(raw.weakest_three)
    ? raw.weakest_three.map(mapStat)
    : categories.slice(0, 3);

  const totalMistakes = categories.reduce((sum, c) => sum + c.mistake_count, 0);
  const averageRisk =
    categories.length > 0
      ? categories.reduce((sum, c) => sum + c.risk_score, 0) / categories.length
      : 0;

  return {
    user_id: currentUserId ?? 0,
    weakest_three: weakestThree,
    categories,
    total_mistakes: totalMistakes,
    average_risk: averageRisk,
  };
}

export async function generateMiniQuiz(
  mode: StudyMode = 'code'
): Promise<GenerateMiniQuizResponse> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const raw = await request<any>('/reviews/generate', {
    method: 'POST',
    body: JSON.stringify({ mode }),
  });
  const resolvedMode: StudyMode = (raw.mode as StudyMode) ?? mode;

  return {
    quiz_id: String(raw.id),
    user_id: raw.user_id ?? currentUserId ?? 0,
    target_categories: Array.isArray(raw.weakest_three) ? raw.weakest_three : [],
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    questions: Array.isArray(raw.items)
      ? // eslint-disable-next-line @typescript-eslint/no-explicit-any
        raw.items.map((item: any) => ({
          question_id: item.id,
          mode: resolvedMode,
          category: item.error_category ?? item.category,
          question_text: item.question_text,
          code_snippet: item.code_snippet ?? null,
          choices: item.choices ?? {},
        }))
      : [],
  };
}

export async function submitMiniQuiz(
  payload: SubmitMiniQuizPayload
): Promise<SubmitMiniQuizResponse> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const raw = await request<any>(`/reviews/${payload.quiz_id}/submit`, {
    method: 'POST',
    body: JSON.stringify({
      answers: payload.answers.map((a) => ({
        item_id: Number(a.question_id),
        selected_choice: a.selected_choice,
      })),
    }),
  });

  const totalQuestions = Number(raw.total_questions ?? payload.answers.length);
  const correctCount = Number(raw.score ?? 0);
  const wrongCount = Math.max(0, totalQuestions - correctCount);

  const results: QuizQuestionResult[] = Array.isArray(raw.results)
    ? // eslint-disable-next-line @typescript-eslint/no-explicit-any
      raw.results.map((r: any) => ({
        question_id: r.id,
        category: r.error_category ?? r.category,
        selected_choice: (r.selected_choice ?? 'A') as YksChoice,
        correct_choice: (r.correct_choice ?? 'A') as YksChoice,
        is_correct: Boolean(r.is_correct),
        explanation: r.explanation ?? undefined,
      }))
    : [];

  const categoryMap = new Map<string, QuizCategoryDelta>();
  if (Array.isArray(raw.risk_changes)) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    for (const rc of raw.risk_changes as any[]) {
      const cat = String(rc.category);
      const existing = categoryMap.get(cat);
      const isCorrect = Boolean(rc.is_correct);
      if (!existing) {
        categoryMap.set(cat, {
          category: cat,
          mode: raw.mode,
          before_risk: Number(rc.before ?? 0),
          after_risk: Number(rc.after ?? 0),
          delta: Number(rc.delta ?? 0),
          correct_count: isCorrect ? 1 : 0,
          total_count: 1,
        });
      } else {
        existing.after_risk = Number(rc.after ?? existing.after_risk);
        existing.delta = Number((existing.after_risk - existing.before_risk).toFixed(2));
        existing.correct_count += isCorrect ? 1 : 0;
        existing.total_count += 1;
      }
    }
  }

  return {
    quiz_id: String(raw.quiz_id ?? payload.quiz_id),
    total_questions: totalQuestions,
    correct_count: correctCount,
    wrong_count: wrongCount,
    score_percent: totalQuestions > 0 ? (correctCount / totalQuestions) * 100 : 0,
    results,
    risk_updates: Array.from(categoryMap.values()),
  };
}
