"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import styles from "./AdminHeader.module.css";

export default function AdminHeader() {
  const router = useRouter();
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [error, setError] = useState("");

  async function handleSignOut() {
    setIsSigningOut(true);
    setError("");

    try {
      const { error: signOutError } = await createClient().auth.signOut();
      if (signOutError) throw signOutError;
    } catch (caught) {
      setError("We couldn’t sign you out. Please try again.");
      setIsSigningOut(false);
      console.error("Could not sign out the admin.", caught);
      return;
    }

    router.replace("/signin");
    router.refresh();
  }

  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <div className={styles.brand}>
          <Image
            className={styles.logo}
            src="/logo.svg"
            alt=""
            width={44}
            height={44}
            unoptimized
          />
          <span className={styles.name}>Daywell</span>
          <span className={styles.badge}>Admin</span>
        </div>

        <div className={styles.actions}>
          {error && (
            <p className={styles.error} role="alert">
              {error}
            </p>
          )}
          <button
            className={styles.signOut}
            type="button"
            disabled={isSigningOut}
            onClick={handleSignOut}
          >
            {isSigningOut ? "Signing out…" : "Sign out"}
          </button>
        </div>
      </div>
    </header>
  );
}