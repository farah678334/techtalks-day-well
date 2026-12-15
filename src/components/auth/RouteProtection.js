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
  const { user, isLoading, isAdmin } = useAuth();
  const routePath = pathname.replace(/\/+$/, "") || "/";
  const isPublicRoute = PUBLIC_ROUTES.has(routePath);
  const isAdminArea = routePath === "/admin" || routePath.startsWith("/admin/");

  useEffect(() => {
    if (isPublicRoute || isLoading) return;

    if (!user) {
      router.replace("/signin");
      return;
    }

    // The admin only sees admin pages.
    if (isAdmin === true && !isAdminArea) {
      router.replace("/admin");
    }
  }, [isAdmin, isAdminArea, isLoading, isPublicRoute, router, user]);

  if (isPublicRoute) {
    return children;
  }

  if (isLoading || !user || isAdmin === null) {
    return (
      <main id="main-content">
        <p role="status">
          {isLoading || user ? "Checking your session…" : "Redirecting to sign in…"}
        </p>
      </main>
    );
  }

  if (isAdmin && !isAdminArea) {
    return (
      <main id="main-content">
        <p role="status">Opening the admin page…</p>
      </main>
    );
  }

  if (!isAdmin && isAdminArea) {
    return (
      <main id="main-content">
        <p role="alert">You do not have access to this page.</p>
      </main>
    );
  }

  return children;
}