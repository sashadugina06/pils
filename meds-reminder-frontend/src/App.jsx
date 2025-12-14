import { useEffect, useMemo, useState } from 'react'
import {
  BrowserRouter,
  Routes,
  Route,
  Link,
  NavLink,
  useNavigate,
} from 'react-router-dom'
import './App.css'
import { useAuth } from './auth/AuthContext'
import { ProtectedRoute } from './auth/ProtectedRoute'

/** ---- utils ---- **/
function pad2(n) {
  return String(n).padStart(2, '0')
}
function toYmd(dateObj) {
  return `${dateObj.getFullYear()}-${pad2(dateObj.getMonth() + 1)}-${pad2(
    dateObj.getDate(),
  )}`
}
function fromYmd(ymd) {
  const [y, m, d] = ymd.split('-').map(Number)
  return new Date(y, m - 1, d)
}
function addDays(dateObj, days) {
  const d = new Date(dateObj)
  d.setDate(d.getDate() + days)
  return d
}
function startOfMonth(dateObj) {
  return new Date(dateObj.getFullYear(), dateObj.getMonth(), 1)
}
function addMonths(dateObj, delta) {
  return new Date(dateObj.getFullYear(), dateObj.getMonth() + delta, 1)
}

/** ---- localStorage for events ---- **/
const EVENTS_STORAGE_KEY = 'pils_calendar_events_v1'

function loadEventsFromStorage() {
  try {
    const raw = localStorage.getItem(EVENTS_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}
function saveEventsToStorage(events) {
  try {
    localStorage.setItem(EVENTS_STORAGE_KEY, JSON.stringify(events))
  } catch {
    // ignore
  }
}

/** ---- WELCOME ---- **/
function WelcomeScreen() {
  return (
    <div className="welcome-page">
      <div className="welcome-card">
        <div className="welcome-text-block">
          <div className="welcome-main-title">ДОБРО ПОЖАЛОВАТЬ</div>
          <div className="welcome-subtitle">
            трекер управления приема лекарств
          </div>
          <div className="welcome-logo-word">PILS</div>
        </div>

        <div className="welcome-actions">
          <Link to="/register" className="btn btn-primary">
            регистрация
          </Link>
          <Link to="/login" className="btn btn-secondary">
            вход
          </Link>
        </div>
      </div>
    </div>
  )
}

/** ---- ОБЩИЕ ОБЁРТКИ ---- **/
function AuthLayout({ children }) {
  return (
    <div className="page-root">
      <header className="topbar">
        <Link to="/" className="topbar-logo">
          PILS
        </Link>
      </header>
      <main className="auth-main">{children}</main>
    </div>
  )
}

function AppLayout({ children }) {
  return (
    <div className="page-root">
      <header className="topbar">
        <Link to="/" className="topbar-logo">
          PILS
        </Link>

        <nav className="topbar-nav">
          <NavLink
            to="/calendar"
            className={({ isActive }) =>
              isActive ? 'topbar-link topbar-link-active' : 'topbar-link'
            }
          >
            календарь
          </NavLink>
          <NavLink
            to="/profile"
            className={({ isActive }) =>
              isActive ? 'topbar-link topbar-link-active' : 'topbar-link'
            }
          >
            профиль
          </NavLink>
          <NavLink
            to="/family"
            className={({ isActive }) =>
              isActive ? 'topbar-link topbar-link-active' : 'topbar-link'
            }
          >
            семья
          </NavLink>
        </nav>

        <TopbarRight />
      </header>

      <main className="app-main-shell">{children}</main>
    </div>
  )
}

function TopbarRight() {
  const { logout, user, isAuthenticated } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/')
  }

  return (
    <div className="topbar-right">
      <Link to="/profile" className="topbar-avatar-link" title="Профиль">
        <span>👤</span>
      </Link>

      {isAuthenticated && (
        <button className="topbar-logout" onClick={handleLogout}>
          выйти{user?.username ? ` (${user.username})` : ''}
        </button>
      )}
    </div>
  )
}

/** ---- AUTH ---- **/
function LoginPage() {
  const navigate = useNavigate()
  const { login } = useAuth()

  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    try {
      await login({ username, password })
      navigate('/calendar')
    } catch (e) {
      setError(e?.message || 'Ошибка входа')
    }
  }

  return (
    <AuthLayout>
      <div className="auth-card">
        <h2 className="auth-title">Вход</h2>

        <form className="auth-form" onSubmit={handleSubmit}>
          <div className="auth-field">
            <label htmlFor="login-username">логин</label>
            <input
              id="login-username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>

          <div className="auth-field">
            <label htmlFor="login-password">пароль</label>
            <input
              id="login-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          {error && <div className="auth-error">{error}</div>}

          <button type="submit" className="btn btn-primary auth-submit">
            Вход
          </button>
        </form>

        <div className="auth-alt-link">
          <span>Регистрация</span>
          <Link to="/register">создать аккаунт</Link>
        </div>
      </div>
    </AuthLayout>
  )
}

