import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/AuthForm";

export const metadata: Metadata = { title: "Sign up – Trackr" };

export default function SignupPage() {
  return <AuthForm key="signup" mode="signup" />;
}
