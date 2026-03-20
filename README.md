# KeepBillNotes

A modern, real-time collaborative note-taking and bill-splitting application built with a stunning glassmorphism UI.

![KeepBillNotes](https://img.shields.io/badge/Status-Active-success) ![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?logo=typescript&logoColor=white) ![React](https://img.shields.io/badge/React-20232A?logo=react&logoColor=61DAFB) ![Supabase](https://img.shields.io/badge/Supabase-3ECF8E?logo=supabase&logoColor=white) ![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?logo=tailwind-css&logoColor=white)

## ✨ Features

- **Beautiful Glassmorphism UI**: A sleek, modern user interface with translucent cards, custom themes (dark/light), and buttery-smooth gestures powered by `framer-motion`.
- **Note Management**: Create, edit, pin, archive, and delete notes. Includes both a compact masonry grid and listed views.
- **Built-in Expense Splitting**: Add bills directly inside your notes! Track items, assign participants, manage balances, and automatically generate minimum-transaction settlement plans.
- **Real-Time Collaboration**: Share notes with others using email invites or shareable links (Viewer/Editor permissions). See who is currently viewing the note and watch live typing indicators.
- **Offline & PWA Support**: Built with `Dexie.js` for IndexedDB offline caching and packaged as a Progressive Web App so you can install it on your devices natively.
- **Secure Authentication**: User management, session handling, and Row Level Security (RLS) policies powered entirely by Supabase.

## 🛠️ Tech Stack

- **Frontend Core**: [React 18](https://react.dev/), [Vite](https://vitejs.dev/), [TypeScript](https://www.typescriptlang.org/)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/) & [Shadcn UI](https://ui.shadcn.com/)
- **Animations**: [Framer Motion](https://www.framer.com/motion/)
- **Backend & Realtime**: [Supabase](https://supabase.com/) (PostgreSQL, Auth, Realtime presence, channels)
- **State Management**: [Zustand](https://github.com/pmndrs/zustand) (Expenses) & [React Query](https://tanstack.com/query/latest) (Server state)
- **Local Storage**: [Dexie.js](https://dexie.org/)

## 🚀 Getting Started

To run this project locally, you will need **Node.js** and **npm** installed. You will also need your own Supabase project to hook into the environment variables.

### 1. Clone the repository
```bash
git clone https://github.com/karanveerthakur1122/keepbillnotes.git
cd keepbillnotes
```

### 2. Install dependencies
```bash
npm install
```

### 3. Environment Setup
Rename `.env.example` to `.env` (or `.env.local`) and fill in your Supabase credentials.
```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### 4. Start the Development Server
```bash
npm run dev
```

Your app should now be running locally on `http://localhost:8080` (or whichever port Vite successfully binds to).

## 🤝 Contributing
Contributions, issues, and feature requests are welcome!
Feel free to check out the [issues page](https://github.com/karanveerthakur1122/keepbillnotes/issues) if you have any suggestions.

## 📝 License
This project is open-source and available under the standard MIT License.
