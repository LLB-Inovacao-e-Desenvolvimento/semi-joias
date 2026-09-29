import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface User {
  id: string
  email: string
  name: string
  createdAt: number
}

interface AuthState {
  user: User | null
  isAuthenticated: boolean
  isLoading: boolean
  register: (email: string, password: string, name: string) => boolean
  login: (email: string, password: string) => boolean
  logout: () => void
  checkSession: () => boolean
  updateProfile: (data: Partial<User>) => void
}

const USERS_KEY = 'joias-users'

function hashPassword(password: string): string {
  let hash = 0
  for (let i = 0; i < password.length; i++) {
    const char = password.charCodeAt(i)
    hash = ((hash << 5) - hash) + char
    hash = hash & hash
  }
  return hash.toString(36)
}

function generateId(): string {
  return 'u' + Date.now().toString(36) + Math.random().toString(36).substr(2, 5)
}

interface StoredUser extends User {
  passwordHash: string
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      isAuthenticated: false,
      isLoading: false,

      register: (email, password, name) => {
        const users = JSON.parse(localStorage.getItem(USERS_KEY) || '[]') as StoredUser[]
        
        if (users.find(u => u.email.toLowerCase() === email.toLowerCase())) {
          return false
        }

        const newUser: StoredUser = {
          id: generateId(),
          email: email.toLowerCase(),
          name,
          passwordHash: hashPassword(password),
          createdAt: Date.now(),
        }

        users.push(newUser)
        localStorage.setItem(USERS_KEY, JSON.stringify(users))

        const sessionToken = hashPassword(email + password + Date.now().toString())
        localStorage.setItem('joias-user-session', sessionToken)
        localStorage.setItem('joias-user-id', newUser.id)

        set({
          user: { id: newUser.id, email: newUser.email, name: newUser.name, createdAt: newUser.createdAt },
          isAuthenticated: true,
        })
        return true
      },

      login: (email, password) => {
        const users = JSON.parse(localStorage.getItem(USERS_KEY) || '[]') as StoredUser[]
        const user = users.find(u => u.email.toLowerCase() === email.toLowerCase())
        
        if (!user) return false
        
        const inputHash = hashPassword(password)
        if (inputHash !== user.passwordHash) return false

        const sessionToken = hashPassword(email + password + Date.now().toString())
        localStorage.setItem('joias-user-session', sessionToken)
        localStorage.setItem('joias-user-id', user.id)

        set({
          user: { id: user.id, email: user.email, name: user.name, createdAt: user.createdAt },
          isAuthenticated: true,
        })
        return true
      },

      logout: () => {
        localStorage.removeItem('joias-user-session')
        localStorage.removeItem('joias-user-id')
        set({ user: null, isAuthenticated: false })
      },

      checkSession: () => {
        const session = localStorage.getItem('joias-user-session')
        const userId = localStorage.getItem('joias-user-id')
        const users = JSON.parse(localStorage.getItem(USERS_KEY) || '[]') as StoredUser[]
        
        if (session && userId) {
          const user = users.find(u => u.id === userId)
          if (user) {
            set({
              user: { id: user.id, email: user.email, name: user.name, createdAt: user.createdAt },
              isAuthenticated: true,
            })
            return true
          }
        }
        set({ user: null, isAuthenticated: false })
        return false
      },

      updateProfile: (data) => {
        set((state) => ({
          user: state.user ? { ...state.user, ...data } : null,
        }))
      },
    }),
    {
      name: 'joias-auth',
      partialize: (state) => ({ user: state.user, isAuthenticated: state.isAuthenticated }),
      onRehydrateStorage: () => (state) => {
        if (state) {
          state.checkSession()
        }
      },
    }
  )
)

export { hashPassword }