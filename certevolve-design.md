# Certevolve — UI Design Spec

Scope: the user interface only (visual language, layout, navigation, screens, components, states, accessibility). Backend, data model and infrastructure are out of scope.

Source of truth in the repo: `tema-objective/DESIGN.md` (Orbit design system), `frontend/src/styles/tokens.css`, `frontend/src/styles/global.css`, `frontend/src/App.tsx`, `frontend/src/layout/AppShell.tsx`, `frontend/src/components/`, `frontend/src/pages/`. Per-card prototypes live in `planning/designs/`.

---

## 1. Product and audience

Certevolve is a certification practice app. A learner uploads quiz files (JSON), groups them under a certification (exam), practises or takes timed drills, reviews results, and gets an AI-written study plan. Admins additionally manage users, data migrations, maintenance jobs and AI detection runs.

Login tagline: "Miss it here, not on exam day."

Two roles drive the UI: **member** and **admin**. Admin-only surfaces are reached through the Admin menu and `/admin/*` routes. In dev mode a switch in the sidebar toggles between the two.

## 2. Design principles

Inherited from Orbit:

1. User first: every decision is grounded in a real learner need.
2. Familiar language: no jargon ("Take offline", "Receive from my phone", "Studying", "Others").
3. Inclusive: WCAG 2.1 AA by default.
4. Logical interaction: patterns that match real-world analogies (a quiz you can pause, a result you can review).
5. Show only what is needed: no decorative chrome.
6. Reuse before creating: compose from tokens and existing components.

Product-specific rules visible in the code:

- Every async view has four states: loading (skeleton), error (danger Alert with "Try again"), empty (EmptyState with one action), and content.
- Failure copy always says what happened and what to do: "Couldn't finish the quiz. Try again." / "Check your connection and try again."
- The app keeps working offline where it can: answers are stored on the device and synced later; the user is told so plainly.
- Never blank what the learner is looking at on refresh; update in place and keep the stale content if the refresh fails.

## 3. Visual language

### 3.1 Theme

Dark theme is the approved Certevolve theme (`[data-theme='dark']`). Tokens are CSS custom properties; all component styling is CSS Modules with these variables only (no raw hex in components).

| Token | Value | Use |
|---|---|---|
| `--bg-sunken` | `#0f1115` | wells, behind surfaces |
| `--bg-app` | `#14161b` | page background |
| `--bg-surface` | `#1c1f26` | cards, modals, drawers, inputs |
| `--border-subtle` | `#2a2e37` | card and sidebar borders |
| `--border-default` | `#3a3f4a` | inputs, secondary buttons |
| `--fg-1` | `#f2f0eb` | primary text |
| `--fg-2` | `#b6b9c0` | secondary text |
| `--fg-3` | `#80848d` | muted text, hints |
| `--accent` | `#ea7600` | primary action, links, focus ring, active icon |
| `--accent-ink` | `#b85a02` | primary hover |
| `--accent-muted` | `rgba(234,118,0,.16)` | primary badge fill, selected tint |
| `--on-accent` | `#111318` | text on accent |
| `--positive` | `#3fb968` | correct, success |
| `--warning` | `#e6b422` | paused, caution, blocked |
| `--danger` | `#f0524f` | incorrect, errors, destructive |
| `--info` | `#5b8def` | informational |
| `--scrim` | `rgba(0,0,0,.6)` | modal and drawer backdrop |

Orange is the single brand accent. Semantic colours are never used decoratively. Colour is never the only carrier of meaning: correct/incorrect also carry text or icon.

### 3.2 Typography

- Body and headings: Satoshi, fallback Inter, system-ui. Mono (timer, codes, question numbers): Odisseia Test, fallback JetBrains Mono.
- Scale: 12 / 14 / 16 / 20 / 24 / 30 / 36 px (`--fs-xs` … `--fs-3xl`). Body 16px at line-height 1.65.
- Headings: weight 700, line-height 1.15, letter-spacing -0.03em.
- Voice: contemporary, direct, light (Objective brand). Short sentences, sentence case, no exclamation marks.

### 3.3 Spacing, radius, elevation

- Spacing: 2 / 4 / 8 / 12 / 16 / 24 / 32 / 48 / 64 px (`--space-xxxs` … `--space-xxxl`). Page sections separate with 24px; related controls with 8–12px.
- Radius: 4 (checkbox) / 6 (buttons, inputs, alerts) / 8 / 12 (cards, modals) / 16 / pill (badges, filter pills).
- Elevation: four shadow levels. Cards use level 1; menus and popovers 2; drawers 3; modals 4.

