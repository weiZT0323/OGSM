/**
 * auth.js — 认证与数据隔离工具
 * 所有页面引入此文件后调用 Auth.init() 进行登录校验
 */

const Auth = (() => {
  const SESSION_KEY = 'auth_session'; // sessionStorage key
  const MANAGERS_KEY = 'dashboard_managers'; // 全局主管列表（无前缀）
  const SETTINGS_KEY = 'admin_settings';

  // ── Session ──────────────────────────────────────────────────────────
  function getSession() {
    try { return JSON.parse(sessionStorage.getItem(SESSION_KEY) || 'null'); }
    catch { return null; }
  }

  function setSession(data) {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(data));
  }

  function clearSession() {
    sessionStorage.removeItem(SESSION_KEY);
  }

  // ── Current user ──────────────────────────────────────────────────────
  function currentUser() { return getSession(); }
  function userId() { return getSession()?.id || null; }
  function isAdmin() { return getSession()?.role === 'admin'; }
  function isLoggedIn() { return !!getSession(); }

  // ── Prefixed storage ──────────────────────────────────────────────────
  // All per-user data is stored under "u_{userId}_{key}"
  function pfx(key) {
    const uid = userId();
    if (!uid) throw new Error('Not logged in');
    return `u_${uid}_${key}`;
  }

  function getItem(key, fallback = null) {
    try {
      const raw = localStorage.getItem(pfx(key));
      return raw !== null ? JSON.parse(raw) : fallback;
    } catch { return fallback; }
  }

  function setItem(key, value) {
    localStorage.setItem(pfx(key), JSON.stringify(value));
  }

  function removeItem(key) {
    localStorage.removeItem(pfx(key));
  }

  // Read another user's data (for dashboard/admin)
  function getItemForUser(uid, key, fallback = null) {
    try {
      const raw = localStorage.getItem(`u_${uid}_${key}`);
      return raw !== null ? JSON.parse(raw) : fallback;
    } catch { return fallback; }
  }

  // ── Manager list (global, no prefix) ─────────────────────────────────
  function getManagers() {
    try { return JSON.parse(localStorage.getItem(MANAGERS_KEY) || '[]'); }
    catch { return []; }
  }

  function saveManagers(list) {
    localStorage.setItem(MANAGERS_KEY, JSON.stringify(list));
  }

  // ── Settings ──────────────────────────────────────────────────────────
  function getSettings() {
    try {
      const s = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}');
      return Object.assign({ adminPwd: 'admin123', company: '', pushTime: '18:00', webhook: '' }, s);
    } catch { return { adminPwd: 'admin123', company: '', pushTime: '18:00', webhook: '' }; }
  }

  // ── Login ─────────────────────────────────────────────────────────────
  function loginAsManager(name, pwd) {
    const managers = getManagers();
    const mgr = managers.find(m => m.name === name && m.pwd === pwd);
    if (!mgr) return { ok: false, error: '姓名或密码错误' };
    setSession({ id: mgr.id, name: mgr.name, role: 'manager', color: mgr.color });
    return { ok: true };
  }

  function loginAsAdmin(pwd) {
    const settings = getSettings();
    if (pwd !== settings.adminPwd) return { ok: false, error: '管理员密码错误' };
    setSession({ id: '__admin__', name: '管理员', role: 'admin' });
    return { ok: true };
  }

  function logout() {
    clearSession();
    window.location.href = 'index.html';
  }

  // ── Guard ─────────────────────────────────────────────────────────────
  // Call at top of each protected page.
  // allowedRoles: ['manager'] | ['admin'] | ['manager','admin']
  function init(allowedRoles = ['manager'], redirectTo = 'index.html') {
    const session = getSession();
    if (!session) { window.location.href = redirectTo; return false; }
    if (!allowedRoles.includes(session.role)) { window.location.href = redirectTo; return false; }
    return true;
  }

  // ── UI helpers ────────────────────────────────────────────────────────
  // Inject a small user bar into the given container element
  function renderUserBar(containerId) {
    const session = getSession();
    if (!session) return;
    const el = document.getElementById(containerId);
    if (!el) return;
    el.innerHTML = `
      <span style="font-size:12px;color:#aaa">${session.name}</span>
      <button onclick="Auth.logout()" style="
        font-family:'Noto Serif SC',serif;font-size:12px;
        background:transparent;border:1px solid #444;color:#888;
        padding:3px 10px;border-radius:4px;cursor:pointer;
        transition:all 0.12s;
      " onmouseover="this.style.color='#fff';this.style.borderColor='#777'"
         onmouseout="this.style.color='#888';this.style.borderColor='#444'">退出</button>`;
  }

  return {
    init, currentUser, userId, isAdmin, isLoggedIn,
    getItem, setItem, removeItem, getItemForUser,
    getManagers, saveManagers, getSettings,
    loginAsManager, loginAsAdmin, logout,
    renderUserBar,
  };
})();
