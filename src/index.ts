/**
 * FeedbackPulse - Developer Feedback Analysis Tool
 * Built on Cloudflare Workers with D1 and Workers AI
 */

export interface Env {
	DB: D1Database;
	AI: Ai;
	ASSETS: Fetcher;
}

interface Feedback {
	id: string;
	source: string;
	content: string;
	user_tier: string;
	created_at: string;
	sentiment_score: number | null;
	sentiment_label: string | null;
	theme: string | null;
	urgency_score: number;
	competitor_mention: string | null;
	journey_stage: string | null;
}

// Accessibility keywords for detection
const accessibilityKeywords = {
	visual: ['hard to read', 'cant see', 'cannot see', 'color blind', 'contrast', 'too small', 'font size', 'visibility'],
	cognitive: ['confusing', 'overwhelming', 'too complex', 'information overload', 'cognitive', 'too much information', 'hard to follow'],
	assistive: ['screen reader', 'keyboard', 'tab order', 'focus', 'aria', 'keyboard navigation', 'mouse'],
	general: ['accessibility', 'accessible', 'a11y', 'disability']
};

interface FeedbackFilters {
	source?: string;
	theme?: string;
	sentiment?: string;
	user_tier?: string;
	limit?: number;
	offset?: number;
}

// CORS headers for API responses
const corsHeaders = {
	'Access-Control-Allow-Origin': '*',
	'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
	'Access-Control-Allow-Headers': 'Content-Type',
};

// JSON response helper
function jsonResponse(data: unknown, status = 200): Response {
	return new Response(JSON.stringify(data), {
		status,
		headers: {
			'Content-Type': 'application/json',
			...corsHeaders,
		},
	});
}

// Error response helper
function errorResponse(message: string, status = 400): Response {
	return jsonResponse({ error: message }, status);
}

// Calculate urgency score based on feedback characteristics
function calculateUrgencyScore(
	sentiment_score: number,
	sentiment_label: string,
	user_tier: string,
	content: string
): number {
	let score = 0;

	// Base score from sentiment (-1 to 1 mapped to 0-5)
	score += Math.round((1 - sentiment_score) * 2.5);

	// Frustrated sentiment adds urgency
	if (sentiment_label === 'frustrated') score += 2;
	if (sentiment_label === 'confused') score += 1;

	// Enterprise customers get higher priority
	if (user_tier === 'enterprise') score += 2;
	if (user_tier === 'pro') score += 1;

	// Keywords that indicate urgency
	const urgentKeywords = ['urgent', 'asap', 'blocking', 'down', 'broken', 'critical', 'emergency'];
	const contentLower = content.toLowerCase();
	for (const keyword of urgentKeywords) {
		if (contentLower.includes(keyword)) {
			score += 1;
			break;
		}
	}

	// Cap at 10
	return Math.min(score, 10);
}

// GET /api/feedback - Fetch feedback with filters
async function handleGetFeedback(request: Request, env: Env): Promise<Response> {
	const url = new URL(request.url);
	const filters: FeedbackFilters = {
		source: url.searchParams.get('source') || undefined,
		theme: url.searchParams.get('theme') || undefined,
		sentiment: url.searchParams.get('sentiment') || undefined,
		user_tier: url.searchParams.get('user_tier') || undefined,
		limit: parseInt(url.searchParams.get('limit') || '50'),
		offset: parseInt(url.searchParams.get('offset') || '0'),
	};

	let query = 'SELECT * FROM feedback WHERE 1=1';
	const params: string[] = [];

	if (filters.source) {
		query += ' AND source = ?';
		params.push(filters.source);
	}
	if (filters.theme) {
		query += ' AND theme = ?';
		params.push(filters.theme);
	}
	if (filters.sentiment) {
		query += ' AND sentiment_label = ?';
		params.push(filters.sentiment);
	}
	if (filters.user_tier) {
		query += ' AND user_tier = ?';
		params.push(filters.user_tier);
	}

	query += ' ORDER BY urgency_score DESC, created_at DESC LIMIT ? OFFSET ?';
	params.push(String(filters.limit), String(filters.offset));

	try {
		const result = await env.DB.prepare(query).bind(...params).all<Feedback>();
		return jsonResponse({
			data: result.results,
			meta: {
				total: result.results?.length || 0,
				limit: filters.limit,
				offset: filters.offset,
			},
		});
	} catch (error) {
		console.error('Database error:', error);
		return errorResponse('Failed to fetch feedback', 500);
	}
}

