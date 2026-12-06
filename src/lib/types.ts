import { randomUUID } from "crypto";

export type Difficulty = "beginner" | "intermediate" | "advanced";
export type QuestionType = "mcq" | "truefalse" | "short";
export type QuestionFormat = "mixed" | "mcq" | "truefalse" | "short";
export type AssessmentKind = "assessment" | "quiz";
export type KnowledgeLevel = "foundational" | "developing" | "proficient" | "strong";
export type Trend = "improving" | "steady" | "declining";
export type RoadmapStatus = "upcoming" | "in_progress" | "completed" | "needs_practice";

export type TutorStyle = "default" | "simple" | "example" | "math" | "code" | "test";

export type PublicQuestion = {
  id: string;
  position: number;
  type: QuestionType;
  prompt: string;
  options: string[];
  topic: string;
  difficulty: Difficulty;
};

export type GradedQuestion = PublicQuestion & {
  correctAnswer: string;
  explanation: string;
  userAnswer: string;
  isCorrect: boolean;
  aiFeedback: string | null;
};

export type Profile = {
  userId: string;
  educationLevel: string;
  branch: string;
  knowledgeLevel: string;
  explanationStyle: string;
  learningGoals: string;
  subjects: string[];
  onboardingComplete: boolean;
};

export type AuthUser = {
  id: string;
  email: string;
  name: string;
  createdAt: string;
  profile: Profile | null;
};

export const newId = () => randomUUID();

export const DIFFICULTIES: Difficulty[] = ["beginner", "intermediate", "advanced"];
export const QUESTION_TYPES: QuestionType[] = ["mcq", "truefalse", "short"];

export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  advanced: "Advanced",
};
