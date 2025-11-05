import './globals.css';
import type { ReactNode } from 'react';

export const metadata = {
  title: 'Super AI Chat Arena',
  description: 'Compare top AI models and Super AI mode',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div className="app-shell">
          <header className="app-header">
            <div className="brand">Super AI Arena</div>
            <nav className="links">
              <a href="https://agentic-75362519.vercel.app" target="_blank" rel="noreferrer">Production</a>
            </nav>
          </header>
          <main className="app-main">{children}</main>
          <footer className="app-footer">? {new Date().getFullYear()} Super AI Arena</footer>
        </div>
      </body>
    </html>
  );
}
