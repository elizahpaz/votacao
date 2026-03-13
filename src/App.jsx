import { BrowserRouter, Routes, Route } from 'react-router-dom'
import CreatePoll from './CreatePoll'
import PollDashboard from './PollDashboard'
import Votar from './Votar'
import './index.css'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<CreatePoll />} />
        <Route path="/poll/:id" element={<PollDashboard />} />
        <Route path="/votar/:id" element={<Votar />} />
      </Routes>
    </BrowserRouter>
  )
}