### 3.4 Icons

Iconoir via CSS font classes (`iconoir-home-simple`, `iconoir-clock-rotate-right`, `iconoir-upload`, `iconoir-database`, `iconoir-warning-triangle`, `iconoir-menu`). Icons are `aria-hidden` when paired with text; icon-only buttons need `aria-label`. A few illustrative inline SVGs exist (mode chooser book and clock, checkmark, swords).

### 3.5 Motion

Short, functional transitions only (drawer slide, hover). Every animation and transition collapses to ~0ms under `prefers-reduced-motion: reduce` (global rule).

## 4. Layout and navigation

### 4.1 App shell (authenticated)

```
┌──────────┬───────────────────────────────────────┐
│ Sidebar  │ Topbar: [menu] Title · context   actions│
│ 260px /  ├───────────────────────────────────────┤
│ 52px     │ Banners (update, connection,           │
│ collapsed│ maintenance, image storage)            │
│          │ Page content (max-width ~880px)        │
└──────────┴───────────────────────────────────────┘
```

- **Sidebar**: logo, nav items (Home, History, Upload quiz, My data), search launcher, admin menu (admins), version entry, user block with sign-out. Collapsible to 52px; the choice persists in `localStorage` (`certevolve.sidebarCollapsed`). Active item: foreground text, accent icon, 10% tint.
- **Below 900px** the sidebar becomes a **Drawer** opened from the Topbar menu button ("Open menu"); selecting an item closes it.
- **Topbar** (56px): page title (h1), optional quiz context line (certification · provider · quiz), optional page actions on the right. On a quiz page the quiz name is the title instead of the generic app name; the browser tab title follows (`Results · <quiz>`).
- **Sidebar notices** (stacked above the logo): dev mode ("Authentication is off", with Admin / Regular user switch; collapsed: single `A`/`U` button), "AI features are off", image storage "off" / "unreachable" (admins only).
- **Docked mention panel**: on ≥900px a mentioned question docks on the right and the page gains 420px right padding; below that it overlays.

### 4.2 Route map

| Route | Screen | Shell | Role |
|---|---|---|---|
| `/login` | Login | none | public |
| `/` | Home (certifications) | yes | member |
| `/history` | Attempt history | yes | member |
| `/upload` | Upload quizzes | yes | member |
| `/search` | Search | yes | member |
| `/data` | My data (export/import) | yes | member |
| `/quiz/:id` | Quiz overview | yes | member |
| `/quiz/:id/start` | Start quiz (mode choice) | yes | member |
| `/quiz/:id/plan` | Study plan | yes | member |
| `/exam/:groupId` | Certification page | yes | member |
| `/attempt/:id` | Quiz / practice session | **none (focus mode)** | member |
| `/attempt/:id/results` | Results | yes | member |
| `/attempt/:id/review` | Review | yes | member |
| `/attempt/:id/plan` | redirect to quiz plan | yes | member |
| `/admin/users` | Users | yes | admin |
| `/admin/audit` | Audit log | yes | admin |
| `/admin/data-maintenance` | Data maintenance (migrations) | yes | admin |
| `/admin/jobs` | Maintenance jobs | yes | admin |
| `/admin/detection` | Detection runs | yes | admin |
| `/admin/detection/bank` | Detection for the whole bank | yes | admin |
| `*` | Not found | yes | any |

The whole app sits behind a **MaintenanceGate**: during maintenance members see a "back shortly" page and admins see the migration page.

### 4.3 Responsive behaviour

Breakpoints used in CSS: 520, 600, 640, 720, 760, 860, 899/900 px. The structural switch is **900px** (sidebar ↔ drawer, docked ↔ overlay mention panel). Below ~640px: Home shows the "My certifications / Others" pills as tabs (the inactive group is hidden), tables collapse to stacked rows, the question navigator moves behind a "Questions" button. Tap targets stay ≥ 40px on touch.

## 5. Component library

All live in `frontend/src/components/`. Props are read-only; text next to an element sits in its own element.

### 5.1 Primitives

