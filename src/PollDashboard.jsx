import React, { useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { supabase } from './supabase'

const proximoStatus = { criada: 'iniciada', iniciada: 'finalizada' }
const labelBotao = { criada: 'Iniciar', iniciada: 'Finalizar' }

export default function PollDashboard() {
  const { id } = useParams()
  const [poll, setPoll] = useState(null)
  const [questoes, setQuestoes] = useState([])
  const [titulo, setTitulo] = useState('')
  const [relatorio, setRelatorio] = useState(null)
  const [votos, setVotos] = useState([])

  const shareLink = `${window.location.origin}/votar/${id}`

  useEffect(() => {
    const cached = localStorage.getItem(`poll_${id}`)
    if (cached) {
      setPoll(JSON.parse(cached))
    } else {
      supabase.from('poll').select('*').eq('id_poll', id).single().then(({ data }) => {
        if (data) {
          setPoll(data)
          localStorage.setItem(`poll_${id}`, JSON.stringify(data))
        }
      })
    }
    fetchQuestoes()
  }, [id])

  const fetchQuestoes = async () => {
    const { data } = await supabase.from('questao').select('*').eq('id_poll', id).order('id_questao')
    setQuestoes(data || [])
  }

  const handleAdd = async (e) => {
    e.preventDefault()
    const { data: novaQuestao } = await supabase
      .from('questao')
      .insert({ id_poll: parseInt(id), titulo, status: 'criada' })
      .select('id_questao')
      .single()

    if (novaQuestao) {
      const options = [0,1,2,3,4,5,6,7,8,9].map(n => ({ id_questao: novaQuestao.id_questao, numero: n }))
      await supabase.from('option').insert(options)
    }

    setTitulo('')
    fetchQuestoes()
  }

  const handleStatus = async (q) => {
    await supabase.from('questao').update({ status: proximoStatus[q.status] }).eq('id_questao', q.id_questao)
    fetchQuestoes()
  }

  const abrirRelatorio = async (tipo) => {
    let query = supabase.from('voto').select('id_option, id_questao, option(numero)')
    if (tipo === 'geral') {
      const ids = questoes.filter(q => q.status === 'finalizada').map(q => q.id_questao)
      if (ids.length === 0) return
      query = query.in('id_questao', ids)
    } else {
      query = query.eq('id_questao', tipo)
    }
    const { data } = await query
    setVotos(data || [])
    setRelatorio(tipo)
  }

  const contarVotos = (questaoId) => {
    const filtrados = questaoId ? votos.filter(v => v.id_questao === questaoId) : votos
    const contagem = {}
    for (let i = 0; i <= 9; i++) contagem[i] = 0
    filtrados.forEach(v => { contagem[v.option?.numero] = (contagem[v.option?.numero] || 0) + 1 })
    return contagem
  }

  if (!poll) return <p>Carregando...</p>

  if (relatorio !== null) {
    const questoesFinalzadas = questoes.filter(q => q.status === 'finalizada')
    return (
      <div className="page">
        <div className="card">
          <button className="btn-voltar" onClick={() => { setRelatorio(null); setVotos([]) }}>← Voltar</button>
          <h1>{relatorio === 'geral' ? 'Relatório geral' : `Relatório: ${questoes.find(q => q.id_questao === relatorio)?.titulo}`}</h1>
          {relatorio === 'geral' ? (
            questoesFinalzadas.map(q => (
              <div key={q.id_questao} className="relatorio-bloco">
                <h3>{q.titulo}</h3>
                <TabelaVotos contagem={contarVotos(q.id_questao)} />
              </div>
            ))
          ) : (
            <TabelaVotos contagem={contarVotos(relatorio)} />
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="page">
      <div className="card">
        <p><strong>Organizador:</strong> {poll.organizador}</p>
        <p><strong>Poll:</strong> {poll.nome}</p>

        <div className="share-row">
          <span>{shareLink}</span>
          <button onClick={() => navigator.clipboard.writeText(shareLink)}>Copiar link</button>
        </div>

        <hr />

        <h2>Enquetes</h2>
        <p className="hint">Opções de votação: 0 a 9</p>

        <form onSubmit={handleAdd} className="add-form">
          <input placeholder="Título da enquete" value={titulo} onChange={e => setTitulo(e.target.value)} required />
          <button type="submit">Adicionar</button>
        </form>

        <ul>
          {questoes.map((q, i) => (
            <li key={q.id_questao}>
              <span>{i + 1}. {q.titulo}</span>
              <div className="li-actions">
                <span className={`badge ${q.status}`}>{q.status}</span>
                {q.status !== 'finalizada' && (
                  <button className="btn-sm" onClick={() => handleStatus(q)}>{labelBotao[q.status]}</button>
                )}
                {q.status === 'finalizada' && (
                  <button className="btn-sm btn-resultado" onClick={() => abrirRelatorio(q.id_questao)}>Resultado</button>
                )}
              </div>
            </li>
          ))}
        </ul>

        {questoes.some(q => q.status === 'finalizada') && (
          <button className="btn-geral" onClick={() => abrirRelatorio('geral')}>Ver relatório geral</button>
        )}
      </div>
    </div>
  )
}

function TabelaVotos({ contagem }) {
  const total = Object.values(contagem).reduce((a, b) => a + b, 0)
  return (
    <table className="tabela-votos">
      <thead><tr><th>Opção</th><th>Votos</th><th>%</th></tr></thead>
      <tbody>
        {Object.entries(contagem).map(([num, qtd]) => (
          <tr key={num}>
            <td>{num}</td>
            <td>{qtd}</td>
            <td>{total > 0 ? Math.round((qtd / total) * 100) : 0}%</td>
          </tr>
        ))}
      </tbody>
      <tfoot>
        <tr><td><strong>Total</strong></td><td><strong>{total}</strong></td><td>100%</td></tr>
      </tfoot>
    </table>
  )
}