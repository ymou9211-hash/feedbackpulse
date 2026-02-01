-- FeedbackPulse Seed Data
-- Mock developer feedback with journey_stage and accessibility-related content

DELETE FROM feedback;

INSERT INTO feedback (id, source, content, user_tier, created_at, sentiment_score, sentiment_label, theme, urgency_score, competitor_mention, journey_stage) VALUES

-- CRITICAL URGENCY - Enterprise production issues
('fb-001', 'support', 'CRITICAL: Our entire production Workers deployment is DOWN. All API endpoints returning 522 errors. This is affecting 50,000+ customers and we are losing revenue every minute. We need immediate escalation. If this is not resolved within the hour, we will have no choice but to start migrating to Vercel.', 'enterprise', '2024-01-28T14:00:00Z', -0.95, 'frustrated', 'deployment', 18, 'vercel', 'scaling'),

('fb-002', 'support', 'URGENT ESCALATION NEEDED: D1 Database has been returning timeout errors for the past 3 hours. Our entire application is broken. Enterprise customer here paying $50k/year and this is unacceptable. Already evaluating AWS alternatives.', 'enterprise', '2024-01-28T13:30:00Z', -0.92, 'frustrated', 'd1_database', 17, 'aws', 'scaling'),

('fb-003', 'discord', 'Production is completely down! Workers are not executing at all in the EU region. We have been trying to reach support for 2 hours with no response. Considering switching to Netlify if this continues.', 'enterprise', '2024-01-28T12:45:00Z', -0.88, 'frustrated', 'deployment', 16, 'netlify', 'scaling'),

-- ONBOARDING STAGE - High churn risk (5 items)
('fb-004', 'discord', 'Just signed up and trying to create my first Worker but the binding concept is completely confusing. What even is a binding? The documentation assumes I already know this. Very frustrating first experience.', 'free', '2024-01-28T11:00:00Z', -0.70, 'confused', 'documentation', 12, NULL, 'onboarding'),

('fb-005', 'twitter', 'Day 1 with Cloudflare Workers and I am already lost. The dashboard is overwhelming - too much information at once. Where do I even start? Vercel onboarding was so much simpler.', 'free', '2024-01-28T10:30:00Z', -0.65, 'confused', 'documentation', 11, 'vercel', 'onboarding'),

('fb-006', 'support', 'New customer here. Signed up for Pro plan but cannot figure out how to connect my domain to Workers. The UI is confusing and documentation does not match what I see in dashboard. Considering asking for refund.', 'pro', '2024-01-28T09:45:00Z', -0.72, 'frustrated', 'documentation', 13, NULL, 'onboarding'),

('fb-007', 'github', 'The getting started guide is outdated. Following the quickstart but getting errors that are not mentioned anywhere. This is a terrible first impression for new developers.', 'free', '2024-01-28T08:30:00Z', -0.60, 'frustrated', 'documentation', 10, NULL, 'onboarding'),

('fb-008', 'discord', 'How do I even install wrangler? The docs say npm install but I am getting permission errors. No troubleshooting guide for beginners. I just want to try Workers but this is too hard to read and follow.', 'free', '2024-01-27T22:00:00Z', -0.55, 'confused', 'deployment', 9, NULL, 'onboarding'),

-- FIRST DEPLOY STAGE (4 items)
('fb-009', 'support', 'First deploy keeps failing with error Binding not found: DB. I created the D1 database in dashboard, what am I missing? The error message is not helpful at all. Been stuck for 3 hours.', 'pro', '2024-01-28T07:15:00Z', -0.75, 'frustrated', 'd1_database', 14, NULL, 'first_deploy'),

('fb-010', 'discord', 'Trying to deploy my first Worker with D1 but wrangler keeps saying the database does not exist even though I can see it in the dashboard. The disconnect between CLI and UI is confusing.', 'free', '2024-01-28T06:30:00Z', -0.60, 'confused', 'd1_database', 10, NULL, 'first_deploy'),

('fb-011', 'github', 'First deployment failed with a cryptic error code 10021. No explanation anywhere. Had to search Discord for 30 minutes to find the answer. Please improve error messages!', 'pro', '2024-01-27T20:00:00Z', -0.68, 'frustrated', 'deployment', 11, NULL, 'first_deploy'),

('fb-012', 'twitter', 'Finally got my first Worker deployed after 4 hours of debugging! The process was way harder than it needed to be. AWS Lambda was easier to get started with honestly.', 'free', '2024-01-27T18:30:00Z', -0.40, 'frustrated', 'deployment', 7, 'aws', 'first_deploy'),

-- BUILDING STAGE (3 items)
('fb-013', 'github', 'Workers AI inference is failing intermittently with 500 errors. About 30% of our AI requests are failing. This is blocking our product development.', 'pro', '2024-01-28T05:20:00Z', -0.65, 'frustrated', 'workers_ai', 12, NULL, 'building'),

