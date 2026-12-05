import { LayoutDashboard, Users, Building2, Clock, CalendarDays, Calendar, ShieldCheck, User, Sparkles, Settings, Wallet, Banknote, Mail, FileEdit, CreditCard } from "lucide-react";

export const EMPLOYEE_SIDEBAR_CONFIG = {
  portal: "employee",
  portalLabel: "Employee Portal",
  portalSubtitle: "Self-Service Space",
  navMain: {
    title: "EMPLOYEE SELF-SERVICE",
    items: [
      {
        title: "My Dashboard",
        url: "/employee/dashboard",
        icon: <LayoutDashboard />,
      },
      {
        title: "My Team",
        url: "/employee/team",
        icon: <Users />,
        teamLeadOnly: true,
      },
      {
        title: "Team Attendance",
        url: "/employee/attendance",
        icon: <Clock />,
        teamLeadOnly: true,
      },
      {
        title: "Team Leaves",
        url: "/employee/team-leaves",
        icon: <CalendarDays />,
        teamLeadOnly: true,
      },
      {
        title: "My Leaves",
        url: "/employee/leaves",
        icon: <CalendarDays />,
      },
      {
        title: "Corrections",
        url: "/employee/attendance-corrections",
        icon: <FileEdit />,
      },
      {
        title: "Salary Advance",
        url: "/employee/advances",
        icon: <Banknote />,
      },
      {
        title: "My Profile",
        url: "/employee/profile",
        icon: <User />,
      },
    ],
  },
  navUserItems: [
    {
      title: "My Profile",
      url: "/employee/profile",
      icon: <User />,
    },
    {
      title: "Onboarding Checklist",
      url: "/employee/onboarding",
      icon: <Sparkles />,
    },
    {
      title: "Privacy Policy",
      url: "/privacy-policy",
      icon: <ShieldCheck />,
    },
  ],
};

export const ADMIN_SIDEBAR_CONFIG = {
  portal: "admin",
  portalLabel: "Admin Portal",
  portalSubtitle: "Management Suite",
  navMain: {
    title: "ADMINISTRATION",
    items: [
      {
        title: "Dashboard",
        url: "/admin/dashboard",
        icon: <LayoutDashboard />,
      },
      {
        title: "Employees",
        url: "/admin/employees",
        icon: <Users />,
      },
      {
        title: "Members",
        url: "/admin/members",
        icon: <Mail />,
      },
      {
        title: "Departments",
        url: "/admin/departments",
        icon: <Building2 />,
      },
      {
        title: "Attendance Logs",
        url: "/admin/attendance",
        icon: <Clock />,
      },
      {
        title: "Corrections",
        url: "/admin/attendance-corrections",
        icon: <FileEdit />,
      },
      {
        title: "Calendar",
        url: "/admin/calendar",
        icon: <Calendar />,
      },
      {
        title: "Leave Approvals",
        url: "/admin/leaves",
        icon: <CalendarDays />,
      },
      {
        title: "Salary Advances",
        url: "/admin/advances",
        icon: <Banknote />,
      },
      {
        title: "Payroll",
        url: "/admin/payroll",
        icon: <Wallet />,
      },
      {
        title: "Subscription",
        url: "/admin/subscription",
        icon: <CreditCard />,
      },
      {
        title: "Settings",
        url: "/admin/settings",
        icon: <Settings />,
      },
    ],
  },
  navUserItems: [
    {
      title: "Settings",
      url: "/admin/settings",
      icon: <Settings />,
    },
    {
      title: "Privacy Policy",
      url: "/privacy-policy",
      icon: <ShieldCheck />,
    },
  ],
};

export const APP_SIDEBAR_CONFIG = ADMIN_SIDEBAR_CONFIG;
