import { useState } from "react";
import { Link, useLocation } from "@tanstack/react-router";
import {
  BookHeart,
  ChevronRight,
  Ellipsis,
  MessagesSquare,
  Moon,
  Settings,
  Settings2,
  Sparkles,
  Sun,
  Trees,
  Users,
} from "lucide-react";
import { Logo } from "./Logo";
import { Avatar } from "./Avatar";
import { CrisisButton } from "./CrisisButton";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useProfile, useTheme } from "@/lib/store";
import { cn } from "@/lib/utils";

const nav = [
  { to: "/today", label: "Today", icon: Sun },
  { to: "/companion", label: "Companion", icon: Sparkles },
  { to: "/circles", label: "Circles", icon: MessagesSquare },
  { to: "/friends", label: "Friends", icon: Users },
  { to: "/activities", label: "Activities", icon: Trees },
  { to: "/resources", label: "Resources", icon: BookHeart },
  { to: "/settings", label: "Settings", icon: Settings },
] as const;

/**
 * Seven tabs crowd a phone, so the bottom bar keeps five one-tap tabs —
 * Friends and Settings included — and tucks Activities and Resources
 * into a More sheet. Every route stays reachable; the desktop sidebar
 * lists all seven.
 */
const mobileNav = nav.filter(
  (item) => item.to !== "/activities" && item.to !== "/resources",
);
const moreNav = nav.filter(
  (item) => item.to === "/activities" || item.to === "/resources",
);

export function AppShell({ children }: { children: React.ReactNode }) {
  const { profile } = useProfile();
  const { dark, toggleTheme } = useTheme();
  const [moreOpen, setMoreOpen] = useState(false);
  const { pathname } = useLocation();
  const moreActive = moreNav.some((item) => item.to === pathname);

  return (
    <div className="min-h-dvh w-full min-w-0 md:grid md:grid-cols-[15rem_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-dvh flex-col gap-8 border-r bg-sidebar p-5 md:flex">
        <Logo />
        <nav aria-label="Main" className="flex flex-col gap-1">
          {nav.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-sidebar-foreground/75 transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground"
              activeProps={{
                className: "bg-sidebar-accent !text-sidebar-foreground",
              }}
            >
              <Icon className="size-4" />
              {label}
            </Link>
          ))}
        </nav>
        <div className="mt-auto flex flex-col gap-4">
          <CrisisButton className="w-full" />
          <button
            type="button"
            onClick={toggleTheme}
            aria-pressed={dark}
            className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-sidebar-foreground/75 transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground"
          >
            {dark ? <Sun className="size-4" /> : <Moon className="size-4" />}
            {dark ? "Morning mode" : "Evening mode"}
          </button>
          <Link
            to="/settings"
            className="flex items-center gap-3 rounded-xl p-2 transition-colors hover:bg-sidebar-accent"
          >
            <Avatar name={profile.name} hue={40} />
            <div className="min-w-0 flex-1 text-sm">
              <div className="truncate font-medium">{profile.name}</div>
              <div className="truncate text-muted-foreground">
                @{profile.handle}
              </div>
            </div>
            <Settings2 className="size-4 shrink-0 text-muted-foreground" />
          </Link>
        </div>
      </aside>

      <header className="sticky top-0 z-40 flex w-full items-center justify-between gap-3 border-b bg-background/90 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 backdrop-blur md:hidden">
        <Logo />
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={
              dark ? "Switch to Morning mode" : "Switch to Evening mode"
            }
            aria-pressed={dark}
            className="flex size-11 shrink-0 items-center justify-center rounded-full border bg-card text-foreground"
          >
            {dark ? <Sun className="size-4" /> : <Moon className="size-4" />}
          </button>
          <Link
            to="/settings"
            aria-label="Settings"
            className="flex size-11 shrink-0 items-center justify-center rounded-full border bg-card text-foreground"
          >
            <Settings2 className="size-4" />
          </Link>
          <CrisisButton compact className="size-11 shrink-0 p-0" />
        </div>
      </header>

      <main className="w-full min-w-0 pb-[calc(7.5rem+env(safe-area-inset-bottom))] md:pb-0">
        {children}
      </main>

      <nav
        aria-label="Main"
        className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 flex justify-around rounded-2xl border bg-card/95 p-1.5 shadow-lg backdrop-blur md:hidden"
      >
        {mobileNav.map(({ to, label, icon: Icon }) => (
          <Link
            key={to}
            to={to}
            className="flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl px-0.5 py-2 text-[11px] font-medium whitespace-nowrap text-muted-foreground"
            activeProps={{ className: "bg-secondary !text-foreground" }}
          >
            <Icon className="size-5" />
            {label}
          </Link>
        ))}
        <button
          type="button"
          onClick={() => setMoreOpen(true)}
          aria-haspopup="dialog"
          aria-expanded={moreOpen}
          className={cn(
            "flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl px-0.5 py-2 text-[11px] font-medium whitespace-nowrap text-muted-foreground",
            moreActive && "bg-secondary !text-foreground",
          )}
        >
          <Ellipsis className="size-5" />
          More
        </button>
      </nav>

      <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
        <SheetContent
          side="bottom"
          className="rounded-t-[1.75rem] pb-[max(1.5rem,env(safe-area-inset-bottom))]"
        >
          <SheetHeader>
            <SheetTitle>More of New Day</SheetTitle>
            <SheetDescription>
              Activities to try, and resources that actually help.
            </SheetDescription>
          </SheetHeader>
          <nav aria-label="More" className="flex flex-col gap-2 px-4">
            {moreNav.map(({ to, label, icon: Icon }) => (
              <Link
                key={to}
                to={to}
                onClick={() => setMoreOpen(false)}
                className="flex min-h-14 items-center gap-3 rounded-2xl border bg-card px-4 py-3 font-medium"
                activeProps={{ className: "bg-secondary" }}
              >
                <Icon className="size-5 text-primary" />
                <span className="flex-1">{label}</span>
                <ChevronRight className="size-4 text-muted-foreground" />
              </Link>
            ))}
          </nav>
        </SheetContent>
      </Sheet>
    </div>
  );
}

export function PageHeader({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="rise flex flex-col gap-3 pb-6 sm:pb-8">
      <span className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">
        {eyebrow}
      </span>
      <h1 className="text-[2rem] leading-[1.08] font-medium text-balance sm:text-5xl">
        {title}
      </h1>
      {children && (
        <div className="max-w-reading text-base leading-relaxed text-muted-foreground sm:text-lg">
          {children}
        </div>
      )}
    </div>
  );
}
