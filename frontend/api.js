const BASE_URL = '/api';

export async function sendRequest(path, method = 'GET', payload = null) {
  const token = localStorage.getItem('saitrack_token');
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const options = { method, headers };
  if (payload) options.body = JSON.stringify(payload);

  const res = await fetch(`${BASE_URL}${path}`, options);
  const data = await res.json();

  if (!res.ok) throw new Error(data.message || 'Request error');
  return data;
}