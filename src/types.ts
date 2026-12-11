export type Level = {
  id: string;
  order: number;
  title: string;
  subtitle: string;
  description: string;
  color: string;
  icon: string;
};

export type Module = {
  id: string;
  levelId: string;
  order: number;
  title: string;
  description: string;
};

export type VocabItem = { word: string; category: string; note: string };
export type Step = { title: string; body: string };
export type PracticeTask = { task: string; hint: string };
export type RevisionItem = { q: string; a: string };

export type QuizQuestion = {
  id: string;
  type: "mcq" | "truefalse";
  question: string;
  options: string[];
  answer: number;
  explanation: string;
};

export type Lesson = {
  id: string;
  levelId: string;
  moduleId: string;
  order: number;
  title: string;
  intro: string;
  minutes: number;
  objectives: string[];
  vocab: VocabItem[];
  steps: Step[];
  faceNotes: string[];
  mistakes: string[];
  examples: string[];
  related: string[];
  practice: PracticeTask[];
  revision: RevisionItem[];
  quiz: QuizQuestion[];
};

export type Category = { id: string; title: string; icon: string; color: string };

export type DictionaryEntry = {
  id: string;
  word: string;
  category: string;
  meaning: string;
  usage: string;
  aliases: string[];
  related: string[];
};

export type AchievementDef = {
  id: string;
  title: string;
  description: string;
  icon: string;
  tier: "bronze" | "silver" | "gold" | "platinum";
  xp: number;
  condition: { type: string; count: number };
};

export type ChallengeDef = {
  id: string;
  title: string;
  description: string;
  reward: number;
  type: string;
  target: number | string;
};

export type VerifiedMedia = {
  image: string;
  alt: string;
  verifiedBy: string;
  verifiedAt: string;
  sourceUrl?: string;
  dialect?: string;
  videoPath?: string | null;
  dataset?: string;
  credit?: string;
  creditUrl?: string;
  license?: string;
  source?: string;
};

export type MediaSource = {
  key: string;
  name: string;
  url: string;
  note: string;
  license: string;
  unit?: string;
  unitPlural?: string;
};

export type MediaConfig = {
  version: number;
  signLanguage: string;
  signLanguageEnglish: string;
  policy: string;
  baseUrl: string;
  imagePath: string;
  imageAltPath: string;
  creditPath: string;
  imageTypes: string[];
  video: {
    enabled: boolean;
    note: string;
    path: string;
    posterPath: string;
    captionsPath: string;
    playbackSpeeds: number[];
    ids?: string[];
  };
  verified: Record<string, VerifiedMedia>;
  sources?: MediaSource[];
  placeholderLabel: string;
  placeholderHint: string;
  verificationSteps: string[];
  verifiedEntryExample: Record<string, unknown>;
};

export type LearnerLevel = "beginner" | "some" | "experienced";

export type Profile = {
  name: string;
  level: LearnerLevel;
  dailyGoalMinutes: number;
  createdAt: string;
  onboarded: boolean;
};

export type Settings = {
  fontScale: number;
  highContrast: boolean;
  reducedMotion: boolean;
  notifyDaily: boolean;
  notifyReview: boolean;
  notifyAchievements: boolean;
};

export type LessonProgress = {
  status: "in_progress" | "completed";
  openedAt: string;
  completedAt?: string;
  practiceDone: number[];
};

export type QuizRecord = {
  attempts: number;
  bestScore: number;
  lastScore: number;
  lastTotal: number;
  lastAt: string;
};

export type WordRecord = {
  learnedAt: string;
  source: string;
  correct: number;
  wrong: number;
};

export type SrsRecord = {
  intervalDays: number;
  dueAt: string;
  lastReviewedAt?: string;
  reps: number;
  lapses: number;
};

export type DayActivity = {
  minutes: number;
  lessons: number;
  words: number;
  quizCorrect: number;
  quizTotal: number;
  practice: number;
};

export type Notification = {
  id: string;
  title: string;
  body: string;
  kind: "achievement" | "review" | "streak" | "challenge" | "system";
  at: string;
  read: boolean;
};

export type LearnerState = {
  version: number;
  profile: Profile;
  settings: Settings;
  lessons: Record<string, LessonProgress>;
  quizzes: Record<string, QuizRecord>;
  words: Record<string, WordRecord>;
  favorites: string[];
  notes: Record<string, string>;
  srs: Record<string, SrsRecord>;
  xp: number;
  streak: { current: number; longest: number; lastActiveDate: string };
  activity: Record<string, DayActivity>;
  mistakes: Record<string, { count: number; lastAt: string }>;
  achievements: Record<string, string>;
  notifications: Notification[];
  counters: { searches: number; reviews: number; night: number; practice: number };
  challenge: { date: string; done: string[] };
  cameraConsent: boolean;
  recentWords: string[];
};
