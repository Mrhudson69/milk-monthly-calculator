// Simple fetch wrapper
async function apiFetch(url, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  try {
    const res = await fetch(url, { ...options, headers });
    const data = await res.json();

    // If response is not ok, return error in expected format
    if (!res.ok) {
      return { error: data.error || 'Request failed' };
    }

    return data;
  } catch (err) {
    console.error('API fetch error:', err);
    return { error: 'Network error: ' + err.message };
  }
}