function RegisterPage() {
  const navigate = useNavigate()
  const { register } = useAuth()

  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [passwordRepeat, setPasswordRepeat] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    try {
      await register({ username, password, passwordRepeat })
      navigate('/calendar')
    } catch (e) {
      setError(e?.message || 'Ошибка регистрации')
    }
  }

  return (
    <AuthLayout>
      <div className="auth-card">
        <h2 className="auth-title">Регистрация</h2>

        <form className="auth-form" onSubmit={handleSubmit}>
          <div className="auth-field">
            <label htmlFor="reg-login">логин</label>
            <input
              id="reg-login"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>

          <div className="auth-field">
            <label htmlFor="reg-password">пароль</label>
            <input
              id="reg-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <div className="auth-field">
            <label htmlFor="reg-repeat">повторить пароль</label>
            <input
              id="reg-repeat"
              type="password"
              value={passwordRepeat}
              onChange={(e) => setPasswordRepeat(e.target.value)}
            />
          </div>

          {error && <div className="auth-error">{error}</div>}

          <button type="submit" className="btn btn-primary auth-submit">
            Готово
          </button>
        </form>

        <div className="auth-alt-link">
          <span>Уже есть аккаунт?</span>
          <Link to="/login">войти</Link>
        </div>
      </div>
    </AuthLayout>
  )
}

/** ---- MODAL ---- **/
function EventModal({ eventItem, onClose, onDelete }) {
  if (!eventItem) return null

  const { name, time, date, meta } = eventItem

  const stop = (e) => e.stopPropagation()

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card" onClick={stop}>
        <div className="modal-header">
          <div className="modal-title">Напоминание</div>
          <button className="modal-close" onClick={onClose} type="button">
            ×
          </button>
        </div>

        <div className="modal-body">
          <div className="modal-row">
            <span className="modal-label">Лекарство:</span>
            <span className="modal-value">{name}</span>
          </div>
          <div className="modal-row">
            <span className="modal-label">Дата:</span>
            <span className="modal-value">{date}</span>
          </div>
          <div className="modal-row">
            <span className="modal-label">Время:</span>
            <span className="modal-value">{time}</span>
          </div>

          {meta?.type && (
            <div className="modal-row">
              <span className="modal-label">Вид:</span>
              <span className="modal-value">{meta.type}</span>
            </div>
          )}
          {meta?.dosage && (
            <div className="modal-row">
              <span className="modal-label">Дозировка:</span>
              <span className="modal-value">{meta.dosage}</span>
            </div>
          )}
          {meta?.intake && (
            <div className="modal-row">
              <span className="modal-label">Приём:</span>
              <span className="modal-value">{meta.intake}</span>
            </div>
          )}
          {meta?.reminder && (
            <div className="modal-row">
              <span className="modal-label">Напоминание:</span>
              <span className="modal-value">{meta.reminder}</span>
            </div>
          )}

          <div className="modal-row">
            <span className="modal-label">Повтор:</span>
            <span className="modal-value">
              {meta?.recurrence === 'daily'
                ? 'Каждый день'
                : meta?.recurrence === 'every_other_day'
                  ? 'Через день'
                  : 'Один раз'}
            </span>
          </div>

          {meta?.dateStart && (
            <div className="modal-row">
              <span className="modal-label">Начало курса:</span>
              <span className="modal-value">{meta.dateStart}</span>
            </div>
          )}
          {meta?.dateEnd && (
            <div className="modal-row">
              <span className="modal-label">Окончание курса:</span>
              <span className="modal-value">{meta.dateEnd}</span>
            </div>
          )}
        </div>

        <div className="modal-actions">
          <button className="btn btn-secondary" onClick={onClose} type="button">
            Закрыть
          </button>
          <button className="btn btn-primary" onClick={onDelete} type="button">
            Удалить
          </button>
        </div>
      </div>
    </div>
  )
}

