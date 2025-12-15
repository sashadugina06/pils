import { useEffect, useMemo, useState } from 'react'
import {
  BrowserRouter,
  Routes,
  Route,
  Link,
  NavLink,
  useNavigate,
} from 'react-router-dom'
import { FaCheck, FaTimes, FaEdit } from 'react-icons/fa'
import './App.css'
import { useAuth } from './auth/AuthContext'
import { ProtectedRoute } from './auth/ProtectedRoute'
import { apiService } from './services/api'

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
    // Добавляем поле status если его нет
    return Array.isArray(parsed) ? parsed.map(event => ({
      ...event,
      status: event.status || 'pending' // pending, taken, missed
    })) : []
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
      <main className="auth-main">{children}</main>
    </div>
  )
}

function AppLayout({ children }) {
  const navigate = useNavigate()
  
  return (
    <div className="page-root">
      <header className="topbar">
        <Link to="/calendar" className="topbar-logo">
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
            to="/settings"
            className={({ isActive }) =>
              isActive ? 'topbar-link topbar-link-active' : 'topbar-link'
            }
          >
            настройки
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

/** ---- MODAL (ОБНОВЛЕННЫЙ С РЕДАКТИРОВАНИЕМ) ---- **/
function EventModal({ eventItem, onClose, onDelete, onUpdateStatus, onEdit }) {
  const [isEditing, setIsEditing] = useState(false)
  const [editForm, setEditForm] = useState({
    name: '',
    time: '',
    type: '',
    dosage: '',
    intake: '',
    reminder: '',
    recurrence: '',
    dateStart: '',
    dateEnd: ''
  })

  useEffect(() => {
    if (eventItem) {
      setEditForm({
        name: eventItem.name || '',
        time: eventItem.time || '',
        type: eventItem.meta?.type || '',
        dosage: eventItem.meta?.dosage || '',
        intake: eventItem.meta?.intake || '',
        reminder: eventItem.meta?.reminder || '',
        recurrence: eventItem.meta?.recurrence || 'once',
        dateStart: eventItem.date || eventItem.meta?.dateStart || '',
        dateEnd: eventItem.meta?.dateEnd || ''
      })
    }
  }, [eventItem])

  if (!eventItem) return null

  const { name, time, date, meta, status } = eventItem

  const stop = (e) => e.stopPropagation()

  const handleEditSubmit = () => {
    // Если изменилась дата начала или окончания, нужно пересоздать события
    const updatedEvent = {
      ...eventItem,
      name: editForm.name,
      time: editForm.time,
      date: editForm.dateStart || eventItem.date, // Обновляем дату события
      meta: {
        ...eventItem.meta,
        type: editForm.type,
        dosage: editForm.dosage,
        intake: editForm.intake,
        reminder: editForm.reminder,
        recurrence: editForm.recurrence,
        dateStart: editForm.dateStart,
        dateEnd: editForm.dateEnd
      }
    }
    onEdit(updatedEvent)
    setIsEditing(false)
  }

  const reminderOptions = [
    { value: '', label: 'Выберите время напоминания' },
    { value: 'За 15 минут', label: 'За 15 минут до приёма' },
    { value: 'За 30 минут', label: 'За 30 минут до приёма' },
    { value: 'За 1 час', label: 'За 1 час до приёма' },
    { value: 'За 2 часа', label: 'За 2 часа до приёма' },
    { value: 'В момент события', label: 'В момент события' },
    { value: 'Не напоминать', label: 'Не напоминать' }
  ]

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card" onClick={stop} style={{ maxWidth: '500px', maxHeight: '90vh', overflowY: 'auto' }}>
        <div className="modal-header">
          <div className="modal-title">
            Напоминание
            <button 
              className="modal-edit-btn" 
              onClick={() => setIsEditing(!isEditing)}
              title="Редактировать"
            >
              <FaEdit />
            </button>
          </div>
          <button className="modal-close" onClick={onClose} type="button">
            ×
          </button>
        </div>

        {!isEditing ? (
          <div className="modal-body">
            <div className="modal-row">
              <span className="modal-label">Статус:</span>
              <span className="modal-value">
                {status === 'taken' ? '✅ Принято' : 
                 status === 'missed' ? '❌ Пропущено' : '⏳ Ожидает'}
              </span>
            </div>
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

            <div className="modal-actions">
              <div style={{ display: 'flex', gap: '8px', marginBottom: '12px', flexWrap: 'wrap' }}>
                <button 
                  className={`status-btn ${status === 'taken' ? 'taken' : ''}`}
                  onClick={() => onUpdateStatus(eventItem.id, 'taken')}
                >
                  <FaCheck /> Принято
                </button>
                <button 
                  className={`status-btn ${status === 'missed' ? 'missed' : ''}`}
                  onClick={() => onUpdateStatus(eventItem.id, 'missed')}
                >
                  <FaTimes /> Пропущено
                </button>
                <button 
                  className="status-btn"
                  onClick={() => onUpdateStatus(eventItem.id, 'pending')}
                >
                  Сбросить
                </button>
              </div>
              
              <div style={{ display: 'flex', gap: '10px', justifyContent: 'space-between', width: '100%' }}>
                <button className="btn btn-secondary" onClick={onClose} type="button">
                  Закрыть
                </button>
                <button className="btn btn-primary" onClick={onDelete} type="button">
                  Удалить
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="modal-body">
            <div className="edit-form-field">
              <label>Название лекарства</label>
              <input
                type="text"
                value={editForm.name}
                onChange={(e) => setEditForm({...editForm, name: e.target.value})}
              />
            </div>

            <div className="edit-form-field">
              <label>Дата приёма</label>
              <input
                type="date"
                value={editForm.dateStart}
                onChange={(e) => setEditForm({...editForm, dateStart: e.target.value})}
              />
            </div>

            <div className="edit-form-field">
              <label>Время приёма</label>
              <input
                type="time"
                value={editForm.time}
                onChange={(e) => setEditForm({...editForm, time: e.target.value})}
              />
            </div>

            <div className="edit-form-field">
              <label>Вид лекарства</label>
              <input
                type="text"
                value={editForm.type}
                onChange={(e) => setEditForm({...editForm, type: e.target.value})}
                placeholder="таблетка / укол / жидкость"
              />
            </div>

            <div className="edit-form-field">
              <label>Дозировка</label>
              <input
                type="text"
                value={editForm.dosage}
                onChange={(e) => setEditForm({...editForm, dosage: e.target.value})}
                placeholder="50 мг"
              />
            </div>

            <div className="edit-form-field">
              <label>Приём</label>
              <input
                type="text"
                value={editForm.intake}
                onChange={(e) => setEditForm({...editForm, intake: e.target.value})}
                placeholder="До еды / После еды"
              />
            </div>

            <div className="edit-form-field">
              <label>Напоминание</label>
              <select
                value={editForm.reminder}
                onChange={(e) => setEditForm({...editForm, reminder: e.target.value})}
              >
                {reminderOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="edit-form-field">
              <label>Повтор</label>
              <select
                value={editForm.recurrence}
                onChange={(e) => setEditForm({...editForm, recurrence: e.target.value})}
              >
                <option value="once">Один раз</option>
                <option value="daily">Каждый день</option>
                <option value="every_other_day">Через день</option>
              </select>
            </div>

            {editForm.recurrence !== 'once' && (
              <div className="edit-form-field">
                <label>Дата окончания курса</label>
                <input
                  type="date"
                  value={editForm.dateEnd}
                  onChange={(e) => setEditForm({...editForm, dateEnd: e.target.value})}
                />
              </div>
            )}

            <div className="edit-form-actions">
              <button className="btn btn-secondary" onClick={() => setIsEditing(false)} type="button">
                Отмена
              </button>
              <button className="btn btn-primary" onClick={handleEditSubmit} type="button">
                Сохранить
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

/** ---- КАЛЕНДАРЬ (ОБНОВЛЕННЫЙ) ---- **/
function CalendarPage() {
  const { user } = useAuth()
  const [currentDate, setCurrentDate] = useState(() => startOfMonth(new Date()))
  const [isFormOpen, setIsFormOpen] = useState(false)

  // состояние: события + сохранение
  const [events, setEvents] = useState(() => loadEventsFromStorage())
  const [isLoading, setIsLoading] = useState(false)
  const [useBackend, setUseBackend] = useState(false) // Флаг для переключения между localStorage и API

  // Загрузка данных с бекенда при монтировании
  useEffect(() => {
    const loadFromBackend = async () => {
      try {
        setIsLoading(true)
        const backendEvents = await apiService.getReminders()
        if (backendEvents && backendEvents.length > 0) {
          // Конвертируем формат бекенда в формат фронтенда
          const convertedEvents = backendEvents.map(reminder => ({
            id: String(reminder.id),
            seriesId: reminder.id,
            date: reminder.date,
            name: reminder.name,
            time: reminder.time,
            status: reminder.status || 'pending',
            meta: {
              type: reminder.type,
              dosage: reminder.dosage,
              intake: reminder.intake,
              reminder: reminder.reminder,
              recurrence: reminder.daysPattern || 'once',
              dateStart: reminder.date,
              dateEnd: reminder.dateEnd,
            },
          }))
          setEvents(convertedEvents)
          setUseBackend(true)
        }
      } catch (error) {
        console.error('Ошибка загрузки с бекенда:', error)
        // Если ошибка, используем localStorage
        setUseBackend(false)
      } finally {
        setIsLoading(false)
      }
    }
    
    loadFromBackend()
  }, [])

  // Сохранение в localStorage (для совместимости)
  useEffect(() => {
    if (!useBackend) {
      saveEventsToStorage(events)
    }
  }, [events, useBackend])

  // модалка
  const [selectedEvent, setSelectedEvent] = useState(null)

  const todayYmd = toYmd(new Date())

  // Опции для напоминаний
  const reminderOptions = [
    { value: '', label: 'Выберите время напоминания' },
    { value: 'За 15 минут', label: 'За 15 минут до приёма' },
    { value: 'За 30 минут', label: 'За 30 минут до приёма' },
    { value: 'За 1 час', label: 'За 1 час до приёма' },
    { value: 'За 2 часа', label: 'За 2 часа до приёма' },
    { value: 'В момент события', label: 'В момент события' },
    { value: 'Не напоминать', label: 'Не напоминать' }
  ]

  const [formData, setFormData] = useState({
    name: '',
    time: '08:30',
    dateStart: todayYmd,
    dateEnd: '',
    type: '',
    dosage: '',
    intake: '',
    reminder: '',
    recurrence: 'once',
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

  const handleAddReminder = async (event) => {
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
      status: 'pending',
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

    // Сохранение на бекенд
    if (useBackend) {
      try {
        // Получаем email пользователя
        const userEmail = user?.email || null
        
        // Создаём каждое событие на бекенде
        for (const eventItem of newEvents) {
          await apiService.createReminder({
            name: eventItem.name,
            date: eventItem.date,
            time: eventItem.time,
            type: eventItem.meta.type,
            dosage: eventItem.meta.dosage,
            intake: eventItem.meta.intake,
            reminder: eventItem.meta.reminder,
            daysPattern: eventItem.meta.recurrence,
            dateEnd: eventItem.meta.dateEnd,
            userEmail: userEmail, // Отправляем email пользователя для автоматических уведомлений
          })
        }
      } catch (error) {
        console.error('Ошибка сохранения на бекенд:', error)
        alert('Ошибка при сохранении на сервер')
      }
    }

    setFormData((prev) => ({
      ...prev,
      name: '',
      dosage: '',
      intake: '',
      reminder: '',
    }))
  }

  const deleteEventById = async (eventId) => {
    setEvents((prev) => prev.filter((e) => e.id !== eventId))
    
    // Удаление на бекенде
    if (useBackend) {
      try {
        const numericId = Number(eventId.split('-')[0]) || Number(eventId)
        await apiService.deleteReminder(numericId)
      } catch (error) {
        console.error('Ошибка удаления на бекенде:', error)
      }
    }
  }

  const updateEventStatus = async (eventId, newStatus) => {
    setEvents(prev => prev.map(event => 
      event.id === eventId ? { ...event, status: newStatus } : event
    ))
    // Обновляем выбранное событие в модалке сразу
    if (selectedEvent && selectedEvent.id === eventId) {
      setSelectedEvent(prev => ({ ...prev, status: newStatus }))
    }
    
    // Обновление на бекенде
    if (useBackend) {
      try {
        const numericId = Number(eventId.split('-')[0]) || Number(eventId)
        await apiService.updateReminderStatus(numericId, newStatus)
      } catch (error) {
        console.error('Ошибка обновления статуса на бекенде:', error)
      }
    }
  }

  const updateEvent = async (updatedEvent) => {
    setEvents(prev => prev.map(event => 
      event.id === updatedEvent.id ? updatedEvent : event
    ))
    
    // Обновление на бекенде
    if (useBackend) {
      try {
        const numericId = Number(updatedEvent.id.split('-')[0]) || Number(updatedEvent.id)
        await apiService.updateReminder(numericId, {
          name: updatedEvent.name,
          date: updatedEvent.date,
          time: updatedEvent.time,
          type: updatedEvent.meta?.type,
          dosage: updatedEvent.meta?.dosage,
          intake: updatedEvent.meta?.intake,
          reminder: updatedEvent.meta?.reminder,
          daysPattern: updatedEvent.meta?.recurrence,
          dateEnd: updatedEvent.meta?.dateEnd,
        })
      } catch (error) {
        console.error('Ошибка обновления на бекенде:', error)
        alert('Ошибка при обновлении на сервере')
      }
    }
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

  const handleUpdateStatus = (eventId, status) => {
    updateEventStatus(eventId, status)
  }

  const handleEditEvent = (updatedEvent) => {
    updateEvent(updatedEvent)
  }

  return (
    <AppLayout>
      <EventModal
        eventItem={selectedEvent}
        onClose={closeModal}
        onDelete={handleDeleteFromModal}
        onUpdateStatus={handleUpdateStatus}
        onEdit={handleEditEvent}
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

                <div className="calendar-events-container">
                  {eventsByDay(day).map((ev) => (
                    <button
                      key={ev.id}
                      className="calendar-event calendar-event-btn"
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        openModal(ev)
                      }}
                      title="Открыть детали"
                      style={{
                        backgroundColor: 
                          ev.status === 'taken' ? '#10b981' :
                          ev.status === 'missed' ? '#ef4444' : 
                          '#2b61ff',
                        marginBottom: '4px',
                        width: '100%',
                        display: 'block'
                      }}
                    >
                      <span className="calendar-event-text">
                        {ev.name} · {ev.time}
                      </span>
                    </button>
                  ))}
                </div>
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
                  <select
                    value={formData.reminder}
                    onChange={handleFormChange('reminder')}
                  >
                    {reminderOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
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
  const navigate = useNavigate()
  
  return (
    <AppLayout>
      <div className="profile-page">
        <div className="profile-avatar-circle">👤</div>
        <div className="profile-login">
          {user?.username ? user.username : 'Логин'}
        </div>
        <div className="profile-buttons">
          <button 
            className="btn btn-secondary"
            onClick={() => navigate('/settings')}
          >
            Настройки
          </button>
          <button 
            className="btn btn-secondary"
            onClick={() => navigate('/medications')}
          >
            Список лекарств
          </button>
        </div>
      </div>
    </AppLayout>
  )
}

function SettingsPage() {
  const { user, setUser } = useAuth()
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [userEmail, setUserEmail] = useState(user?.email || '')
  const [username, setUsername] = useState(user?.username || '')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const handleChangePassword = async (event) => {
    event.preventDefault()
    setError('')
    setSuccess('')

    if (!currentPassword || !newPassword || !confirmPassword) {
      setError('Заполните все поля')
      return
    }

    if (newPassword.length < 4) {
      setError('Новый пароль должен быть минимум 4 символа')
      return
    }

    if (newPassword !== confirmPassword) {
      setError('Новые пароли не совпадают')
      return
    }

    // Здесь будет запрос к бэкенду, пока просто имитация
    try {
      // await changePassword({ currentPassword, newPassword })
      setSuccess('Пароль успешно изменён')
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
    } catch (e) {
      setError(e?.message || 'Ошибка при изменении пароля')
    }
  }

  const handleSaveEmail = () => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (userEmail && !emailRegex.test(userEmail)) {
      setError('Некорректный формат email')
      return
    }
    
    // Сохраняем email в контексте пользователя
    if (setUser) {
      setUser({ ...user, email: userEmail })
    }
    
    // Сохраняем в localStorage
    const USER_EMAIL_KEY = 'pils_user_email'
    if (userEmail) {
      localStorage.setItem(USER_EMAIL_KEY, JSON.stringify(userEmail))
    } else {
      localStorage.removeItem(USER_EMAIL_KEY)
    }
    
    setSuccess('Email сохранён. Уведомления будут отправляться на этот адрес.')
    setTimeout(() => setSuccess(''), 3000)
  }

  const handleSaveUsername = () => {
    if (!username || username.trim().length < 3) {
      setError('Логин должен быть минимум 3 символа')
      return
    }
    
    // Сохраняем логин в контексте пользователя
    if (setUser) {
      setUser({ ...user, username: username.trim() })
    }
    
    // Обновляем в localStorage
    const STORAGE_KEY = 'pils_auth'
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw)
        parsed.user = { ...parsed.user, username: username.trim() }
        localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed))
      }
    } catch (e) {
      console.warn('Failed to update username in localStorage', e)
    }
    
    setSuccess('Логин успешно изменён')
    setTimeout(() => setSuccess(''), 3000)
  }

  return (
    <AppLayout>
      <div className="settings-page">
        <h2 className="settings-title">Настройки</h2>
        
        <div className="settings-section">
          <h3 className="settings-section-title">Изменить логин</h3>
          <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Введите новый логин"
              style={{
                flex: 1,
                padding: '8px 12px',
                borderRadius: '6px',
                border: '1px solid var(--border-subtle)',
                backgroundColor: 'transparent',
                color: 'var(--text-main)',
                fontSize: '14px'
              }}
            />
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleSaveUsername}
            >
              Сохранить
            </button>
          </div>
          {username && (
            <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              Текущий логин: <strong>{username}</strong>
            </p>
          )}
        </div>
        
        <div className="settings-section">
          <h3 className="settings-section-title">Email для уведомлений</h3>
          <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '12px' }}>
            Укажите ваш email адрес для получения автоматических напоминаний о приёме лекарств
          </p>
          <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
            <input
              type="email"
              value={userEmail}
              onChange={(e) => setUserEmail(e.target.value)}
              placeholder="your-email@example.com"
              style={{
                flex: 1,
                padding: '8px 12px',
                borderRadius: '6px',
                border: '1px solid var(--border-subtle)',
                backgroundColor: 'transparent',
                color: 'var(--text-main)',
                fontSize: '14px'
              }}
            />
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleSaveEmail}
            >
              Сохранить
            </button>
          </div>
          {userEmail && (
            <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              Текущий email: <strong>{userEmail}</strong>
            </p>
          )}
        </div>
        
        <div className="settings-section">
          <h3 className="settings-section-title">Изменить пароль</h3>
          
          <form className="settings-form" onSubmit={handleChangePassword}>
            <div className="auth-field">
              <label htmlFor="current-password">Текущий пароль</label>
              <input
                id="current-password"
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
              />
            </div>

            <div className="auth-field">
              <label htmlFor="new-password">Новый пароль</label>
              <input
                id="new-password"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </div>

            <div className="auth-field">
              <label htmlFor="confirm-password">Подтвердите новый пароль</label>
              <input
                id="confirm-password"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </div>

            {error && <div className="auth-error">{error}</div>}
            {success && <div className="auth-success">{success}</div>}

            <button type="submit" className="btn btn-primary auth-submit">
              Изменить пароль
            </button>
          </form>
        </div>
      </div>
    </AppLayout>
  )
}

