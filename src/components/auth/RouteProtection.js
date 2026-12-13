"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "./AuthProvider";

const PUBLIC_ROUTES = new Set([
  "/",
  "/signin",
  "/signup",
  "/forgot-password",
  "/reset-password",
]);

export default function RouteProtection({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isLoading } = useAuth();
  const routePath = pathname.replace(/\/+$/, "") || "/";
  const isPublicRoute = PUBLIC_ROUTES.has(routePath);

  useEffect(() => {
    if (!isPublicRoute && !isLoading && !user) {
      router.replace("/signin");
    }
  }, [isLoading, isPublicRoute, router, user]);

  if (isPublicRoute || (!isLoading && user)) {
    return children;
  }

  return (
    <main id="main-content">
      <p role="status">
        {isLoading ? "Checking your session…" : "Redirecting to sign in…"}
      </p>
    </main>
  );
}
