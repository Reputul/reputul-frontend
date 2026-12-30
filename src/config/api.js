const API_CONFIG = {
  BASE_URL: import.meta.env.VITE_API_BASE || "http://localhost:8080",
  ENDPOINTS: {
    AUTH: {
      LOGIN: "/api/auth/login",
      REGISTER: "/api/auth/register",
      FORGOT_PASSWORD: "/api/auth/forgot-password",
      RESET_PASSWORD: "/api/auth/reset-password",
      REFRESH: "/api/auth/refresh",
    },
    HEALTH: {
      CHECK: "/api/health",
    },
    USERS: {
      PROFILE: "/api/v1/users/profile",
      DASHBOARD: "/api/v1/users/dashboard",
    },
    // ADDED (owner alerts)
    NOTIFICATIONS: {
      PREFERENCES: "/api/v1/users/me/notification-preferences",
      PUSH_CONFIG: "/api/v1/users/me/push-subscriptions/config",
      PUSH_SUBSCRIPTIONS: "/api/v1/users/me/push-subscriptions",
      PUSH_TEST: "/api/v1/users/me/push-subscriptions/test",
    },
    BUSINESS: {
      LIST: "/api/v1/businesses",
      BY_ID: (id) => `/api/v1/businesses/${id}`,
      REVIEW_SUMMARY: (id) => `/api/v1/businesses/${id}/review-summary`,
      UPLOAD_LOGO: (id) => `/api/v1/businesses/${id}/logo`,
      DELETE_LOGO: (id) => `/api/v1/businesses/${id}/logo`,
      REVIEW_PLATFORMS: (id) => `/api/v1/businesses/${id}/review-platforms`,
    },
    DASHBOARD: {
      LIST: "/api/v1/dashboard",
      METRICS: "/api/v1/dashboard/metrics",
    },
    REVIEWS: {
      BY_BUSINESS: (id) => `/api/v1/reviews/business/${id}`,
      CREATE: (businessId) => `/api/v1/reviews/${businessId}`,
      MANUAL: (businessId) => `/api/v1/reviews/manual/${businessId}`,
      BY_ID: (id) => `/api/v1/reviews/${id}`,
      GENERATE_REPLY: '/api/v1/reviews/generate-reply',
    },
    PUBLIC_REVIEWS: {
      BY_BUSINESS: (businessId) =>
        `/api/v1/public/reviews/business/${businessId}`,
      SUBMIT: (businessId) => `/api/v1/public/reviews/${businessId}`,
    },
    REVIEW_REQUESTS: {
      SEND: "/api/v1/review-requests",
      SEND_DIRECT: "/api/v1/review-requests/send-direct",
      SEND_BATCH: "/api/v1/review-requests/send-batch",
      STATS: "/api/v1/review-requests/stats",
      VALIDATE_PHONE: "/api/v1/review-requests/validate-phone",
      BY_ID: (id) => `/api/v1/review-requests/${id}`,
      // ADDED (ask for review): one form for text, email or both, now or later
      ASK: "/api/v1/review-requests/ask",
      ASK_PREVIEW: "/api/v1/review-requests/ask/preview",
      SCHEDULED: "/api/v1/review-requests/scheduled",
      SCHEDULED_BY_ID: (id) => `/api/v1/review-requests/scheduled/${id}`,
    },
    CUSTOMERS: {
      LIST: "/api/v1/customers",
      BY_ID: (id) => `/api/v1/customers/${id}`,
      BY_BUSINESS: (businessId) => `/api/v1/customers/business/${businessId}`,
      FEEDBACK_INFO: (id) => `/api/v1/customers/${id}/feedback-info`,
      STATS: "/api/v1/customers/stats",
      SMS_CONSENTS: "/api/v1/customers/sms-consents", // ADDED (text consent)
      IMPORTS: "/api/v1/customers/imports", // ADDED (customer import)
      TEST: "/api/v1/customers/test",
    },
    // ADDED (texting setup)
    TEXTING: {
      CURRENT: "/api/v1/texting-requests/current",
      REQUESTS: "/api/v1/texting-requests",
      BY_ID: (id) => `/api/v1/texting-requests/${id}`,
      PROOFS: "/api/v1/texting-proofs",
      PROOF_IMAGE: (proofToken) => `/api/v1/public/texting-proofs/${proofToken}`,
      ADMIN: "/api/v1/admin/texting-requests",
      ADMIN_BY_ID: (id) => `/api/v1/admin/texting-requests/${id}`,
      ADMIN_EIN: (id) => `/api/v1/admin/texting-requests/${id}/ein-views`,
    },
    CONTACTS: {
      LIST: "/api/v1/contacts",
      BY_ID: (id) => `/api/v1/contacts/${id}`,
      STATS: "/api/v1/contacts/stats",
      EXPORT_CSV: "/api/v1/contacts/export.csv",
      BULK_IMPORT_PREPARE: "/api/v1/contacts/bulk/import/prepare",
      BULK_IMPORT_COMMIT: "/api/v1/contacts/bulk/import/commit",
    },
    EMAIL_TEMPLATE_STYLES: {
    GET: '/api/v1/email-template-styles',
    UPDATE: '/api/v1/email-template-styles',
    RESET: '/api/v1/email-template-styles/reset',
  },
    EMAIL_TEMPLATES: {
      LIST: "/api/v1/email-templates",
      BY_ID: (id) => `/api/v1/email-templates/${id}`,
      BY_TYPE: (type) => `/api/v1/email-templates/type/${type}`,
      DEFAULT: (type) => `/api/v1/email-templates/default/${type}`,
      PREVIEW: (id) => `/api/v1/email-templates/${id}/preview`,
    },
    REPUTATION: {
      BY_BUSINESS: (businessId) => `/api/v1/reputation/business/${businessId}`,
      BREAKDOWN: (businessId) =>
        `/api/v1/reputation/business/${businessId}/breakdown`,
      DETAILED: (businessId) =>
        `/api/v1/reputation/business/${businessId}/detailed`,
      RECALCULATE: (businessId) =>
        `/api/v1/reputation/business/${businessId}/recalculate`,
      BATCH_RECALCULATE: "/api/v1/reputation/batch/recalculate",
    },
    INSIGHTS: {
      BY_BUSINESS: (businessId, period = '30d') => `/api/v1/insights/business/${businessId}?period=${period}`,
      // ADDED (ai-summary): reputation check-up (summary + top priority) for the dashboard
      SUMMARY: (businessId) => `/api/v1/insights/business/${businessId}/summary`
    },
    BILLING: {
      // EXISTING ENDPOINTS (keep these if you use them)
      CHECKOUT_SESSION: "/api/v1/billing/checkout-session",
      PORTAL_SESSION: "/api/v1/billing/portal-session",
      SUBSCRIPTION: "/api/v1/billing/subscription",
      PLANS: "/api/v1/billing/plans",
      CHECK_ENTITLEMENT: "/api/v1/billing/check-entitlement",
      BUSINESS_STATUS: (businessId) =>
        `/api/v1/billing/business/${businessId}/status`,
      WEBHOOK: "/api/v1/billing/webhook",
      
      // NEW ENDPOINTS - Add these for new pricing system
      PRICING: "/api/v1/pricing",
      PRICING_CHECKOUT: "/api/v1/pricing/checkout",
      PRICING_PORTAL: "/api/v1/pricing/portal",
      PRICING_USAGE: "/api/v1/pricing/usage",
    },
    CAMPAIGNS: {
      SEQUENCES: "/api/v1/campaigns/sequences",
      SEQUENCE_BY_ID: (id) => `/api/v1/campaigns/sequences/${id}`,
      UPDATE_SEQUENCE: (id) => `/api/v1/campaigns/sequences/${id}`,
      DELETE_SEQUENCE: (id) => `/api/v1/campaigns/sequences/${id}`,
      TOGGLE_STATUS: (id) => `/api/v1/campaigns/sequences/${id}/status`,
      ACTIVATE_SEQUENCE: (id) => `/api/v1/campaigns/sequences/${id}/activate`,
      DEACTIVATE_SEQUENCE: (id) =>
        `/api/v1/campaigns/sequences/${id}/deactivate`,
      EXECUTIONS: "/api/v1/campaigns/executions",
      EXECUTION_BY_ID: (id) => `/api/v1/campaigns/executions/${id}`,
      STOP_EXECUTION: (id) => `/api/v1/campaigns/executions/${id}/stop`,
      ANALYTICS: (sequenceId) =>
        `/api/v1/campaigns/sequences/${sequenceId}/analytics`,
    },
    WIDGETS: {
      LIST: "/api/v1/widgets",
      BY_ID: (id) => `/api/v1/widgets/${id}`,
      BY_BUSINESS: (businessId) => `/api/v1/widgets/business/${businessId}`,
      CREATE: "/api/v1/widgets",
      UPDATE: (id) => `/api/v1/widgets/${id}`,
      DELETE: (id) => `/api/v1/widgets/${id}`,
      TOGGLE: (id) => `/api/v1/widgets/${id}/toggle`,
      EMBED_CODE: (id) => `/api/v1/widgets/${id}/embed-code`,
      ANALYTICS: (id) => `/api/v1/widgets/${id}/analytics`,
      ANALYTICS_OVERVIEW: "/api/v1/widgets/analytics/overview",
    },
    WAITLIST: {
      ADD: "/api/v1/waitlist/add",
      COUNT: "/api/v1/waitlist/count",
    },
    WEBHOOKS: {
      EMAIL: { SENDGRID: "/api/v1/webhooks/email/sendgrid" },
      SMS: {
        STATUS: "/api/v1/webhooks/sms/status",
        DELIVERY: "/api/v1/webhooks/sms/delivery",
      },
    },
    FILES: {
      SERVE_LOGO: (filename) => `/api/v1/files/logos/${filename}`,
    },
  },
};

