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