// GET /api/summary - Aggregated statistics
async function handleGetSummary(env: Env): Promise<Response> {
	try {
		// Theme breakdown with sentiment
		const themeStats = await env.DB.prepare(`
			SELECT
				theme,
				COUNT(*) as count,
				AVG(sentiment_score) as avg_sentiment,
				SUM(CASE WHEN urgency_score >= 7 THEN 1 ELSE 0 END) as high_urgency_count
			FROM feedback
			WHERE theme IS NOT NULL
			GROUP BY theme
			ORDER BY count DESC
		`).all();

		// Sentiment distribution
		const sentimentStats = await env.DB.prepare(`
			SELECT
				sentiment_label,
				COUNT(*) as count
			FROM feedback
			WHERE sentiment_label IS NOT NULL
			GROUP BY sentiment_label
		`).all();

		// Source distribution
		const sourceStats = await env.DB.prepare(`
			SELECT
				source,
				COUNT(*) as count,
				AVG(sentiment_score) as avg_sentiment
			FROM feedback
			GROUP BY source
		`).all();

		// High urgency items (score >= 7)
		const highUrgency = await env.DB.prepare(`
			SELECT COUNT(*) as count
			FROM feedback
			WHERE urgency_score >= 7
		`).first<{ count: number }>();

		// Competitor mentions
		const competitorStats = await env.DB.prepare(`
			SELECT
				competitor_mention,
				COUNT(*) as count
			FROM feedback
			WHERE competitor_mention IS NOT NULL
			GROUP BY competitor_mention
			ORDER BY count DESC
		`).all();

		// Recent 24h trend (comparing to previous 24h)
		const recentCount = await env.DB.prepare(`
			SELECT COUNT(*) as count
			FROM feedback
			WHERE created_at >= datetime('now', '-1 day')
		`).first<{ count: number }>();

		const previousCount = await env.DB.prepare(`
			SELECT COUNT(*) as count
			FROM feedback
			WHERE created_at >= datetime('now', '-2 day')
			AND created_at < datetime('now', '-1 day')
		`).first<{ count: number }>();

		// User tier breakdown
		const tierStats = await env.DB.prepare(`
			SELECT
				user_tier,
				COUNT(*) as count,
				AVG(sentiment_score) as avg_sentiment
			FROM feedback
			GROUP BY user_tier
		`).all();

		// Total count
		const totalCount = await env.DB.prepare(`
			SELECT COUNT(*) as count FROM feedback
		`).first<{ count: number }>();

		// Journey stage friction data
		const journeyStats = await env.DB.prepare(`
			SELECT
				journey_stage,
				COUNT(*) as count,
				AVG(sentiment_score) as avg_sentiment,
				SUM(CASE WHEN urgency_score >= 10 THEN 1 ELSE 0 END) as high_urgency_count
			FROM feedback
			WHERE journey_stage IS NOT NULL
			GROUP BY journey_stage
			ORDER BY count DESC
		`).all();

		// Get all feedback content for accessibility analysis
		const allFeedback = await env.DB.prepare(`
			SELECT id, content, source FROM feedback
		`).all<{ id: string; content: string; source: string }>();

		// Detect accessibility signals
		const accessibilitySignals = detectAccessibilitySignals(allFeedback.results || []);

		return jsonResponse({
			total_feedback: totalCount?.count || 0,
			high_urgency_count: highUrgency?.count || 0,
			themes: themeStats.results,
			sentiments: sentimentStats.results,
			sources: sourceStats.results,
			competitors: competitorStats.results,
			user_tiers: tierStats.results,
			journey_stages: journeyStats.results,
			accessibility_signals: accessibilitySignals,
			trend: {
				recent_24h: recentCount?.count || 0,
				previous_24h: previousCount?.count || 0,
				change: (recentCount?.count || 0) - (previousCount?.count || 0),
			},
		});
	} catch (error) {
		console.error('Database error:', error);
		return errorResponse('Failed to fetch summary', 500);
	}
}

