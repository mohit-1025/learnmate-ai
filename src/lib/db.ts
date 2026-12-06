import Database from "better-sqlite3";
import fs from "fs";
import path from "path";
import { CURRICULUM } from "./curriculum";

const g = globalThis as unknown as { __learnmateDb?: Database.Database };

function resolveDbPath(): string {
  const configured = process.env.DATABASE_PATH || "./data/learnmate.db";
  return path.isAbsolute(configured)
    ? configured
    : path.join(process.cwd(), configured);
}

function openDb(): Database.Database {
  const dbPath = resolveDbPath();
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  const db = new Database(dbPath);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.pragma("busy_timeout = 5000");
  initSchema(db);
  seedCurriculum(db);
  migrateUserSubjects(db);
  return db;
}

function initSchema(db: Database.Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE COLLATE NOCASE,
      password_hash TEXT NOT NULL,
      name TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      expires_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);

    CREATE TABLE IF NOT EXISTS profiles (
      user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      education_level TEXT NOT NULL DEFAULT '',
      branch TEXT NOT NULL DEFAULT '',
      knowledge_level TEXT NOT NULL DEFAULT 'beginner',
      explanation_style TEXT NOT NULL DEFAULT 'simple',
      learning_goals TEXT NOT NULL DEFAULT '',
      subjects TEXT NOT NULL DEFAULT '[]',
      onboarding_complete INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS subjects (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      icon TEXT NOT NULL DEFAULT 'BookOpen',
      accent TEXT NOT NULL DEFAULT '#7c3aed',
      position INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS topics (
      id TEXT PRIMARY KEY,
      subject_id TEXT NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
      slug TEXT NOT NULL,
      name TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      position INTEGER NOT NULL DEFAULT 0,
      UNIQUE(subject_id, slug)
    );
    CREATE INDEX IF NOT EXISTS idx_topics_subject ON topics(subject_id, position);

    CREATE TABLE IF NOT EXISTS assessments (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      kind TEXT NOT NULL DEFAULT 'assessment',
      subject_id TEXT REFERENCES subjects(id) ON DELETE SET NULL,
      subject_name TEXT NOT NULL,
      topic TEXT NOT NULL,
      difficulty TEXT NOT NULL,
      question_count INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'active',
      score REAL,
      correct_count INTEGER,
      total_count INTEGER,
      feedback TEXT,
      source TEXT NOT NULL DEFAULT 'ai',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      completed_at TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_assessments_user ON assessments(user_id, created_at DESC);

    CREATE TABLE IF NOT EXISTS questions (
      id TEXT PRIMARY KEY,
      assessment_id TEXT NOT NULL REFERENCES assessments(id) ON DELETE CASCADE,
      position INTEGER NOT NULL,
      type TEXT NOT NULL,
      prompt TEXT NOT NULL,
      options TEXT NOT NULL DEFAULT '[]',
      correct_answer TEXT NOT NULL,
      explanation TEXT NOT NULL DEFAULT '',
      topic TEXT NOT NULL,
      difficulty TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_questions_assessment ON questions(assessment_id, position);

    CREATE TABLE IF NOT EXISTS answers (
      id TEXT PRIMARY KEY,
      assessment_id TEXT NOT NULL REFERENCES assessments(id) ON DELETE CASCADE,
      question_id TEXT NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
      user_answer TEXT NOT NULL,
      is_correct INTEGER NOT NULL,
      ai_feedback TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(question_id)
    );

    CREATE TABLE IF NOT EXISTS topic_performance (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      subject_id TEXT,
      subject_name TEXT NOT NULL,
      topic TEXT NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0,
      avg_score REAL NOT NULL DEFAULT 0,
      latest_score REAL NOT NULL DEFAULT 0,
      best_score REAL NOT NULL DEFAULT 0,
      knowledge_level TEXT NOT NULL DEFAULT 'foundational',
      difficulty_level TEXT NOT NULL DEFAULT 'beginner',
      trend TEXT NOT NULL DEFAULT 'steady',
      last_studied_at TEXT,
      UNIQUE(user_id, subject_name, topic)
    );
    CREATE INDEX IF NOT EXISTS idx_perf_user ON topic_performance(user_id);

    CREATE TABLE IF NOT EXISTS roadmap_items (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      subject_id TEXT NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
      topic_id TEXT,
      topic TEXT NOT NULL,
      position INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'upcoming',
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(user_id, subject_id, topic)
    );
    CREATE INDEX IF NOT EXISTS idx_roadmap_user ON roadmap_items(user_id, subject_id, position);

    CREATE TABLE IF NOT EXISTS tutor_conversations (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      subject TEXT NOT NULL DEFAULT '',
      topic TEXT NOT NULL DEFAULT '',
      title TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_conv_user ON tutor_conversations(user_id, updated_at DESC);

    CREATE TABLE IF NOT EXISTS tutor_messages (
      id TEXT PRIMARY KEY,
      conversation_id TEXT NOT NULL REFERENCES tutor_conversations(id) ON DELETE CASCADE,
      role TEXT NOT NULL,
      content TEXT NOT NULL,
      style TEXT,
      source TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_msg_conv ON tutor_messages(conversation_id, created_at);

    CREATE TABLE IF NOT EXISTS recommendations (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      subject_id TEXT,
      topic TEXT,
      kind TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      link TEXT,
      priority INTEGER NOT NULL DEFAULT 1,
      status TEXT NOT NULL DEFAULT 'active',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_rec_user ON recommendations(user_id, status, priority);

    CREATE TABLE IF NOT EXISTS activities (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      kind TEXT NOT NULL,
      title TEXT NOT NULL,
      detail TEXT,
      topic TEXT,
      subject TEXT,
      duration_min REAL NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_activity_user ON activities(user_id, created_at DESC);

    CREATE TABLE IF NOT EXISTS web_research (
      cache_key TEXT PRIMARY KEY,
      subject TEXT NOT NULL,
      topic TEXT NOT NULL,
      kind TEXT NOT NULL,
      content TEXT NOT NULL,
      sources TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS user_subjects (
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      subject_id TEXT NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
      added_at TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (user_id, subject_id)
    );
    CREATE INDEX IF NOT EXISTS idx_user_subjects_user ON user_subjects(user_id);
  `);
}

/**
 * One-time bridge from the old onboarding "subjects of interest" to explicit
 * enrollment. Existing learners keep their subjects and roadmaps; new learners
 * start empty and add subjects from the My Subjects tab.
 */
function migrateUserSubjects(db: Database.Database) {
  const profiles = db
    .prepare("SELECT user_id, subjects FROM profiles")
    .all() as { user_id: string; subjects: string }[];
  const enroll = db.prepare(
    "INSERT OR IGNORE INTO user_subjects (user_id, subject_id) SELECT ?, id FROM subjects WHERE slug = ?"
  );
  const seedRoadmap = db.prepare(
    `INSERT OR IGNORE INTO roadmap_items (id, user_id, subject_id, topic_id, topic, position, status)
     SELECT 'rm-' || lower(hex(randomblob(16))), ?, s.id, t.id, t.name, t.position, 'upcoming'
     FROM subjects s JOIN topics t ON t.subject_id = s.id
     WHERE s.slug = ?`
  );

  const tx = db.transaction(() => {
    for (const profile of profiles) {
      let slugs: string[] = [];
      try {
        const parsed = JSON.parse(profile.subjects);
        if (Array.isArray(parsed)) slugs = parsed.map(String);
      } catch {
        slugs = [];
      }
      for (const slug of slugs) {
        enroll.run(profile.user_id, slug);
        seedRoadmap.run(profile.user_id, slug);
      }
    }
    // Anything studied before My Subjects existed but never enrolled (e.g. a
    // one-off custom subject) must not leak into roadmaps or aggregates.
    db.exec(
      `DELETE FROM roadmap_items
       WHERE subject_id NOT IN (
         SELECT subject_id FROM user_subjects WHERE user_id = roadmap_items.user_id
       )`
    );
  });
  tx();
}

function seedCurriculum(db: Database.Database) {
  const count = db.prepare("SELECT COUNT(*) AS n FROM subjects").get() as { n: number };
  if (count.n > 0) return;

  const insertSubject = db.prepare(
    `INSERT OR IGNORE INTO subjects (id, slug, name, description, icon, accent, position)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  );
  const insertTopic = db.prepare(
    `INSERT OR IGNORE INTO topics (id, subject_id, slug, name, description, position)
     VALUES (?, ?, ?, ?, ?, ?)`
  );

  const seed = db.transaction(() => {
    CURRICULUM.forEach((subject, sIdx) => {
      const subjectId = `sub-${subject.slug}`;
      insertSubject.run(
        subjectId,
        subject.slug,
        subject.name,
        subject.description,
        subject.icon,
        subject.accent,
        sIdx
      );
      subject.topics.forEach((topic, tIdx) => {
        insertTopic.run(
          `top-${subject.slug}-${topic.slug}`,
          subjectId,
          topic.slug,
          topic.name,
          topic.description,
          tIdx
        );
      });
    });
  });
  seed();
}

export const db: Database.Database = g.__learnmateDb ?? openDb();
if (process.env.NODE_ENV !== "production") g.__learnmateDb = db;

export type SubjectRow = {
  id: string;
  slug: string;
  name: string;
  description: string;
  icon: string;
  accent: string;
  position: number;
};

export type TopicRow = {
  id: string;
  subject_id: string;
  slug: string;
  name: string;
  description: string;
  position: number;
};

export function listSubjects() {
  const subjects = db
    .prepare("SELECT * FROM subjects ORDER BY position ASC")
    .all() as SubjectRow[];
  const topics = db
    .prepare("SELECT * FROM topics ORDER BY position ASC")
    .all() as TopicRow[];
  return subjects.map((s) => ({
    ...s,
    topics: topics.filter((t) => t.subject_id === s.id),
  }));
}

export function getSubject(idOrSlug: string): (SubjectRow & { topics: TopicRow[] }) | null {
  const subject = db
    .prepare("SELECT * FROM subjects WHERE id = ? OR slug = ?")
    .get(idOrSlug, idOrSlug) as SubjectRow | undefined;
  if (!subject) return null;
  const topics = db
    .prepare("SELECT * FROM topics WHERE subject_id = ? ORDER BY position ASC")
    .all(subject.id) as TopicRow[];
  return { ...subject, topics };
}

export function findSubjectByName(name: string): (SubjectRow & { topics: TopicRow[] }) | null {
  const subject = db
    .prepare("SELECT * FROM subjects WHERE lower(name) = lower(?)")
    .get(name.trim()) as SubjectRow | undefined;
  return subject ? getSubject(subject.id) : null;
}
