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
 * @returns {Promise<{reply: string, timestamp: string, dataSource?: string, mode?: string}>}
 */
export async function sendMessageToAssistant(messages = [], newMessage = '') {
  const history = messages
    .filter((m) => m && (m.sender === 'user' || m.sender === 'assistant') && m.text)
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
  };
}