// Detect accessibility signals in feedback content
function detectAccessibilitySignals(feedbackList: { id: string; content: string; source: string }[]) {
	const signals: {
		visual: { keyword: string; count: number; feedbackIds: string[] }[];
		cognitive: { keyword: string; count: number; feedbackIds: string[] }[];
		assistive: { keyword: string; count: number; feedbackIds: string[] }[];
		general: { keyword: string; count: number; feedbackIds: string[] }[];
		totalMentions: number;
		insight: string;
	} = {
		visual: [],
		cognitive: [],
		assistive: [],
		general: [],
		totalMentions: 0,
		insight: ''
	};

	const keywordCounts: Record<string, Record<string, { count: number; feedbackIds: string[] }>> = {
		visual: {},
		cognitive: {},
		assistive: {},
		general: {}
	};

	feedbackList.forEach(feedback => {
		const contentLower = feedback.content.toLowerCase();

		Object.entries(accessibilityKeywords).forEach(([category, keywords]) => {
			keywords.forEach(keyword => {
				if (contentLower.includes(keyword.toLowerCase())) {
					if (!keywordCounts[category][keyword]) {
						keywordCounts[category][keyword] = { count: 0, feedbackIds: [] };
					}
					keywordCounts[category][keyword].count++;
					keywordCounts[category][keyword].feedbackIds.push(feedback.id);
				}
			});
		});
	});

	// Convert to array format
	Object.entries(keywordCounts).forEach(([category, keywords]) => {
		Object.entries(keywords).forEach(([keyword, data]) => {
			if (category === 'visual') {
				signals.visual.push({ keyword, count: data.count, feedbackIds: data.feedbackIds });
			} else if (category === 'cognitive') {
				signals.cognitive.push({ keyword, count: data.count, feedbackIds: data.feedbackIds });
			} else if (category === 'assistive') {
				signals.assistive.push({ keyword, count: data.count, feedbackIds: data.feedbackIds });
			} else if (category === 'general') {
				signals.general.push({ keyword, count: data.count, feedbackIds: data.feedbackIds });
			}
			signals.totalMentions += data.count;
		});
	});

	// Generate insight
	if (signals.totalMentions === 0) {
		signals.insight = 'No accessibility concerns detected in recent feedback.';
	} else if (signals.visual.length > signals.cognitive.length) {
		signals.insight = 'Review color contrast and text sizing in UI components.';
	} else if (signals.cognitive.length > 0) {
		signals.insight = 'Consider progressive disclosure and simplified layouts.';
	} else if (signals.assistive.length > 0) {
		signals.insight = 'Review keyboard navigation and screen reader compatibility.';
	} else {
		signals.insight = 'Review accessibility guidelines for flagged areas.';
	}

	return signals;
}

// Simple keyword-based sentiment analysis (works without Workers AI)
function analyzeWithKeywords(content: string): {
	sentiment_score: number;
	sentiment_label: string;
	theme: string;
	competitor_mention: string | null;
} {
	const contentLower = content.toLowerCase();

	// Sentiment analysis based on keywords
	const frustratedWords = ['frustrated', 'angry', 'broken', 'terrible', 'worst', 'hate', 'blocking', 'down', 'failed', 'error', 'bug', 'issue', 'problem', 'urgent', 'asap', 'critical'];
	const confusedWords = ['confused', 'unclear', 'how do i', 'how to', 'cannot find', 'where is', 'documentation', 'help', 'understand', 'explain'];
	const positiveWords = ['great', 'awesome', 'love', 'excellent', 'amazing', 'fantastic', 'perfect', 'thanks', 'thank you', 'impressed', 'fast', 'easy'];

	let sentimentScore = 0;
	let sentimentLabel = 'neutral';

	const frustratedCount = frustratedWords.filter(w => contentLower.includes(w)).length;
	const confusedCount = confusedWords.filter(w => contentLower.includes(w)).length;
	const positiveCount = positiveWords.filter(w => contentLower.includes(w)).length;

	if (frustratedCount > confusedCount && frustratedCount > positiveCount) {
		sentimentScore = -0.5 - (frustratedCount * 0.1);
		sentimentLabel = 'frustrated';
	} else if (confusedCount > positiveCount) {
		sentimentScore = -0.2 - (confusedCount * 0.05);
		sentimentLabel = 'confused';
	} else if (positiveCount > 0) {
		sentimentScore = 0.5 + (positiveCount * 0.1);
		sentimentLabel = 'positive';
	}

	sentimentScore = Math.max(-1, Math.min(1, sentimentScore));

	// Theme detection
	let theme = 'deployment';
	if (contentLower.includes('d1') || contentLower.includes('database') || contentLower.includes('sql') || contentLower.includes('query')) {
		theme = 'd1_database';
	} else if (contentLower.includes('ai') || contentLower.includes('inference') || contentLower.includes('model') || contentLower.includes('llama')) {
		theme = 'workers_ai';
	} else if (contentLower.includes('doc') || contentLower.includes('example') || contentLower.includes('guide') || contentLower.includes('tutorial')) {
		theme = 'documentation';
	} else if (contentLower.includes('bill') || contentLower.includes('pricing') || contentLower.includes('cost') || contentLower.includes('charge') || contentLower.includes('pay')) {
		theme = 'billing';
	} else if (contentLower.includes('slow') || contentLower.includes('latency') || contentLower.includes('performance') || contentLower.includes('speed') || contentLower.includes('fast')) {
		theme = 'performance';
	} else if (contentLower.includes('deploy') || contentLower.includes('publish') || contentLower.includes('wrangler') || contentLower.includes('worker')) {
		theme = 'deployment';
	}

	// Competitor detection
	let competitorMention: string | null = null;
	if (contentLower.includes('vercel')) competitorMention = 'vercel';
	else if (contentLower.includes('netlify')) competitorMention = 'netlify';
	else if (contentLower.includes('aws') || contentLower.includes('lambda')) competitorMention = 'aws';

	return {
		sentiment_score: sentimentScore,
		sentiment_label: sentimentLabel,
		theme,
		competitor_mention: competitorMention,
	};
}

