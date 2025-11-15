import React, { useEffect, useMemo, useState } from 'react'
import AuthForm from '../components/AuthForm'
import ChatWindow from '../components/ChatWindow'
import { api, setAuthToken } from '../services/api'

// Компонент для гостевой формы (имя и дата рождения)
function GuestProfileForm({ onSubmit, onSkip, guestSessionId }) {
  const [form, setForm] = useState({
    name: '',
    birth_date: ''
  })
  const [errors, setErrors] = useState({})

  useEffect(() => {
    // Загружаем сохраненные данные только для текущей гостевой сессии
    if (guestSessionId) {
      const guestProfileKey = `dream_guest_profile_${guestSessionId}`
      const savedGuestProfile = localStorage.getItem(guestProfileKey)
      if (savedGuestProfile) {
        try {
          const profile = JSON.parse(savedGuestProfile)
          setForm({
            name: profile.name || '',
            birth_date: profile.birth_date || ''
          })
        } catch (e) {
          console.error('Ошибка загрузки гостевого профиля:', e)
        }
      }
    }
  }, [guestSessionId])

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
    <div className="bg-gradient-to-br from-slate-900/80 via-purple-900/30 to-slate-900/80 rounded-3xl p-8 space-y-6 shadow-2xl border border-purple-500/30 backdrop-blur-xl max-w-md mx-auto relative overflow-hidden">
      {/* Декоративные элементы */}
      <div className="absolute top-0 right-0 w-24 h-24 bg-purple-500/10 rounded-full blur-2xl" />
      <div className="absolute bottom-0 left-0 w-32 h-32 bg-indigo-500/10 rounded-full blur-2xl" />
      
      <div className="text-center mb-6 relative z-10">
        <div className="text-5xl mb-3 animate-float-slow">✨</div>
        <h2 className="text-2xl font-bold text-white mb-2 bg-gradient-to-r from-purple-200 to-indigo-200 bg-clip-text text-transparent">
          Попробуй без регистрации
        </h2>
        <p className="text-sm text-slate-300">Укажи имя и дату рождения для персонализированного общения</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5 relative z-10">
        <div>
          <label className="block text-sm text-slate-200 mb-2 font-medium">
            Имя (необязательно)
          </label>
          <input
            name="name"
            value={form.name}
            onChange={handleChange}
            placeholder="Как к тебе обращаться?"
            className="w-full rounded-xl bg-slate-800/50 border border-purple-500/30 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500/50 transition-all duration-300 text-slate-100 placeholder:text-slate-500 backdrop-blur-sm"
          />
        </div>

        <div>
          <label className="block text-sm text-slate-200 mb-2 font-medium">
            Дата рождения (необязательно)
          </label>
          <input
            type="date"
            name="birth_date"
            value={form.birth_date}
            onChange={handleChange}
            max={new Date().toISOString().split('T')[0]}
            className={`w-full rounded-xl bg-slate-800/50 border px-4 py-3 focus:outline-none focus:ring-2 transition-all duration-300 text-slate-100 backdrop-blur-sm ${
              errors.birth_date
                ? 'border-red-500/50 focus:ring-red-500/50'
                : 'border-purple-500/30 focus:ring-purple-500/50 focus:border-purple-500/50'
            }`}
          />
          {errors.birth_date && (
            <p className="text-red-400 text-xs mt-2">{errors.birth_date}</p>
          )}
          <p className="text-xs text-slate-400 mt-2">Используется для более точной интерпретации</p>
        </div>

        <div className="flex gap-3 pt-2">
          <button
            type="submit"
            className="flex-1 bg-gradient-to-r from-purple-500 via-indigo-500 to-purple-500 py-3 rounded-xl font-semibold hover:shadow-lg hover:shadow-purple-500/50 hover:scale-105 active:scale-95 transition-all duration-300 text-white"
          >
            <span className="flex items-center justify-center gap-2">
              Начать общение
              <span>✨</span>
            </span>
          </button>
          <button
            type="button"
            onClick={onSkip}
            className="px-6 py-3 text-slate-300 hover:text-white transition-all duration-300 hover:bg-purple-500/10 rounded-xl text-sm font-medium"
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
    <div className="bg-gradient-to-r from-purple-600/30 via-indigo-600/20 to-purple-600/30 border border-purple-500/50 rounded-3xl p-8 space-y-5 shadow-2xl shadow-purple-500/20 backdrop-blur-xl relative overflow-hidden animate-pulse-glow">
      {/* Декоративные элементы */}
      <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500/20 rounded-full blur-3xl" />
      <div className="absolute bottom-0 left-0 w-40 h-40 bg-indigo-500/20 rounded-full blur-3xl" />
      
      <div className="flex items-start justify-between relative z-10">
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-3">
            <span className="text-3xl animate-bounce">💾</span>
            <h3 className="text-xl font-bold text-white bg-gradient-to-r from-purple-200 to-indigo-200 bg-clip-text text-transparent">
              Сохрани свою историю
            </h3>
          </div>
          <p className="text-slate-200 text-base mb-6 leading-relaxed">
            Чтобы сохранить историю интерпретаций и получить персональные insights, 
            введи данные для регистрации. Это займет всего минуту!
          </p>
          <div className="flex gap-4">
            <button
              onClick={onRegister}
              className="bg-gradient-to-r from-purple-500 via-indigo-500 to-purple-500 text-white px-8 py-3 rounded-xl font-semibold hover:shadow-lg hover:shadow-purple-500/50 hover:scale-105 active:scale-95 transition-all duration-300"
            >
              <span className="flex items-center gap-2">
                Зарегистрироваться
                <span>✨</span>
              </span>
            </button>
            <button
              onClick={onDismiss}
              className="px-6 py-3 text-slate-300 hover:text-white transition-all duration-300 hover:bg-purple-500/10 rounded-xl text-sm font-medium"
            >
              Позже
            </button>
          </div>
        </div>
        <button
          onClick={onDismiss}
          className="text-slate-400 hover:text-white transition-all duration-300 hover:bg-purple-500/10 rounded-lg p-2 ml-4"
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
  const [guestInterpretationCount, setGuestInterpretationCount] = useState(0)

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
      
      // НЕ устанавливаем этап из последней сессии - это только для отображения истории
      // При отправке нового сообщения этап определится автоматически на основе пустой истории текущего диалога
      // Устанавливаем null, чтобы при новом сообщении этап определился заново
      setCurrentStage(null)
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
        setGuestInterpretationCount(0) // Сбрасываем счетчик при переходе в гостевой режим
        setError('Сессия истекла. Продолжаем в гостевом режиме.')
      }
    }
  }

  // Генерируем или загружаем guest_session_id
  useEffect(() => {
      // Проверяем, есть ли токен авторизации
      const cached = localStorage.getItem('dream_token')
      const cachedUser = localStorage.getItem('dream_user')
      if (cached && cachedUser) {
        // Авторизованный пользователь
        setToken(cached)
        setUser(JSON.parse(cachedUser))
        setAuthToken(cached)
        setIsGuest(false)
        fetchSessions()
        return // Не загружаем гостевые данные для авторизованных пользователей
      }
      
      // Гостевой режим
      setIsGuest(true)
      
      // Генерируем или загружаем guest_session_id
      let sessionId = localStorage.getItem('dream_guest_session_id')
      if (!sessionId) {
        // Первый вход - создаем новую гостевую сессию
        sessionId = `guest_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
        localStorage.setItem('dream_guest_session_id', sessionId)
        // При первом входе НЕ загружаем сохраненные данные из прошлой авторизации
        setGuestSessionId(sessionId)
        setGuestProfile(null)
        setGuestInterpretationCount(0) // Сбрасываем счетчик для новой сессии
        return
      }
      
      setGuestSessionId(sessionId)
      setGuestInterpretationCount(0) // Сбрасываем счетчик при загрузке сессии

      // Загружаем профиль гостя только если он был сохранен для этой гостевой сессии
      // Используем отдельный ключ для гостевого профиля
      const guestProfileKey = `dream_guest_profile_${sessionId}`
      const savedGuestProfile = localStorage.getItem(guestProfileKey)
      if (savedGuestProfile) {
        try {
          const profile = JSON.parse(savedGuestProfile)
          setGuestProfile({
            name: profile.name || null,
            birth_date: profile.birth_date || null
          })
        } catch (e) {
          console.error('Ошибка загрузки гостевого профиля:', e)
        }
      } else {
        // Если нет сохраненного гостевого профиля, не используем данные из прошлой авторизации
        setGuestProfile(null)
      }
    }, [])

  const handleLogin = async (form) => {
    try {
      setLoading(true)
      setError(null)
      
      // Добавляем guest_session_id для переноса истории, если есть
      const loginPayload = {
        ...form,
        guest_session_id: isGuest && guestSessionId ? guestSessionId : null
      }
      
      const { data } = await api.post('/auth/login', loginPayload)
      
      // Сохраняем токен и пользователя
      const token = data.token
      setToken(token)
      setUser(data.user)
      setIsGuest(false)
      
      // Устанавливаем токен в axios и сохраняем
      setAuthToken(token)
      localStorage.setItem('dream_user', JSON.stringify(data.user))
      
      // Очищаем гостевую сессию после успешного переноса
      if (guestSessionId) {
        localStorage.removeItem('dream_guest_session_id')
        const guestProfileKey = `dream_guest_profile_${guestSessionId}`
        localStorage.removeItem(guestProfileKey)
        setGuestSessionId(null)
        setGuestProfile(null)
      }
      
      // Загружаем сессии (включая перенесенные из гостевого режима)
      await fetchSessions()
      setShowAuthForm(false)
      setShowRegistrationPrompt(false) // Скрываем предложение регистрации после входа
      setGuestInterpretationCount(0) // Сбрасываем счетчик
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
    // Сохраняем гостевой профиль в localStorage с привязкой к сессии
    if (guestSessionId) {
      const guestProfileKey = `dream_guest_profile_${guestSessionId}`
      localStorage.setItem(guestProfileKey, JSON.stringify({
        name: profile.name || null,
        birth_date: profile.birth_date || null
      }))
    }
  }

  const handleGuestSkip = () => {
    setShowGuestForm(false)
    setGuestProfile(null)
    // Очищаем гостевой профиль из localStorage
    if (guestSessionId) {
      const guestProfileKey = `dream_guest_profile_${guestSessionId}`
      localStorage.removeItem(guestProfileKey)
    }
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
        // Убеждаемся, что guest_session_id всегда есть
        if (!guestSessionId) {
          // Если по какой-то причине sessionId отсутствует, создаем новый
          const newSessionId = `guest_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
          localStorage.setItem('dream_guest_session_id', newSessionId)
          setGuestSessionId(newSessionId)
          payload.guest_session_id = newSessionId
        } else {
          payload.guest_session_id = guestSessionId
        }
        // Передаем профиль только если он был задан, иначе пустой объект
        payload.guest_profile = guestProfile || { name: null, birth_date: null }
      }
      
      const { data } = await api.post('/chat', payload)
      setMessages((prev) => [...prev, { role: 'bot', text: data.reply, meta: `ИИ Сонник · ${data.stage}` }])
      setCurrentStage(data.stage)
      setHint(data.hint)
      
      // Показываем предложение регистрации после первой интерпретации (stage == "analysis")
      // и только если это первая интерпретация в гостевой сессии
      // Также проверяем, не отложено ли напоминание
      if (isGuest && data.suggest_registration && data.stage === "analysis") {
        if (guestInterpretationCount === 0) {
          setShowRegistrationPrompt(true)
          setGuestInterpretationCount(1) // Отмечаем, что уже показали предложение
        } else if (guestInterpretationCount < 0) {
          // Отрицательное значение = напомнить через N сообщений
          setGuestInterpretationCount(guestInterpretationCount + 1)
          if (guestInterpretationCount === -1) {
            // Пора напомнить
            setShowRegistrationPrompt(true)
            setGuestInterpretationCount(1)
          }
        }
      }
    } catch (err) {
      console.error('Ошибка отправки сообщения:', err)
      if (err.response?.status === 401 && !isGuest) {
        setError('Сессия истекла. Продолжаем в гостевом режиме.')
        setIsGuest(true)
        setToken(null)
        setUser(null)
        setGuestInterpretationCount(0) // Сбрасываем счетчик при переходе в гостевой режим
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
    setGuestInterpretationCount(0) // Сбрасываем счетчик интерпретаций
    setShowRegistrationPrompt(false) // Скрываем предложение регистрации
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
    <section className={`max-w-5xl mx-auto px-4 ${showChat ? 'py-6' : 'py-12'} space-y-6`}>
      <header className={`text-center space-y-4 relative ${showChat ? 'mb-4' : 'mb-8'}`}>
        {token && (
          <button
            onClick={handleLogout}
            className="absolute top-0 right-0 text-sm text-slate-300 hover:text-white transition-all duration-300 hover:scale-105 px-4 py-2 rounded-lg hover:bg-purple-500/10"
          >
            Выйти
          </button>
        )}
        {isGuest && !token && (
          <button
            onClick={() => setShowAuthForm(true)}
            className="absolute top-0 right-0 text-sm text-slate-300 hover:text-white transition-all duration-300 hover:scale-105 px-4 py-2 rounded-lg hover:bg-purple-500/10"
          >
            Войти
          </button>
        )}
        <div className="flex items-center justify-center gap-3 mb-2">
          <span className="text-4xl animate-float-slow">🌙</span>
          <p className="uppercase tracking-[0.3em] text-sm text-purple-300 font-semibold">ИИ Сонник</p>
          <span className="text-4xl animate-float-slow" style={{animationDelay: '1s'}}>✨</span>
        </div>
        <h1 className="text-5xl md:text-6xl font-bold bg-gradient-to-r from-purple-200 via-indigo-200 to-purple-200 bg-clip-text text-transparent">
          Осознанные интерпретации снов
        </h1>
        <p className="text-slate-300 text-lg font-light max-w-2xl mx-auto">
          Психологическая поддержка с данными о тебе и твоих снах
        </p>
      </header>

      {error && (
        <div className="bg-gradient-to-r from-red-500/20 via-red-600/10 to-red-500/20 border border-red-500/50 text-red-200 px-6 py-4 rounded-2xl backdrop-blur-sm shadow-lg shadow-red-500/10 flex items-center gap-3">
          <span className="text-2xl">⚠️</span>
          <p className="flex-1">{error}</p>
        </div>
      )}

      {showRegistrationPrompt && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 max-w-md w-full px-4">
          <div className="bg-gradient-to-r from-purple-600/95 via-indigo-600/95 to-purple-600/95 rounded-2xl p-5 shadow-2xl border border-purple-500/50 backdrop-blur-xl animate-slide-up">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-2xl">💾</span>
                  <p className="text-white font-semibold text-sm">Сохрани историю снов</p>
                </div>
                <p className="text-white/80 text-xs mb-3">Зарегистрируйся, чтобы не потерять интерпретации</p>
                <div className="flex gap-2">
                  <button
                    onClick={handleRegisterFromPrompt}
                    className="px-4 py-2 bg-white text-purple-600 rounded-lg font-semibold text-sm hover:bg-white/90 transition-all"
                  >
                    Регистрация
                  </button>
                  <button
                    onClick={() => {
                      setShowRegistrationPrompt(false)
                      // Напомнить через 3 сообщения
                      setGuestInterpretationCount(-3) // Отрицательное значение = напомнить через 3
                    }}
                    className="px-4 py-2 text-white/80 hover:text-white text-sm transition-all rounded-lg hover:bg-white/10"
                  >
                    Позже
                  </button>
                </div>
              </div>
              <button
                onClick={() => setShowRegistrationPrompt(false)}
                className="text-white/60 hover:text-white transition-all p-1"
              >
                ✕
              </button>
            </div>
          </div>
        </div>
      )}

      {showWelcome && (
        <div className="space-y-4">
          <div className="bg-gradient-to-br from-slate-900/80 via-purple-900/30 to-slate-900/80 rounded-3xl p-10 space-y-8 shadow-2xl border border-purple-500/30 backdrop-blur-xl max-w-lg mx-auto text-center relative overflow-hidden">
            {/* Декоративные элементы */}
            <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500/10 rounded-full blur-3xl" />
            <div className="absolute bottom-0 left-0 w-40 h-40 bg-indigo-500/10 rounded-full blur-3xl" />
            
            <div className="relative z-10">
              <div className="text-6xl mb-4 animate-float-slow">🌙</div>
              <h2 className="text-3xl font-bold text-white mb-3 bg-gradient-to-r from-purple-200 to-indigo-200 bg-clip-text text-transparent">
                Добро пожаловать
              </h2>
              <p className="text-slate-300 mb-8 text-lg leading-relaxed">
                Начни интерпретацию снов прямо сейчас или войди, чтобы сохранить историю
              </p>
              <div className="space-y-4">
                <button
                  onClick={handleStartGuest}
                  className="w-full bg-gradient-to-r from-purple-500 via-indigo-500 to-purple-500 py-4 rounded-2xl font-semibold hover:shadow-lg hover:shadow-purple-500/50 hover:scale-105 active:scale-95 transition-all duration-300 text-white text-lg"
                >
                  <span className="flex items-center justify-center gap-2">
                    Попробуй без регистрации
                    <span>✨</span>
                  </span>
                </button>
                <button
                  onClick={() => setShowAuthForm(true)}
                  className="w-full bg-slate-800/50 border-2 border-purple-500/30 py-4 rounded-2xl font-semibold hover:bg-slate-800/70 hover:border-purple-500/50 hover:scale-105 active:scale-95 transition-all duration-300 text-slate-200 text-lg backdrop-blur-sm"
                >
                  Войти / Зарегистрироваться
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showGuestForm && (
        <GuestProfileForm
          onSubmit={handleGuestProfileSubmit}
          onSkip={handleGuestSkip}
          guestSessionId={guestSessionId}
        />
      )}

      {showAuthForm && (
        <AuthForm
          onSuccess={handleLogin}
          isLoading={loading}
        />
      )}

      {showChat && (
        <div className="h-[calc(100vh-10rem)] min-h-[600px] max-h-[800px]">
          {/* Индикатор использования истории для авторизованных пользователей */}
          {!isGuest && user && messages.length > 0 && (
            <div className="mb-4 text-xs text-slate-400 flex items-center gap-2 justify-center">
              <span>💾</span>
              <span>Ассистент помнит твои предыдущие сны для более точной интерпретации</span>
            </div>
          )}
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
            sessionCount={user ? messages.length / 2 : 0}
          />
        </div>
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