| Component | Spec |
|---|---|
| **Button** | Variants: primary (accent fill, `--on-accent` text), secondary (1px `--border-default`, transparent), ghost, danger. Sizes: sm (12px/5×10), md (14px/8×16), lg (16px/10×20). `loading` shows a spinner and blocks pointer events; disabled is opacity .38. Renders `<a>` when `href` is given. |
| **Input / Select** | Surface fill, 1px default border, radius 6, 14px text, padding 9×12. Label above, optional hint, error state red border. Focus: accent border plus 3px 18% accent halo. |
| **Badge** | Pill, 12px semibold. Intents: default, primary, positive, warning, danger, info. Used for status ("In progress", "Not started", "Paused", "Blocked", "Latest", "Best", "Practice", "automatic"). |
| **Alert** | 3px left border in the intent colour, tinted fill, optional bold title, optional action slot, optional dismiss. Intents: info, positive, warning, danger. Danger/warning errors use `role=alert`; passive notices use `<output>`. |
| **Card** | Surface, 1px subtle border, radius 12, padding 24, shadow 1; optional title, subtitle, footer; interactive cards raise to shadow 2 on hover. |
| **Modal** | Centred, max-width 560, radius 12, shadow 4, `--scrim` backdrop, focus trap, Escape closes, `role=dialog` + `aria-modal` + `aria-labelledby`. Footer: secondary Cancel left of primary. |
| **Drawer** | Right-sliding panel, 400px, shares the Modal backdrop and focus trap. Used for navigation (phone), run details, history. |
| **ActionMenu** | Overflow ("Quiz actions") menu with keyboard navigation. |
| **EmptyState** | Title, one sentence, one action. |
| **Skeleton / Spinner** | Skeleton blocks match the final layout height; page wrapper sets `aria-busy`. |
| **Toast** | Transient confirmation (`useToast`), e.g. user approved. |
| **Timer** | `role=timer`, mono, tone changes as time runs low. |
| **Sparkline, DomainBars, ScoreStrip, StatusPill, DomainBadge, ModeBadge** | Compact data display for progress, domain scores and per-quiz state. |

### 5.2 Composite

- **CertificationCard**: certification name, provider, progress summary, per-quiz rows with state, actions to register/mark complete.
- **ModeChooser**: two selectable cards, **Practice** (no timer, answer and explanation after each question, best for learning) and **Drill** (timed for the whole quiz, no feedback until submit, best for exam simulation). Radio-card semantics with check mark and described-by feature lists.
- **QuestionPanel / OptionList / PracticeOptions**: question text (Markdown, expandable images), options as radio or checkbox rows, selected / checked-correct / checked-incorrect states.
- **PracticeNavigator / QuestionNavigator**: numbered grid with legend: Selected not checked, Checked correct, Checked incorrect, Checked waiting for connection; each cell labelled "Question N, <state>".
- **AskAiPanel, PracticeCommentAi, VerdictCard, ConflictBanner, DisputedLine, ReportConflictDialog**: the AI chat, verdict and answer-dispute surfaces (see §6.8).
- **MentionEditor / MentionChip / MentionPanel**: `@`-style mention of questions inside comments, with a docked or overlaid preview.
- **Search / SearchLauncher**: global search of questions, with filter facets and tips.
- **Study plan** (`components/studyplan/`): PlanHeader, PlanNav, PlanRun, PlanStand, PlanTable, LessonStep, QuickCheck, WeakPointCard, MistakeAnalysis, AttentionPoints, FocusedTree, LanguageSelect, RegenerateInModal, SettleButton.
- **Offline**: TakeOfflineDialog, ReceiveFromPhoneDialog, QrCode, OfflineParts, OfflineFailure, ProgressParts, ProgressReceived, AttemptDownload, SyncStatus.
- **Admin**: AdminMenu, UsersTable, UsersTabs, PendingUsers, BlockedUsers, RoleCell, RoleDialog, BlockDialog, JobRow, JobDetail, JobFilterBar, JobsPager, MigrationCard, MaintenanceAdminPanel, RunDrawer, AuditDiffModal, RevertDialog.
- **Global banners**: UpdateBanner, ConnectionBanner, MaintenanceBanner, QuizBackgroundBanner, ImageStorageAlert, DetectionWarning.

## 6. Screens

### 6.1 Login
Full-bleed, no shell. Headline "Miss it here, not on exam day.", single sign-in action. A separate **AccessGate** explains pending / blocked accounts (a new login is pending until an admin approves it).

### 6.2 Home
- Two pills with counts: **My certifications** and **Others**. On phones they act as tabs; on desktop both groups show.
- "My certifications" has **Studying** (in focus; empty text: "Nothing in focus yet. Add a certification from Others, start one, or reopen a completed one.") and a collapsible **Completed** section.
- "Others" lists certifications not yet registered, filterable by provider.
- Each certification is a CertificationCard with Register / Unregister and Mark complete / Reopen.
- States: skeleton (3 rows), error Alert "Can't load your exams." with Try again, EmptyState "No exams yet." with Upload quiz.
- Updates in place; a failed action shows a danger Alert "Couldn't update <exam>…" without clearing the page.

