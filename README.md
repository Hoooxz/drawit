# DrawIt - AI Native Diagram Workbench

DrawIt is an Electron desktop workbench for building and iterating on draw.io diagrams with AI-assisted patch generation, templates, chat workflows, and local file operations.

## Tech Stack

- Electron
- Vite
- React 19
- TypeScript
- Tailwind CSS
- Zustand
- draw.io embed
- OpenAI API with mock fallback

## Features

- Embedded draw.io canvas with zoom, reset, and lock controls
- AI chat panel with `quick`, `expert`, and `review` modes
- Mock AI fallback for offline/local use
- OpenAI-backed diagram generation when `VITE_OPENAI_API_KEY` is configured
- File open/save flows through Electron IPC
- Export to `PNG`, `SVG`, and `XML`
- Built-in templates for blank canvas, architecture, and flowchart diagrams
- Patch-based XML updates and version-friendly diagram editing

## Development

Run the app in development:

```bash
npm run dev
```

Build the app:

```bash
npm run build
```

## Screenshot

Screenshot placeholder:

```text
[ Add product screenshot here ]
```
