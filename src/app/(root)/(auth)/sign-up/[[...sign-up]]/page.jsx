import AuthCard from "@/components/pages/auth/auth-card";

export const metadata = {
  title: "Create Account | HrBook.in",
};

export default function SignUpPage() {
  return <AuthCard initialMode="signup" />;
}
