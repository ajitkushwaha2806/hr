export const API_ENDPOINTS = {
  EMPLOYEE: {
    PROFILE: "/api/employee/profile",
    GET_ALL: "/api/employees",
    CREATE: "/api/employees",
    GET_BY_ID: (id) => `/api/employees/${id}`,
    UPDATE: (id) => `/api/employees/${id}`,
    DELETE: (id) => `/api/employees/${id}`,
    ATTENDANCE: (id) => `/api/employees/${id}/attendance`,
  },
  ONBOARDING: {
    GET_STATUS: "/api/onboarding",
    SUBMIT: "/api/onboarding",
  },
  CALENDAR: {
    GET_DAYS: "/api/calendar",
    UPDATE_DAY: "/api/calendar",
    SEED: "/api/calendar",
  },
  ATTENDANCE: {
    TODAY_STATUS: "/api/attendance/today-status",
    CHECK_IN: "/api/attendance/check-in",
    CHECK_OUT: "/api/attendance/check-out",
    ADMIN_LOGS: "/api/admin/attendance",
    TEAM_LOGS: "/api/employee/team-attendance",
  },
  OFFICE_LOCATION: {
    GET: "/api/office-location",
    SET: "/api/office-location",
  },
  ADVANCES: {
    EMPLOYEE_LIST: "/api/employee/advances",
    EMPLOYEE_APPLY: "/api/employee/advances",
    EMPLOYEE_CANCEL: (id) => `/api/employee/advances/${id}`,
    ADMIN_LIST: "/api/admin/advances",
    ADMIN_CREATE: "/api/admin/advances",
    ADMIN_REVIEW: "/api/admin/advances",
  },
};