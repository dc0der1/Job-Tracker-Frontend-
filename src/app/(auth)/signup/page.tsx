import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/AuthForm";

export const metadata: Metadata = {
  title: "Sign up free",
  description:
    "Create a free Trackr account in under a minute and start tracking your job and internship applications. No credit card needed.",
  alternates: { canonical: "/signup" },
};

export default function SignupPage() {
  return <AuthForm key="signup" mode="signup" />;
}
