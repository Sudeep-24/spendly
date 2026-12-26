import type { Metadata } from 'next';
import { Inter, JetBrains_Mono } from 'next/font/google';
import { Toaster } from 'sonner';
import { ThemeProvider } from '@/components/providers/theme-provider';
import { FinanceProvider } from '@/components/providers/finance-provider';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Spendly — Personal Finance Dashboard',
  description:
    'Track income, expenses, budgets, savings goals, and spending patterns with exact monetary accuracy.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body className={`${inter.variable} ${jetbrainsMono.variable} font-sans antialiased`}>
        <ThemeProvider>
          <FinanceProvider>
            {children}
            <Toaster
              position="bottom-right"
              toastOptions={{
                style: {
                  background: 'var(--bg-surface)',
                  color: 'var(--fg-primary)',
                  border: '1px solid var(--border-strong)',
                  borderRadius: '14px',
                },
              }}
            />
          </FinanceProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
