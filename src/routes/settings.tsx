import { useEffect, useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import {
  Check,
  Download,
  Info,
  LogIn,
  LogOut,
  Clock,
  Moon,
  Sun,
  Trash2,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";
import { AppShell, PageHeader } from "@/components/site/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { lifeAreas, type LifeArea } from "@/lib/fixtures";
import {
  deleteAllData,
  endSession,
  exportAllData,
  handleForName,
  loadLocalAccount,
  useProfile,
  useSession,
  useTheme,
  type LocalAccount,
} from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/settings")({
  head: () => ({ meta: [{ title: "Settings · New Day" }] }),
  component: Settings,
});

const TIMEZONES = [
  "America/Los_Angeles",
  "America/Denver",
  "America/Chicago",
  "America/New_York",
  "America/Toronto",
  "Europe/London",
  "UTC",
];

function Settings() {
  const { profile, updateProfile } = useProfile();
  const { mode, setMode } = useTheme();
  const session = useSession();
  const [account, setAccount] = useState<LocalAccount | null>(null);
  const [name, setName] = useState(profile.name);
  const [handle, setHandle] = useState(profile.handle);
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Keep the form in sync once the stored profile loads after mount.
  useEffect(() => {
    setName(profile.name);
    setHandle(profile.handle);
  }, [profile.name, profile.handle]);

  // The account record lives in localStorage; read it after mount.
  useEffect(() => {
    setAccount(loadLocalAccount());
  }, [session]);

  const signOut = () => {
    endSession();
    toast("Signed out. Your data stays on this device 🌿");
  };

  const toggleFocus = (id: LifeArea) => {
    const next = profile.focus.includes(id)
      ? profile.focus.filter((x) => x !== id)
      : [...profile.focus, id];
    if (next.length === 0) {
      toast("Keep at least one focus area — it shapes your suggestions.");
      return;
    }
    updateProfile({ focus: next });
  };

  const saveName = () => {
    const trimmed = name.trim();
    if (!trimmed) {
      toast("Give yourself a name — even a nickname works.");
      return;
    }
    updateProfile({
      name: trimmed,
      handle: handle.trim() || handleForName(trimmed),
    });
    toast("Saved 🌿");
  };

  const exportData = () => {
    const blob = new Blob([JSON.stringify(exportAllData(), null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "new-day-data.json";
    a.click();
    URL.revokeObjectURL(url);
    toast("Your data downloaded as new-day-data.json");
  };

  const wipeData = () => {
    deleteAllData();
    setConfirmDelete(false);
    setAccount(null);
    setName("Natalie");
    setHandle("radiant-seeker");
    toast("Everything stored on this device is gone. Fresh start 🌿");
  };

  return (
    <AppShell>
      <div className="mx-auto w-full max-w-reading px-4 py-6 sm:px-8 sm:py-8 md:py-12">
        <PageHeader eyebrow="Settings" title="Your space, your way">
          Your name, what you’re working on, and your data — all stored on this
          device only.
        </PageHeader>

        <section className="flex w-full min-w-0 flex-col gap-5 rounded-[1.75rem] border bg-card p-5 sm:p-6">
          <h2 className="text-2xl">About you</h2>
          <form
            className="flex flex-col gap-5"
            onSubmit={(e) => {
              e.preventDefault();
              saveName();
            }}
          >
            <div className="flex flex-col gap-2">
              <Label htmlFor="settings-name">What should we call you?</Label>
              <Input
                id="settings-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="name"
                className="h-12 rounded-xl text-base"
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="settings-handle">
                Circle handle (anonymous — never your real name)
              </Label>
              <div className="flex items-center gap-2">
                <span className="text-muted-foreground">@</span>
                <Input
                  id="settings-handle"
                  value={handle}
                  onChange={(e) =>
                    setHandle(
                      e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""),
                    )
                  }
                  className="h-12 rounded-xl text-base"
                />
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="settings-timezone">Time zone</Label>
              <Select
                value={profile.timezone}
                onValueChange={(tz) => updateProfile({ timezone: tz })}
              >
                <SelectTrigger
                  id="settings-timezone"
                  className="h-12 w-full rounded-xl text-base"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TIMEZONES.map((tz) => (
                    <SelectItem key={tz} value={tz}>
                      {tz.replace("_", " ")}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button
              type="submit"
              className="h-12 w-full self-start rounded-full px-6 text-base sm:w-auto"
            >
              Save name & handle
            </Button>
          </form>

          <div className="border-t pt-5">
            <Label className="text-sm font-semibold">
              What’s been weighing on you?
            </Label>
            <div className="mt-3 grid grid-cols-2 gap-2.5 sm:gap-3">
              {lifeAreas.map((a) => {
                const on = profile.focus.includes(a.id);
                return (
                  <button
                    key={a.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggleFocus(a.id)}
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
            <p className="mt-3 text-xs text-muted-foreground">
              Your focus areas shape Today’s suggestions, circle matches and
              companion replies.
            </p>
          </div>
        </section>

        <section className="mt-6 flex w-full min-w-0 flex-col gap-4 rounded-[1.75rem] border bg-card p-5 sm:p-6">
          <h2 className="flex items-center gap-2 text-2xl">
            <UserRound className="size-5 text-primary" /> Account
          </h2>
          {session ? (
            <>
              <p className="leading-relaxed text-muted-foreground">
                Signed in
                {session.method === "google" ? " with Google" : ""} as{" "}
                <span className="font-medium text-foreground">
                  {session.email}
                </span>{" "}
                on this device. Signing out means you’ll need your password to
                log in again — your data stays here either way.
              </p>
              <Button
                variant="outline"
                className="min-h-11 w-full rounded-full sm:w-fit"
                onClick={signOut}
              >
                <LogOut className="size-4" /> Sign out
              </Button>
            </>
          ) : account ? (
            <>
              <p className="leading-relaxed text-muted-foreground">
                You have an account on this device (
                <span className="font-medium text-foreground">
                  {account.email}
                </span>
                ) and you’re signed out. Log in with your email and password
                whenever you’re ready.
              </p>
              <Button asChild className="min-h-11 w-full rounded-full sm:w-fit">
                <Link to="/login">
                  <LogIn className="size-4" /> Log in
                </Link>
              </Button>
            </>
          ) : (
            <>
              <p className="leading-relaxed text-muted-foreground">
                No account on this device yet. Create one with your email and a
                password — for now it lives only here, on this device, and
                everything in New Day works either way.
              </p>
              <Button asChild className="min-h-11 w-full rounded-full sm:w-fit">
                <Link to="/login">
                  <LogIn className="size-4" /> Create account or log in
                </Link>
              </Button>
            </>
          )}
        </section>

        <section className="mt-6 flex w-full min-w-0 flex-col gap-4 rounded-[1.75rem] border bg-card p-5 sm:p-6">
          <div>
            <h2 className="flex items-center gap-2 text-2xl">
              <Sun className="size-5 text-primary" /> Morning &amp; Evening
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Two looks, one app. Morning is New Day’s green-and-cream sunrise.
              Evening is Softground’s plum-and-peach dusk — Softground is now
              part of New Day. Auto follows the clock: Evening from 6pm to 7am.
            </p>
          </div>
          <div
            role="radiogroup"
            aria-label="Morning or Evening mode"
            className="grid w-full grid-cols-3 gap-2"
          >
            {(
              [
                { value: "morning", label: "Morning", icon: Sun },
                { value: "evening", label: "Evening", icon: Moon },
                { value: "auto", label: "Auto", icon: Clock },
              ] as const
            ).map(({ value, label, icon: Icon }) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={mode === value}
                onClick={() => setMode(value)}
                className={cn(
                  "flex min-h-12 items-center justify-center gap-2 rounded-full border px-3 text-sm font-medium transition-colors",
                  mode === value
                    ? "border-primary bg-primary text-primary-foreground"
                    : "bg-background hover:border-primary",
                )}
              >
                <Icon className="size-4 shrink-0" /> {label}
              </button>
            ))}
          </div>
        </section>

        <section className="mt-6 flex w-full min-w-0 flex-col gap-4 rounded-[1.75rem] border bg-card p-5 sm:p-6">
          <h2 className="text-2xl">Your data</h2>
          <p className="text-sm text-muted-foreground">
            Your profile, check-ins, journal entries, completed activities,
            circle posts and friends list live only in this browser. Export a
            copy any time, or delete it all in one tap.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              className="rounded-full"
              onClick={exportData}
            >
              <Download className="size-4" /> Export my data (JSON)
            </Button>
            {confirmDelete ? (
              <>
                <Button
                  variant="destructive"
                  className="rounded-full"
                  onClick={wipeData}
                >
                  Yes, delete everything
                </Button>
                <Button
                  variant="outline"
                  className="rounded-full"
                  onClick={() => setConfirmDelete(false)}
                >
                  Keep it
                </Button>
              </>
            ) : (
              <Button
                variant="outline"
                className="rounded-full text-destructive"
                onClick={() => setConfirmDelete(true)}
              >
                <Trash2 className="size-4" /> Delete my data
              </Button>
            )}
          </div>
          {confirmDelete && (
            <p className="text-sm text-destructive">
              This erases your profile, account, check-ins, journal,
              completions, circle posts and friends list from this device.
              There’s no undo — export first if you want a copy.
            </p>
          )}
        </section>

        <section className="mt-6 flex w-full min-w-0 flex-col gap-3 rounded-[1.75rem] border bg-card p-5 sm:p-6">
          <h2 className="flex items-center gap-2 text-2xl">
            <Info className="size-5 text-primary" /> About New Day
          </h2>
          <p className="leading-relaxed text-muted-foreground">
            New Day is your softer place to land when life gets heavy: daily
            check-ins, a breathing reset, journaling, kind peer circles, free
            activities, and resources that actually help.
          </p>
          <p className="leading-relaxed text-muted-foreground">
            Softground now lives here too. The two apps grew into the same
            place, so they became one: everything Softground had is in New Day,
            and its plum-and-peach dusk look is Evening mode above.
          </p>
          <p className="leading-relaxed text-muted-foreground">
            Everything personal is stored on this device only. Real accounts,
            syncing across devices and live circles arrive later; until then,
            nothing leaves your phone.
          </p>
          <p className="leading-relaxed text-muted-foreground">
            New Day offers peer and self-guided support — it isn’t a replacement
            for emergency care or a licensed clinician, and the AI companion is
            not a therapist. In crisis, call or text 988 (US) or your local
            emergency number, or tap “Get help now” anywhere in the app.
          </p>
        </section>
      </div>
    </AppShell>
  );
}