('fb-014', 'discord', 'The wrangler CLI keeps crashing on my M2 Mac during development. Have tried reinstalling multiple times. Makes local development very frustrating.', 'pro', '2024-01-27T16:00:00Z', -0.55, 'frustrated', 'deployment', 8, NULL, 'building'),

('fb-015', 'github', 'Feature request: D1 needs support for full-text search. Currently having to use external services which adds latency and complexity to our architecture.', 'enterprise', '2024-01-27T14:00:00Z', -0.20, 'neutral', 'd1_database', 5, NULL, 'building'),

-- SCALING STAGE (2 items besides the critical ones)
('fb-016', 'support', 'Our Workers AI latency has increased from 200ms to 800ms over the past week. Not critical but definitely impacting user experience at scale.', 'enterprise', '2024-01-27T12:00:00Z', -0.45, 'frustrated', 'workers_ai', 7, NULL, 'scaling'),

('fb-017', 'discord', 'D1 queries are taking 5+ seconds when joining tables at scale. This is making our app unusable for larger customers. Performance was fine with smaller data.', 'enterprise', '2024-01-27T10:00:00Z', -0.72, 'frustrated', 'd1_database', 13, NULL, 'scaling'),

-- BILLING STAGE (3 items)
('fb-018', 'support', 'Billing discrepancy: We are being charged for 10x more requests than our analytics show. This has resulted in a $5000 unexpected bill. Need immediate investigation.', 'pro', '2024-01-28T04:15:00Z', -0.80, 'frustrated', 'billing', 14, NULL, 'billing'),

('fb-019', 'twitter', 'Honestly fed up with Cloudflare Workers pricing complexity. Just spent 2 hours trying to understand our bill. The pricing page is too complex and has terrible contrast - hard to read the fine print.', 'pro', '2024-01-28T03:30:00Z', -0.70, 'frustrated', 'billing', 11, 'vercel', 'billing'),

('fb-020', 'discord', 'Quick question: what is the difference between Workers Bundled and Workers Unbound? The pricing page is information overload - too many options presented at once.', 'free', '2024-01-27T09:00:00Z', -0.25, 'confused', 'billing', 4, NULL, 'billing'),

-- POSITIVE FEEDBACK (5 items)
('fb-021', 'twitter', 'Just deployed my first Worker and wow, the cold start times are incredible! So much faster than AWS Lambda. Really impressed with the performance!', 'free', '2024-01-26T18:00:00Z', 0.90, 'positive', 'performance', 1, 'aws', 'first_deploy'),

('fb-022', 'github', 'Loving the new Workers AI streaming responses! Made our chatbot feel so much more responsive. Great work team!', 'pro', '2024-01-26T15:30:00Z', 0.92, 'positive', 'workers_ai', 1, NULL, 'building'),

('fb-023', 'discord', 'Successfully migrated our entire backend from Vercel to Workers. The performance improvement is noticeable and costs are 40% lower. Happy customer!', 'enterprise', '2024-01-26T14:00:00Z', 0.88, 'positive', 'deployment', 1, 'vercel', 'scaling'),

('fb-024', 'support', 'Thank you for the quick resolution on our D1 replication issue last week. Your support team is excellent and very responsive!', 'enterprise', '2024-01-26T11:00:00Z', 0.85, 'positive', 'd1_database', 1, NULL, 'scaling'),

('fb-025', 'github', 'The documentation for Durable Objects has improved a lot! Finally understand how to use them properly. Clear examples make all the difference.', 'pro', '2024-01-26T09:30:00Z', 0.75, 'positive', 'documentation', 2, NULL, 'building'),

-- ACCESSIBILITY-RELATED FEEDBACK (3 items)
('fb-026', 'twitter', 'The Cloudflare dashboard error messages are really hard to read - the red text on that background has terrible contrast. Accessibility matters! Please fix.', 'pro', '2024-01-28T02:00:00Z', -0.60, 'frustrated', 'documentation', 8, NULL, 'building'),

('fb-027', 'github', 'The Workers logs page is overwhelming - too much information at once without clear hierarchy. Could use progressive disclosure or better filtering. Currently impossible to find what I need.', 'enterprise', '2024-01-27T23:00:00Z', -0.50, 'confused', 'performance', 6, NULL, 'building'),

('fb-028', 'support', 'I rely on keyboard navigation and screen reader. The new dashboard update broke tab order completely - cannot navigate the deployment wizard without a mouse anymore. This is a regression.', 'pro', '2024-01-27T21:00:00Z', -0.75, 'frustrated', 'deployment', 10, NULL, 'building');
