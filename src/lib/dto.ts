import type {
  Difficulty,
  KnowledgeLevel,
  QuestionType,
  RoadmapStatus,
  Trend,
} from "./types";

export type SubjectMeta = {
  slug: string;
  name: string;
  description: string;
  icon: string;
  accent: string;
};

export type TopicMeta = {
  slug: string;
  name: string;
  description: string;
};

export type RecommendationDto = {
  id: string;
  kind: string;
  title: string;
  description: string;
  link: string | null;
  topic: string | null;
  subjectId: string | null;
  subjectSlug?: string | null;
  accent?: string | null;
  priority: number;
};

export type ActivityDto = {
  id: string;
  kind: string;
  title: string;
  detail: string | null;
  subject: string | null;
  topic: string | null;
  durationMin: number;
  createdAt: string;
};

export type WeakTopicDto = {
  topic: string;
  subject: string;
  avgScore: number;
  trend: Trend;
  level: KnowledgeLevel;
};

export type SubjectProgressDto = {
  slug: string;
  name: string;
  accent: string;
  totalTopics: number;
  completed: number;
  needsPractice: number;
  inProgress: number;
  avgScore: number | null;
  attempts: number;
};

export type DashboardStatsDto = {
  learningMinutes: number;
  completedTopics: number;
  totalTopics: number;
  avgScore: number | null;
  avgQuizScore: number | null;
  totalAssessments: number;
  totalQuizzes: number;
  streakDays: number;
  overallProgress: number;
  needsPractice: number;
  inProgress: number;
};

export type ContinueLearningDto = {
  subject: string;
  subjectSlug: string;
  topic: string;
  status: RoadmapStatus;
  link: string;
};

export type DashboardData = {
  user: { name: string; email: string };
  hasActivity: boolean;
  stats: DashboardStatsDto;
  subjects: SubjectProgressDto[];
  subjectPerformance: { subject: string; accent: string; avgScore: number; attempts: number }[];
  recentActivities: ActivityDto[];
  recommendations: RecommendationDto[];
  weakTopics: WeakTopicDto[];
  continueLearning: ContinueLearningDto | null;
  nextLessons: { subject: string; subjectSlug: string; topic: string; status: RoadmapStatus }[];
  thresholds: { strong: number; proficient: number; developing: number };
  aiConfigured: boolean;
  webConfigured: boolean;
};

export type AnalyticsData = {
  overview: {
    overallScore: number | null;
    totalAssessments: number;
    avgQuizScore: number | null;
    completedTopics: number;
    totalTopics: number;
    learningMinutes: number;
    improvement: number | null;
  };
  subjects: {
    subject: string;
    accent: string;
    avgScore: number | null;
    attempts: number;
    completed: number;
    total: number;
  }[];
  history: {
    id: string;
    date: string;
    score: number;
    subject: string;
    topic: string;
    kind: "assessment" | "quiz";
    difficulty: string;
  }[];
  strongest: WeakTopicDto[];
  weakest: WeakTopicDto[];
  weekly: { date: string; label: string; minutes: number }[];
  topicTable: {
    topic: string;
    subject: string;
    attempts: number;
    avgScore: number;
    latestScore: number;
    bestScore: number;
    trend: Trend;
    level: KnowledgeLevel;
    difficulty: string;
    lastStudiedAt: string | null;
  }[];
  recommendations: RecommendationDto[];
  thresholds: { strong: number; proficient: number; developing: number };
  aiConfigured: boolean;
};

export type AssessmentSummaryDto = {
  id: string;
  kind: "assessment" | "quiz";
  subjectId: string | null;
  subject: string;
  topic: string;
  difficulty: string;
  questionCount: number;
  status: "active" | "completed";
  score: number | null;
  correctCount: number | null;
  totalCount: number | null;
  source: string;
  createdAt: string;
  completedAt: string | null;
};

export type PublicQuestionDto = {
  id: string;
  position: number;
  type: QuestionType;
  prompt: string;
  options: string[];
  topic: string;
  difficulty: string;
};

export type GradedQuestionDto = PublicQuestionDto & {
  correctAnswer: string;
  explanation: string;
  userAnswer: string;
  isCorrect: boolean;
  aiFeedback: string | null;
};

export type TopicResultDto = {
  topic: string;
  score: number;
  correct: number;
  total: number;
};

export type FeedbackDto = {
  headline: string;
  summary: string;
  strengths: string[];
  gaps: string[];
  nextSteps: string[];
  source: "ai" | "offline";
};

export type PerformanceUpdateDto = {
  topic: string;
  previousAverage: number | null;
  average: number;
  latest: number;
  attempts: number;
  level: KnowledgeLevel;
  trend: Trend;
  guidance: {
    levelLabel: string;
    action: string;
    nextDifficulty: Difficulty;
    kind: string;
  };
};

export type AssessmentDetailDto = {
  assessment: AssessmentSummaryDto;
  questions: PublicQuestionDto[] | GradedQuestionDto[];
  results: { score: number; correctCount: number; totalCount: number } | null;
  topicResults?: TopicResultDto[];
  feedback?: FeedbackDto | null;
};

export type SubmitResultDto = {
  assessment: AssessmentSummaryDto;
  questions: GradedQuestionDto[];
  results: { score: number; correctCount: number; totalCount: number };
  topicResults: TopicResultDto[];
  performance: PerformanceUpdateDto[];
  feedback: FeedbackDto;
  durationMin: number;
};

export type RoadmapItemDto = {
  id: string;
  topic: string;
  position: number;
  status: RoadmapStatus;
  performance: {
    avgScore: number;
    latestScore: number;
    attempts: number;
    knowledgeLevel: KnowledgeLevel;
    trend: Trend;
    difficulty: string;
    lastStudiedAt: string | null;
  } | null;
};

export type RoadmapData = {
  subjects: SubjectMeta[];
  subject: SubjectMeta;
  items: RoadmapItemDto[];
  progress: { completed: number; total: number; percent: number };
  nextTopic: string | null;
};

export type ConversationSummaryDto = {
  id: string;
  subject: string;
  topic: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  lastMessage: string | null;
  messageCount: number;
};

export type TutorMessageDto = {
  id: string;
  role: "user" | "assistant";
  content: string;
  style: string | null;
  source: string | null;
  createdAt: string;
};

export type ConversationDetailDto = ConversationSummaryDto & {
  messages: TutorMessageDto[];
};

export type SubjectWithTopics = SubjectMeta & { topics: TopicMeta[] };

export type MySubjectTopicDto = {
  name: string;
  description: string;
  status: RoadmapStatus;
  covered: boolean;
  avgScore: number | null;
  latestScore: number | null;
  attempts: number;
  level: KnowledgeLevel | null;
  trend: Trend | null;
  difficulty: string | null;
  lastStudiedAt: string | null;
};

export type MySubjectDto = {
  slug: string;
  name: string;
  description: string;
  icon: string;
  accent: string;
  addedAt: string;
  totalTopics: number;
  completed: number;
  inProgress: number;
  needsPractice: number;
  percent: number;
  avgScore: number | null;
  attempts: number;
  topics: MySubjectTopicDto[];
};
