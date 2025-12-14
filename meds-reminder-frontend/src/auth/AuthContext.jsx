import { createContext, useContext, useEffect, useMemo, useState } from 'react'

const AuthContext = createContext(null)

const STORAGE_KEY = 'pils_auth'

export function AuthProvider({ children }) {
  const [token, setToken] = useState(null)
  const [user, setUser] = useState(null) // например { username: '...' }
  const [isLoading, setIsLoading] = useState(true)

  // При запуске приложения читаем localStorage (восстановление сессии)
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw)
        setToken(parsed.token || null)
        setUser(parsed.user || null)
      }
    } catch (e) {
      console.warn('Failed to read auth from localStorage', e)
    } finally {
      setIsLoading(false)
    }
  }, [])

  // Сохраняем состояние в localStorage
  useEffect(() => {
    if (token && user) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ token, user }))
    } else {
      localStorage.removeItem(STORAGE_KEY)
    }
  }, [token, user])

  const isAuthenticated = !!token

  // Мок-логин: создаём токен “как будто сервер выдал”
  const login = async ({ username, password }) => {
    // базовая клиентская валидация
    if (!username || username.trim().length < 3) {
      throw new Error('Логин должен быть минимум 3 символа')
    }
    if (!password || password.trim().length < 4) {
      throw new Error('Пароль должен быть минимум 4 символа')
    }

    const fakeToken = `fake-jwt.${btoa(username)}.${Date.now()}`
    setToken(fakeToken)
    setUser({ username })
  }

  // Мок-регистрация: то же самое (позже заменим на запрос к бэку)
  const register = async ({ username, password, passwordRepeat }) => {
    if (!username || username.trim().length < 3) {
      throw new Error('Логин должен быть минимум 3 символа')
    }
    if (!password || password.trim().length < 4) {
      throw new Error('Пароль должен быть минимум 4 символа')
    }
    if (password !== passwordRepeat) {
      throw new Error('Пароли не совпадают')
    }

    const fakeToken = `fake-jwt.${btoa(username)}.${Date.now()}`
    setToken(fakeToken)
    setUser({ username })
  }

  const logout = () => {
    setToken(null)
    setUser(null)
  }

  const value = useMemo(
    () => ({
      token,
      user,
      isAuthenticated,
      isLoading,
      login,
      register,
      logout,
    }),
    [token, user, isAuthenticated, isLoading]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
