"use client";

import Image from "next/image";
import Link from "next/link";
import { useSession } from "@/lib/session";

export const Navbar = () => {
  const { status } = useSession();

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-ink/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 md:px-8">
        <Link href="/" className="flex items-center gap-2.5">
          <Image src="/Octo-Icon.svg" alt="" width={32} height={32} />
          <span className="font-display text-lg font-bold tracking-tight">
            RepoExplainer
          </span>
        </Link>

        <nav className="flex items-center gap-1 text-sm font-medium sm:gap-2">
          {status === "user" ? (
            <Link
              href="/chat"
              className="rounded-lg bg-mint px-4 py-2 text-ink transition-colors hover:bg-fog"
            >
              Open workspace
            </Link>
          ) : (
            <>
              <Link
                href="/auth/login"
                className="rounded-lg px-3 py-2 text-dim transition-colors hover:text-fog"
              >
                Sign in
              </Link>
              <Link
                href="/auth/register"
                className="rounded-lg border border-line bg-raised px-3 py-2 transition-colors hover:border-mint/50"
              >
                Sign up
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
};
