-- FeedbackPulse D1 Schema
-- Database schema for developer feedback analysis

DROP TABLE IF EXISTS feedback;

CREATE TABLE feedback (
    id TEXT PRIMARY KEY,
    source TEXT NOT NULL CHECK (source IN ('discord', 'github', 'twitter', 'support')),
    content TEXT NOT NULL,
    user_tier TEXT NOT NULL CHECK (user_tier IN ('free', 'pro', 'enterprise')),
    created_at TEXT NOT NULL,
    sentiment_score REAL,
    sentiment_label TEXT CHECK (sentiment_label IN ('frustrated', 'confused', 'neutral', 'positive')),
    theme TEXT CHECK (theme IN ('deployment', 'd1_database', 'workers_ai', 'documentation', 'billing', 'performance')),
    urgency_score INTEGER DEFAULT 0,
    competitor_mention TEXT CHECK (competitor_mention IN ('vercel', 'netlify', 'aws') OR competitor_mention IS NULL),
    journey_stage TEXT CHECK (journey_stage IN ('onboarding', 'first_deploy', 'building', 'scaling', 'billing'))
);

-- Indexes for query optimization
CREATE INDEX idx_feedback_source ON feedback(source);
CREATE INDEX idx_feedback_sentiment ON feedback(sentiment_label);
CREATE INDEX idx_feedback_theme ON feedback(theme);
CREATE INDEX idx_feedback_urgency ON feedback(urgency_score DESC);
CREATE INDEX idx_feedback_created ON feedback(created_at DESC);
CREATE INDEX idx_feedback_user_tier ON feedback(user_tier);
CREATE INDEX idx_feedback_competitor ON feedback(competitor_mention);
CREATE INDEX idx_feedback_journey ON feedback(journey_stage);
