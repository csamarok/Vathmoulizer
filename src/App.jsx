import React from 'react'
import GradeCalculator from './components/GradeCalculator'
import './index.css'

function App() {
  return (
    <div className="container animate-fade-in">
      <header className="header text-center">
        <h1>Vathmoulizer</h1>
        <p className="text-muted mt-2">The ultimate grade & "What If" calculator</p>
      </header>
      
      <main>
        <GradeCalculator />
      </main>
    </div>
  )
}

export default App
