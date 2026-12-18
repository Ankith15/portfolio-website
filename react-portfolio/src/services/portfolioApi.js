/**
 * Centralized API client for connecting the React portfolio frontend
 * to the FastAPI + MongoDB backend.
 */

export const API_BASE_URL = (
  import.meta.env.VITE_API_URL || 'https://portfolio-website.ankith15bhandary.workers.dev'
).replace(/\/+$/, '');

async function fetchJson(endpoint) {
  const response = await fetch(`${API_BASE_URL}${endpoint}`);
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} while fetching ${endpoint}`);
  }
  return response.json();
}

export async function fetchAboutData() {
  const data = await fetchJson('/api/about');
  return Array.isArray(data) && data.length > 0 ? data[0] : null;
}

export async function fetchExperienceData() {
  const data = await fetchJson('/api/experience');
  return Array.isArray(data) ? data : [];
}

export async function fetchProjectsData() {
  const data = await fetchJson('/api/projects?only_active=true');
  return Array.isArray(data) ? data : [];
}

export async function fetchFreelanceData() {
  const data = await fetchJson('/api/freelance?only_active=true');
  return Array.isArray(data) ? data : [];
}

export async function fetchBlogsData() {
  const data = await fetchJson('/api/blogs?only_active=true');
  return Array.isArray(data) ? data : [];
}

export async function fetchLlmEvalData(limit = 50) {
  return fetchJson(`/api/llm-eval?limit=${encodeURIComponent(limit)}`);
}

export async function resolveLlmLog(logId, resolutionStatus = 'resolved') {
  const response = await fetch(
    `${API_BASE_URL}/api/llm-logs/${encodeURIComponent(logId)}/resolve`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ resolution_status: resolutionStatus }),
    }
  );
  if (!response.ok) {
    let detail = `HTTP ${response.status} while updating resolution status`;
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
