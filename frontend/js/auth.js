// auth.js — simple client-side auth helpers for login/register
(function(){
  'use strict';

  const API_BASE = '/api/auth';

  function setToken(token){
    if (token) localStorage.setItem('prm_token', token);
    else localStorage.removeItem('prm_token');
  }

  function getToken(){ return localStorage.getItem('prm_token'); }

  async function postJson(url, body){
    const res = await fetch(url, { method: 'POST', headers: { 'Content-Type':'application/json' }, body: JSON.stringify(body) });
    return res;
  }

  // Login form
  const loginForm = document.getElementById('login-form');
  if (loginForm){
    loginForm.addEventListener('submit', async function(ev){
      ev.preventDefault();
      const fd = new FormData(loginForm);
      const username = (fd.get('username')||'').toString().trim();
      const password = (fd.get('password')||'').toString();
      try {
        const res = await postJson(API_BASE + '/login', { username, password });
        const json = await res.json();
        if (!res.ok) return alert(json.message || 'Login failed');
        if (json.token) setToken(json.token);
        alert('Login successful');
        // redirect to admin/dashboard
        location.href = 'admin.html';
      } catch (err){ alert('Network error: '+err.message); }
    });
  }

  // Register form
  const registerForm = document.getElementById('register-form');
  if (registerForm){
    registerForm.addEventListener('submit', async function(ev){
      ev.preventDefault();
      const fd = new FormData(registerForm);
      const username = (fd.get('username')||'').toString().trim();
      const password = (fd.get('password')||'').toString();
      try {
        const res = await postJson(API_BASE + '/register', { username, password });
        const json = await res.json();
        if (!res.ok) return alert(json.message || 'Registration failed');
        alert('Registration complete — please log in');
        location.href = 'login.html';
      } catch (err){ alert('Network error: '+err.message); }
    });
  }

  // Optional: logout button handler
  const logoutBtn = document.getElementById('logout-btn');
  if (logoutBtn) logoutBtn.addEventListener('click', function(){ setToken(null); location.href = 'index.html'; });

  // Expose helpers
  window.PRMAuth = { getToken, setToken };

})();
// Simple auth helper for frontend pages
(function(){
  const API_BASE = '/api/auth';

  function q(selector, root=document){ return root.querySelector(selector); }

  async function postJson(url, data){
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return res.json().then(body=>({ status: res.status, body }));
  }

  async function handleLogin(e){
    e && e.preventDefault();
    const form = q('#login-form');
    const fd = new FormData(form);
    const payload = { username: fd.get('username'), password: fd.get('password') };
    const res = await postJson(API_BASE + '/login', payload);
    const msgEl = q('#login-msg');
    if (res.status === 200 && res.body.token){
      localStorage.setItem('prm_token', res.body.token);
      msgEl.innerHTML = '<div class="alert alert-success">Login successful — redirecting...</div>';
      setTimeout(()=> location.href = 'admin.html', 800);
    } else {
      msgEl.innerHTML = `<div class="alert alert-danger">${res.body.message || 'Login failed'}</div>`;
    }
  }

  async function handleRegister(e){
    e && e.preventDefault();
    const form = q('#register-form');
    const fd = new FormData(form);
    const payload = { username: fd.get('username'), password: fd.get('password') };
    const res = await postJson(API_BASE + '/register', payload);
    const msgEl = q('#register-msg');
    if (res.status === 201){
      msgEl.innerHTML = '<div class="alert alert-success">Registered successfully — redirecting to login...</div>';
      setTimeout(()=> location.href = 'login.html', 900);
    } else {
      msgEl.innerHTML = `<div class="alert alert-danger">${res.body.message || 'Registration failed'}</div>`;
    }
  }

  function getToken(){ return localStorage.getItem('prm_token'); }
  function logout(){ localStorage.removeItem('prm_token'); renderAuthLinks(); }

  function authHeader(){ const t = getToken(); return t ? { 'Authorization': 'Bearer ' + t } : {}; }

  function renderAuthLinks(){
    const container = q('#auth-links');
    if (!container) return;
    const token = getToken();
    if (token){
      container.innerHTML = `
        <div class="d-flex gap-2 align-items-center">
          <a class="btn btn-sm btn-outline-secondary me-2" href="admin.html">Admin</a>
          <button id="logout-btn" class="btn btn-sm btn-danger">Logout</button>
        </div>
      `;
      const btn = q('#logout-btn'); btn && btn.addEventListener('click', logout);
    } else {
      container.innerHTML = `
        <div class="d-flex gap-2">
          <a class="btn btn-sm btn-outline-primary" href="login.html">Login</a>
          <a class="btn btn-sm btn-outline-secondary" href="register.html">Register</a>
        </div>
      `;
    }
  }

  // Attach form handlers if present
  document.addEventListener('DOMContentLoaded', ()=>{
    renderAuthLinks();
    const loginForm = q('#login-form');
    const regForm = q('#register-form');
    if (loginForm) loginForm.addEventListener('submit', handleLogin);
    if (regForm) regForm.addEventListener('submit', handleRegister);
    // expose helpers
    window.prmAuth = { getToken, authHeader, logout };
  });
})();
