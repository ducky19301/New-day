# AGENTS.md

This document describes the project for developers and AI agents working on this codebase.

## Project Overview

**New Day** is a stress-support app for relationships, work and personal life. It has an always-free AI companion with selectable therapy approaches and Mirror mode, moderated peer circles, mostly free activities, and curated resources (books, affordable therapy, crisis lines).

**Continue from [PLAN.md](PLAN.md).** Milestone 1 (the full UI surface) is done, and the client-side parts of milestones 2, 3, 4, 5, 6 and 7 are done too: a local profile (name, handle, focus areas, time zone) in `src/lib/store.ts`, persisted mood check-ins and journal entries, locally saved circle posts, expanded canned companion replies, activity timers with completion tracking, Morning/Evening mode and a PWA manifest. **Softground merged into New Day on 2026-12-17** (the two apps had grown into the same place): all Softground content already lived here, and its plum-and-peach dusk identity is now Evening mode (`.dark` tokens in `src/styles.css`, Sora/Figtree, crescent-moon logo); Morning is the green-and-cream sunrise. Mode preference (`morning`/`evening`/`auto`, auto = Evening 6pm-7am) is in `src/lib/store.ts`; pre-merge `light`/`dark` values still read. softground.pages.dev is a landing page pointing here. Everything personal lives in this browser's localStorage until the server milestones land. Every screen still reads its sample content from `src/lib/fixtures.ts`, so later milestones swap those exports for real data (Netlify Identity, Netlify Database, AI Gateway) without redesigning the screens.

### Screens

| Route         | File                        | Purpose                                                                                                                                                                                                                                                                                                                                                                                    |
| ------------- | --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `/`           | `src/routes/index.tsx`      | Marketing landing page                                                                                                                                                                                                                                                                                                                                                                     |
| `/login`      | `src/routes/login.tsx`      | Sign-up/log-in and focus-area onboarding — local email + password account, verified against a salted hash in localStorage; Google sign-in is wired up in `src/lib/google.ts` and switches on when `VITE_GOOGLE_CLIENT_ID` is set (see `.env.example`); until then it is labelled not set up yet                                                                                            |
| `/today`      | `src/routes/today.tsx`      | Dashboard: mood check-in, breathing, journal, week strip                                                                                                                                                                                                                                                                                                                                   |
| `/companion`  | `src/routes/companion.tsx`  | AI companion chat and customization (canned replies)                                                                                                                                                                                                                                                                                                                                       |
| `/circles`    | `src/routes/circles.tsx`    | Peer circles (`?c=<circleId>` opens a room) and buddies                                                                                                                                                                                                                                                                                                                                    |
| `/friends`    | `src/routes/friends.tsx`    | Invite friends (share sheet / copyable link `/?from=<name>` with a one-time welcome banner on `/`, see `src/lib/invite.ts`) and a device-local friends list in the store; no server, so no shared circles or messages between friends yet — the page says so plainly                                                                                                                       |
| `/activities` | `src/routes/activities.tsx` | Filterable activities and detail dialog with start-now timer and completion tracking                                                                                                                                                                                                                                                                                                       |
| `/resources`  | `src/routes/resources.tsx`  | Therapy, books, crisis lines                                                                                                                                                                                                                                                                                                                                                               |
| `/settings`   | `src/routes/settings.tsx`   | Edit profile (name, handle, focus areas, time zone), account section (device-local email/Google session state, sign out), Morning/Evening/Auto mode picker, export/delete my data, app info (including the Softground merge note). Bottom nav keeps Today/Companion/Circles/Friends/Settings one-tap and tucks Activities/Resources into a More sheet; the desktop sidebar lists all seven |

Shared pieces are in `src/components/site/`: `AppShell` (sidebar on desktop, bottom tab bar on mobile, plus `PageHeader`), `CrisisButton` (a crisis-line sheet that must stay on every screen), `BreathingOrb`, `Avatar` (gradient avatars, so peer spaces never use photos), `KindGlyph` and `Logo`.

### Design system

