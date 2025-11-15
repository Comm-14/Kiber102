import React from 'react'
import Home from './pages/Home'

// Компонент звездного неба
function StarrySky() {
  const stars = Array.from({ length: 100 }, (_, i) => ({
    id: i,
    x: Math.random() * 100,
    y: Math.random() * 100,
    size: Math.random() * 2 + 0.5,
    delay: Math.random() * 3,
    duration: Math.random() * 3 + 2
  }))

  return (
    <div className="fixed inset-0 overflow-hidden pointer-events-none">
      {stars.map(star => (
        <div
          key={star.id}
          className="absolute rounded-full bg-white animate-twinkle"
          style={{
            left: `${star.x}%`,
            top: `${star.y}%`,
            width: `${star.size}px`,
            height: `${star.size}px`,
            animationDelay: `${star.delay}s`,
            animationDuration: `${star.duration}s`,
            opacity: Math.random() * 0.8 + 0.2
          }}
        />
      ))}
    </div>
  )
}

// Компонент луны
function Moon() {
  return (
    <div className="fixed top-20 right-20 w-32 h-32 pointer-events-none opacity-20">
      <div className="relative w-full h-full">
        <div className="absolute inset-0 bg-gradient-to-br from-yellow-200 via-yellow-100 to-white rounded-full blur-xl" />
        <div className="absolute inset-2 bg-gradient-to-br from-yellow-100 to-white rounded-full shadow-2xl" />
        <div className="absolute top-4 left-6 w-8 h-8 bg-slate-900/20 rounded-full blur-sm" />
        <div className="absolute top-8 right-8 w-4 h-4 bg-slate-900/30 rounded-full blur-sm" />
      </div>
    </div>
  )
}

// Компонент облаков
function Clouds() {
  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden">
      <div className="absolute top-10 left-10 w-64 h-32 bg-gradient-to-r from-purple-500/10 to-pink-500/10 rounded-full blur-3xl animate-float-slow" />
      <div className="absolute top-40 right-20 w-80 h-40 bg-gradient-to-r from-blue-500/10 to-indigo-500/10 rounded-full blur-3xl animate-float" />
      <div className="absolute bottom-20 left-1/4 w-72 h-36 bg-gradient-to-r from-violet-500/10 to-purple-500/10 rounded-full blur-3xl animate-float-slow" />
    </div>
  )
}

export default function App() {
  return (
    <main className="h-screen bg-gradient-to-b from-indigo-950 via-purple-950 via-slate-950 to-indigo-950 text-slate-100 relative overflow-hidden">
      {/* Звездное небо */}
      <StarrySky />
      
      {/* Луна */}
      <Moon />
      
      {/* Облака */}
      <Clouds />
      
      {/* Градиентные эффекты */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_30%_20%,_rgba(139,92,246,0.3),_transparent_50%)]" />
        <div className="absolute bottom-0 right-0 w-full h-full bg-[radial-gradient(circle_at_70%_80%,_rgba(59,130,246,0.2),_transparent_50%)]" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full bg-[radial-gradient(circle_at_center,_rgba(168,85,247,0.15),_transparent_70%)]" />
      </div>
      
      {/* Контент */}
      <div className="relative z-10 h-full overflow-y-auto">
        <Home />
      </div>
    </main>
  )
}
