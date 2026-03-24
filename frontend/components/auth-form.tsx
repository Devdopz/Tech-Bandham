"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { ApiError, authApi } from "@/lib/api";

interface AuthFormProps {
  mode: "login" | "signup";
}

const content = {
  login: {
    title: "Login",
    description: "Continue browsing profiles and managing your profile.",
    action: "Login",
    alternateLabel: "Need an account?",
    alternateHref: "/signup",
    alternateText: "Sign up",
    successRedirect: "/",
  },
  signup: {
    title: "Create account",
    description: "Start with an account, then build your profile.",
    action: "Create account",
    alternateLabel: "Already have an account?",
    alternateHref: "/login",
    alternateText: "Login",
    successRedirect: "/profile",
  },
};

export const AuthForm = ({ mode }: AuthFormProps) => {
  const router = useRouter();
  const { isAuthenticated, isReady, saveSession } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isReady && isAuthenticated) {
      router.replace("/");
    }
  }, [isAuthenticated, isReady, router]);

  const current = content[mode];

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      const response =
        mode === "login"
          ? await authApi.login({ email, password })
          : await authApi.signup({ email, password });

      saveSession(response);
      router.push(current.successRedirect);
    } catch (caughtError) {
      setError(
        caughtError instanceof ApiError
          ? caughtError.message
          : "Unable to complete authentication right now"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto grid w-full max-w-4xl gap-6 lg:grid-cols-[0.9fr_1.1fr]">
      <section className="shell-card p-8">
        <p className="section-caption">TechBandham</p>
        <h1 className="display-title mt-3 text-3xl">{current.title}</h1>
        <p className="mt-3 text-sm leading-7 text-slate-600">{current.description}</p>

        <div className="soft-divider mt-6 pt-6 space-y-3 text-sm text-slate-600">
          <p>Profiles include role, district, bio, and skills.</p>
          <p>Likes are private and simple.</p>
          <p>Everything is designed to stay easy to use.</p>
        </div>
      </section>

      <section className="shell-card p-8">
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label htmlFor="email" className="field-label">
              Email
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              className="input-field"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              required
            />
          </div>

          <div>
            <label htmlFor="password" className="field-label">
              Password
            </label>
            <input
              id="password"
              type="password"
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              className="input-field"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="At least 6 characters"
              minLength={6}
              required
            />
          </div>

          {error ? (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          ) : null}

          <button type="submit" className="button-primary w-full" disabled={isSubmitting}>
            {isSubmitting ? "Please wait..." : current.action}
          </button>
        </form>

        <div className="soft-divider mt-6 pt-5">
          <p className="text-sm text-slate-600">
            {current.alternateLabel}{" "}
            <Link href={current.alternateHref} className="font-semibold text-[color:var(--accent-strong)]">
              {current.alternateText}
            </Link>
          </p>
        </div>
      </section>
    </div>
  );
};