- Warm "paper" palette in `src/styles.css`: moss `primary`, clay `accent`, plus custom `plum`, `gold` and `sky` tokens (`bg-plum`, `text-gold`, and so on). Plum is reserved for crisis and safety UI and for Mirror mode.
- Headings use Fraunces (`font-display`; h1 to h3 get it automatically). Body text uses Instrument Sans. Both load from Google Fonts in `__root.tsx`.
- Large radii (`rounded-[1.75rem]` cards, `rounded-full` controls), a fixed grain overlay (`.grain` on body), and `.rise` / `.drift` animations, all of which respect reduced motion.
- Illustrations live in `public/img/*.svg` (generated art, compressed WebP wrapped in SVG so the text-only GitHub push route can carry them; the original `*.png` files stay local only). Always reference them through `img(name, width)` from `src/lib/img.ts`.

### Safety conventions

- Keep the "Get help now" crisis sheet reachable from every page, and keep the disclaimer that the AI companion is not a licensed therapist.
- Mirror mode photos are previewed locally only, with `URL.createObjectURL`. Any future upload must be private to the user and deletable.

### Tech Stack

| Layer         | Technology                                          |
| ------------- | --------------------------------------------------- |
| Framework     | TanStack Start                                      |
| Frontend      | React 19, TanStack Router                           |
| Build         | Vite 8                                              |
| Styling       | Tailwind CSS 4, theme variables in `src/styles.css` |
| UI Components | shadcn/ui (Radix UI + Tailwind)                     |
| Toasts        | sonner                                              |
| Icons         | lucide-react                                        |
| Language      | TypeScript 6.0 (strict mode)                        |
| Deployment    | Netlify, via `@netlify/vite-plugin-tanstack-start`  |

## Directory Structure

```
├── public
│   └── favicon.ico
├── src
│   ├── components
│   │   ├── error-pages.tsx # Themed 404 and route error pages with home/retry actions.
│   │   └── ui          # shadcn/ui controls, overlays, feedback, forms, and tables.
│   ├── examples
│   │   └── validated-form.tsx # Unmounted form pattern with validation, pending, error, and success states.
│   ├── lib
│   │   └── utils.ts    # cn() helper for merging Tailwind classes.
│   ├── routes
│   │   ├── __root.tsx  # HTML shell, <head> metadata (siteName, siteDescription), the tooltip provider, and the toast container.
│   │   └── *.tsx       # New Day screens (see Screens table above).
│   ├── router.tsx      # Creates the router from the generated route tree.
│   └── styles.css      # Tailwind import, theme variables for light and dark mode, base styles.
├── components.json     # shadcn/ui config, used by `npx shadcn add`.
├── netlify.toml        # Build command, publish directory, dev server ports.
├── package.json
├── tsconfig.json
└── vite.config.ts      # Vite path aliases and Tailwind, Netlify, TanStack Start, React plugins.
```

`src/routeTree.gen.ts` is generated by the router plugin when the dev server or build runs. Don't edit it.

Shared framework skill source lives in `frameworks/tanstack-start-react/.claude/skills` in this repository, separate from the standalone starter. Consult the matching framework/Netlify skills when available in a generated app; don't assume the starter contains a `.claude` directory.

## Key Concepts

### File-Based Routing

Route files in `src/routes/` define pages and endpoints:

- `__root.tsx` wraps every page.
- `index.tsx` is `/`.
- `about.tsx` would be `/about`.
- `api.*.ts` files are server API endpoints. See the `tanstack-start-api-routes` skill.

### Theme Variables

Colors and corner radius are CSS variables in `src/styles.css` (`--background`, `--foreground`, `--primary`, `--secondary`, `--muted`, `--accent`, `--destructive`, `--border`, `--radius`, and more), with a second set under `.dark`. Tailwind exposes them as classes such as `bg-primary`, `text-muted-foreground`, and `border-border`.

Set these variables for the product before you build any page. In components, use the variable classes instead of raw colors like `bg-white` or `text-gray-600`, so the whole site changes when a variable changes.

### UI Components

Ready-made components are in `src/components/ui/`. Use them before writing your own, and restyle them through the theme variables or their variants. Add more with `npx shadcn add <name>`. Show a toast by calling `toast()` from `sonner`; the container is already mounted in `__root.tsx`. `TooltipProvider` is mounted there too, so `Tooltip` works anywhere without its own provider.

