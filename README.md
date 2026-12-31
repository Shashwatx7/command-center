# Command center

A personal planner for college: subjects, timetable, projects, notebook, calendar and placement prep.

Built with React, TypeScript, Vite, Tailwind CSS, Radix UI, Motion, Tiptap, Zustand and Firebase.

## Run it

Needs Node 22 or newer.

```sh
npm install
npm run dev:offline   # a pretend account in this browser only, at http://localhost:4180
npm run dev           # the real sign-in and database
```

| Command          | What it does                                      |
| ---------------- | ------------------------------------------------- |
| `npm run check`  | Formatting, lint, types and tests, as GitHub does |
| `npm run build`  | Makes the finished site in `dist/`                |
| `npm run format` | Tidies the formatting of every file               |

## Where things are

| Folder                    | What is in it                                                |
| ------------------------- | ------------------------------------------------------------ |
| `src/features/`           | One folder per part of the planner: subjects, notebook, work |
| `src/components/ui/`      | Buttons, dialogs, tabs and other basic pieces                |
| `src/components/effects/` | Animations                                                   |
| `src/components/layout/`  | Sidebar, top bar and the daily to-do                         |
| `src/lib/`                | Dates, quick add, page addresses and the Firebase connection |
| `src/store/`              | The planner's data and every change made to it               |
| `src/styles/`             | Colours, fonts and layout                                    |
| `tests/`                  | Automatic tests                                              |

## Publishing

Every push is checked by GitHub Actions. A push to `main` that passes goes live.
In the repository settings, Pages must have its source set to **GitHub Actions**.

## Your own copy

1. Create a Firebase project with Google sign-in and Firestore turned on.
2. Put its web app settings in `src/lib/cloud/config.ts`.
3. Publish `firestore.rules` in Firestore. They let each person read and write only their own data.
4. Replace the address in `public/CNAME`, or delete that file.
