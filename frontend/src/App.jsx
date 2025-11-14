import React from 'react'
import Home from './pages/Home'

export default function App() {
  return (
    <main className="min-h-screen bg-gradient-to-b from-slate-950 via-blue-950 to-slate-950 text-slate-100">
      <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_top,_rgba(120,119,198,0.2),_transparent_60%)]" />
      <Home />
    </main>
  )
}