// POST /api/analyze - Analyze feedback (uses AI if available, falls back to keywords)
async function handleAnalyze(request: Request, env: Env): Promise<Response> {
	let body: { id?: string; content?: string };

	try {
		body = await request.json();
	} catch {
		return errorResponse('Invalid JSON body');
	}

	const { id, content } = body;

	if (!id && !content) {
		return errorResponse('Either id or content is required');
	}

	let feedbackContent = content;
	let feedbackId = id;

	// If id provided, fetch content from database
	if (id && !content) {
		const feedback = await env.DB.prepare(
			'SELECT content FROM feedback WHERE id = ?'
		).bind(id).first<{ content: string }>();

		if (!feedback) {
			return errorResponse('Feedback not found', 404);
		}
		feedbackContent = feedback.content;
	}

	if (!feedbackContent) {
		return errorResponse('No content to analyze');
	}

	let analysis: {
		sentiment_score: number;
		sentiment_label: string;
		theme: string;
		competitor_mention: string | null;
	};

	let usedAI = false;

	// Try Workers AI first, fall back to keyword analysis
	try {
		if (env.AI) {
			const prompt = `Analyze this developer feedback and respond with ONLY a JSON object (no markdown, no explanation):

Feedback: "${feedbackContent}"

Return this exact JSON structure:
{
  "sentiment_score": <number between -1 and 1>,
  "sentiment_label": "<one of: frustrated, confused, neutral, positive>",
  "theme": "<one of: deployment, d1_database, workers_ai, documentation, billing, performance>",
  "competitor_mention": "<one of: vercel, netlify, aws, or null if none mentioned>"
}`;

			const aiResponse = await env.AI.run(
				'@cf/meta/llama-3.1-8b-instruct' as keyof AiModels,
				{ prompt, max_tokens: 200 }
			);

			const responseText = typeof aiResponse === 'object' && 'response' in aiResponse
				? (aiResponse as { response: string }).response
				: String(aiResponse);

			const jsonMatch = responseText.match(/\{[\s\S]*\}/);
			if (jsonMatch) {
				analysis = JSON.parse(jsonMatch[0]);
				usedAI = true;
			} else {
				throw new Error('No JSON found in AI response');
			}
		} else {
			throw new Error('AI not available');
		}
	} catch (aiError) {
		console.log('AI not available, using keyword analysis');
		analysis = analyzeWithKeywords(feedbackContent);
	}

	// Calculate urgency score
	const urgency_score = calculateUrgencyScore(
		analysis.sentiment_score,
		analysis.sentiment_label,
		'free',
		feedbackContent
	);

	// If we have an ID, update the database
	if (feedbackId) {
		const existingFeedback = await env.DB.prepare(
			'SELECT user_tier FROM feedback WHERE id = ?'
		).bind(feedbackId).first<{ user_tier: string }>();

		const actualUrgency = existingFeedback
			? calculateUrgencyScore(
					analysis.sentiment_score,
					analysis.sentiment_label,
					existingFeedback.user_tier,
					feedbackContent
				)
			: urgency_score;

		await env.DB.prepare(`
			UPDATE feedback
			SET sentiment_score = ?,
				sentiment_label = ?,
				theme = ?,
				competitor_mention = ?,
				urgency_score = ?
			WHERE id = ?
		`).bind(
			analysis.sentiment_score,
			analysis.sentiment_label,
			analysis.theme,
			analysis.competitor_mention,
			actualUrgency,
			feedbackId
		).run();
	}

	return jsonResponse({
		success: true,
		analysis: {
			...analysis,
			urgency_score,
		},
		feedback_id: feedbackId || null,
		used_ai: usedAI,
	});
}

