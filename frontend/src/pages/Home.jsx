import React, { useEffect, useMemo, useState } from 'react'
import AuthForm from '../components/AuthForm'
import ChatWindow from '../components/ChatWindow'
import { api, setAuthToken } from '../services/api'

// Компонент для гостевой формы (имя и дата рождения)
function GuestProfileForm({ onSubmit, onSkip }) {
  const [form, setForm] = useState({
    name: '',
    birth_date: ''
  })
  const [errors, setErrors] = useState({})

  useEffect(() => {
    // Загружаем сохраненные данные из localStorage
    const savedName = localStorage.getItem('dream_name')
    const savedBirthDate = localStorage.getItem('dream_birth_date')
    
    if (savedName || savedBirthDate) {
      setForm({
        name: savedName || '',
        birth_date: savedBirthDate || ''
      })
    }
  }, [])

  const validate = () => {
    const newErrors = {}
    
    if (form.birth_date) {
      const birthDate = new Date(form.birth_date)
      const today = new Date()
      const age = today.getFullYear() - birthDate.getFullYear()
      
      if (birthDate > today) {
        newErrors.birth_date = 'Дата рождения не может быть в будущем'
      } else if (age > 120) {
        newErrors.birth_date = 'Проверьте дату рождения'
      }
    }
    
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm({ ...form, [name]: value })
    
    // Сохраняем в localStorage
    if (name === 'name') {
      localStorage.setItem('dream_name', value)
    } else if (name === 'birth_date') {
      localStorage.setItem('dream_birth_date', value)
    }
    
    // Очищаем ошибку при изменении
    if (errors[name]) {
      setErrors({ ...errors, [name]: '' })
    }
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (validate()) {
      onSubmit(form)
    }
  }

  return (
    <div className="bg-slate-900/70 rounded-2xl p-6 space-y-4 shadow-xl border border-slate-800 max-w-md mx-auto">
      <div className="text-center mb-4">
        <h2 className="text-2xl font-semibold text-white mb-2">Попробуй без регистрации</h2>
        <p className="text-sm text-slate-400">Укажи имя и дату рождения для персонализированного общения</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm text-slate-300 mb-1">
            Имя (необязательно)
          </label>
          <input
            name="name"
            value={form.name}
            onChange={handleChange}
            placeholder="Как к тебе обращаться?"
            className="w-full rounded-lg bg-slate-800 border border-slate-700 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-purple-500 transition-colors"
          />
        </div>

        <div>
          <label className="block text-sm text-slate-300 mb-1">
            Дата рождения (необязательно)
          </label>
          <input
            type="date"
            name="birth_date"
            value={form.birth_date}
            onChange={handleChange}
            max={new Date().toISOString().split('T')[0]}
            className={`w-full rounded-lg bg-slate-800 border px-3 py-2 focus:outline-none focus:ring-2 transition-colors ${
              errors.birth_date
                ? 'border-red-500 focus:ring-red-500'
                : 'border-slate-700 focus:ring-purple-500'
            }`}
          />
          {errors.birth_date && (
            <p className="text-red-400 text-xs mt-1">{errors.birth_date}</p>
          )}
          <p className="text-xs text-slate-500 mt-1">Используется для более точной интерпретации</p>
        </div>

        <div className="flex gap-3">
          <button
            type="submit"
            className="flex-1 bg-gradient-to-r from-purple-500 to-indigo-500 py-2 rounded-lg font-medium hover:opacity-90 transition text-white"
          >
            Начать общение
          </button>
          <button
            type="button"
            onClick={onSkip}
            className="px-4 py-2 text-slate-400 hover:text-slate-200 transition-colors underline text-sm"
          >
            Пропустить
          </button>
        </div>
      </form>
    </div>
  )
}

// Компонент для предложения регистрации
function RegistrationPrompt({ onRegister, onDismiss }) {
  return (
    <div className="bg-gradient-to-r from-purple-600/20 to-indigo-600/20 border border-purple-500/40 rounded-2xl p-6 space-y-4">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <h3 className="text-lg font-semibold text-white mb-2">💾 Сохрани свою историю</h3>
          <p className="text-slate-300 text-sm mb-4">
            Чтобы сохранить историю интерпретаций и получить персональные insights, 
            введи данные для регистрации. Это займет всего минуту!
          </p>
          <div className="flex gap-3">
            <button
              onClick={onRegister}
              className="bg-gradient-to-r from-purple-500 to-indigo-500 text-white px-6 py-2 rounded-lg font-medium hover:opacity-90 transition"
            >
              Зарегистрироваться
            </button>
            <button
              onClick={onDismiss}
              className="px-4 py-2 text-slate-400 hover:text-slate-200 transition-colors underline text-sm"
            >
              Позже
            </button>
          </div>
        </div>
        <button
          onClick={onDismiss}
          className="text-slate-400 hover:text-slate-200 transition-colors ml-4"
        >
          ✕
        </button>
      </div>
    </div>
  )
}

