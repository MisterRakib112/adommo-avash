"use client";
import { AuthProvider } from "@/context/AuthContext";
import { ToastProvider } from "@/components/ui";

export default function Providers({ children }) {
  return (
    <AuthProvider>
      <ToastProvider>{children}</ToastProvider>
    </AuthProvider>
  );
}