| Need               | Components                                                         |
| ------------------ | ------------------------------------------------------------------ |
| Actions and status | Button, Badge, Progress, Skeleton, Alert, Sonner                   |
| Forms              | Input, Textarea, Label, Checkbox, RadioGroup, Switch, Select, Form |
| Overlays and menus | Dialog, Sheet, Popover, DropdownMenu, Tooltip                      |
| Content and layout | Card, Tabs, Accordion, Separator, Table                            |

Use `Form` with React Hook Form and the Zod resolver. Start from `src/examples/validated-form.tsx`; it isn't mounted or connected to a backend. Its required `onSubmit` callback must reject on failure. See [the form pattern](docs/forms.md) for HTTP submission and error handling.

Use Sheet for a mobile menu and DropdownMenu for short action lists. Give Dialog and Sheet an accessible title and description. Pair Checkbox, RadioGroup, Switch, and inputs with visible labels. Reserve tables for tabular data and wrap them in their provided scroll container.

### Design Choices

Set the product's palette, heading/body fonts, and layout before building its screens. Use an explicit user design when supplied; otherwise choose defaults that fit the product. Keep Basic's placeholder until you replace it with the requested product.

- Set `--font-body` and `--font-heading` in `src/styles.css`. Use `font-display` for headings when the product needs a separate heading font.
- Use `max-w-content` for a page container and `max-w-reading` for long text. Keep consistent horizontal padding, such as `px-4 sm:px-6`, and a small repeated spacing scale, such as `gap-4`, `gap-6`, and `py-12`.
- Keep one main heading per page and a clear heading order. Use muted text for supporting copy, not essential low-contrast labels.
- Preserve focus rings. Give icon-only buttons an accessible name. Ensure actions work with a keyboard and on narrow screens.
- Use short color/opacity transitions. Add `motion-reduce:transition-none` or `motion-reduce:animate-none` when adding motion; don't make essential content depend on animation.
- Provide loading, empty, error, and success states for each data-driven screen. Skeletons should follow the shape of the content they replace.

### Routing and Server Data

Router types are registered in `src/router.tsx`, so use typed `Link` destinations and route parameters. The root route supplies the themed 404 page; the router's default error component supplies the safe retry/home page, including child-route SSR failures. Use `throw notFound()` for absent records; keep unexpected failures on the error path. See [routing conventions](src/routes/README.md).

Start with route loaders and server functions for server data. Validate server-function input with `.validator(...)`, keep secrets on the server, and handle HTTP failures before returning data. See [the data-fetching pattern](docs/data-fetching.md). Add TanStack Query only when client-side caching, mutations, or background refresh are needed.

### Browser Storage

Pages are rendered on the server first, where `window` and `localStorage` don't exist. Read `localStorage` inside `useEffect`, not during render or in a `useState` initializer, or the first render will differ from the server HTML and React will log a hydration error.

## Configuration Files

| File             | Purpose                                                                                          |
| ---------------- | ------------------------------------------------------------------------------------------------ |
| `vite.config.ts` | Vite path aliases and Tailwind, Netlify, TanStack Start, React plugins                           |
| `tsconfig.json`  | Strict TypeScript, with the `@/*` alias for `src/*`                                              |
| `netlify.toml`   | Builds with `vite build`, publishes `dist/client`, dev server on port 8888 proxying Vite on 3000 |

## Development Commands

Use Node 22.13+ on the Node 22 line, Node 24, or Node 26+. The installed lint and test tools set this minimum alongside the framework.

```bash
npm run dev        # Start the Vite dev server on port 3000
npm run build      # Production build
npm run typecheck  # Type-check with tsc; the build doesn't
npm run lint       # Check TypeScript and React Hooks rules
npm run format:check # Check formatting
npm run format     # Format project files
npm test           # Run local form, control, and error page tests
npm run preview    # Preview the production build
```

## Conventions

- Components: PascalCase. Utilities and hooks: camelCase. Route files: kebab-case.
- Import from `src` with the `@/` alias.
- TypeScript fails on unused locals and parameters, so remove what you don't use.
- Use React hooks for state.
- Run the dev server or build once to generate route types before type-checking a fresh copy.
- Run build, typecheck, lint, format:check, and tests before reporting completion. Verify changed user flows locally; a passing build doesn't prove an interaction works.

## Application Name

`siteName` and `siteDescription` in `src/routes/__root.tsx` are set to New Day. Individual routes override the title with `head()`.