function MedicationsPage() {
  const [events, setEvents] = useState(() => loadEventsFromStorage())

  // Группируем события по названию лекарства
  const medicationsMap = useMemo(() => {
    const map = new Map()
    
    events.forEach((event) => {
      const key = event.name
      if (!map.has(key)) {
        map.set(key, {
          name: event.name,
          events: [],
          meta: event.meta || {},
        })
      }
      map.get(key).events.push(event)
    })
    
    return map
  }, [events])

  const medications = Array.from(medicationsMap.values())

  const handleExportPDF = () => {
    import('jspdf').then(({ jsPDF }) => {
      import('jspdf-autotable').then(({ default: autoTable }) => {
        const doc = new jsPDF('l', 'mm', 'a4') // landscape orientation
        
        // Функция для правильной обработки кириллицы
        // jsPDF 3.x поддерживает UTF-8, но нужно правильно обрабатывать текст
        const processText = (text) => {
          if (!text || text === '-') return '-'
          // Убеждаемся, что текст - это строка и правильно закодирован
          const str = String(text)
          // Удаляем невидимые символы и нормализуем
          return str.normalize('NFKC').trim()
        }
        
        // Заголовок
        doc.setFontSize(16)
        doc.text(processText('Список лекарств'), 14, 20, { encoding: 'UTF8' })
        doc.setFontSize(10)
        const dateStr = new Date().toLocaleDateString('ru-RU')
        doc.text(processText(`Сгенерировано: ${dateStr}`), 14, 28, { encoding: 'UTF8' })
        
        if (medications.length === 0) {
          doc.setFontSize(12)
          doc.text(processText('Лекарства не добавлены'), 14, 40, { encoding: 'UTF8' })
          doc.save('список-лекарств.pdf')
          return
        }
        
        // Подготовка данных для таблицы
        const tableData = medications.map((med, index) => {
          const meta = med.events[0]?.meta || {}
          const times = [...new Set(med.events.map(e => e.time).filter(Boolean))]
          
          const recurrenceText = 
            meta.recurrence === 'daily' ? 'Каждый день' :
            meta.recurrence === 'every_other_day' ? 'Через день' :
            'Один раз'
          
          return [
            String(index + 1),
            processText(med.name),
            processText(meta.type),
            processText(meta.dosage),
            processText(meta.intake),
            processText(times.join(', ')),
            processText(recurrenceText),
            processText(meta.dateStart),
            processText(meta.dateEnd)
          ]
        })
        
        // Заголовки таблицы
        const tableHead = [
          ['№', 'Название', 'Вид', 'Дозировка', 'Приём', 'Время', 'Повтор', 'Начало', 'Окончание']
        ]
        
        // Создание таблицы с правильной обработкой кириллицы
        autoTable(doc, {
          head: tableHead,
          body: tableData,
          startY: 35,
          theme: 'grid',
          styles: {
            fontSize: 8,
            cellPadding: 2,
            font: 'helvetica',
            overflow: 'linebreak',
            cellWidth: 'wrap',
            halign: 'left',
            valign: 'middle',
          },
          headStyles: {
            fillColor: [41, 97, 255],
            textColor: 255,
            fontSize: 9,
            fontStyle: 'bold',
            font: 'helvetica',
            halign: 'center',
          },
          alternateRowStyles: {
            fillColor: [245, 245, 245],
          },
          margin: { left: 10, right: 10 },
          columnStyles: {
            0: { cellWidth: 15, halign: 'center' },
            1: { cellWidth: 40 },
            2: { cellWidth: 30 },
            3: { cellWidth: 30 },
            4: { cellWidth: 30 },
            5: { cellWidth: 35 },
            6: { cellWidth: 35 },
            7: { cellWidth: 35 },
            8: { cellWidth: 35 },
          },
          didParseCell: function (data) {
            // Правильная обработка текста в ячейках с поддержкой кириллицы
            if (data.cell && data.cell.text !== undefined) {
              data.cell.text = processText(data.cell.text)
            }
          },
          didDrawCell: function (data) {
            // Дополнительная обработка при отрисовке ячеек
            if (data.cell && data.cell.text) {
              // Убеждаемся, что текст правильно обработан
              const text = String(data.cell.text)
              if (text && text.length > 0) {
                // jsPDF 3.x должен правильно обработать UTF-8
                data.cell.text = text
              }
            }
          },
        })
        
        doc.save('список-лекарств.pdf')
      })
    }).catch((error) => {
      console.error('Ошибка при экспорте PDF:', error)
      alert('Ошибка при создании PDF файла: ' + error.message)
    })
  }

  return (
    <AppLayout>
      <div className="medications-page">
        <div className="medications-header">
          <h2 className="medications-title">Список лекарств</h2>
          <button 
            className="btn btn-primary"
            onClick={handleExportPDF}
            disabled={medications.length === 0}
          >
            Экспорт в PDF
          </button>
        </div>

        {medications.length === 0 ? (
          <div className="medications-empty">
            <p>Лекарства не добавлены</p>
            <Link to="/calendar" className="btn btn-secondary">
              Добавить лекарство
            </Link>
          </div>
        ) : (
          <div className="medications-list">
            {medications.map((med, index) => {
              const meta = med.events[0]?.meta || {}
              const times = [...new Set(med.events.map(e => e.time).filter(Boolean))]
              
              return (
                <div key={index} className="medication-card">
                  <h3 className="medication-name">{med.name}</h3>
                  
                  <div className="medication-details">
                    {meta.type && (
                      <div className="medication-detail">
                        <span className="medication-label">Вид:</span>
                        <span className="medication-value">{meta.type}</span>
                      </div>
                    )}
                    
                    {meta.dosage && (
                      <div className="medication-detail">
                        <span className="medication-label">Дозировка:</span>
                        <span className="medication-value">{meta.dosage}</span>
                      </div>
                    )}
                    
                    {meta.intake && (
                      <div className="medication-detail">
                        <span className="medication-label">Приём:</span>
                        <span className="medication-value">{meta.intake}</span>
                      </div>
                    )}
                    
                    {meta.reminder && (
                      <div className="medication-detail">
                        <span className="medication-label">Напоминание:</span>
                        <span className="medication-value">{meta.reminder}</span>
                      </div>
                    )}
                    
                    {times.length > 0 && (
                      <div className="medication-detail">
                        <span className="medication-label">Время приёма:</span>
                        <span className="medication-value">{times.join(', ')}</span>
                      </div>
                    )}
                    
                    {meta.dateStart && (
                      <div className="medication-detail">
                        <span className="medication-label">Начало курса:</span>
                        <span className="medication-value">{meta.dateStart}</span>
                      </div>
                    )}
                    
                    {meta.dateEnd && (
                      <div className="medication-detail">
                        <span className="medication-label">Окончание курса:</span>
                        <span className="medication-value">{meta.dateEnd}</span>
                      </div>
                    )}
                    
                    {meta.recurrence && (
                      <div className="medication-detail">
                        <span className="medication-label">Повтор:</span>
                        <span className="medication-value">
                          {meta.recurrence === 'daily' ? 'Каждый день' :
                           meta.recurrence === 'every_other_day' ? 'Через день' :
                           'Один раз'}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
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
          path="/settings"
          element={
            <ProtectedRoute>
              <SettingsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/medications"
          element={
            <ProtectedRoute>
              <MedicationsPage />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App