/** ---- КАЛЕНДАРЬ ---- **/
function CalendarPage() {
  const [currentDate, setCurrentDate] = useState(() => startOfMonth(new Date()))
  const [isFormOpen, setIsFormOpen] = useState(false)

  // состояние: события + сохранение
  const [events, setEvents] = useState(() => loadEventsFromStorage())

  useEffect(() => {
    saveEventsToStorage(events)
  }, [events])

  // модалка
  const [selectedEvent, setSelectedEvent] = useState(null)

  const todayYmd = toYmd(new Date())

  const [formData, setFormData] = useState({
    name: '',
    time: '08:30',
    dateStart: todayYmd,
    dateEnd: '',
    type: '',
    dosage: '',
    intake: '',
    reminder: '',
    recurrence: 'once', // once | daily | every_other_day
  })

  const monthNames = [
    'ЯНВАРЬ',
    'ФЕВРАЛЬ',
    'МАРТ',
    'АПРЕЛЬ',
    'МАЙ',
    'ИЮНЬ',
    'ИЮЛЬ',
    'АВГУСТ',
    'СЕНТЯБРЬ',
    'ОКТЯБРЬ',
    'НОЯБРЬ',
    'ДЕКАБРЬ',
  ]

  const year = currentDate.getFullYear()
  const month = currentDate.getMonth()
  const daysInMonth = new Date(year, month + 1, 0).getDate()

  const days = useMemo(
    () => Array.from({ length: daysInMonth }, (_, i) => i + 1),
    [daysInMonth],
  )

  const handlePrevMonth = () => setCurrentDate((d) => addMonths(d, -1))
  const handleNextMonth = () => setCurrentDate((d) => addMonths(d, 1))
  const toggleForm = () => setIsFormOpen((p) => !p)

  const handleFormChange = (field) => (event) => {
    setFormData((prev) => ({
      ...prev,
      [field]: event.target.value,
    }))
  }

  function buildOccurrences({ startYmd, endYmd, recurrence }) {
    const start = fromYmd(startYmd)

    if (recurrence === 'once') {
      return [start]
    }

    if (!endYmd) {
      return { error: 'Для повторяющихся напоминаний укажи дату окончания' }
    }

    const end = fromYmd(endYmd)
    if (end < start) {
      return { error: 'Дата окончания не может быть раньше даты начала' }
    }

    const step = recurrence === 'daily' ? 1 : 2
    const res = []
    let cur = start
    while (cur <= end) {
      res.push(cur)
      cur = addDays(cur, step)
    }
    return res
  }

  const handleAddReminder = (event) => {
    event.preventDefault()

    if (!formData.name || !formData.dateStart) {
      alert('Укажи хотя бы название лекарства и дату начала')
      return
    }

    const startDate = fromYmd(formData.dateStart)
    if (Number.isNaN(startDate.getTime())) {
      alert('Некорректная дата начала')
      return
    }

    const occ = buildOccurrences({
      startYmd: formData.dateStart,
      endYmd: formData.dateEnd,
      recurrence: formData.recurrence,
    })

    if (occ?.error) {
      alert(occ.error)
      return
    }

    const seriesId = Date.now()

    const newEvents = occ.map((d) => ({
      id: `${seriesId}-${toYmd(d)}-${Math.random().toString(16).slice(2)}`,
      seriesId,
      date: toYmd(d),
      name: formData.name,
      time: formData.time || '08:30',
      meta: {
        type: formData.type || null,
        dosage: formData.dosage || null,
        intake: formData.intake || null,
        reminder: formData.reminder || null,
        recurrence: formData.recurrence,
        dateStart: formData.dateStart,
        dateEnd: formData.dateEnd || null,
      },
    }))

    setEvents((prev) => [...prev, ...newEvents])

    setFormData((prev) => ({
      ...prev,
      name: '',
      dosage: '',
      intake: '',
      reminder: '',
    }))
  }

  const deleteEventById = (eventId) => {
    setEvents((prev) => prev.filter((e) => e.id !== eventId))
  }

  const eventsByDay = (day) => {
    const ymd = `${year}-${pad2(month + 1)}-${pad2(day)}`
    return events
      .filter((e) => e.date === ymd)
      .sort((a, b) => (a.time || '').localeCompare(b.time || ''))
  }

  const openModal = (ev) => setSelectedEvent(ev)
  const closeModal = () => setSelectedEvent(null)

  const handleDeleteFromModal = () => {
    if (!selectedEvent) return
    deleteEventById(selectedEvent.id)
    closeModal()
  }

  return (
    <AppLayout>
      <EventModal
        eventItem={selectedEvent}
        onClose={closeModal}
        onDelete={handleDeleteFromModal}
      />

      <div className="calendar-layout">
        <div className="calendar-header-row">
          <button className="icon-circle icon-plus" onClick={toggleForm}>
            +
          </button>

          <div className="calendar-month-control">
            <button className="month-arrow" onClick={handlePrevMonth}>
              ←
            </button>
            <span className="month-label">
              {monthNames[month]} {year}
            </span>
            <button className="month-arrow" onClick={handleNextMonth}>
              →
            </button>
          </div>
        </div>

        <div
          className={`calendar-main ${
            isFormOpen ? 'calendar-main--with-sidebar' : 'calendar-main--single'
          }`}
        >
          <div className="calendar-grid">
            {days.map((day) => (
              <div key={day} className="calendar-cell">
                <div className="calendar-day-number">{day}</div>

                {eventsByDay(day).map((ev) => (
                  <button
                    key={ev.id}
                    className="calendar-event calendar-event-btn"
                    type="button"
                    onClick={() => openModal(ev)}
                    title="Открыть детали"
                  >
                    <span className="calendar-event-text">
                      {ev.name} · {ev.time}
                    </span>
                  </button>
                ))}
              </div>
            ))}
          </div>

          {isFormOpen && (
            <div className="calendar-sidebar">
              <h3 className="sidebar-title">ДОБАВИТЬ ЛЕКАРСТВО</h3>

              <form className="sidebar-form" onSubmit={handleAddReminder}>
                <div className="sidebar-field">
                  <label>Название</label>
                  <input
                    type="text"
                    placeholder="аспирин"
                    value={formData.name}
                    onChange={handleFormChange('name')}
                  />
                </div>

                <div className="sidebar-field">
                  <label>Время приёма</label>
                  <input
                    type="time"
                    value={formData.time}
                    onChange={handleFormChange('time')}
                  />
                </div>

                <div className="sidebar-field">
                  <label>Как добавлять</label>
                  <select
                    value={formData.recurrence}
                    onChange={handleFormChange('recurrence')}
                  >
                    <option value="once">Один раз</option>
                    <option value="daily">Каждый день</option>
                    <option value="every_other_day">Через день</option>
                  </select>
                </div>

                <div className="sidebar-field sidebar-row">
                  <div>
                    <label>Начало</label>
                    <input
                      type="date"
                      value={formData.dateStart}
                      onChange={handleFormChange('dateStart')}
                    />
                  </div>
                  <div>
                    <label>Окончание</label>
                    <input
                      type="date"
                      value={formData.dateEnd}
                      onChange={handleFormChange('dateEnd')}
                    />
                  </div>
                </div>

                <div className="sidebar-field">
                  <label>Вид</label>
                  <input
                    type="text"
                    placeholder="таблетка / укол / жидкость"
                    value={formData.type}
                    onChange={handleFormChange('type')}
                  />
                </div>

                <div className="sidebar-field">
                  <label>Дозировка</label>
                  <input
                    type="text"
                    placeholder="50 мг"
                    value={formData.dosage}
                    onChange={handleFormChange('dosage')}
                  />
                </div>

                <div className="sidebar-field">
                  <label>Приём</label>
                  <input
                    type="text"
                    placeholder="До еды / После еды"
                    value={formData.intake}
                    onChange={handleFormChange('intake')}
                  />
                </div>

                <div className="sidebar-field">
                  <label>Напоминание</label>
                  <input
                    type="text"
                    placeholder="За 15 минут / В момент события"
                    value={formData.reminder}
                    onChange={handleFormChange('reminder')}
                  />
                </div>

                <button
                  type="submit"
                  className="btn btn-primary sidebar-submit"
                >
                  Добавить
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  )
}

/** ---- ПРОФИЛЬ И СЕМЬЯ ---- **/
function ProfilePage() {
  const { user } = useAuth()
  return (
    <AppLayout>
      <div className="profile-page">
        <div className="profile-avatar-circle">👤</div>
        <div className="profile-login">
          {user?.username ? user.username : 'Логин'}
        </div>
        <div className="profile-buttons">
          <button className="btn btn-secondary">Настройки</button>
          <button className="btn btn-secondary">Список лекарств</button>
          <button className="btn btn-secondary">Семья</button>
        </div>
      </div>
    </AppLayout>
  )
}

function FamilyPage() {
  return (
    <AppLayout>
      <div className="family-page">
        <aside className="family-sidebar">
          <button className="family-tab active">настройки</button>
          <button className="family-tab">список лекарств</button>
          <button className="family-tab">семья</button>
        </aside>

        <section className="family-content">
          <h2>Семья</h2>
          <div className="family-search">
            <input type="text" placeholder="Поиск по логину" />
          </div>
        </section>
      </div>
    </AppLayout>
  )
}

/** ---- 404 ---- **/
function NotFoundPage() {
  return (
    <div className="not-found-page">
      <h2>Страница не найдена</h2>
      <p>
        Такой страницы нет. Вернуться на <Link to="/">экран приветствия</Link>.
      </p>
    </div>
  )
}

/** ---- КОРЕНЬ ---- **/
function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<WelcomeScreen />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        <Route
          path="/calendar"
          element={
            <ProtectedRoute>
              <CalendarPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <ProfilePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/family"
          element={
            <ProtectedRoute>
              <FamilyPage />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
