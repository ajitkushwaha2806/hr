import CompanySettingsView from "@/components/pages/admin/settings";

export const metadata = {
  title: "Company Settings | HrBook.in",
  description: "Configure organization profile, working hours, geofence, and policies",
};

export default function AdminSettingsPage() {
  return <CompanySettingsView />;
}