export default function Home() {
  const [user, setUser] = useState(null)
  const [token, setToken] = useState(null)
  const [messages, setMessages] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [currentStage, setCurrentStage] = useState(null)
  const [hint, setHint] = useState(null)
  const [isGuest, setIsGuest] = useState(false)
  const [guestSessionId, setGuestSessionId] = useState(null)
  const [guestProfile, setGuestProfile] = useState(null)
  const [showGuestForm, setShowGuestForm] = useState(false)
  const [showRegistrationPrompt, setShowRegistrationPrompt] = useState(false)
  const [showAuthForm, setShowAuthForm] = useState(false)

  // Генерируем или загружаем guest_session_id
  useEffect(() => {
    let sessionId = localStorage.getItem('dream_guest_session_id')
    if (!sessionId) {
      sessionId = `guest_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
      localStorage.setItem('dream_guest_session_id', sessionId)
    }
    setGuestSessionId(sessionId)

    // Проверяем, есть ли сохраненный профиль гостя
    const savedName = localStorage.getItem('dream_name')
    const savedBirthDate = localStorage.getItem('dream_birth_date')
    if (savedName || savedBirthDate) {
      setGuestProfile({
        name: savedName || null,
        birth_date: savedBirthDate || null
      })
    }

    // Проверяем, есть ли токен авторизации
    const cached = localStorage.getItem('dream_token')
    const cachedUser = localStorage.getItem('dream_user')
    if (cached && cachedUser) {
      setToken(cached)
      setUser(JSON.parse(cachedUser))
      setAuthToken(cached)
      setIsGuest(false)
      fetchSessions()
    } else {
      // Если нет авторизации, показываем чат в гостевом режиме
      setIsGuest(true)
    }
  }, [])

  const fetchSessions = async () => {
    if (isGuest) return // Для гостей не загружаем сессии
    
    try {
      const { data } = await api.get('/sessions')
      const mapped = data
        .slice()
        .reverse()
        .flatMap((session) => [
          { role: 'user', text: session.message, meta: 'Ты' },
          { role: 'bot', text: session.response, meta: `ИИ Сонник · ${session.mood}` }
        ])
      setMessages(mapped)
      
      // Устанавливаем текущий этап из последней сессии
      if (data.length > 0) {
        const lastSession = data[0]
        setCurrentStage(lastSession.mood || 'greeting')
      }
    } catch (err) {
      console.error('Ошибка загрузки сессий:', err)
      // Если ошибка 401, переключаемся на гостевой режим
      if (err.response?.status === 401) {
        setToken(null)
        setUser(null)
        setIsGuest(true)
        setMessages([])
        setCurrentStage(null)
        setHint(null)
        setError('Сессия истекла. Продолжаем в гостевом режиме.')
      }
    }
  }

  const handleLogin = async (form) => {
    try {
      setLoading(true)
      setError(null)
      const { data } = await api.post('/auth/login', form)
      
      // Сохраняем токен и пользователя
      const token = data.token
      setToken(token)
      setUser(data.user)
      setIsGuest(false)
      
      // Устанавливаем токен в axios и сохраняем
      setAuthToken(token)
      localStorage.setItem('dream_user', JSON.stringify(data.user))
      
      // Загружаем сессии
      await fetchSessions()
      setShowAuthForm(false)
    } catch (err) {
      console.error('Ошибка входа:', err)
      setError(err.response?.data?.detail || 'Не удалось войти. Проверьте данные и попробуйте ещё раз.')
    } finally {
      setLoading(false)
    }
  }

  const handleGuestProfileSubmit = (profile) => {
    setGuestProfile(profile)
    setShowGuestForm(false)
    // Сохраняем в localStorage
    if (profile.name) {
      localStorage.setItem('dream_name', profile.name)
    }
    if (profile.birth_date) {
      localStorage.setItem('dream_birth_date', profile.birth_date)
    }
  }

  const handleGuestSkip = () => {
    setShowGuestForm(false)
    setGuestProfile({ name: null, birth_date: null })
  }

  const handleSend = async (text) => {
    setError(null)
    setLoading(true)
    setMessages((prev) => [...prev, { role: 'user', text, meta: 'Ты' }])
    try {
      const payload = {
        message: text
      }
      
      if (isGuest) {
        payload.guest_session_id = guestSessionId
        payload.guest_profile = guestProfile
      }
      
      const { data } = await api.post('/chat', payload)
      setMessages((prev) => [...prev, { role: 'bot', text: data.reply, meta: `ИИ Сонник · ${data.stage}` }])
      setCurrentStage(data.stage)
      setHint(data.hint)
      
      // Показываем предложение регистрации после первой интерпретации
      if (isGuest && data.suggest_registration && !showRegistrationPrompt) {
        setShowRegistrationPrompt(true)
      }
    } catch (err) {
      console.error('Ошибка отправки сообщения:', err)
      if (err.response?.status === 401 && !isGuest) {
        setError('Сессия истекла. Продолжаем в гостевом режиме.')
        setIsGuest(true)
        setToken(null)
        setUser(null)
      } else {
        setError(err.response?.data?.detail || 'Сервис временно недоступен.')
      }
    } finally {
      setLoading(false)
    }
  }

  const handleAudioUpload = async (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    const base64 = await fileToBase64(file)
    const { data } = await api.post('/asr', { audio_base64: base64 })
    handleSend(data.text)
    event.target.value = ''
  }

  const handleTts = async (text) => {
    if (!text) return
    const { data } = await api.post('/tts', { text })
    const audio = new Audio(`data:audio/mp3;base64,${data.audio_base64}`)
    audio.play()
  }

  const handlePay = async () => {
    if (isGuest) {
      setError('Для поддержки проекта необходимо войти в систему.')
      setShowAuthForm(true)
      return
    }
    const amount = prompt('Сумма поддержки, ₽', '199')
    if (!amount) return
    const { data } = await api.post('/payments', { amount: Number(amount), description: 'Поддержка проекта' })
    window.open(data.payment_url, '_blank', 'noopener')
  }

  const handleLogout = () => {
    // Очищаем токен и данные пользователя
    localStorage.removeItem('dream_token')
    localStorage.removeItem('dream_user')
    // Не удаляем phone, name, birth_date - они нужны для автозаполнения формы
    setToken(null)
    setUser(null)
    setIsGuest(true)
    setMessages([])
    setCurrentStage(null)
    setHint(null)
    setError(null)
    setAuthToken(null)
  }

  const handleStartGuest = () => {
    setShowGuestForm(true)
  }

  const handleRegisterFromPrompt = () => {
    setShowRegistrationPrompt(false)
    setShowAuthForm(true)
  }

  const lastBotReply = useMemo(() => {
    const reversed = [...messages].reverse()
    return reversed.find((msg) => msg.role === 'bot')?.text
  }, [messages])

  // Определяем, что показывать
  const showChat = token || isGuest
  const showWelcome = !showChat && !showGuestForm && !showAuthForm

  return (
    <section className="max-w-5xl mx-auto py-12 px-4 space-y-8">
      <header className="text-center space-y-2 relative">
        {token && (
          <button
            onClick={handleLogout}
            className="absolute top-0 right-0 text-sm text-slate-400 hover:text-slate-200 transition-colors underline"
          >
            Выйти
          </button>
        )}
        {isGuest && !token && (
          <button
            onClick={() => setShowAuthForm(true)}
            className="absolute top-0 right-0 text-sm text-slate-400 hover:text-slate-200 transition-colors underline"
          >
            Войти
          </button>
        )}
        <p className="uppercase tracking-[0.3em] text-sm text-slate-500">ИИ Сонник</p>
        <h1 className="text-4xl font-semibold text-white">Осознанные интерпретации снов</h1>
        <p className="text-slate-400">Психологическая поддержка с данными о тебе и твоих снах.</p>
      </header>

      {error && <div className="bg-red-500/10 border border-red-500/40 text-red-200 px-4 py-2 rounded-xl">{error}</div>}

      {showRegistrationPrompt && (
        <RegistrationPrompt
          onRegister={handleRegisterFromPrompt}
          onDismiss={() => setShowRegistrationPrompt(false)}
        />
      )}

      {showWelcome && (
        <div className="space-y-4">
          <div className="bg-slate-900/70 rounded-2xl p-8 space-y-6 shadow-xl border border-slate-800 max-w-md mx-auto text-center">
            <h2 className="text-2xl font-semibold text-white mb-2">Добро пожаловать</h2>
            <p className="text-slate-400 mb-6">
              Начни интерпретацию снов прямо сейчас или войди, чтобы сохранить историю
            </p>
            <div className="space-y-3">
              <button
                onClick={handleStartGuest}
                className="w-full bg-gradient-to-r from-purple-500 to-indigo-500 py-3 rounded-lg font-medium hover:opacity-90 transition text-white"
              >
                Попробуй без регистрации
              </button>
              <button
                onClick={() => setShowAuthForm(true)}
                className="w-full bg-slate-800 border border-slate-700 py-3 rounded-lg font-medium hover:bg-slate-700 transition text-slate-200"
              >
                Войти / Зарегистрироваться
              </button>
            </div>
          </div>
        </div>
      )}

      {showGuestForm && (
        <GuestProfileForm
          onSubmit={handleGuestProfileSubmit}
          onSkip={handleGuestSkip}
        />
      )}

      {showAuthForm && (
        <AuthForm
          onSuccess={handleLogin}
          isLoading={loading}
        />
      )}

      {showChat && (
        <ChatWindow
          messages={messages}
          disabled={loading}
          onSend={handleSend}
          onUploadAudio={handleAudioUpload}
          lastBotReply={lastBotReply}
          onRequestTts={handleTts}
          onPay={handlePay}
          currentStage={currentStage}
          hint={hint}
        />
      )}
    </section>
  )
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result.split(',')[1])
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}
