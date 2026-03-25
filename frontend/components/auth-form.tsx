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
    title: "Welcome back",
    description:
      "Continue browsing thoughtful profiles and manage your own details with less clutter.",
    action: "Login",
    alternateLabel: "Need an account?",
    alternateHref: "/signup",
    alternateText: "Sign up",
    successRedirect: "/",
    sideTitle: "A simpler way to explore matches",
    sideDescription:
      "TechBandham keeps the flow quiet and clear so you can focus on the person, not the interface.",
    highlights: [
      "Browse profiles by district, age, role, and skills.",
      "Send interest privately without repeated actions.",
      "Keep your own profile updated whenever you need to.",
    ],
    helperNote:
      "Your account gets you back into browsing immediately. You can update profile details at any time.",
  },
  signup: {
    title: "Create account",
    description:
      "Start with your account, then complete a clear profile and begin browsing right away.",
    action: "Create account",
    alternateLabel: "Already have an account?",
    alternateHref: "/login",
    alternateText: "Login",
    successRedirect: "/profile",
    sideTitle: "What happens next",
    sideDescription:
      "We keep onboarding short so you can finish setup without getting lost in too many steps.",
    highlights: [
      "Create your account with email and password.",
      "Add your profile, role, district, skills, and photo.",
      "Browse profiles and send interest when someone feels right.",
    ],
    helperNote:
      "A profile photo and short introduction help your profile feel more trustworthy and complete.",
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
      <section className="shell-card-strong p-8">
        <p className="section-caption">TechBandham</p>
        <h1 className="display-title mt-3 text-3xl">{current.title}</h1>
        <p className="mt-3 text-sm leading-7 text-brand-muted">{current.description}</p>

        <div className="mt-6 rounded-2xl border border-brand-border bg-white/85 p-5">
          <p className="text-sm font-semibold text-brand-text">{current.sideTitle}</p>
          <p className="mt-2 text-sm leading-7 text-brand-muted">{current.sideDescription}</p>

          <div className="mt-4 space-y-3">
            {current.highlights.map((highlight, index) => (
              <div key={highlight} className="flex items-start gap-3 text-sm text-brand-muted">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-highlight text-xs font-semibold text-brand-primary">
                  {index + 1}
                </span>
                <p className="leading-7">{highlight}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="warm-note mt-5">
          <p>{current.helperNote}</p>
        </div>
      </section>

      <section className="shell-card p-8">
        <div>
          <p className="section-caption">{mode === "login" ? "Account access" : "Account setup"}</p>
          <h2 className="display-title mt-2 text-2xl">
            {mode === "login" ? "Sign in with your email" : "Create your login details"}
          </h2>
          <p className="mt-2 text-sm leading-7 text-brand-muted">
            {mode === "login"
              ? "Use the same account you created to continue browsing and manage your profile."
              : "This takes only a moment. You will create your public profile in the next step."}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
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
              autoFocus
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

          <p className="text-center text-xs leading-6 text-brand-muted">
            {mode === "login"
              ? "Once you sign in, you can continue browsing or update your profile."
              : "After signup, you will be taken to your profile setup page."}
          </p>
        </form>

        <div className="soft-divider mt-6 pt-5">
          <p className="text-sm text-brand-muted">
            {current.alternateLabel}{" "}
            <Link href={current.alternateHref} className="font-semibold text-brand-primary">
              {current.alternateText}
            </Link>
          </p>
        </div>
      </section>
    </div>
  );
};
