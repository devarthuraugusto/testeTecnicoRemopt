import './estilo.css'
import type { ReactNode } from 'react'
export const metadata = {
  title: 'Remopt Esportes • Materiais esportivos',
  description: 'Bolas e materiais esportivos para o seu próximo jogo.',
}
export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="pt-BR"><body>{children}</body></html>
}
