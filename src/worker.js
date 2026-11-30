import { handleLogin, handleLogout, handleMe, handleRegister } from './routes/auth.js';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === '/api/health') {
      return new Response(JSON.stringify({ ok: true, service: 'coxuongkhop3lop' }), {
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
      });
    }

    if (url.pathname === '/api/auth/register' && request.method === 'POST') {
      return handleRegister(request, env);
    }
    if (url.pathname === '/api/auth/login' && request.method === 'POST') {
      return handleLogin(request, env);
    }
    if (url.pathname === '/api/auth/logout' && request.method === 'POST') {
      return handleLogout();
    }
    if (url.pathname === '/api/auth/me' && request.method === 'GET') {
      return handleMe(request, env);
    }

    // Phục vụ website tĩnh công khai (/) và tài nguyên tĩnh
    return env.ASSETS.fetch(request);
  },

  async scheduled(event, env, ctx) {
    // Cron Job 08:00 sáng VN (01:00 UTC): Sẽ quét mốc 83, 87 và 90 ngày ở Giai đoạn 1
    ctx.waitUntil(Promise.resolve());
  },
};
