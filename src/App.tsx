import { useState } from 'react'
import MainTitle from './components/MainTitle'

function App() {
  const [count, setCount] = useState(0)

  return (
    <div className="container">
      <MainTitle />
      <div className="card">
        {/* data-testid is crucial for AI stability */}
        <button 
          data-testid="counter-btn" 
          onClick={() => setCount((count) => count + 1)}
        >
          count is {count}
        </button>
        <p>
          Edit <code>src/App.tsx</code> and save to test HMR
        </p>
      </div>
      <p className="read-the-docs">
        Ask Gemini CLI to: "Click the counter button and verify the count increases"
      </p>
    </div>
  )
}

export default App