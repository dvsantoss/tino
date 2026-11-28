import { Archivo, IBM_Plex_Mono, Space_Grotesk } from 'next/font/google';

// next/font baixa as fontes no build e as serve do próprio app, sem chamar o Google no navegador
const archivo = Archivo({
  weight: ['700', '800'],
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-archivo',
});

const spaceGrotesk = Space_Grotesk({
  weight: ['400', '500'],
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-space-grotesk',
});

const plexMono = IBM_Plex_Mono({
  weight: ['400', '500'],
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-plex-mono',
});

export const fontVariables = [archivo.variable, spaceGrotesk.variable, plexMono.variable].join(' ');
