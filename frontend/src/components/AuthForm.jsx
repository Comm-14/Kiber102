import React, { useState, useEffect } from 'react'

function formatPhone(value) {
  // Удаляем все нецифровые символы кроме +
  const cleaned = value.replace(/[^\d+]/g, '')
  
  // Если начинается не с +, добавляем +7
  if (!cleaned.startsWith('+')) {
    if (cleaned.startsWith('7') || cleaned.startsWith('8')) {
      return '+' + cleaned.replace(/^[78]/, '7')
    }
    return '+7' + cleaned
  }
  
  // Ограничиваем длину
  if (cleaned.length > 12) {
    return cleaned.slice(0, 12)
  }
  
  return cleaned
}

export default function AuthForm({ onSuccess, isLoading }) {
  const [form, setForm] = useState({
    phone: '',
    name: '',
    birth_date: ''
  })
  const [errors, setErrors] = useState({})
  const [touched, setTouched] = useState({})

  // Загружаем сохраненные данные из localStorage
  useEffect(() => {
    const savedPhone = localStorage.getItem('dream_phone')
    const savedName = localStorage.getItem('dream_name')
    const savedBirthDate = localStorage.getItem('dream_birth_date')
    
    if (savedPhone || savedName || savedBirthDate) {
      setForm({
        phone: savedPhone || '',
        name: savedName || '',
        birth_date: savedBirthDate || ''
      })
    }
  }, [])

  const validate = () => {
    const newErrors = {}
    
    // Валидация телефона
    if (!form.phone) {
      newErrors.phone = 'Номер телефона обязателен'
    } else if (!/^\+7\d{10}$/.test(form.phone.replace(/\s/g, ''))) {
      newErrors.phone = 'Введите корректный номер телефона (+7XXXXXXXXXX)'
    }
    
    // Валидация даты рождения (если указана)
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
    let newValue = value
    
    // Форматирование телефона
    if (name === 'phone') {
      newValue = formatPhone(value)
    }
    
    setForm({ ...form, [name]: newValue })
    
    // Сохраняем в localStorage
    if (name === 'phone') {
      localStorage.setItem('dream_phone', newValue)
    } else if (name === 'name') {
      localStorage.setItem('dream_name', newValue)
    } else if (name === 'birth_date') {
      localStorage.setItem('dream_birth_date', newValue)
    }
    
    // Очищаем ошибку при изменении
    if (errors[name]) {
      setErrors({ ...errors, [name]: '' })
    }
  }

  const handleBlur = (e) => {
    setTouched({ ...touched, [e.target.name]: true })
    validate()
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    setTouched({ phone: true, name: true, birth_date: true })
    
    if (validate()) {
      onSuccess(form)
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-gradient-to-br from-slate-900/80 via-purple-900/30 to-slate-900/80 rounded-3xl p-8 space-y-6 shadow-2xl border border-purple-500/30 backdrop-blur-xl max-w-md mx-auto relative overflow-hidden"
    >
      {/* Декоративные элементы */}
      <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500/10 rounded-full blur-3xl" />
      <div className="absolute bottom-0 left-0 w-40 h-40 bg-indigo-500/10 rounded-full blur-3xl" />
      
      <div className="text-center mb-6 relative z-10">
        <div className="text-5xl mb-3 animate-float-slow">🌙</div>
        <h2 className="text-3xl font-bold text-white mb-2 bg-gradient-to-r from-purple-200 to-indigo-200 bg-clip-text text-transparent">
          Добро пожаловать
        </h2>
        <p className="text-sm text-slate-300">Войдите, чтобы начать интерпретацию снов</p>
      </div>

      <div>
        <label className="block text-sm text-slate-300 mb-1">
          Номер телефона <span className="text-red-400">*</span>
        </label>
        <input
          name="phone"
          type="tel"
          required
          value={form.phone}
          onChange={handleChange}
          onBlur={handleBlur}
          placeholder="+7 (999) 123-45-67"
          className={`w-full rounded-xl bg-slate-800/50 border px-4 py-3 focus:outline-none focus:ring-2 transition-all duration-300 text-slate-100 placeholder:text-slate-500 backdrop-blur-sm ${
            errors.phone && touched.phone
              ? 'border-red-500/50 focus:ring-red-500/50'
              : 'border-purple-500/30 focus:ring-purple-500/50 focus:border-purple-500/50'
          }`}
        />
        {errors.phone && touched.phone && (
          <p className="text-red-400 text-xs mt-1">{errors.phone}</p>
        )}
        <p className="text-xs text-slate-500 mt-1">Нужен только для сохранения ваших снов</p>
      </div>

      <div>
        <label className="block text-sm text-slate-300 mb-1">
          Имя (необязательно)
        </label>
        <input
          name="name"
          value={form.name}
          onChange={handleChange}
          onBlur={handleBlur}
          placeholder="Как к вам обращаться?"
          className="w-full rounded-xl bg-slate-800/50 border border-purple-500/30 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500/50 transition-all duration-300 text-slate-100 placeholder:text-slate-500 backdrop-blur-sm"
        />
        <p className="text-xs text-slate-500 mt-1">Помогает персонализировать общение</p>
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
          onBlur={handleBlur}
          max={new Date().toISOString().split('T')[0]}
          className={`w-full rounded-xl bg-slate-800/50 border px-4 py-3 focus:outline-none focus:ring-2 transition-all duration-300 text-slate-100 backdrop-blur-sm ${
            errors.birth_date && touched.birth_date
              ? 'border-red-500/50 focus:ring-red-500/50'
              : 'border-purple-500/30 focus:ring-purple-500/50 focus:border-purple-500/50'
          }`}
        />
        {errors.birth_date && touched.birth_date && (
          <p className="text-red-400 text-xs mt-1">{errors.birth_date}</p>
        )}
        <p className="text-xs text-slate-500 mt-1">Используется для более точной интерпретации</p>
      </div>

      <button
        type="submit"
        disabled={isLoading}
        className="w-full bg-gradient-to-r from-purple-500 via-indigo-500 to-purple-500 py-4 rounded-xl font-semibold hover:shadow-lg hover:shadow-purple-500/50 hover:scale-105 active:scale-95 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 text-white text-lg relative z-10"
      >
        {isLoading ? (
          <span className="flex items-center justify-center gap-2">
            <span className="animate-spin">⏳</span>
            Вход...
          </span>
        ) : (
          <span className="flex items-center justify-center gap-2">
            Войти в сонник
            <span>✨</span>
          </span>
        )}
      </button>

      <p className="text-xs text-center text-slate-500">
        Продолжая, вы соглашаетесь с обработкой персональных данных
      </p>
    </form>
  )
}
