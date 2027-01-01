import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import '@/styles/tokens.css';
import '@/styles/motion.css';
import '@/styles/deck-motion.css';
import '@/styles/base.css';
import '@/styles/button.css';
import '@/styles/field.css';
import '@/styles/filter.css';
import '@/styles/banner.css';
import '@/styles/card.css';
import '@/styles/detail.css';
import '@/styles/usage.css';
import '@/styles/profile.css';
import '@/styles/prototype.css';
import '@/styles/avisos.css';
import '@/styles/novidades.css';
import '@/styles/conversa.css';
import '@/styles/ecosystem.css';
import '@/styles/year-tag.css';
import { CurtainGuard } from '@/components/nav/useCoopsRouter';

export const metadata: Metadata = { title: 'Coops · your design companion', description: 'Gestão de time e iniciativas com agente, em cartas.' };
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#0E0E12' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // a landing marca data-tema no <html> antes da primeira pintura (components/landing/tema.tsx); nenhuma outra tela usa
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Schibsted+Grotesk:wght@400;500;600;700;800&family=JetBrains+Mono:wght@500;700&display=swap" rel="stylesheet" />
      </head>
      <body><CurtainGuard />{children}</body>
    </html>
  );
}
