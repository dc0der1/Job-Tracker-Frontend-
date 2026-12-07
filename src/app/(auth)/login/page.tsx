import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/AuthForm";

export const metadata: Metadata = {
  title: "Log in",
  description: "Log in to Trackr to see your job application boards, documents and reminders.",
  alternates: { canonical: "/login" },
};

export default function LoginPage() {
  return <AuthForm key="login" mode="login" />;
}
