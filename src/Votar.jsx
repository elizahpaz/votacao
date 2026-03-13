import { useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { supabase } from './supabase'

const getVotados = (pollId) => JSON.parse(localStorage.getItem(`votados_${pollId}`) || '[]')
const salvarVotado = (pollId, questaoId) => {
  const votados = getVotados(pollId)
  localStorage.setItem(`votados_${pollId}`, JSON.stringify([...votados, questaoId]))
}

export default function Votar() {
  const { id } = useParams()
  const [questao, setQuestao] = useState(null)
  const [aviso, setAviso] = useState(null)
  const [votou, setVotou] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    carregarQuestaoAtiva()
  }, [id])

  const carregarQuestaoAtiva = async () => {
    setLoading(true)
    setVotou(false)
    setAviso(null)

    const { data: todas } = await supabase
      .from('questao')
      .select('*')
      .eq('id_poll', id)
      .order('id_questao')

    const votados = getVotados(id)
    const ativa = (todas || []).find(q => q.status === 'iniciada' && !votados.includes(q.id_questao))

    if (!ativa) {
      const temPendente = (todas || []).some(q => q.status === 'iniciada' && votados.includes(q.id_questao))
      const temCriada = (todas || []).some(q => q.status === 'criada')
      if (temPendente || temCriada) {
        setAviso('Aguarde. A próxima votação ainda não foi iniciada.')
      } else {
        setAviso('Todas as votações foram encerradas. Obrigado por participar!')
      }
      setQuestao(null)
    } else {
      setQuestao(ativa)
    }

    setLoading(false)
  }

  const handleVoto = async (numero) => {
    if (!questao) return

    const { data: option } = await supabase
      .from('option')
      .select('id_option')
      .eq('id_questao', questao.id_questao)
      .eq('numero', numero)
      .single()

    if (!option) {
      alert('Erro: opções desta enquete não foram carregadas. Contate o organizador.')
      return
    }

    await supabase.from('voto').insert({ id_questao: questao.id_questao, id_option: option.id_option })
    salvarVotado(id, questao.id_questao)
    setVotou(true)

    setTimeout(async () => {
      const { data: atualizada } = await supabase
        .from('questao')
        .select('*')
        .eq('id_poll', id)
        .order('id_questao')

      const votados = getVotados(id)
      const proxima = (atualizada || []).find(q => q.status === 'iniciada' && !votados.includes(q.id_questao))

      if (proxima) {
        setQuestao(proxima)
        setVotou(false)
        setAviso(null)
      } else {
        const temCriada = (atualizada || []).some(q => q.status === 'criada')
        setQuestao(null)
        setAviso(temCriada ? 'Aguarde. A próxima votação ainda não foi iniciada.' : 'Todas as votações foram encerradas. Obrigado por participar!')
      }
    }, 1000)
  }

  if (loading) return <div className="page"><p>Carregando...</p></div>

  return (
    <div className="page">
      <div className="card">
        {aviso && !votou && (
          <div className="aviso">
            <span className="aviso-icon">💬</span>
            <p>{aviso}</p>
            <button className="btn-sm" style={{ marginTop: 12 }} onClick={carregarQuestaoAtiva}>Verificar novamente</button>
          </div>
        )}

        {questao && !votou && (
          <>
            <h2 className="questao-titulo">{questao.titulo}</h2>
            <p className="hint">Toque no número para votar</p>
            <div className="calculadora">
              {[1,2,3,4,5,6,7,8,9,null,0,null].map((n, i) => (
                n !== null
                  ? <button key={i} className="btn-numero" onClick={() => handleVoto(n)}>{n}</button>
                  : <div key={i} />
              ))}
            </div>
          </>
        )}

        {votou && (
          <div className="aviso aviso-sucesso">
            <span className="aviso-icon">✓</span>
            <p>Voto registrado!</p>
            <button className="btn-sm" style={{ marginTop: 12 }} onClick={carregarQuestaoAtiva}>Prosseguir</button>
          </div>
        )}
      </div>
    </div>
  )
}