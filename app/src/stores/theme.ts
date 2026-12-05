import { create } from 'zustand'

type Theme = 'dark' | 'light'

interface ThemeState {
  theme: Theme
  toggle: () => void
  setTheme: (theme: Theme) => void
}

const STORAGE_KEY = 'joias-theme'

function getInitialTheme(): Theme {
  if (typeof window !== 'undefined') {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved) {
      try {
        const parsed = JSON.parse(saved)
        if (parsed.state?.theme) return parsed.state.theme
      } catch {}
    }
  }
  return 'light'
}

function saveTheme(theme: Theme) {
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ state: { theme } }))
  }
}

export const useThemeStore = create<ThemeState>()(
  (set, get) => ({
    theme: getInitialTheme(),
    toggle: () => {
      const next = get().theme === 'dark' ? 'light' : 'dark'
      document.documentElement.classList.toggle('dark', next === 'dark')
      saveTheme(next)
      set({ theme: next })
    },
    setTheme: (theme) => {
      document.documentElement.classList.toggle('dark', theme === 'dark')
      saveTheme(theme)
      set({ theme })
    },
  }),
)

/**
 * Aplica o tema persistido antes da primeira renderizacao.
 *
 * `getInitialTheme` lia o `localStorage`, mas a classe `.dark` so era escrita
 * dentro de `toggle`/`setTheme`. Ao recarregar, o visitante que escolheu o
 * tema escuro via a loja clara ate tocar no botao de tema. Este efeito de
 * modulo garante que a classe exista quando o CSS (inclusive os tratamentos
 * `product-media-*` claro/escuro) e avaliado.
 */
if (typeof document !== 'undefined') {
  document.documentElement.classList.toggle('dark', useThemeStore.getState().theme === 'dark')
}