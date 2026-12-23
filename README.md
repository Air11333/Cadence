# Cadence

A fast, keyboard-first Kanban task board with drag-and-drop columns, live priority analytics, instant search, undo history, and local persistence.

## Features

- **Drag-and-Drop Workflow:** Organize tasks smoothly across `Backlog`, `Today`, `In Progress`, and `Done` columns with visual drop insertion cues.
- **Visual Overview Banner:** Live SVG completion progress ring, summary metrics (completed, in progress, due today, clickable overdue count), and an interactive **Priority mix** distribution bar chart.
- **Instant Filtering & Search:** Filter tasks in real time by search query (titles, labels, IDs), priority level, due date (`Overdue`, `Due today`, `Due within 7 days`, `No due date`), or top-bar view scopes (`All Tasks`, `Due Soon`, `High Priority`).
- **Quick Creation & Full Editing:** Inline column quick-add composer for rapid capture plus a full create/edit/delete modal with validation, column selection, priority picker, labels, and quick due date presets.
- **Keyboard-First Navigation & Actions:** Navigate cards, reorder or move tasks across columns, set priorities, mark tasks done, open shortcuts, and undo changes without leaving the keyboard.
- **Local Persistence & Undo History:** Automatically saves board state to `localStorage` with a bounded undo history stack (`Ctrl/Cmd + Z`) and toast notifications.
- **Responsive Design:** Adapts cleanly to mobile viewports with a compact column switcher tab bar and touch-friendly move/edit controls.

## Keyboard Shortcuts

### Global
| Shortcut | Action |
| --- | --- |
| `C` / `N` | Create a new task |
| `/` | Focus instant search |
| `Ctrl + Z` | Undo last change |
| `?` | Toggle keyboard shortcuts sheet |
| `Esc` | Close dialog or clear search |

### Board Navigation
| Shortcut | Action |
| --- | --- |
| `← / →` or `H / L` | Move focus between columns |
| `↑ / ↓` or `K / J` | Move focus between tasks |
| `Enter` / `E` | Open focused task to edit |

### Task Actions (when focused)
| Shortcut | Action |
| --- | --- |
| `Shift + ← / →` or `[ / ]` | Move task left or right across columns |
| `Shift + ↑ / ↓` | Reorder task within column |
| `1–4` | Set priority (`Urgent` / `High` / `Medium` / `Low`) |
| `D` | Mark task Done (or return to Today) |
| `Delete` | Delete task (with Undo) |

## Getting Started

```bash
npm install
npm run dev
```

The app runs locally at `http://localhost:3000`.

### Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server on port 3000 |
| `npm run build` | Build the production bundle into `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run TypeScript type checking (`tsc --noEmit`) |
| `npx tsx --test src/utils/boardLogic.test.ts` | Run unit tests for core board logic |

## Tech Stack

- **React 19** & **TypeScript**
- **Vite 8**
- **Tailwind CSS v4**
- **Lucide React**
- **`localStorage`** for client-side persistence
- **`node:test`** for pure logic unit tests
