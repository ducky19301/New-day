import { useEffect, useRef, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Check } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Logo } from "@/components/site/Logo";
import { lifeAreas, type LifeArea } from "@/lib/fixtures";
import {
  createLocalAccount,
  handleForName,
  isValidEmail,
  loadLocalAccount,
  loadProfile,
  saveProfile,
  startSession,
  verifyLocalAccount,
} from "@/lib/store";
import { img } from "@/lib/img";
import {
  isGoogleConfigured,
  renderGoogleButton,
  type GoogleUser,
} from "@/lib/google";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/login")({
  head: () => ({ meta: [{ title: "Join New Day" }] }),
  component: Login,
});

function Login() {
  const navigate = useNavigate();
  const [step, setStep] = useState<"account" | "focus">("account");
  const [mode, setMode] = useState<"signup" | "login">("signup");
  const [name, setName] = useState("Natalie");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [picked, setPicked] = useState<LifeArea[]>(["personal", "growth"]);
  const [googleUser, setGoogleUser] = useState<GoogleUser | null>(null);
  const googleButtonRef = useRef<HTMLDivElement>(null);
  const modeRef = useRef(mode);
  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  // Once a Google client ID is configured (VITE_GOOGLE_CLIENT_ID), the
  // official Google button replaces the placeholder below — no other
  // change needed. Until then this effect does nothing.
  useEffect(() => {
    const parent = googleButtonRef.current;
    if (!parent || step !== "account" || !isGoogleConfigured()) return;
    void renderGoogleButton(
      parent,
      (user) => {
        setGoogleUser(user);
        setError(null);
        const firstName = user.name.split(" ")[0] || user.name;
        if (modeRef.current === "login") {
          startSession(user.email, "google");
          saveProfile({
            ...loadProfile(),
            name: firstName,
            handle: handleForName(firstName),
          });
          toast(`Welcome back, ${firstName} 🌿`);
          void navigate({ to: "/today" });
        } else {
          setName(firstName);
          setEmail(user.email);
          setStep("focus");
        }
      },
      (message) => setError(message),
    );
  }, [step, navigate]);

  const toggle = (id: LifeArea) =>
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  /** Step 1 (sign-up): validate the credentials before onboarding. */
  const startSignup = () => {
    if (!isValidEmail(email)) {
      setError("Enter a valid email address.");
      return;
    }
    if (password.length < 8) {
      setError("Your password needs at least 8 characters.");
      return;
    }
    if (loadLocalAccount()) {
      setError("An account already exists on this device — log in with it.");
      return;
    }
    setError(null);
    setStep("focus");
  };

  /** Step 1 (log-in): check the email + password against the local account. */
  const handleLogin = async () => {
    setBusy(true);
    setError(null);
    const result = await verifyLocalAccount(email, password);
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    startSession(email, "email");
    const stored = loadProfile();
    toast(`Welcome back, ${stored.name} 🌿`);
    void navigate({ to: "/today" });
  };

  const finishSignup = async () => {
    if (picked.length === 0) return;
    setBusy(true);
    setError(null);
    // The account lives on this device only (salted password hash in
    // localStorage). Real synced accounts arrive with Netlify Identity
    // (see PLAN.md, milestone 2).
    // Google sign-up skips the device-local password account.
    const created = googleUser
      ? ({ ok: true } as const)
      : await createLocalAccount(email, password);
    if (!created.ok) {
      setBusy(false);
      setError(created.error);
      setStep("account");
      return;
    }
    startSession(email, googleUser ? "google" : "email");
    saveProfile({
      ...loadProfile(),
      name: name.trim() || "Natalie",
      handle: handleForName(name.trim() || "Natalie"),
      focus: picked,
    });
    setBusy(false);
    toast(`Welcome to your space, ${name.trim() || "Natalie"} 🌿`);
    void navigate({ to: "/today" });
  };

  return (
    <div className="grid min-h-dvh w-full min-w-0 lg:grid-cols-2">
      <div className="relative hidden overflow-hidden lg:block">
        <img
          src={img("together", 1400)}
          alt=""
          className="absolute inset-0 size-full object-cover"
        />
        <div className="absolute inset-x-8 bottom-8 rounded-3xl bg-background/85 p-6 backdrop-blur">
          <p className="font-display text-2xl">
            “The first place that felt like it was built for how I actually
            feel.”
          </p>
          <p className="mt-2 text-sm text-muted-foreground">— north-window</p>
        </div>
      </div>

      <div className="flex min-w-0 flex-col px-4 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:px-12 sm:py-8">
        <Logo />
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-8 sm:py-12">
          {step === "account" ? (
            <form
              className="rise flex flex-col gap-5"
              onSubmit={(e) => {
                e.preventDefault();
                if (mode === "login") void handleLogin();
                else startSignup();
              }}
            >
              <div>
                <h1 className="text-[2rem] leading-tight text-balance sm:text-4xl">
                  {mode === "signup" ? "Make yourself at home" : "Welcome back"}
                </h1>
                <p className="mt-2 text-muted-foreground">
                  {mode === "signup"
                    ? "Free forever. You’ll pick an anonymous handle for circles."
                    : "Good to see you again."}
                </p>
              </div>
              {isGoogleConfigured() ? (
                <div ref={googleButtonRef} className="flex justify-center" />
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  className="h-12 rounded-full text-base"
                  onClick={() =>
                    toast(
                      "Google sign-in isn't set up yet — it needs a Google client ID. Email sign-in works on this device for now.",
                    )
                  }
                >
                  Continue with Google
                </Button>
              )}
              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                <span className="h-px flex-1 bg-border" /> or with email{" "}
                <span className="h-px flex-1 bg-border" />
              </div>
              {mode === "signup" && (
                <div className="flex flex-col gap-2">
                  <Label htmlFor="name">What should we call you?</Label>
                  <Input
                    id="name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your first name"
                    className="h-12 rounded-xl text-base"
                  />
                </div>
              )}
              <div className="flex flex-col gap-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="h-12 rounded-xl text-base"
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={
                    mode === "signup"
                      ? "At least 8 characters"
                      : "Your password"
                  }
                  className="h-12 rounded-xl text-base"
                />
              </div>
              {error && (
                <p role="alert" className="text-sm text-destructive">
                  {error}
                </p>
              )}
              <Button
                type="submit"
                className="h-12 rounded-full text-base"
                disabled={busy}
              >
                {mode === "signup" ? "Create my space" : "Log in"}{" "}
                <ArrowRight className="size-4" />
              </Button>
              <p className="text-center text-sm text-muted-foreground">
                {mode === "signup" ? "Already have an account?" : "New here?"}{" "}
                <button
                  type="button"
                  className="inline-flex min-h-11 items-center px-1 font-medium text-primary underline-offset-4 hover:underline"
                  onClick={() => {
                    setError(null);
                    setMode(mode === "signup" ? "login" : "signup");
                  }}
                >
                  {mode === "signup" ? "Log in" : "Create an account"}
                </button>
              </p>
              <p className="text-center text-xs text-muted-foreground">
                {mode === "signup"
                  ? "Your account is saved on this device only for now — sign in here with the same email and password."
                  : "Your account lives on this device only for now."}
              </p>
            </form>
          ) : (
            <div className="rise flex flex-col gap-6">
              <div>
                <span className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">
                  Step 2 of 2
                </span>
                <h1 className="mt-2 text-[2rem] leading-tight text-balance sm:text-4xl">
                  What’s been weighing on you?
                </h1>
                <p className="mt-2 text-muted-foreground">
                  Pick as many as you like. We’ll tailor circles, activities and
                  your companion. You can change this anytime.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                {lifeAreas.map((a) => {
                  const on = picked.includes(a.id);
                  return (
                    <button
                      key={a.id}
                      type="button"
                      aria-pressed={on}
                      onClick={() => toggle(a.id)}
                      className={cn(
                        "relative flex min-h-28 min-w-0 flex-col items-start gap-2 rounded-2xl border p-4 text-left transition-all",
                        on
                          ? "border-primary bg-secondary shadow-sm"
                          : "bg-card hover:border-primary/40",
                      )}
                    >
                      <span className="text-2xl" aria-hidden>
                        {a.emoji}
                      </span>
                      <span className="text-sm font-medium">{a.label}</span>
                      {on && (
                        <Check className="absolute top-3 right-3 size-4 text-primary" />
                      )}
                    </button>
                  );
                })}
              </div>
              <Button
                className="h-12 rounded-full text-base"
                disabled={picked.length === 0 || busy}
                onClick={() => void finishSignup()}
              >
                Take me to my space <ArrowRight className="size-4" />
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
