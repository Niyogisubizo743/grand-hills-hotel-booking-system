
"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

const API_URL = (
  process.env.NEXT_PUBLIC_DJANGO_API_URL ||
  "https://grand-hills-hotel-backend.onrender.com"
).replace(/\/$/, "");

export default function LoginPage() {
  const router = useRouter();

  const [mode, setMode] = useState<"login" | "signup">("login");

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  async function redirectByRole(token: string) {
    const response = await fetch(`${API_URL}/api/accounts/me/`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      cache: "no-store",
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(
        result.detail ||
          "Your account was created, but your hotel profile could not be verified. Please contact the hotel administrator."
      );
    }

    const account = result.account;

    if (!account?.role) {
      throw new Error("Your account has no valid hotel role.");
    }

    if (account.role === "GUEST") {
      router.replace("/guest-dashboard");
    } else if (account.role === "RECEPTIONIST") {
      router.replace("/receptionist-dashboard");
    } else if (account.role === "ADMIN") {
      router.replace("/admin-dashboard");
    } else {
      throw new Error("Your account has an unrecognized role.");
    }

    router.refresh();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      const cleanEmail = email.trim().toLowerCase();

      // Validate email format.
      const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

      if (!emailPattern.test(cleanEmail)) {
        throw new Error("Please enter a valid email address.");
      }

      if (mode === "signup") {
        if (fullName.trim().length < 2) {
          throw new Error("Please enter your full name.");
        }

        if (password.length < 6) {
          throw new Error("Your password must contain at least 6 characters.");
        }

        if (password !== confirmPassword) {
          throw new Error("Your passwords do not match. Please try again.");
        }

        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            data: {
              full_name: fullName.trim(),
            },
          },
        });

        if (error) throw error;

        const token = data.session?.access_token;

        if (!token) {
          throw new Error(
            "Your account was created, but Supabase did not provide a login session. Please check that Confirm email is disabled in Supabase Authentication settings."
          );
        }

        setMessage("Registration successful. Opening your dashboard...");

        await redirectByRole(token);
        return;
      }

      // Existing login functionality.
      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });

      if (error) throw error;

      const token = data.session?.access_token;

      if (!token) {
        throw new Error("Login succeeded, but no session was returned.");
      }

      await redirectByRole(token);
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  function changeMode(nextMode: "login" | "signup") {
    setMode(nextMode);
    setMessage("");
    setPassword("");
    setConfirmPassword("");
    setShowPassword(false);
    setShowConfirmPassword(false);
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f5f2ee] px-4 py-10">
      <div className="w-full max-w-[460px]">
        <div className="mb-7 text-center">
          <Link href="/" className="inline-flex flex-col items-center">
            <Image
              src="/branding/grand-hills-hotel-logo.png"
              alt="Grand Hills Hotel"
              width={230}
              height={100}
              priority
              className="h-auto max-h-24 w-auto object-contain"
            />
          </Link>

          <p className="mt-3 text-sm tracking-wide text-[#77716d]">
            YOUR COMFORT, OUR PRIORITY
          </p>
        </div>

        <div className="rounded-3xl border border-[#e9e3df] bg-white p-7 shadow-[0_15px_50px_rgba(45,30,25,0.08)] sm:p-10">
          <div className="mb-7 text-center">
            <h1 className="text-3xl font-semibold tracking-tight text-[#292322]">
              {mode === "login" ? "Welcome back" : "Create your account"}
            </h1>

            <p className="mt-2 text-sm leading-6 text-[#89817d]">
              {mode === "login"
                ? "Sign in to access your Grand Hills Hotel account."
                : "Register to start managing your hotel reservations."}
            </p>
          </div>

          <div className="mb-7 grid grid-cols-2 rounded-xl bg-[#f5f2f0] p-1.5">
            <button
              type="button"
              onClick={() => changeMode("login")}
              className={`rounded-lg px-4 py-3 text-sm font-semibold transition ${
                mode === "login"
                  ? "bg-white text-[#812c43] shadow-sm"
                  : "text-[#89817d] hover:text-[#812c43]"
              }`}
            >
              Login
            </button>

            <button
              type="button"
              onClick={() => changeMode("signup")}
              className={`rounded-lg px-4 py-3 text-sm font-semibold transition ${
                mode === "signup"
                  ? "bg-white text-[#812c43] shadow-sm"
                  : "text-[#89817d] hover:text-[#812c43]"
              }`}
            >
              Register
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {mode === "signup" && (
              <div>
                <label
                  htmlFor="fullName"
                  className="mb-2 block text-sm font-semibold text-[#393230]"
                >
                  Full name
                </label>

                <input
                  id="fullName"
                  type="text"
                  required
                  minLength={2}
                  autoComplete="name"
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                  placeholder="Enter your full name"
                  className="w-full rounded-xl border border-[#e5dfdb] bg-white px-4 py-3.5 text-sm text-[#292322] outline-none transition placeholder:text-[#aaa19c] focus:border-[#812c43] focus:ring-4 focus:ring-[#812c43]/10"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="email"
                className="mb-2 block text-sm font-semibold text-[#393230]"
              >
                Email address
              </label>

              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-[#e5dfdb] bg-white px-4 py-3.5 text-sm text-[#292322] outline-none transition placeholder:text-[#aaa19c] focus:border-[#812c43] focus:ring-4 focus:ring-[#812c43]/10"
              />

              {mode === "signup" && (
                <p className="mt-2 text-xs text-[#99908b]">
                  Please enter a valid email address that you can access.
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-2 block text-sm font-semibold text-[#393230]"
              >
                Password
              </label>

              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={6}
                  autoComplete={
                    mode === "login" ? "current-password" : "new-password"
                  }
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-xl border border-[#e5dfdb] bg-white px-4 py-3.5 pr-20 text-sm text-[#292322] outline-none transition placeholder:text-[#aaa19c] focus:border-[#812c43] focus:ring-4 focus:ring-[#812c43]/10"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#812c43] hover:text-[#5e1d30]"
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>

              {mode === "signup" && (
                <p className="mt-2 text-xs text-[#99908b]">
                  Your password must contain at least 6 characters.
                </p>
              )}
            </div>

            {mode === "signup" && (
              <div>
                <label
                  htmlFor="confirmPassword"
                  className="mb-2 block text-sm font-semibold text-[#393230]"
                >
                  Confirm password
                </label>

                <div className="relative">
                  <input
                    id="confirmPassword"
                    type={showConfirmPassword ? "text" : "password"}
                    required
                    minLength={6}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(event) =>
                      setConfirmPassword(event.target.value)
                    }
                    placeholder="Re-enter your password"
                    className="w-full rounded-xl border border-[#e5dfdb] bg-white px-4 py-3.5 pr-20 text-sm text-[#292322] outline-none transition placeholder:text-[#aaa19c] focus:border-[#812c43] focus:ring-4 focus:ring-[#812c43]/10"
                  />

                  <button
                    type="button"
                    onClick={() =>
                      setShowConfirmPassword(!showConfirmPassword)
                    }
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#812c43] hover:text-[#5e1d30]"
                  >
                    {showConfirmPassword ? "Hide" : "Show"}
                  </button>
                </div>

                {confirmPassword.length > 0 && (
                  <p
                    className={`mt-2 text-xs ${
                      password === confirmPassword
                        ? "text-green-700"
                        : "text-red-600"
                    }`}
                  >
                    {password === confirmPassword
                      ? "Passwords match."
                      : "Passwords do not match."}
                  </p>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={
                loading ||
                (mode === "signup" &&
                  password.length > 0 &&
                  confirmPassword.length > 0 &&
                  password !== confirmPassword)
              }
              className="w-full rounded-xl bg-[#812c43] px-5 py-4 text-sm font-semibold text-white shadow-sm transition hover:bg-[#682136] focus:outline-none focus:ring-4 focus:ring-[#812c43]/20 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading
                ? "Please wait..."
                : mode === "login"
                  ? "Sign in to your account"
                  : "Create my account"}
            </button>
          </form>

          <div className="mt-7 text-center">
            <p className="text-sm text-[#89817d]">
              {mode === "login"
                ? "Don't have an account?"
                : "Already have an account?"}{" "}
              <button
                type="button"
                onClick={() =>
                  changeMode(mode === "login" ? "signup" : "login")
                }
                className="font-semibold text-[#812c43] hover:underline"
              >
                {mode === "login" ? "Register here" : "Sign in"}
              </button>
            </p>
          </div>

          {message && (
            <div
              role="status"
              className={`mt-5 rounded-xl border p-4 text-sm leading-6 ${
                message.toLowerCase().includes("successful")
                  ? "border-green-200 bg-green-50 text-green-800"
                  : "border-red-200 bg-red-50 text-red-700"
              }`}
            >
              {message}
            </div>
          )}
        </div>

        <div className="mt-7 text-center">
          <Link
            href="/"
            className="text-sm font-medium text-[#812c43] transition hover:text-[#5e1d30]"
          >
            ← Back to Grand Hills Hotel
          </Link>

          <p className="mt-5 text-xs text-[#a49b96]">
            Grand Hills Hotel · Secure account access
          </p>
        </div>
      </div>
    </main>
  );
}
