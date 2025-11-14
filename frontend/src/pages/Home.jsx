import React, { useEffect, useMemo, useState } from 'react'
import AuthForm from '../components/AuthForm'
import ChatWindow from '../components/ChatWindow'
import { api, setAuthToken } from '../services/api'

export default function Home() {
  const [user, setUser] = useState(null)
  const [token, setToken] = useState(null)
  const [messages, setMessages] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [currentStage, setCurrentStage] = useState(null)
  const [hint, setHint] = useState(null)

  useEffect(() => {
    const cached = localStorage.getItem('dream_token')
    const cachedUser = localStorage.getItem('dream_user')
    if (cached && cachedUser) {
      setToken(cached)
      setUser(JSON.parse(cachedUser))
      setAuthToken(cached)
      // Загружаем сессии после установки токена
      fetchSessions()
    }
  }, [])

  const fetchSessions = async () => {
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
      // Если ошибка 401, очищаем токен и показываем форму авторизации
      if (err.response?.status === 401) {
        setToken(null)
        setUser(null)
        setMessages([])
        setCurrentStage(null)
        setHint(null)
        setError('Сессия истекла. Пожалуйста, войдите снова.')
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
      
      // Устанавливаем токен в axios и сохраняем
      setAuthToken(token)
      localStorage.setItem('dream_user', JSON.stringify(data.user))
      
      // Загружаем сессии
      await fetchSessions()
    } catch (err) {
      console.error('Ошибка входа:', err)
      setError(err.response?.data?.detail || 'Не удалось войти. Проверьте данные и попробуйте ещё раз.')
    } finally {
      setLoading(false)
    }
  }

  const handleSend = async (text) => {
    setError(null)
    setLoading(true)
    setMessages((prev) => [...prev, { role: 'user', text, meta: 'Ты' }])
    try {
      const { data } = await api.post('/chat', { message: text })
      setMessages((prev) => [...prev, { role: 'bot', text: data.reply, meta: `ИИ Сонник · ${data.stage}` }])
      setCurrentStage(data.stage)
      setHint(data.hint)
    } catch (err) {
      console.error('Ошибка отправки сообщения:', err)
      if (err.response?.status === 401) {
        setError('Сессия истекла. Пожалуйста, войдите снова.')
        handleLogout()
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
    setMessages([])
    setCurrentStage(null)
    setHint(null)
    setError(null)
    setAuthToken(null)
  }

  const lastBotReply = useMemo(() => {
    const reversed = [...messages].reverse()
    return reversed.find((msg) => msg.role === 'bot')?.text
  }, [messages])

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
        <p className="uppercase tracking-[0.3em] text-sm text-slate-500">ИИ Сонник</p>
        <h1 className="text-4xl font-semibold text-white">Осознанные интерпретации снов</h1>
        <p className="text-slate-400">Психологическая поддержка с данными о тебе и твоих снах.</p>
      </header>

      {error && <div className="bg-red-500/10 border border-red-500/40 text-red-200 px-4 py-2 rounded-xl">{error}</div>}

      {!token ? (
        <AuthForm onSuccess={handleLogin} isLoading={loading} />
      ) : (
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
