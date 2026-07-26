import React from 'react'
import SmartGateSystem from './components/SmartGateSystem'


export default function App() {
  return (
    <div className="container">
      <div className="card">
        <SmartGateSystem serverUrl="http://localhost:8000" />
      </div>
    </div>
  )
}