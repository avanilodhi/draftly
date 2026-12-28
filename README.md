# Draftly

### A simple space to write, organize, and keep your thoughts together.

Draftly is a lightweight document editor I built as part of the Full Stack Product Engineer assignment for Ajaia LLC.

The idea was simple: create a small, usable alternative to the everyday document editors we rely on — somewhere you can create a document, write and format your content, upload an existing file, and come back to your work later.

I wanted to focus on getting the core experience right rather than trying to recreate every feature of Google Docs. So I kept the interface clean, the workflow straightforward, and the implementation intentionally scoped to fit the assignment timebox.

---

## Live Demo

**Live application:** [Add your Vercel URL here]

**Source code:** [GitHub Repository](https://github.com/avanilodhi/draftly)

---

## What can you do with Draftly?

- **Create documents:** Start a new document whenever you need one.
- **Edit and format:** Write directly in the browser with rich-text formatting.
- **Rename documents:** Give your documents meaningful titles.
- **Automatic saving:** Changes are saved to the database as you work.
- **Pick up where you left off:** Your documents persist across refreshes and sessions.
- **Upload files:** Bring existing content into your document workflow.
- **Download as PDF:** Export a document using the browser's print-to-PDF functionality.
- **Authentication:** Sign in to access your own document workspace.

### Rich-text formatting

The editor supports:

- Bold
- Italic
- Underline
- Heading 1 and Heading 2
- Bulleted lists
- Numbered lists

The goal was to keep the editing experience familiar without adding unnecessary complexity.

---

## Tech Stack

| Technology | Purpose |
|---|---|
| Next.js | Application framework and routing |
| React | User interface |
| TypeScript | Type safety |
| Tailwind CSS | Styling and responsive layouts |
| TipTap | Rich-text editing |
| Supabase | Authentication and database |
| PostgreSQL | Persistent document storage |
| Lucide React | Interface icons |
| Vercel | Deployment |

---

## A little about the implementation

I used Next.js App Router to structure the application and TipTap for the document editing experience.

TipTap made it possible to support rich-text formatting without having to build an editing engine from scratch. Document content is stored as structured JSON, which means formatting is preserved when a document is saved and opened again.

Supabase handles authentication and persistence. Each document is associated with its owner, and document changes are saved to the database with a short debounce so that the application isn't sending a database request for every keystroke.

For PDF export, I went with the browser's native print functionality instead of introducing another dependency. It keeps the implementation lightweight and lets users save their documents as PDFs directly from the browser.

### Database structure

The application uses three main tables:

- `profiles` — stores basic user profile information.
- `documents` — stores document titles, rich-text content, ownership and timestamps.
- `document_shares` — stores document access records and viewer/editor permission levels.

The database structure is prepared to support document sharing. However, the sharing interface and complete end-to-end sharing flow are not yet implemented in this version. I chose to prioritize a stable document creation, editing, persistence and export experience within the assignment timebox.

---

## Running locally

Want to explore the project or run it on your machine? Here's how.

### Prerequisites

- Node.js 22 or later recommended
- npm
- A Supabase project

### 1. Clone the repository

```bash
git clone https://github.com/avanilodhi/draftly.git
cd draftly
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env.local` file in the project root:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
```

You can find these values in your Supabase project settings.

### 4. Start the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### 5. Create a production build

```bash
npm run build
```

---

## A note on the scope

This was built under a limited assignment