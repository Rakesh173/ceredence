export const API = {
  auth: {
    register: "/auth/register",
    login: "/auth/login",
    me: "/auth/me",
    hrLogin: "/auth/hr-login",
  },
  users: {
    profile: "/users/profile",
    stats: "/users/stats",
    promises: "/users/promises",
  },
  promises: {
    root: "/promises",
    byId: (id: string) => `/promises/${id}`,
    action: (id: string) => `/promises/${id}/action`,
  },
  general: {
    categories: "/categories",
    priorities: "/priorities", 
    statuses: "/statuses",
    config: "/config",
  },
};


