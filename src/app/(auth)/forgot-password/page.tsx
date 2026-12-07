import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/components/auth/ForgotPasswordForm";

export const metadata: Metadata = { title: "Reset your password – Trackr" };

export default function ForgotPasswordPage() {
  return <ForgotPasswordForm />;
}