export const buildUrl = (endpoint) => {
  return `${API_CONFIG.BASE_URL}${endpoint}`;
};

export const getAuthHeaders = () => {
  const token = localStorage.getItem("token");
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

export const getAuthHeadersMultipart = () => {
  const token = localStorage.getItem("token");
  return token ? { Authorization: `Bearer ${token}` } : {};
};

export const isAuthenticated = () => {
  const token = localStorage.getItem("token");
  if (!token) return false;
  try {
    const payload = JSON.parse(atob(token.split(".")[1]));
    return payload.exp > Date.now() / 1000;
  } catch {
    return false;
  }
};

export const getCurrentUserId = () => {
  const token = localStorage.getItem("token");
  if (!token) return null;
  try {
    const payload = JSON.parse(atob(token.split(".")[1]));
    return payload.sub || payload.userId || null;
  } catch {
    return null;
  }
};

export const handleApiError = (error) => {
  if (error.response?.data?.error) return error.response.data.error;
  if (error.response?.data?.message) return error.response.data.message;
  if (error.response?.status === 401)
    return "Authentication required. Please log in.";
  if (error.response?.status === 403) return "Access denied.";
  if (error.response?.status === 404) return "Resource not found.";
  if (error.response?.status === 429)
    return "Too many requests. Please try again later.";
  if (error.response?.status >= 500)
    return "Server error. Please try again later.";
  return error.message || "An unexpected error occurred.";
};

/**
 * Helper function to get insights endpoint with parameters
 * @param {number} businessId - Business ID
 * @param {string} period - Time period (e.g., '30d', '90d', '365d')
 * @returns {string} Complete insights endpoint URL
 */
export const getInsightsUrl = (businessId, period = '30d') => {
  return buildUrl(API_CONFIG.ENDPOINTS.INSIGHTS.BY_BUSINESS(businessId, period));
};

export const API_ENDPOINTS = API_CONFIG.ENDPOINTS;
export const API_BASE_URL = API_CONFIG.BASE_URL;
export default API_CONFIG;