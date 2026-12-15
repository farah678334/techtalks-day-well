"use client";

import { useAuth } from "./auth/AuthProvider";
import AdminHeader from "./AdminHeader";
import Header from "./Header";

export default function AppHeader() {
  const { user, isAdmin } = useAuth();

  // Signed in, but we don't know yet if this is the admin: show nothing for a moment.
  if (user && isAdmin === null) {
    return null;
  }

  return isAdmin === true ? <AdminHeader /> : <Header />;
}