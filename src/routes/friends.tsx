import { useEffect, useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import {
  ArrowRight,
  Copy,
  HeartHandshake,
  MessagesSquare,
  Share2,
  Trash2,
  UserRoundPlus,
} from "lucide-react";
import { toast } from "sonner";
import { AppShell, PageHeader } from "@/components/site/AppShell";
import { Avatar } from "@/components/site/Avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { buildInviteLink, buildInviteMessage } from "@/lib/invite";
import {
  addFriend,
  getFriends,
  removeFriend,
  useProfile,
  type Friend,
} from "@/lib/store";

export const Route = createFileRoute("/friends")({
  head: () => ({ meta: [{ title: "Friends · New Day" }] }),
  component: Friends,
});

/** Stable avatar hue from a name, so each friend keeps their colour. */
function hueForName(name: string): number {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) % 360;
  }
  return hash;
}

async function copyText(text: string, doneMessage: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast(doneMessage);
  } catch {
    toast("Copy didn’t work here — long-press the text to copy it");
  }
}

function Friends() {
  const { profile } = useProfile();
  const [friends, setFriends] = useState<Friend[]>([]);
  const [name, setName] = useState("");
  const [note, setNote] = useState("");

  useEffect(() => {
    setFriends(getFriends());
  }, []);

  const inviteLink = buildInviteLink(profile.name);
  const inviteMessage = buildInviteMessage(profile.name);

  const shareInvite = async () => {
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title: "New Day", text: inviteMessage });
        return;
      } catch (error) {
        // The user closed the share sheet — that is not an error.
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
      }
    }
    await copyText(inviteMessage, "Invite copied — paste it anywhere");
  };

  const submitFriend = (event: React.FormEvent) => {
    event.preventDefault();
    if (!name.trim()) {
      toast("Add your friend’s name first");
      return;
    }
    setFriends(addFriend(name, note));
    toast(`${name.trim()} is on your list`);
    setName("");
    setNote("");
  };

  const dropFriend = (friend: Friend) => {
    setFriends(removeFriend(friend.id));
    toast(`Removed ${friend.name} from your list`);
  };

  return (
    <AppShell>
      <div className="mx-auto w-full max-w-content px-4 py-6 sm:px-8 sm:py-8 md:py-12">
        <PageHeader eyebrow="Friends" title="Bring your people with you">
          Invite someone you care about to New Day, and keep a little list of
          your people here. Your list lives only on this device — nobody is
          notified, and nobody can see it but you.
        </PageHeader>

        {/* Invite */}
        <section
          aria-labelledby="invite"
          className="rise w-full rounded-[1.75rem] border bg-card p-5 sm:p-8"
        >
          <div className="flex items-center gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-secondary">
              <HeartHandshake className="size-5 text-primary" />
            </span>
            <h2 id="invite" className="text-2xl">
              Invite a friend
            </h2>
          </div>
          <p className="mt-4 max-w-reading leading-relaxed text-muted-foreground">
            Your invite link carries your name, so when your friend opens it,
            New Day greets them with “{profile.name} invited you”. They get
            their own New Day on their own phone — free, like yours.
          </p>

          <div className="mt-5 flex flex-col gap-3 sm:flex-row">
            <Button
              type="button"
              size="lg"
              onClick={shareInvite}
              className="h-12 w-full rounded-full px-7 text-base sm:w-auto"
            >
              <Share2 className="size-4" /> Share invite
            </Button>
            <Button
              type="button"
              size="lg"
              variant="outline"
              onClick={() => copyText(inviteLink, "Invite link copied")}
              className="h-12 w-full rounded-full px-7 text-base sm:w-auto"
            >
              <Copy className="size-4" /> Copy link
            </Button>
          </div>

          <Label htmlFor="invite-link" className="mt-6 block">
            Your invite link
          </Label>
          <Input
            id="invite-link"
            readOnly
            value={inviteLink}
            onFocus={(event) => event.target.select()}
            className="mt-2 min-h-12 rounded-2xl text-base"
          />

          <Label htmlFor="invite-message" className="mt-5 block">
            Or copy this message
          </Label>
          <div className="mt-2 flex flex-col gap-3">
            <p
              id="invite-message"
              className="rounded-2xl bg-secondary p-4 leading-relaxed"
            >
              {inviteMessage}
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={() => copyText(inviteMessage, "Invite message copied")}
              className="min-h-11 w-full rounded-full sm:w-fit"
            >
              <Copy className="size-4" /> Copy message
            </Button>
          </div>
        </section>

        {/* Add a friend */}
        <section
          aria-labelledby="add-friend"
          className="rise mt-5 w-full rounded-[1.75rem] border bg-card p-5 [animation-delay:80ms] sm:mt-6 sm:p-8"
        >
          <div className="flex items-center gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-secondary">
              <UserRoundPlus className="size-5 text-primary" />
            </span>
            <h2 id="add-friend" className="text-2xl">
              Add a friend
            </h2>
          </div>
          <p className="mt-4 max-w-reading leading-relaxed text-muted-foreground">
            Keep track of who you’ve invited, or who you want to invite next.
            Just a name is enough.
          </p>
          <form
            onSubmit={submitFriend}
            className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-end"
          >
            <div className="flex-1">
              <Label htmlFor="friend-name">Name</Label>
              <Input
                id="friend-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="e.g. Sam"
                autoComplete="off"
                className="mt-2 min-h-12 rounded-2xl text-base"
              />
            </div>
            <div className="flex-1">
              <Label htmlFor="friend-note">Note (optional)</Label>
              <Input
                id="friend-note"
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder="e.g. from work, invited Tuesday"
                autoComplete="off"
                className="mt-2 min-h-12 rounded-2xl text-base"
              />
            </div>
            <Button
              type="submit"
              className="min-h-12 w-full rounded-full px-7 text-base sm:w-auto"
            >
              Add friend
            </Button>
          </form>
        </section>

        {/* My friends */}
        <section
          aria-labelledby="my-friends"
          className="rise mt-5 w-full rounded-[1.75rem] border bg-card p-5 [animation-delay:160ms] sm:mt-6 sm:p-8"
        >
          <h2 id="my-friends" className="text-2xl">
            My friends
          </h2>
          {friends.length === 0 ? (
            <p className="mt-4 max-w-reading leading-relaxed text-muted-foreground">
              No one here yet. When you invite someone, add them above so you
              remember who’s on their way.
            </p>
          ) : (
            <ul className="mt-5 flex flex-col gap-3">
              {friends.map((friend) => (
                <li
                  key={friend.id}
                  className="flex min-h-14 items-center gap-3 rounded-2xl bg-secondary px-4 py-3"
                >
                  <Avatar name={friend.name} hue={hueForName(friend.name)} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-medium">{friend.name}</div>
                    {friend.note && (
                      <div className="truncate text-sm text-muted-foreground">
                        {friend.note}
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => dropFriend(friend)}
                    aria-label={`Remove ${friend.name} from your list`}
                    className="flex size-11 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-background hover:text-foreground"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Honest limits + circles */}
        <section className="rise mt-5 w-full rounded-[1.75rem] bg-secondary p-5 [animation-delay:220ms] sm:mt-6 sm:p-8">
          <h2 className="text-2xl">How connecting works, for now</h2>
          <p className="mt-4 max-w-reading leading-relaxed text-muted-foreground">
            Right now, inviting a friend gives them their own New Day, and your
            list here is your private reminder of who you’ve invited. Seeing
            each other inside the app — shared circles and messages between
            friends — needs accounts and a server, which are coming later. We
            won’t pretend otherwise.
          </p>
          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Button asChild className="min-h-11 w-full rounded-full sm:w-fit">
              <Link to="/circles">
                <MessagesSquare className="size-4" /> Visit Circles
                <ArrowRight className="size-4" />
              </Link>
            </Button>
            <p className="text-sm text-muted-foreground">
              Circles are peer group chats anyone in New Day can join — a soft
              place to land together once your friend has the app.
            </p>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
