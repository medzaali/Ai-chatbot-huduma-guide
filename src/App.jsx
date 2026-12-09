import { useState } from 'react'
import './App.css'

function App() {
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [thinking, setThinking] = useState(false)

  async function sendMessage(event) {
    event.preventDefault()
    const text = input.trim()
    if (!text || thinking) return
    const history = [...messages, { role: 'user', content: text }]
    setMessages(history)
    setInput('')
    setThinking(true)
    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: history }),
      })
      const data = await response.json()
      if (!response.ok || typeof data.reply !== 'string') throw new Error()
      setMessages([...history, { role: 'assistant', content: data.reply }])
    } catch {
      setMessages([...history, {
        role: 'assistant',
        content: "Sorry, I couldn't connect right now. Please try again.",
      }])
    } finally {
      setThinking(false)
    }
  }

  return (
    <main className="chat-app">
      <section className="chat-panel" aria-label="Huduma assistant chat">
        <header className="chat-header">
          <h1>Huduma Guide</h1>
          <p>Ask a question about huduma services</p>
        </header>
        <div className="chat-messages" role="log" aria-live="polite">
          {messages.length === 0 && <p className="empty-state">How can I help you today?</p>}
          {messages.map((message, index) => (
            <p className={`chat-message ${message.role}`} key={index}>{message.content}</p>
          ))}
          {thinking && <p className="thinking">Thinking...</p>}
        </div>
        <form className="chat-form" onSubmit={sendMessage}>
          <input aria-label="Your message" value={input} onChange={(event) => setInput(event.target.value)} placeholder="Type your question..." />
          <button type="submit" disabled={thinking || !input.trim()}>Send</button>
        </form>
      </section>
    </main>
  )
}

export default App
