import type { Metadata } from 'next';
import { Inter, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  display: 'swap',
});

const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: 'BurnCut by Meterline — Cut Your LLM API Bill Without Guessing',
  description:
    'Deterministic LLM workload cost audit across 6 providers. Compare model downgrades, prompt caching, batch pricing, routing, and committed capacity in 60 seconds.',
  openGraph: {
    title: 'BurnCut by Meterline — Free LLM Cost Optimizer',
    description:
      'Find out how much you overpay on frontier LLM APIs across OpenAI, Anthropic, Gemini, Mistral, DeepSeek, and Llama.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'BurnCut by Meterline — Cut Your LLM API Bill',
    description:
      'Instant deterministic breakdown of model downgrades, prompt caching, batching, and routing savings.',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable}`}>
      <body className="min-h-screen font-sans antialiased text-slate-900 bg-slate-50">
        {children}
      </body>
    </html>
  );
}
