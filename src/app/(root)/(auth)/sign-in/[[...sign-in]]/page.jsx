import AuthCard from "@/components/pages/auth/auth-card";

export const metadata = {
  title: "Sign In | HrBook.in",
};

export default function SignInPage() {
  return <AuthCard initialMode="signin" />;
}
