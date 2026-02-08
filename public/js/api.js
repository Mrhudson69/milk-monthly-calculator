// Authenticated fetch wrapper
async function apiFetch(url, options = {}) {
  const user = firebase.auth().currentUser;
  if (!user) {
    window.location.href = '/';
    return null;
  }

  const token = await user.getIdToken();
  const headers = {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer ' + token,
    ...(options.headers || {}),
  };

  const res = await fetch(url, { ...options, headers });

  if (res.status === 401) {
    window.location.href = '/';
    return null;
  }

  return res.json();
}
