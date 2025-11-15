import React, { useRef, useMemo } from 'react'

function DialogProgress({ currentStage }) {
  const stages = ['greeting', 'exploration', 'analysis', 'closing', 'dynamic']
  const stageNames = {
    greeting: 'Начало разговора',
    exploration: 'Сбор информации',
    analysis: 'Интерпретация',
    closing: 'Завершение',
    dynamic: 'Общение'
  }
  
  const stageIcons = {
    greeting: '✨',
    exploration: '🔍',
    analysis: '💭',
    closing: '🌟',
    dynamic: '💬'
  }
  
  // Для динамического режима показываем упрощенный индикатор
  if (currentStage === 'dynamic') {
    return (
      <div className="mb-6 pb-4 border-b border-purple-500/30 relative">
        <div className="flex items-center justify-center gap-2 text-sm text-slate-400">
          <span className="animate-pulse">●</span>
          <span>Ассистент адаптируется к твоему темпу</span>
        </div>
      </div>
    )
  }
  
  const currentIndex = stages.indexOf(currentStage)
  
  return (
    <div className="mb-6 pb-4 border-b border-purple-500/30 relative">
      <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-purple-500/50 to-transparent" />
      <div className="flex gap-2 mb-3">
        {stages.map((stage, idx) => (
          <div key={stage} className="flex-1 relative">
            <div className={`h-1.5 rounded-full transition-all duration-500 ${
              idx < currentIndex 
                ? 'bg-gradient-to-r from-purple-400 to-indigo-400 shadow-lg shadow-purple-500/50' :
              idx === currentIndex 
                ? 'bg-gradient-to-r from-purple-500 to-indigo-500 shadow-lg shadow-purple-500/70 animate-pulse-glow' : 
                'bg-slate-700/50'
            }`} />
            {idx === currentIndex && (
              <div className="absolute -top-1 left-1/2 -translate-x-1/2 text-lg animate-bounce">
                {stageIcons[stage]}
              </div>
            )}
          </div>
        ))}
      </div>
      <p className="text-xs text-slate-300 text-center font-medium tracking-wide relative z-10">
        {stageIcons[currentStage]} {stageNames[currentStage] || 'Начало'}
      </p>
    </div>
  )
}

function SmartHints({ hint, messageCount }) {
  if (!hint || messageCount === 0) return null
  
  return (
    <div className="bg-gradient-to-r from-purple-500/10 via-indigo-500/10 to-purple-500/10 rounded-xl p-4 mt-2 text-sm text-slate-200 border border-purple-500/30 backdrop-blur-sm shadow-lg shadow-purple-500/10 animate-pulse-glow">
      <div className="flex items-start gap-3">
        <span className="text-2xl animate-bounce">💡</span>
        <p className="flex-1 leading-relaxed">{hint}</p>
      </div>
    </div>
  )
}

function TypingIndicator() {
  return (
    <div className="flex justify-start">
      <div className="bg-gradient-to-r from-indigo-600 via-purple-600 to-indigo-600 rounded-2xl px-5 py-3 shadow-lg shadow-purple-500/30 backdrop-blur-sm">
        <div className="flex gap-2 items-center">
          <span className="text-white/80 text-sm mr-2">Думаю</span>
          <div className="flex gap-1.5">
            <div className="w-2 h-2 bg-white rounded-full animate-bounce" style={{animationDelay: '0ms'}} />
            <div className="w-2 h-2 bg-white rounded-full animate-bounce" style={{animationDelay: '150ms'}} />
            <div className="w-2 h-2 bg-white rounded-full animate-bounce" style={{animationDelay: '300ms'}} />
          </div>
        </div>
      </div>
    </div>
  )
}

