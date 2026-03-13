import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from './supabase'

export default function CreatePoll() {
  const navigate = useNavigate()
  const [nome, setNome] = useState('')
  const [organizador, setOrganizador] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    const { data, error } = await supabase
      .from('poll')
      .insert({ nome, organizador })
      .select('id_poll')
      .single()
    setLoading(false)
    if (!error) {
      localStorage.setItem(`poll_${data.id_poll}`, JSON.stringify({ id_poll: data.id_poll, nome, organizador }))
      navigate(`/poll/${data.id_poll}`)
    }
  }

  return (
    <div className="page">
      <div className="card">
        <h1>Nova votação</h1>
        <form onSubmit={handleSubmit}>
          <label>Seu nome</label>
          <input value={organizador} onChange={e => setOrganizador(e.target.value)} required />
          <label>Nome do cenário</label>
          <input value={nome} onChange={e => setNome(e.target.value)} required />
          <button type="submit" disabled={loading}>{loading ? 'Criando…' : 'Criar'}</button>
        </form>
      </div>
    </div>
  )
}