// POST /api/analyze-all - Analyze all unanalyzed feedback
async function handleAnalyzeAll(env: Env): Promise<Response> {
	try {
		const unanalyzed = await env.DB.prepare(`
			SELECT id, content, user_tier
			FROM feedback
			WHERE sentiment_score IS NULL
			LIMIT 10
		`).all<{ id: string; content: string; user_tier: string }>();

		if (!unanalyzed.results || unanalyzed.results.length === 0) {
			return jsonResponse({ message: 'No unanalyzed feedback found', analyzed: 0 });
		}

		let analyzedCount = 0;

		for (const feedback of unanalyzed.results) {
			try {
				let analysis;
				let usedAI = false;

				// Try AI first, fall back to keywords
				try {
					if (env.AI) {
						const prompt = `Analyze this developer feedback and respond with ONLY a JSON object:

Feedback: "${feedback.content}"

Return:
{
  "sentiment_score": <number between -1 and 1>,
  "sentiment_label": "<frustrated|confused|neutral|positive>",
  "theme": "<deployment|d1_database|workers_ai|documentation|billing|performance>",
  "competitor_mention": "<vercel|netlify|aws|null>"
}`;

						const aiResponse = await env.AI.run(
							'@cf/meta/llama-3.1-8b-instruct' as keyof AiModels,
							{ prompt, max_tokens: 200 }
						);

						const responseText = typeof aiResponse === 'object' && 'response' in aiResponse
							? (aiResponse as { response: string }).response
							: String(aiResponse);

						const jsonMatch = responseText.match(/\{[\s\S]*\}/);
						if (jsonMatch) {
							analysis = JSON.parse(jsonMatch[0]);
							usedAI = true;
						} else {
							throw new Error('No JSON in response');
						}
					} else {
						throw new Error('AI not available');
					}
				} catch {
					analysis = analyzeWithKeywords(feedback.content);
				}

				const urgency = calculateUrgencyScore(
					analysis.sentiment_score,
					analysis.sentiment_label,
					feedback.user_tier,
					feedback.content
				);

				await env.DB.prepare(`
					UPDATE feedback
					SET sentiment_score = ?,
						sentiment_label = ?,
						theme = ?,
						competitor_mention = ?,
						urgency_score = ?
					WHERE id = ?
				`).bind(
					analysis.sentiment_score,
					analysis.sentiment_label,
					analysis.theme,
					analysis.competitor_mention,
					urgency,
					feedback.id
				).run();

				analyzedCount++;
			} catch (err) {
				console.error(`Failed to analyze feedback ${feedback.id}:`, err);
			}
		}

		return jsonResponse({
			message: `Analyzed ${analyzedCount} feedback items`,
			analyzed: analyzedCount,
		});
	} catch (error) {
		console.error('Batch analysis error:', error);
		return errorResponse('Failed to analyze feedback batch', 500);
	}
}

// Main request handler
export default {
	async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
		const url = new URL(request.url);
		const path = url.pathname;

		// Handle CORS preflight
		if (request.method === 'OPTIONS') {
			return new Response(null, { headers: corsHeaders });
		}

		// API Routes
		if (path.startsWith('/api/')) {
			// GET /api/feedback
			if (path === '/api/feedback' && request.method === 'GET') {
				return handleGetFeedback(request, env);
			}

			// GET /api/summary
			if (path === '/api/summary' && request.method === 'GET') {
				return handleGetSummary(env);
			}

			// POST /api/analyze
			if (path === '/api/analyze' && request.method === 'POST') {
				return handleAnalyze(request, env);
			}

			// POST /api/analyze-all
			if (path === '/api/analyze-all' && request.method === 'POST') {
				return handleAnalyzeAll(env);
			}

			return errorResponse('Not found', 404);
		}

		// Serve static assets for dashboard
		return env.ASSETS.fetch(request);
	},
} satisfies ExportedHandler<Env>;
