export const EMPLOYEE_STATUS_FILTERS = [
  { id: "all", value: "all", label: "All" },
  { id: "team_leads", value: "team_leads", label: "Team Leads" },
  { id: "Active", value: "Active", label: "Active" },
  { id: "Probation", value: "Probation", label: "Probation" },
  { id: "On Leave", value: "On Leave", label: "On Leave" },
  { id: "Inactive", value: "Inactive", label: "Inactive" },
];

export const DEPARTMENTS = [
  "Engineering",
  "Human Resources",
  "Product & Design",
  "Sales & Marketing",
  "Finance & Accounts",
  "Operations",
  "Customer Support",
  "Legal & Compliance",
];

export const EMPLOYMENT_TYPES = [
  "Full-Time",
  "Part-Time",
  "Contract",
  "Intern",
];

export const DEFAULT_PAGE_SIZE = 10;

export const EMPLOYEE_EMPTY_STATE = {
  title: "No Employees Found",
  description: "Get started by onboarding your first team member.",
};