### 6.3 Certification page (`/exam/:groupId`)
Header with the exam and provider, status badge (In progress / Not started / Blocked), the **Practice** block with a "new practice" action, the quiz list, domain coverage and the syllabus section (page address detection, SyllabusDialog).

### 6.4 Quiz overview
Quiz header, the quiz actions menu ("Quiz actions": Take offline, Receive from my phone, history, delete), status badges ("Blocked" by the author), per-domain bars, attempts, and entry points to Start, Study plan and Search this quiz. A resumable attempt is offered before a new start.

### 6.5 Start quiz
Mode chooser (Practice / Drill), remembered start choice (RememberedStart; falls back with "Your choice can't be remembered here" when storage is unavailable), "Checking for a quiz in progress" and "Starting your quiz" loading steps, option to discard an attempt in progress.

### 6.6 Quiz session (`/attempt/:id`, focus mode, no sidebar)
- Top: quiz title, question counter, **Timer** (drill), Pause/Resume, Finish.
- Body: QuestionPanel with options. Previous (secondary) and Next (primary; becomes Finish on the last question).
- **Pause**: a Paused badge and overlay "Paused" with a large Resume button; the timer stops.
- **Finish**: confirmation modal "Finish this quiz?" showing unanswered count. Time running out shows an Alert "Time's up." and submits.
- **Practice variant** (PracticeSession): after choosing, the user checks the answer and sees explanation (PracticeFeedback), optional AI comment, and a question navigator with the four states above. Keyboard shortcuts (`usePracticeShortcuts`) are listed in the UI. Practice shows "Practice does not count toward readiness."
- Offline: ConnectionBanner "You're offline. Your answers are saved on this device and will be sent when you're back" and, on return, "Back online." with the number sent. Leave-warning when the user navigates away mid-attempt.
- Update banner is deferred: "Update ready after this attempt".

### 6.7 Results
Score summary, pass/fail against the quiz threshold, per-domain bars, time taken, Alerts for incomplete attempt, "Time's up.", practice notice. Primary action **Review answers**; link to the study plan.

### 6.8 Review
Question-by-question review with filter nav ("Filter questions": All, Incorrect, Marked, Unanswered, Commented, with hints), ReviewQuestionCard per question showing your answer, the correct answer, Explanation (collapsible), your comment, "Has comment" badge. AI: Ask AI panel (streamed conversation with tool steps), AI verdict card with Evidence and "Earlier verdicts", and conflict reporting/disputed-answer line when the answer key looks wrong. Back link to results.

### 6.9 Study plan
Header (language select, source date, model), nav, weak-point cards, mistake analysis, attention points, focused decision tree, lesson steps with quick checks, regenerate in modal. States: "No study plan yet" (with Generate), AI off message, "Nothing to study from yet.", "This plan is in the old format." (regenerate), loading skeleton, error "The study plan can't be loaded."

### 6.10 Upload
Card "Upload quizzes — Add one or more quiz files (JSON) to a group." Fields: Group select (with **New group…** revealing "New group name") and Quiz files. Per-file rows (UploadFileRow) with status; submit disabled until something is pending; once started: "You can leave this page." ImportResult summarises, with a link to the background steps (BackgroundSteps) for detection.

### 6.11 History
"Attempt history" grouped by quiz, rows with date, score, mode badge (Practice) and Latest / Best badges, sparkline trend, link to results/review, discard (DiscardAttemptModal), QuizHistoryModal.

### 6.12 My data
Two cards. **Export**: download finished attempts, answers, marked questions and comments as one JSON file ("Couldn't export your data." on failure). **Import**: choose files, per-file result with Badge, link to Upload when quizzes aren't imported yet. SchemaDownload provides the quiz JSON schema.

### 6.13 Search
Global question search with a launcher in the sidebar and in-quiz search; facets, result list, mention-to-dock.

### 6.14 Offline flows (dialogs)
- **Take offline**: Modal with steps "Building the quiz file" → QR for the download link (also "Copy link", "Same link as the QR") → countdown; "This code stops working in under a minute." → "Expired QR code" state with regenerate. Closing revokes the link. Failure uses OfflineFailure with a retry.
- **Receive from my phone**: "Getting a code ready" → "QR code for sending the result" → progress received → "Done". Invalid file: "The result on your phone is not a valid attempt."
- A downloaded offline page tells the user "Your quiz in progress is in this file".

