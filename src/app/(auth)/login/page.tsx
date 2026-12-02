import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/AuthForm";

export const metadata: Metadata = { title: "Log in – Trackr" };

export default function LoginPage() {
  return <AuthForm key="login" mode="login" />;
}
