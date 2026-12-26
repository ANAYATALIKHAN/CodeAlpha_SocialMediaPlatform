const getToken = () => localStorage.getItem('token');
const media = url => (url.startsWith('/') ? window.API_ORIGIN + url : url);
function logout() { localStorage.clear(); location.href = 'login.html'; }
async function api(path, method = 'GET', body) {
  const form = body instanceof FormData;
  const res = await fetch(`${window.API_ORIGIN}/api${path}`, {
    method,
    headers: { ...(body && !form && { 'Content-Type': 'application/json' }), ...(getToken() && { Authorization: `Bearer ${getToken()}` }) },
    body: form || !body ? body : JSON.stringify(body),
  }).catch(() => { throw new Error('Cannot reach the server. Check your connection.'); });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && !path.startsWith('/auth/log')) logout();
  if (!res.ok) throw new Error(data.message || 'Request failed');
  return data;
}
