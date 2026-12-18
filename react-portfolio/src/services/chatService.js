/**
 * chatService.js
 *
 * Connects the portfolio chatbot UI directly to the FastAPI `/api/chat` endpoint,
 * which queries live MongoDB portfolio collections and generates grounded responses.
 */

import { API_BASE_URL } from './portfolioApi';

/**
 * Send a message to Ankith's MongoDB-grounded AI assistant via FastAPI.
 *
 * @param {Array} messages - Existing conversation history from ChatPanel
 * @param {string} newMessage - New message entered by the visitor
 * @returns {Promise<{reply: string, timestamp: string, dataSource?: string, mode?: string, provider?: string, model?: string, status?: string, latencyMs?: number, totalLatencyMs?: number, inputTokens?: number, outputTokens?: number, totalTokens?: number}>}
 */
export async function sendMessageToAssistant(messages = [], newMessage = '') {
  const history = messages
    .filter(
      (m) =>
        m &&
        m.id !== 'init-1' &&
        (m.sender === 'user' || m.sender === 'assistant') &&
        m.text
    )
    .slice(-8)
    .map((m) => ({
      role: m.sender,
      content: m.text,
    }));

  const response = await fetch(`${API_BASE_URL}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message: newMessage,
      history,
    }),
  });

  if (!response.ok) {
    let detail = `Assistant service returned HTTP ${response.status}`;
    try {
      const errJson = await response.json();
      if (errJson?.detail) detail = errJson.detail;
    } catch {
      // ignore JSON parse error on error response
    }
    throw new Error(detail);
  }

  const data = await response.json();
  return {
    reply: data.reply,
    timestamp:
      data.timestamp ||
      new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
    dataSource: data.data_source || 'mongodb',
    mode: data.mode || 'grounded_retrieval',
    logId: data.log_id || null,
    feedback: data.feedback || null,
    resolutionStatus: data.resolution_status || 'open',
    provider: data.provider || data.mode || 'grounded_retrieval',
    model: data.model || 'unknown',
    status: data.status || 'backup_retrieval',
    latencyMs: Number(data.latency_ms ?? 0),
    totalLatencyMs: Number(data.total_latency_ms ?? 0),
    inputTokens: Number(data.input_tokens ?? 0),
    outputTokens: Number(data.output_tokens ?? 0),
    totalTokens: Number(data.total_tokens ?? 0),
    cacheHit: Boolean(data.cache_hit),
    tokensSaved: Number(data.tokens_saved ?? 0),
  };
}

/**
 * Persist visitor thumbs-up / thumbs-down feedback for an assistant reply.
 *
 * @param {string} logId - Logged interaction ID returned by /api/chat
 * @param {'up'|'down'|null} feedback - Visitor feedback vote
 */
export async function submitChatFeedback(logId, feedback) {
  const response = await fetch(
    `${API_BASE_URL}/api/llm-logs/${encodeURIComponent(logId)}/feedback`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ feedback }),
    }
  );
  if (!response.ok) {
    let detail = `HTTP ${response.status} while saving feedback`;
    try {
      const errJson = await response.json();
      if (errJson?.detail) detail = errJson.detail;
    } catch {
      // ignore non-JSON error body
    }
    throw new Error(detail);
  }
  return response.json();
}
