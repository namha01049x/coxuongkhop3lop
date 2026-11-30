import {
  handleAffiliateTrack,
  handleCheckPhoneAttribution,
  handlePublicLeadCapture,
} from './routes/affiliate.js';
import {
  handleApprovalAction,
  handleIssueResetToken,
  handleListApprovals,
  handleSubtreeStats,
} from './routes/approvals.js';
import {
  handleLogin,
  handleLogout,
  handleLogoutAll,
  handleMe,
  handleRegister,
  handleResetPassword,
  handleUiMode,
} from './routes/auth.js';
import { runDailyCron } from './routes/cron.js';
import {
  handleCreateCustomer,
  handleListCustomers,
  handleListNotifications,
  handleMarkNotificationsRead,
  handleRevealCustomerPhone,
} from './routes/customers.js';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const { pathname } = url;

    if (pathname === '/api/health') {
      return Response.json({ ok: true, service: 'coxuongkhop3lop' });
    }

    // Auth APIs
    if (pathname === '/api/auth/register' && request.method === 'POST') return handleRegister(request, env);
    if (pathname === '/api/auth/login' && request.method === 'POST') return handleLogin(request, env);
    if (pathname === '/api/auth/logout' && request.method === 'POST') return handleLogout();
    if (pathname === '/api/auth/logout-all' && request.method === 'POST') return handleLogoutAll(request, env);
    if (pathname === '/api/auth/me' && request.method === 'GET') return handleMe(request, env);
    if (pathname === '/api/auth/ui-mode' && request.method === 'PATCH') return handleUiMode(request, env);
    if (pathname === '/api/auth/reset-password' && request.method === 'POST') return handleResetPassword(request, env);

    // Approvals & Tree Stats
    if (pathname === '/api/approvals' && request.method === 'GET') return handleListApprovals(request, env);
    if (pathname === '/api/approvals/action' && request.method === 'POST') return handleApprovalAction(request, env);
    if (pathname === '/api/approvals/reset-token' && request.method === 'POST') return handleIssueResetToken(request, env);
    if (pathname === '/api/subtree/stats' && request.method === 'GET') return handleSubtreeStats(request, env);

    // Affiliate 90-day Lock (Public & Internal Check)
    if (pathname === '/api/affiliate/track' && request.method === 'POST') return handleAffiliateTrack(request, env);
    if (pathname === '/api/affiliate/lead' && request.method === 'POST') return handlePublicLeadCapture(request, env);
    if (pathname === '/api/affiliate/check-phone' && request.method === 'GET') return handleCheckPhoneAttribution(request, env);

    // Customers & Notifications (Isolated per owner_member_id)
    if (pathname === '/api/customers' && request.method === 'GET') return handleListCustomers(request, env);
    if (pathname === '/api/customers' && request.method === 'POST') return handleCreateCustomer(request, env);
    const revealMatch = pathname.match(/^\/api\/customers\/(\d+)\/reveal-phone$/);
    if (revealMatch && request.method === 'GET') return handleRevealCustomerPhone(request, env, Number(revealMatch[1]));

    if (pathname === '/api/notifications' && request.method === 'GET') return handleListNotifications(request, env);
    if (pathname === '/api/notifications/read' && request.method === 'POST') return handleMarkNotificationsRead(request, env);

    // Phục vụ website tĩnh công khai (/) và /portal/*
    return env.ASSETS.fetch(request);
  },

  async scheduled(event, env, ctx) {
    ctx.waitUntil(runDailyCron(env));
  },
};
