import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  Outlet,
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  type RouteComponent,
} from "@tanstack/react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Route as FriendsRoute } from "@/routes/friends";
import { Route as IndexRoute } from "@/routes/index";
import { Route as SettingsRoute } from "@/routes/settings";
import {
  createLocalAccount,
  getFriends,
  loadProfile,
  loadSession,
  startSession,
} from "@/lib/store";

/**
 * Mount the real page components under a plain test root (the app's root
 * route is a TanStack Start shell, which only renders through Start).
 * Dummy routes stand in for the other tabs so Links resolve.
 */
async function renderAt(path: string) {
  const root = createRootRoute({ component: () => <Outlet /> });
  const page = (component: RouteComponent) => (routePath: string) =>
    createRoute({
      getParentRoute: () => root,
      path: routePath,
      component,
    });
  const blank = () => null;
  const tree = root.addChildren([
    page(IndexRoute.options.component!)("/"),
    page(blank)("/today"),
    page(blank)("/companion"),
    page(blank)("/circles"),
    page(FriendsRoute.options.component!)("/friends"),
    page(blank)("/activities"),
    page(blank)("/resources"),
    page(SettingsRoute.options.component!)("/settings"),
    page(blank)("/login"),
  ]);
  const router = createRouter({
    routeTree: tree,
    history: createMemoryHistory({ initialEntries: [path] }),
  });
  await router.load();
  return render(<RouterProvider router={router} />);
}

beforeEach(() => {
  window.localStorage.clear();
  document.documentElement.classList.remove("dark");
});

describe("settings page", () => {
  it("saves profile, focus and Evening mode across a reload, then signs out", async () => {
    const user = userEvent.setup();
    await createLocalAccount("natalie@example.com", "sunday-morning");
    startSession("natalie@example.com", "email");

    const first = await renderAt("/settings");
    expect(await screen.findByText(/Signed in as/)).toBeInTheDocument();
    expect(screen.getByText("natalie@example.com")).toBeInTheDocument();

    // Name + handle save.
    const nameInput = screen.getByLabelText("What should we call you?");
    await user.clear(nameInput);
    await user.type(nameInput, "Nat");
    await user.click(
      screen.getByRole("button", { name: "Save name & handle" }),
    );
    expect(loadProfile().name).toBe("Nat");

    // Focus area toggle persists immediately.
    const work = screen.getByRole("button", { name: /Work & burnout/ });
    const wasOn = work.getAttribute("aria-pressed") === "true";
    await user.click(work);
    expect(loadProfile().focus.includes("work")).toBe(!wasOn);

    // Evening mode (Softground's dusk look) persists and applies.
    await user.click(screen.getByRole("radio", { name: /Evening/ }));
    expect(window.localStorage.getItem("newday.theme.v1")).toBe('"evening"');
    expect(document.documentElement.classList.contains("dark")).toBe(true);

    // Reload: everything is still as saved.
    first.unmount();
    await renderAt("/settings");
    expect(
      await screen.findByLabelText("What should we call you?"),
    ).toHaveValue("Nat");
    expect(screen.getByRole("radio", { name: /Evening/ })).toBeChecked();

    // Sign out ends the session but keeps the account and data.
    await user.click(screen.getByRole("button", { name: /Sign out/ }));
    expect(loadSession()).toBeNull();
    expect(await screen.findByText(/you’re signed out/)).toBeInTheDocument();
    expect(loadProfile().name).toBe("Nat");
  });

  it("exports data as a JSON download and deletes everything on confirm", async () => {
    const user = userEvent.setup();
    await createLocalAccount("natalie@example.com", "sunday-morning");
    startSession("natalie@example.com", "email");

    const createObjectURL = vi.fn(() => "blob:new-day");
    const revokeObjectURL = vi.fn();
    Object.assign(URL, { createObjectURL, revokeObjectURL });
    const anchorClick = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => {});

    await renderAt("/settings");
    await user.click(
      await screen.findByRole("button", { name: /Export my data/ }),
    );
    expect(createObjectURL).toHaveBeenCalled();
    expect(anchorClick).toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: /Delete my data/ }));
    expect(
      screen.getByText(/erases your profile, account/),
    ).toBeInTheDocument();
    await user.click(
      screen.getByRole("button", { name: "Yes, delete everything" }),
    );
    await waitFor(() =>
      expect(
        screen.getByText(/No account on this device yet/),
      ).toBeInTheDocument(),
    );
    expect(window.localStorage.getItem("newday.account.v1")).toBeNull();
    expect(loadSession()).toBeNull();
  });
});

describe("friends page and invite banner", () => {
  it("shows the personal invite link and keeps the friends list", async () => {
    const user = userEvent.setup();
    const first = await renderAt("/friends");

    const link = await screen.findByLabelText("Your invite link");
    expect(link).toHaveValue("https://new-day-2o8.pages.dev/?from=Natalie");
    expect(screen.getByText(/No one here yet/)).toBeInTheDocument();

    await user.type(screen.getByLabelText("Name"), "Sam");
    await user.type(screen.getByLabelText("Note (optional)"), "from work");
    await user.click(screen.getByRole("button", { name: "Add friend" }));
    expect(await screen.findByText("Sam")).toBeInTheDocument();
    expect(getFriends().map((f) => f.name)).toEqual(["Sam"]);

    first.unmount();
    await renderAt("/friends");
    expect(await screen.findByText("Sam")).toBeInTheDocument();
    await user.click(
      screen.getByRole("button", { name: "Remove Sam from your list" }),
    );
    await waitFor(() => expect(getFriends()).toEqual([]));
  });

  it("greets an invited arrival once, then never nags", async () => {
    const user = userEvent.setup();
    const first = await renderAt("/?from=Sam");
    expect(
      await screen.findByText(/Sam invited you to New Day/),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Dismiss welcome" }));
    await waitFor(() =>
      expect(
        screen.queryByText(/Sam invited you to New Day/),
      ).not.toBeInTheDocument(),
    );

    first.unmount();
    await renderAt("/?from=Sam");
    // Give the banner effect a chance to (not) appear.
    await screen.findByText(/land somewhere soft/);
    expect(
      screen.queryByText(/Sam invited you to New Day/),
    ).not.toBeInTheDocument();
  });
});
