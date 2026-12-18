import {
  handleAffiliateTrack,
  handleApproveAffiliateExtension,
  handleCheckPhoneAttribution,
  handlePublicLeadCapture,
  handleRequestAffiliateExtension,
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
  handleDeleteCustomer,
  handleExtendCustomer30d,
  handleListCustomers,
  handleListNotifications,
  handleMarkHerbalifeMember,
  handleMarkNotificationsRead,
  handleRevealCustomerPhone,
  handleUpdateCustomer,
} from './routes/customers.js';
import {
  handleCommitGoal,
  handleGetMyGoal,
  handleGoalCalculate,
  handleGoalRollup,
  handleTickDailyProgress,
} from './routes/goals.js';
import {
  handleApproveOrder,
  handleGetLeaderboard,
  handleSubmitOrder,
  handleUpdateCampaignSettings,
} from './routes/leaderboard.js';
import { handleComplianceCheck, handleListScripts } from './routes/scripts.js';
import {
  handleDeleteBrainDoc,
  handleExportBrain,
  handleListBrainDocs,
  handleListKnowledgeGaps,
  handleResolveKnowledgeGap,
  handleSaveBrainDoc,
} from './routes/brain.js';
import {
  handleAiFeedback,
  handleAiHistory,
  handleAiThreadAction,
  handleAskAi,
  handleZaloCopilot,
} from './routes/ai.js';
import {
  handleEscalationAction,
  handleGetCareSchedule,
  handleGetOnboarding,
  handleListEscalations,
  handleTickCareStep,
  handleUpdateOnboarding,
} from './routes/care.js';
import {
  handleAiRoleplay,
  handleGetWeeklyInsights,
  handleLiveCallCopilot,
  handleRunWeeklyInsights,
} from './routes/insights.js';
import {
  handleHandoverCare,
  handleImportBizworks,
  handleLeaderRadar,
  handleRevokeLeader,
  handleUpdateMemberTier,
} from './routes/admin.js';
import { handleFileGet, handleFileUpload } from './routes/files.js';
import { isValidCsrfOrigin, jsonResponse, withSecurityHeaders } from './lib/http.js';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const { pathname } = url;

    // 301 Redirect www -> apex để thống nhất SEO & Session Cookie
    if (url.hostname === 'www.coxuongkhop3lop.com') {
      return withSecurityHeaders(
        Response.redirect(`https://coxuongkhop3lop.com${pathname}${url.search}`, 301)
      );
    }

    // Chống CSRF bằng kiểm tra Origin cho mọi API thay đổi dữ liệu
    if (pathname.startsWith('/api/') && !isValidCsrfOrigin(request)) {
      return jsonResponse({ error: 'Yêu cầu không hợp lệ (Origin mismatch).' }, 403);
    }

    if (pathname === '/api/health') {
      return jsonResponse({ ok: true, service: 'coxuongkhop3lop' });
    }
    if (pathname === '/api/config/public') {
      return jsonResponse({ ok: true, turnstile_site_key: env.TURNSTILE_SITE_KEY || '' });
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

    // Affiliate 90-day Lock & Day 83-89 Extension
    if (pathname === '/api/affiliate/track' && request.method === 'POST') return handleAffiliateTrack(request, env);
    if (pathname === '/api/affiliate/lead' && request.method === 'POST') return handlePublicLeadCapture(request, env);
    if (pathname === '/api/affiliate/check-phone' && request.method === 'GET') return handleCheckPhoneAttribution(request, env);
    if (pathname === '/api/affiliate/extend-request' && request.method === 'POST') return handleRequestAffiliateExtension(request, env);
    if (pathname === '/api/affiliate/extend-approve' && request.method === 'POST') return handleApproveAffiliateExtension(request, env);

    // Customers & Notifications
    if (pathname === '/api/customers' && request.method === 'GET') return handleListCustomers(request, env);
    if (pathname === '/api/customers' && request.method === 'POST') return handleCreateCustomer(request, env);
    const custItemMatch = pathname.match(/^\/api\/customers\/(\d+)$/);
    if (custItemMatch && request.method === 'PATCH') return handleUpdateCustomer(request, env, Number(custItemMatch[1]));
    if (custItemMatch && request.method === 'DELETE') return handleDeleteCustomer(request, env, Number(custItemMatch[1]));
    const revealMatch = pathname.match(/^\/api\/customers\/(\d+)\/reveal-phone$/);
    if (revealMatch && request.method === 'GET') return handleRevealCustomerPhone(request, env, Number(revealMatch[1]));
    const extend30Match = pathname.match(/^\/api\/customers\/(\d+)\/extend-30d$/);
    if (extend30Match && request.method === 'POST') return handleExtendCustomer30d(request, env, Number(extend30Match[1]));
    const markMemberMatch = pathname.match(/^\/api\/customers\/(\d+)\/mark-herbalife-member$/);
    if (markMemberMatch && request.method === 'POST') return handleMarkHerbalifeMember(request, env, Number(markMemberMatch[1]));

    if (pathname === '/api/notifications' && request.method === 'GET') return handleListNotifications(request, env);
    if (pathname === '/api/notifications/read' && request.method === 'POST') return handleMarkNotificationsRead(request, env);

    // Stage 2: Goals Roll-Up, Leaderboard & Scripts
    if (pathname === '/api/goals/calculate' && request.method === 'POST') return handleGoalCalculate(request, env);
    if (pathname === '/api/goals/me' && request.method === 'GET') return handleGetMyGoal(request, env);
    if (pathname === '/api/goals/commit' && request.method === 'POST') return handleCommitGoal(request, env);
    if (pathname === '/api/goals/tick' && request.method === 'POST') return handleTickDailyProgress(request, env);
    if (pathname === '/api/goals/rollup' && request.method === 'GET') return handleGoalRollup(request, env);

    if (pathname === '/api/leaderboard' && request.method === 'GET') return handleGetLeaderboard(request, env);
    if (pathname === '/api/leaderboard/orders' && request.method === 'POST') return handleSubmitOrder(request, env);
    if (pathname === '/api/leaderboard/approve' && request.method === 'POST') return handleApproveOrder(request, env);
    if (pathname === '/api/leaderboard/settings' && request.method === 'POST') return handleUpdateCampaignSettings(request, env);

    if (pathname === '/api/scripts' && request.method === 'GET') return handleListScripts(request, env);
    if (pathname === '/api/scripts/compliance-check' && request.method === 'POST') return handleComplianceCheck(request, env);

    // Stage 3: Second Brain, AI 3 Tầng, Zalo Copilot, Care 1-3-7-15-25 & Onboarding 72h
    if (pathname === '/api/brain/docs' && request.method === 'GET') return handleListBrainDocs(request, env);
    if (pathname === '/api/brain/docs' && request.method === 'POST') return handleSaveBrainDoc(request, env);
    const brainDocMatch = pathname.match(/^\/api\/brain\/docs\/(\d+)$/);
    if (brainDocMatch && request.method === 'DELETE') {
      return handleDeleteBrainDoc(request, env, Number(brainDocMatch[1]));
    }
    if (pathname === '/api/brain/export' && request.method === 'GET') return handleExportBrain(request, env);
    if (pathname === '/api/brain/gaps' && request.method === 'GET') return handleListKnowledgeGaps(request, env);
    if (pathname === '/api/brain/gaps/resolve' && request.method === 'POST') return handleResolveKnowledgeGap(request, env);

    if (pathname === '/api/ai/ask' && request.method === 'POST') return handleAskAi(request, env);
    if (pathname === '/api/ai/feedback' && request.method === 'POST') return handleAiFeedback(request, env);
    if (pathname === '/api/ai/history' && request.method === 'GET') return handleAiHistory(request, env);
    if (pathname === '/api/ai/thread' && request.method === 'POST') return handleAiThreadAction(request, env);
    if (pathname === '/api/ai/copilot' && request.method === 'POST') return handleZaloCopilot(request, env);

    if (pathname === '/api/care/schedule' && request.method === 'GET') return handleGetCareSchedule(request, env);
    if (pathname === '/api/care/tick' && request.method === 'POST') return handleTickCareStep(request, env);
    if (pathname === '/api/onboarding' && request.method === 'GET') return handleGetOnboarding(request, env);
    if (pathname === '/api/onboarding' && request.method === 'POST') return handleUpdateOnboarding(request, env);
    if (pathname === '/api/escalations' && request.method === 'GET') return handleListEscalations(request, env);
    if (pathname === '/api/escalations/action' && request.method === 'POST') return handleEscalationAction(request, env);

    // Stage 4: Live Call Copilot, AI Roleplay, Weekly Insights & Radar Leader
    if (pathname === '/api/ai/live-call' && request.method === 'POST') return handleLiveCallCopilot(request, env);
    if (pathname === '/api/ai/roleplay' && request.method === 'POST') return handleAiRoleplay(request, env);
    if (pathname === '/api/insights/weekly' && request.method === 'GET') return handleGetWeeklyInsights(request, env);
    if (pathname === '/api/insights/weekly' && request.method === 'POST') return handleRunWeeklyInsights(request, env);

    if (pathname === '/api/admin/radar' && request.method === 'GET') return handleLeaderRadar(request, env);
    if (pathname === '/api/admin/import-bizworks' && request.method === 'POST') return handleImportBizworks(request, env);
    if (pathname === '/api/admin/revoke-leader' && request.method === 'POST') return handleRevokeLeader(request, env);
    if (pathname === '/api/admin/member-tier' && request.method === 'POST') return handleUpdateMemberTier(request, env);
    if (pathname === '/api/admin/handover-care' && request.method === 'POST') return handleHandoverCare(request, env);

    // Cloudflare R2 File Upload & Retrieval
    if (pathname === '/api/files/upload' && request.method === 'POST') return handleFileUpload(request, env);
    if (pathname.startsWith('/api/files/') && request.method === 'GET') {
      return handleFileGet(request, env, decodeURIComponent(pathname.slice('/api/files/'.length)));
    }

    return env.ASSETS.fetch(request);
  },

  async scheduled(event, env, ctx) {
    ctx.waitUntil(runDailyCron(env));
  },
};