export default function ChatWindow({
  messages,
  onSend,
  disabled,
  onUploadAudio,
  lastBotReply,
  onRequestTts,
  onPay,
  currentStage,
  hint,
  sessionCount = 0
}) {
  const inputRef = useRef()
  const messagesEndRef = useRef(null)

  // Автоскролл к новым сообщениям
  React.useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, disabled])

  const handleSubmit = (e) => {
    e.preventDefault()
    const text = inputRef.current.value.trim()
    if (!text) return
    
    // Валидация длины сообщения
    if (text.length > 2000) {
      alert('Сообщение слишком длинное (максимум 2000 символов). Попробуй разбить на части.')
      return
    }
    
    if (text.length > 500) {
      const confirmed = window.confirm(
        'Сообщение довольно длинное. Ассистент может обрабатывать его дольше. Продолжить?'
      )
      if (!confirmed) return
    }
    
    onSend(text)
    inputRef.current.value = ''
  }

  const currentStageValue = useMemo(() => {
    if (currentStage) return currentStage
    // Определяем этап из последнего сообщения бота
    const lastBotMsg = [...messages].reverse().find(m => m.role === 'bot')
    if (lastBotMsg && lastBotMsg.meta) {
      const meta = lastBotMsg.meta.toLowerCase()
      if (meta.includes('greeting')) return 'greeting'
      if (meta.includes('exploration')) return 'exploration'
      if (meta.includes('analysis')) return 'analysis'
      if (meta.includes('closing')) return 'closing'
    }
    return messages.length === 0 ? 'greeting' : 'exploration'
  }, [messages, currentStage])

  return (
    <div className="flex flex-col h-full bg-gradient-to-br from-slate-900/60 via-purple-900/20 to-slate-900/60 rounded-3xl border border-purple-500/30 backdrop-blur-xl p-6 shadow-2xl shadow-purple-500/10">
      {messages.length > 0 && <DialogProgress currentStage={currentStageValue} />}
      
      <div className="flex-1 overflow-y-auto space-y-4 pr-2 min-h-0 chat-messages-scrollbar">
        {messages.map((msg, idx) => (
          <div 
            key={idx} 
            className={`flex ${msg.role === 'bot' ? 'justify-start' : 'justify-end'} animate-fade-in`}
            style={{ animationDelay: `${idx * 0.1}s` }}
          >
            <div
              className={`rounded-2xl px-5 py-4 max-w-[80%] shadow-lg transition-all duration-300 group ${
                msg.role === 'bot'
                  ? 'bg-gradient-to-br from-indigo-600 via-purple-600 to-indigo-600 text-white shadow-purple-500/30 hover:shadow-purple-500/50'
                  : 'bg-gradient-to-br from-slate-800/90 to-slate-700/90 text-slate-100 border border-slate-600/50 backdrop-blur-sm'
              }`}
            >
              <p className={`text-xs mb-2 font-medium ${
                msg.role === 'bot' ? 'text-white/70' : 'text-slate-400'
              }`}>
                {msg.meta}
              </p>
              <p className="leading-relaxed whitespace-pre-wrap">{msg.text}</p>
              {msg.role === 'bot' && (
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(msg.text)
                    // Можно добавить toast уведомление
                  }}
                  className="mt-2 text-xs text-white/60 hover:text-white/90 transition-opacity opacity-0 group-hover:opacity-100"
                  title="Копировать ответ"
                >
                  📋 Копировать
                </button>
              )}
            </div>
          </div>
        ))}
        {disabled && <TypingIndicator />}
        <div ref={messagesEndRef} />
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center space-y-4">
            <div className="text-6xl animate-float-slow">🌙</div>
            <p className="text-slate-400 text-lg font-light">
              Поделись сном — я подскажу, что он может значить.
            </p>
            <div className="flex gap-2 mt-4">
              <span className="text-2xl animate-bounce" style={{animationDelay: '0s'}}>✨</span>
              <span className="text-2xl animate-bounce" style={{animationDelay: '0.2s'}}>💫</span>
              <span className="text-2xl animate-bounce" style={{animationDelay: '0.4s'}}>⭐</span>
            </div>
            <div className="mt-8 space-y-2 w-full max-w-md">
              <p className="text-slate-500 text-sm mb-4">Примеры сообщений:</p>
              <button
                onClick={() => onSend("Мне приснился странный сон про океан...")}
                disabled={disabled}
                className="text-left w-full p-3 bg-slate-800/50 rounded-lg hover:bg-slate-800/70 text-slate-300 text-sm transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                💭 "Мне приснился странный сон про океан..."
              </button>
              <button
                onClick={() => onSend("Хочу понять значение сна про полет")}
                disabled={disabled}
                className="text-left w-full p-3 bg-slate-800/50 rounded-lg hover:bg-slate-800/70 text-slate-300 text-sm transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                🔍 "Хочу понять значение сна про полет"
              </button>
              <button
                onClick={() => onSend("Приснился кошмар, не могу понять что это значит")}
                disabled={disabled}
                className="text-left w-full p-3 bg-slate-800/50 rounded-lg hover:bg-slate-800/70 text-slate-300 text-sm transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                😰 "Приснился кошмар, не могу понять что это значит"
              </button>
            </div>
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <SmartHints hint={hint} messageCount={messages.length} />
        
        {/* Контекстные подсказки действий после интерпретации */}
        {currentStage === 'analysis' && messages.length > 2 && (
          <div className="flex gap-2 flex-wrap mb-2">
            <button
              type="button"
              onClick={() => onSend("Расскажи подробнее об этом")}
              disabled={disabled}
              className="px-4 py-2 bg-slate-800/50 rounded-lg text-sm text-slate-300 hover:bg-slate-800/70 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              💬 Уточнить интерпретацию
            </button>
            <button
              type="button"
              onClick={() => onSend("Есть еще один сон")}
              disabled={disabled}
              className="px-4 py-2 bg-slate-800/50 rounded-lg text-sm text-slate-300 hover:bg-slate-800/70 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              🌙 Новый сон
            </button>
            <button
              type="button"
              onClick={() => onSend("Спасибо, все понятно")}
              disabled={disabled}
              className="px-4 py-2 bg-slate-800/50 rounded-lg text-sm text-slate-300 hover:bg-slate-800/70 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              ✅ Завершить
            </button>
          </div>
        )}
        
        <div className="relative">
          <textarea
            ref={inputRef}
            rows={3}
            maxLength={2000}
            className="w-full rounded-2xl bg-slate-950/80 border border-purple-500/30 px-5 py-4 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500/50 resize-none text-slate-100 placeholder:text-slate-500 backdrop-blur-sm transition-all duration-300 shadow-lg shadow-purple-500/5"
            placeholder="«Мне приснился океан...»"
            disabled={disabled}
            onChange={(e) => {
              const length = e.target.value.length
              const counter = e.target.parentElement.querySelector('.char-counter')
              if (counter) {
                counter.textContent = `${length}/2000`
                if (length > 1800) {
                  counter.className = 'char-counter text-xs text-red-400'
                } else if (length > 1500) {
                  counter.className = 'char-counter text-xs text-yellow-400'
                } else {
                  counter.className = 'char-counter text-xs text-slate-500'
                }
              }
            }}
          />
          <div className="absolute bottom-3 right-3 flex items-center gap-2">
            <span className="char-counter text-xs text-slate-500">0/2000</span>
            <span className="text-xs text-slate-500">✨</span>
          </div>
        </div>
        <div className="flex flex-wrap gap-3 items-center">
          <button
            type="submit"
            disabled={disabled}
            className="bg-gradient-to-r from-purple-500 via-indigo-500 to-purple-500 text-white px-8 py-3 rounded-2xl font-semibold disabled:opacity-50 transition-all duration-300 hover:shadow-lg hover:shadow-purple-500/50 hover:scale-105 active:scale-95 backdrop-blur-sm"
          >
            {disabled ? (
              <span className="flex items-center gap-2">
                <span className="animate-spin">⏳</span>
                Отправка...
              </span>
            ) : (
              <span className="flex items-center gap-2">
                Отправить
                <span>✨</span>
              </span>
            )}
          </button>
          <label className="text-sm text-slate-300 cursor-pointer hover:text-purple-300 transition-all duration-300 hover:scale-105 px-3 py-2 rounded-lg hover:bg-purple-500/10">
            🎤 Загрузить аудио
            <input type="file" accept="audio/*" hidden onChange={onUploadAudio} />
          </label>
          <button
            type="button"
            onClick={() => onRequestTts(lastBotReply)}
            className="text-sm text-slate-300 hover:text-purple-300 transition-all duration-300 hover:scale-105 px-3 py-2 rounded-lg hover:bg-purple-500/10 disabled:opacity-40 disabled:cursor-not-allowed"
            disabled={!lastBotReply || disabled}
          >
            🔊 Озвучить ответ
          </button>
          <button 
            type="button" 
            onClick={onPay} 
            className="text-sm text-emerald-400 hover:text-emerald-300 transition-all duration-300 hover:scale-105 px-3 py-2 rounded-lg hover:bg-emerald-500/10"
          >
            💚 Поддержать проект
          </button>
        </div>
      </form>
    </div>
  )
}
