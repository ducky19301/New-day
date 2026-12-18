import { useEffect, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  ArrowLeft,
  Flag,
  Heart,
  Search,
  Send,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { AppShell, PageHeader } from "@/components/site/AppShell";
import { Avatar } from "@/components/site/Avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  circleMessages,
  circles,
  defaultMessages,
  directMatches,
  lifeAreas,
  type ChatMessage,
  type LifeArea,
} from "@/lib/fixtures";
import {
  addCirclePost,
  getCirclePosts,
  getHugged,
  toggleHugged,
  useProfile,
} from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/circles")({
  validateSearch: (s: Record<string, unknown>): { c?: string } => ({
    c: typeof s.c === "string" ? s.c : undefined,
  }),
  head: () => ({ meta: [{ title: "Circles · New Day" }] }),
  component: Circles,
});

function Circles() {
  const { c } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { profile } = useProfile();
  const [area, setArea] = useState<LifeArea | "all">("all");
  const [query, setQuery] = useState("");
  const active = circles.find((x) => x.id === c);

  const list = circles.filter(
    (x) =>
      (area === "all" || x.area === area) &&
      x.name.toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <AppShell>
      <div className="mx-auto w-full max-w-content px-4 py-6 sm:px-8 sm:py-8 md:py-12">
        <PageHeader eyebrow="Circles" title="People going through it, too">
          Moderated, anonymous group chats and one-to-one buddies. Share as much
          or as little as you like.
        </PageHeader>

        <Tabs defaultValue="groups">
          <TabsList className="grid w-full grid-cols-2 rounded-full sm:inline-flex sm:w-fit">
            <TabsTrigger value="groups" className="rounded-full">
              Group circles
            </TabsTrigger>
            <TabsTrigger value="buddies" className="rounded-full">
              Find a buddy
            </TabsTrigger>
          </TabsList>

          <TabsContent value="groups" className="mt-6">
            <div className="grid w-full min-w-0 gap-6 lg:grid-cols-[22rem_minmax(0,1fr)]">
              <div
                className={cn(
                  "flex flex-col gap-4",
                  active && "hidden lg:flex",
                )}
              >
                <div className="relative">
                  <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search circles"
                    aria-label="Search circles"
                    className="h-12 rounded-full bg-card pl-9 text-base"
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  <Chip on={area === "all"} onClick={() => setArea("all")}>
                    All
                  </Chip>
                  {lifeAreas.map((a) => (
                    <Chip
                      key={a.id}
                      on={area === a.id}
                      onClick={() => setArea(a.id)}
                    >
                      {a.emoji} {a.label.split(" ")[0]}
                    </Chip>
                  ))}
                </div>
                <ul className="flex flex-col gap-2">
                  {list.length === 0 && (
                    <li className="rounded-2xl border border-dashed p-6 text-center text-sm text-muted-foreground">
                      No circles match yet. Try another topic — or suggest a new
                      circle to our guides.
                    </li>
                  )}
                  {list.map((x) => (
                    <li key={x.id}>
                      <button
                        type="button"
                        onClick={() => void navigate({ search: { c: x.id } })}
                        className={cn(
                          "min-h-16 w-full rounded-2xl border p-4 text-left transition-all",
                          c === x.id
                            ? "border-primary bg-secondary"
                            : "bg-card hover:border-primary/40",
                        )}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-medium">{x.name}</span>
                          {x.nextLive && (
                            <span className="shrink-0 rounded-full bg-accent/15 px-2 py-0.5 text-[11px] font-medium text-accent">
                              Live {x.nextLive.split(" · ")[0]}
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-sm text-muted-foreground">
                          {x.description}
                        </p>
                        <div className="mt-3 flex items-center gap-3 text-xs text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <ShieldCheck className="size-3" /> Moderated by{" "}
                            {x.guide}
                          </span>
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              {active ? (
                <ChatRoom
                  key={active.id}
                  circleId={active.id}
                  name={active.name}
                  guide={active.guide}
                  handle={profile.handle}
                  initial={circleMessages[active.id] ?? defaultMessages}
                  onBack={() => void navigate({ search: {} })}
                />
              ) : (
                <div className="hidden flex-col items-center justify-center gap-4 rounded-[1.75rem] border border-dashed bg-card/50 p-12 text-center lg:flex">
                  <ShieldCheck className="size-10 text-primary" />
                  <h2 className="text-2xl">Pick a circle to step inside</h2>
                  <p className="max-w-sm text-muted-foreground">
                    Every circle has a trained peer guide. You’ll appear as{" "}
                    <strong>@{profile.handle}</strong> — never your real name.
                  </p>
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="buddies" className="mt-6">
            <div className="grid w-full min-w-0 gap-4 md:grid-cols-3">
              {directMatches.map((m) => (
                <div
                  key={m.handle}
                  className="flex min-w-0 flex-col gap-4 rounded-[1.75rem] border bg-card p-5 sm:p-6"
                >
                  <Avatar
                    name={m.handle}
                    hue={m.hue}
                    className="size-14 text-lg"
                  />
                  <div>
                    <div className="font-medium">@{m.handle}</div>
                    <div className="text-sm text-muted-foreground">
                      {lifeAreas.find((a) => a.id === m.area)?.label}
                    </div>
                  </div>
                  <p className="text-sm">{m.note}</p>
                  <Button
                    className="mt-auto rounded-full"
                    onClick={() =>
                      toast(
                        `Buddy request sent to @${m.handle}. You’ll be notified if they accept.`,
                      )
                    }
                  >
                    Say hello
                  </Button>
                </div>
              ))}
            </div>
            <p className="mt-6 text-sm text-muted-foreground">
              Buddies are matched on what you’re going through, time zone and
              how you like to talk. Either of you can end a chat at any time.
            </p>
          </TabsContent>
        </Tabs>
      </div>
    </AppShell>
  );
}

function Chip({
  on,
  onClick,
  children,
}: {
  on: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn(
        "inline-flex min-h-11 items-center rounded-full border px-4 py-2 text-sm transition-colors",
        on
          ? "border-primary bg-primary text-primary-foreground"
          : "bg-card hover:bg-secondary",
      )}
    >
      {children}
    </button>
  );
}

function ChatRoom({
  circleId,
  name,
  guide,
  handle,
  initial,
  onBack,
}: {
  circleId: string;
  name: string;
  guide: string;
  handle: string;
  initial: ChatMessage[];
  onBack: () => void;
}) {
  const [messages, setMessages] = useState(initial);
  const [hugged, setHugged] = useState<Set<string>>(new Set());
  const [draft, setDraft] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  // Your own posts and hugs are saved on this device, so they survive a
  // reload. They are not shared with anyone yet (see PLAN.md, milestone 4).
  useEffect(() => {
    const stored = getCirclePosts(circleId);
    if (stored.length > 0) {
      setMessages((m) => {
        const ids = new Set(m.map((x) => x.id));
        return [...m, ...stored.filter((s) => !ids.has(s.id))];
      });
    }
    setHugged(new Set(getHugged()));
  }, [circleId]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages]);

  const send = () => {
    const text = draft.trim();
    if (!text) return;
    const message: ChatMessage = {
      id: crypto.randomUUID(),
      author: handle,
      avatarHue: 40,
      time: "Now",
      text,
      isMe: true,
    };
    setMessages((m) => [...m, message]);
    addCirclePost(circleId, message);
    setDraft("");
  };

  return (
    <section
      aria-label={name}
      className="flex h-[calc(100dvh-17rem)] min-h-[26rem] w-full min-w-0 flex-col overflow-hidden rounded-[1.5rem] border bg-card sm:rounded-[1.75rem] lg:h-[70dvh] lg:min-h-[32rem]"
    >
      <header className="flex items-center gap-2 border-b p-3 sm:gap-3 sm:p-4">
        <Button
          variant="ghost"
          size="icon"
          className="size-11 shrink-0 lg:hidden"
          onClick={onBack}
          aria-label="Back to circles"
        >
          <ArrowLeft className="size-4" />
        </Button>
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-xl">{name}</h2>
          <p className="text-xs text-muted-foreground">Moderated by {guide}</p>
        </div>
      </header>

      <div
        className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-4"
        aria-live="polite"
      >
        {messages.map((m) => (
          <div
            key={m.id}
            className={cn("flex gap-3", m.isMe && "flex-row-reverse")}
          >
            <Avatar name={m.author} hue={m.avatarHue} />
            <div
              className={cn(
                "max-w-[85%] min-w-0 sm:max-w-[80%]",
                m.isMe && "text-right",
              )}
            >
              <div
                className="flex items-center gap-2 text-xs text-muted-foreground"
                style={{ justifyContent: m.isMe ? "flex-end" : undefined }}
              >
                <span
                  className={cn("font-medium", m.isGuide && "text-primary")}
                >
                  {m.isMe ? "You" : m.author}
                </span>
                <span>{m.time}</span>
              </div>
              <div
                className={cn(
                  "mt-1 inline-block max-w-full rounded-2xl px-4 py-2.5 text-left text-base leading-relaxed [overflow-wrap:anywhere] sm:text-sm",
                  m.isMe
                    ? "bg-primary text-primary-foreground"
                    : m.isGuide
                      ? "bg-secondary"
                      : "bg-muted",
                )}
              >
                {m.text}
              </div>
              {!m.isMe && (
                <div className="mt-1 flex gap-1">
                  <button
                    type="button"
                    onClick={() => setHugged(new Set(toggleHugged(m.id)))}
                    aria-pressed={hugged.has(m.id)}
                    className={cn(
                      "flex min-h-11 items-center gap-1 rounded-full px-3 py-2 text-xs transition-colors hover:bg-secondary",
                      hugged.has(m.id) ? "text-plum" : "text-muted-foreground",
                    )}
                  >
                    <Heart
                      className={cn(
                        "size-3",
                        hugged.has(m.id) && "fill-current",
                      )}
                    />
                    {(m.hugs ?? 0) + (hugged.has(m.id) ? 1 : 0)} heard you
                  </button>
                  <button
                    type="button"
                    aria-label="Report message"
                    onClick={() =>
                      toast("Thanks — a guide will review this privately.")
                    }
                    className="flex size-11 items-center justify-center rounded-full text-xs text-muted-foreground hover:bg-secondary"
                  >
                    <Flag className="size-3" />
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
        <div ref={endRef} />
      </div>

      <form
        className="flex gap-2 border-t p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        <Input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={`Share with ${name}…`}
          aria-label="Message"
          className="h-12 min-w-0 flex-1 rounded-full bg-background text-base"
        />
        <Button
          type="submit"
          size="icon-lg"
          className="size-12 shrink-0 rounded-full"
          disabled={!draft.trim()}
          aria-label="Send"
        >
          <Send className="size-4" />
        </Button>
      </form>
      <p className="border-t px-4 py-2 text-center text-[11px] text-muted-foreground">
        Messages you send are saved on this device only — live circles with
        other members arrive with accounts (see PLAN.md).
      </p>
    </section>
  );
}
