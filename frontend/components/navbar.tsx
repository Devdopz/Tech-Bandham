"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/components/auth-provider";

const navigation = [
  { href: "/", label: "Discover" },
  { href: "/profile", label: "My Profile" },
];

export const Navbar = () => {
  const pathname = usePathname();
  const router = useRouter();
  const { isAuthenticated, isReady, logout, user } = useAuth();

  const handleLogout = () => {
    logout();
    router.push("/login");
  };

  return (
    <header className="sticky top-0 z-40 border-b border-stone-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[color:var(--accent)] text-sm font-bold text-white">
            TB
          </div>
          <div>
            <p className="text-sm font-semibold tracking-wide text-slate-900">TechBandham</p>
            <p className="text-xs text-slate-500">Tech matrimony in Kerala</p>
          </div>
        </Link>

        <nav className="hidden items-center gap-2 md:flex">
          {navigation.map((item) => {
            const isActive =
              pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-xl px-3 py-2 text-sm font-medium transition ${
                  isActive
                    ? "bg-[color:var(--accent-soft)] text-[color:var(--accent-strong)]"
                    : "text-slate-600 hover:bg-stone-50 hover:text-slate-900"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-3">
          {isReady && isAuthenticated ? (
            <>
              <div className="hidden text-sm text-slate-500 sm:block">{user?.email}</div>
              <button type="button" onClick={handleLogout} className="button-secondary px-4 py-2">
                Logout
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className="button-secondary px-4 py-2">
                Login
              </Link>
              <Link href="/signup" className="button-primary px-4 py-2">
                Sign up
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
};
