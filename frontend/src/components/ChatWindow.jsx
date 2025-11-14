import React, { useRef, useMemo } from 'react'

function DialogProgress({ currentStage }) {
  const stages = ['greeting', 'exploration', 'analysis', 'closing']
  const stageNames = {
    greeting: 'Приветствие',
    exploration: 'Исследование',
    analysis: 'Анализ',
    closing: 'Завершение'
  }
  
  const currentIndex = stages.indexOf(currentStage)
  
  return (
    <div className="mb-4 pb-4 border-b border-slate-800">
      <div className="flex gap-2 mb-2">
        {stages.map((stage, idx) => (
          <div key={stage} className="flex-1">
            <div className={`h-2 rounded-full transition-all ${
              idx < currentIndex ? 'bg-purple-400' :
              idx === currentIndex ? 'bg-purple-500' : 
              'bg-slate-700'
            }`} />
          </div>
        ))}
      </div>
      <p className="text-xs text-slate-400 text-center">
        {stageNames[currentStage] || 'Начало'}
      </p>
    </div>
  )
}

function SmartHints({ hint, messageCount }) {
  if (!hint || messageCount === 0) return null
  
  return (
    <div className="bg-slate-800/50 rounded-lg p-3 mt-2 text-sm text-slate-300 border border-slate-700">
      <span className="text-purple-400 mr-2">💡</span>
      {hint}
    </div>
  )
}

function TypingIndicator() {
  return (
    <div className="flex justify-start">
      <div className="bg-gradient-to-r from-indigo-600 to-purple-600 rounded-2xl px-4 py-3">
        <div className="flex gap-1">
          <div className="w-2 h-2 bg-white rounded-full animate-bounce" style={{animationDelay: '0ms'}} />
          <div className="w-2 h-2 bg-white rounded-full animate-bounce" style={{animationDelay: '150ms'}} />
          <div className="w-2 h-2 bg-white rounded-full animate-bounce" style={{animationDelay: '300ms'}} />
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
  hint
}) {
  const inputRef = useRef()

  const handleSubmit = (e) => {
    e.preventDefault()
    const text = inputRef.current.value.trim()
    if (!text) return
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
    <div className="flex flex-col h-full bg-slate-900/40 rounded-3xl border border-slate-800 p-6">
      {messages.length > 0 && <DialogProgress currentStage={currentStageValue} />}
      
      <div className="flex-1 overflow-y-auto space-y-4 pr-2">
        {messages.map((msg, idx) => (
          <div key={idx} className={`flex ${msg.role === 'bot' ? 'justify-start' : 'justify-end'}`}>
            <div
              className={`rounded-2xl px-4 py-3 max-w-[80%] ${
                msg.role === 'bot'
                  ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white'
                  : 'bg-slate-800 text-slate-100'
              }`}
            >
              <p className="text-sm text-slate-300 mb-1">{msg.meta}</p>
              <p>{msg.text}</p>
            </div>
          </div>
        ))}
        {disabled && <TypingIndicator />}
        {messages.length === 0 && (
          <p className="text-center text-slate-500">Поделись сном — я подскажу, что он может значить.</p>
        )}
      </div>

      <form onSubmit={handleSubmit} className="mt-6 space-y-3">
        <SmartHints hint={hint} messageCount={messages.length} />
        <textarea
          ref={inputRef}
          rows={3}
          className="w-full rounded-2xl bg-slate-950/70 border border-slate-800 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
          placeholder="«Мне приснился океан...»"
          disabled={disabled}
        />
        <div className="flex flex-wrap gap-3 items-center">
          <button
            type="submit"
            disabled={disabled}
            className="bg-gradient-to-r from-purple-500 to-indigo-500 text-white px-6 py-2 rounded-2xl font-semibold disabled:opacity-50 transition-all hover:opacity-90"
          >
            {disabled ? 'Отправка...' : 'Отправить'}
          </button>
          <label className="text-sm text-slate-400 cursor-pointer hover:text-slate-200 transition-colors">
            🎤 Загрузить аудио
            <input type="file" accept="audio/*" hidden onChange={onUploadAudio} />
          </label>
          <button
            type="button"
            onClick={() => onRequestTts(lastBotReply)}
            className="text-sm text-slate-300 underline disabled:opacity-40 hover:text-purple-400 transition-colors"
            disabled={!lastBotReply || disabled}
          >
            🔊 Озвучить ответ
          </button>
          <button 
            type="button" 
            onClick={onPay} 
            className="text-sm text-emerald-400 underline hover:text-emerald-300 transition-colors"
          >
            💚 Поддержать проект
          </button>
        </div>
      </form>
    </div>
  )
}
