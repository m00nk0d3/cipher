import { useEffect, useRef, useState } from 'react'
import { cipherApi } from '../preload'
import { persona } from '../persona/persona'

export default function App() {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    cipherApi.onReady(() => endRef.current?.scrollTo({ top: 10 ** 9, behavior: 'smooth' }))
  }, [])

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages, loading])

  async function handleSend() {
    if (!input.trim() || loading) {
      return
    }

    setMessages((prev) => [...prev, { id: Date.now(), role: 'user', content: input.trim() }])
    setInput('')
    setLoading(true)

    try {
      const response = await cipherApi.send(input.trim())
      setMessages((prev) => [...prev, { id: Date.now() + 1, role: 'assistant', content: response }])
    } catch (error) {
      setMessages((prev) => [...prev, { id: Date.now() + 2, role: 'assistant', content: 'Error: ' + error }])
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1>Cipher</h1>
        <p>Your local, always-remembering assistant</p>
      </header>

      <main className="chat">
        {messages.map((message) => (
          <div key={message.id} className={`message ${message.role}`}>
            <span className="message-role">{message.role}</span>
            <span className="message-content">{message.content}</span>
          </div>
        ))}
        {loading && <div className="message assistant"><span className="message-role">assistant</span><span className="message-content">…</span></div>}
        <div ref={endRef} />
      </main>

      <footer className="input-bar">
        <input
          className="input"
          type="text"
          placeholder="Ask me anything…"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              handleSend()
            }
          }}
        />
        <button className="send" onClick={handleSend} disabled={loading}>
          Send
        </button>
      </footer>
    </div>
  )
}
