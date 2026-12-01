import { useEffect, useRef, useState } from 'react'
import './Tutor.css'

const modelFallback = [
  { id: 'gpt', label: 'GPT', available: false },
  { id: 'gemini', label: 'Gemini', available: false },
  { id: 'claude', label: 'Claude', available: false },
]

export default function Tutor({ lesson }) {
  const [models, setModels] = useState(null)
  const [model, setModel] = useState('gpt')
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const inFlight = useRef(null)
  const options = models ?? modelFallback
  const canAsk = options.some((item) => item.id === model && item.available)

  useEffect(() => {
    const discovery = new AbortController()
    fetch('/api/models', { signal: discovery.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error('Models are temporarily unavailable.')
        const data = await response.json()
        if (!Array.isArray(data.models)) throw new Error('The model list was not valid.')
        if (!discovery.signal.aborted) {
          setModels(data.models)
          const firstAvailable = data.models.find((item) => item.available)
          if (firstAvailable) setModel((current) => data.models.some((item) => item.id === current && item.available) ? current : firstAvailable.id)
        }
      })
      .catch(() => { if (!discovery.signal.aborted) setError('Could not reach the tutor. The lessons still work without it.') })
    return () => {
      discovery.abort()
      inFlight.current?.abort()
    }
  }, [])

  async function askTutor(event) {
    event.preventDefault()
    const prompt = question.trim()
    if (!prompt || !canAsk || inFlight.current) return
    const request = new AbortController()
    inFlight.current = request
    setLoading(true)
    setError('')
    setAnswer('')
    try {
      const response = await fetch('/api/tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model, lesson: lesson.title, question: prompt }),
        signal: request.signal,
      })
      const data = await response.json().catch(() => ({}))
      if (request.signal.aborted) return
      if (!response.ok) throw new Error(data.error || 'The tutor could not answer right now. Please try again.')
      if (typeof data.answer !== 'string') throw new Error('The tutor returned an invalid answer. Please try again.')
      setAnswer(data.answer)
      setQuestion('')
    } catch (cause) {
      if (!request.signal.aborted) setError(cause.message || 'Could not reach the tutor. Check your connection and retry.')
    } finally {
      inFlight.current = null
      if (!request.signal.aborted) setLoading(false)
    }
  }

  return (
    <section className="tutor-card" aria-labelledby="tutor-title">
      <div className="tutor-heading">
        <div><span className="eyebrow">YOUR LAB PARTNER</span><h2 id="tutor-title">Ask the tutor</h2></div>
        <span className="tutor-spark" aria-hidden="true">✳</span>
      </div>
      <p className="tutor-intro">Get a hint about <strong>{lesson.title}</strong>, or ask why the circuit behaves this way.</p>
      <label className="field-label" htmlFor="tutor-model">Tutor model</label>
      <select id="tutor-model" value={model} disabled={loading} onChange={(event) => setModel(event.target.value)}>
        {options.map((item) => <option key={item.id} value={item.id} disabled={!item.available}>{item.label}{item.available ? '' : ' · unavailable'}</option>)}
      </select>
      {models && !models.some((item) => item.available) && <p className="tutor-intro" role="status">The tutor is not configured. You can still use every lesson.</p>}
      <form onSubmit={askTutor}>
        <label className="field-label" htmlFor="tutor-question">Your question</label>
        <textarea id="tutor-question" value={question} disabled={loading} maxLength={2000} onChange={(event) => setQuestion(event.target.value)} placeholder="What should I look for in this sketch?" rows="3" />
        <button className="ask-button" type="submit" disabled={loading || !question.trim() || !canAsk}>
          {loading ? 'Thinking…' : 'Ask a question'} <span aria-hidden="true">↗</span>
        </button>
      </form>
      {error && <p className="tutor-error" role="alert">{error}</p>}
      {answer && <div className="tutor-answer" aria-live="polite"><span className="eyebrow">TUTOR RESPONSE</span><p>{answer}</p></div>}
    </section>
  )
}