### 6.15 Admin
- **Admin menu** (sidebar): actions with attention counts folded into the accessible label ("Admin menu, 2 quizzes with failed detection, 1 maintenance job needs attention, 3 users waiting for approval, 1 data migration pending"). Includes the bulk "set missing providers with AI" action with a confirmation Modal.
- **Users**: tabs by status (Active / Pending / Blocked), table with RoleCell, approve, block (BlockDialog), role change (RoleDialog); toasts and per-row retry on failure; fixed admins cannot be blocked or demoted.
- **Audit log**: chronological entries with actor, action, resource; "automatic" badge for system-started entries; View diff (AuditDiffModal); Revert (RevertDialog); Load more with an inline error "More entries could not be loaded."
- **Data maintenance**: MigrationCard list with needs/status, Apply (ApplyDialog); EmptyState "Nothing to apply".
- **Maintenance jobs**: filterable, paged list with JobRow/JobDetail and follow-in-list; warnings for missing jobs.
- **Detection runs / bank**: run list with RunDrawer details, dry run → proposals ("Pairs it would record for review") → start → finished; retry and "Run for the whole bank".

### 6.16 Not found / maintenance / errors
NotFoundPage inside the shell. Maintenance page: "back shortly", with the dev role switch in dev mode.

## 7. Cross-cutting UX behaviour

| Concern | Behaviour |
|---|---|
| **Loading** | Skeletons sized like the final content; spinners only inside buttons and short waits. |
| **Errors** | Danger Alert with title (what), body (why/next step), and a Try again action when retryable. |
| **Background work** | Long jobs (upload detection, study plan, migrations) run server-side; the UI shows steps and lets the user leave and come back (QuizBackgroundBanner, followed jobs). |
| **Offline** | Quizzes prefetched on Home; answers queued in an outbox; ConnectionBanner and SyncStatus show state. |
| **Updates** | UpdateBanner ("A new version is available. Reload…") dismissable until the next update; never interrupts an attempt. |
| **Confirmation** | Destructive or irreversible actions (finish, discard, block, revert, bulk AI) use a Modal with explicit verbs; reversible ones use undo or a toast. |
| **Permissions** | Admin items are hidden for members; direct visits to admin routes show the server's refusal. |
| **Dev mode** | Visible warning notice at the top of the sidebar whenever authentication is off. |

## 8. Accessibility

- Target WCAG 2.1 AA. Visible focus ring on every interactive element: 2px accent outline, 2px offset (`:focus-visible`).
- Dialogs and drawers trap focus, restore it on close, close on Escape, and are labelled.
- Landmarks: `aside` (sidebar), `header` (topbar), `main` content, `nav` with `aria-label` for filters and the question navigator. Status messages use `role=alert` / `<output>` / `aria-live`.
- Toggle buttons use `aria-pressed` (Home pills); tabs use `role=tablist`; the timer uses `role=timer`; icon-only buttons have `aria-label`.
- Question navigator cells announce number and state. State is never colour-only.
- `.visually-hidden` utility for screen-reader text (for example the collapsed dev-mode notice).
- Reduced motion honoured globally. Text scales with the user's font size; layouts do not rely on fixed heights.
- Contrast: body text `--fg-1` on `--bg-app` and `--bg-surface` is well above 4.5:1; `--fg-3` is for hints only, never for required information.

## 9. Content and microcopy

- Sentence case. Plain verbs: "Upload quiz", "Review answers", "Try again", "Take offline".
- Errors never blame the user and always give a next step.
- Numbers pluralise correctly (`plural()` helper): "1 quiz with failed detection", "2 quizzes…".
- Dates and durations go through shared formatters (`lib/format.ts`) so they read the same everywhere.
- Brand voice from Objective: contemporary, direct, technical with a light touch; avoid formal or rebuscated phrasing.

## 10. Implementation rules for UI work

These come from the project's Sonar gate and apply to every UI change:

- Page components that render several states are split into small components or hooks (cognitive complexity ≤ 15).
- No nested ternaries; use early returns or a computed `const`.
- Props typed `Readonly<Props>`; text beside an element goes in its own element.
- Front-end cards need a prototype in `planning/designs/` approved by the user and attached before planning; logic-only changes (FEL) must keep the rendered output unchanged.
- Tests live beside the component (`*.test.tsx`), with new code covered ≥ 80%.

## 11. Known gaps

This spec was reconstructed from the code and the Orbit tokens; there is no separate Figma. Items worth a design decision if the UI is reworked: a light theme (only dark tokens are defined, light values exist in the Orbit doc), a consolidated toast pattern, and a single documented pattern for tables on phones.
