const { useState, useEffect, useRef } = React;

const API_BASE = window.location.protocol === 'file:' ? "http://127.0.0.1:8000" : "";

function Auth({ onLogin }) {
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setMsg("");
    
    try {
      const formData = new FormData();
      formData.append("username", username);
      formData.append("password", password);
      
      const endpoint = isLogin ? "/login" : "/register";
      const res = await fetch(`${API_BASE}${endpoint}`, {
        method: "POST",
        body: formData
      });
      
      const data = await res.json();
      
      if (!res.ok) {
        throw new Error(data.detail || "Authentication failed");
      }
      
      if (isLogin) {
        onLogin(data.access_token);
      } else {
        setMsg("Registration successful! Please login.");
        setIsLogin(true);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="glass-panel auth-box">
        <h1>{isLogin ? "Welcome Back" : "Join Hub"}</h1>
        <p>{isLogin ? "Login to your cattle ML workspace" : "Create an account to start predicting"}</p>
        
        <form onSubmit={handleSubmit}>
          <div className="input-group">
            <label>Username</label>
            <input 
              type="text" 
              required
              value={username} 
              onChange={e => setUsername(e.target.value)} 
              placeholder="Enter your username" 
            />
          </div>
          <div className="input-group">
            <label>Password</label>
            <input 
              type="password" 
              required
              value={password} 
              onChange={e => setPassword(e.target.value)} 
              placeholder="Enter your password" 
            />
          </div>
          
          {error && <div className="error-msg">{error}</div>}
          {msg && <div className="success-msg">{msg}</div>}
          
          <button type="submit" className="btn btn-primary" style={{marginTop: '1rem'}} disabled={loading}>
            {loading ? <span className="spinner"></span> : null}
            {isLogin ? "Sign In" : "Sign Up"}
          </button>
        </form>
        
        <button 
          className="btn btn-outline" 
          onClick={() => { setIsLogin(!isLogin); setError(""); setMsg(""); }}
        >
          {isLogin ? "Need an account? Register" : "Already have an account? Login"}
        </button>
      </div>
    </div>
  );
}

function InferenceStudio({ token }) {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [modelType, setModelType] = useState('breed'); // 'breed' or 'disease'
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [isHover, setIsHover] = useState(false);
  const fileInputRef = useRef(null);

  const handleFileChange = (e) => {
    const f = e.target.files[0];
    if (f) processFile(f);
  };
  
  const processFile = (f) => {
    setFile(f);
    const reader = new FileReader();
    reader.onload = (e) => setPreview(e.target.result);
    reader.readAsDataURL(f);
    setResult(null);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsHover(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const runInference = async () => {
    if (!file) return;
    setLoading(true);
    
    try {
      const formData = new FormData();
      formData.append("file", file);
      
      const res = await fetch(`${API_BASE}/predict/${modelType}`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${token}`
        },
        body: formData
      });
      
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || data.error || "Inference failed");
      
      setResult(data);
      
      // Auto save to history
      const saveFormData = new FormData();
      saveFormData.append("model_type", modelType);
      saveFormData.append("prediction", data.prediction);
      saveFormData.append("confidence", data.confidence || "100%");
      
      fetch(`${API_BASE}/cattle/save`, {
        method: "POST",
        headers: { "Authorization": `Bearer ${token}` },
        body: saveFormData
      });
      
    } catch (err) {
      alert("Error: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid">
      <div>
        <h2 style={{marginBottom: '1.5rem', fontWeight: 600}}>1. Upload Image</h2>
        
        {!preview ? (
          <div 
            className={`upload-zone ${isHover ? 'drag-active' : ''}`}
            onClick={() => fileInputRef.current.click()}
            onDragOver={(e) => { e.preventDefault(); setIsHover(true); }}
            onDragLeave={() => setIsHover(false)}
            onDrop={handleDrop}
          >
            <div className="upload-icon">
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
            </div>
            <h3>Drag & Drop your cattle image here</h3>
            <p style={{color: 'var(--text-muted)', marginTop: '0.5rem', fontSize: '0.9rem'}}>or click to browse from your device</p>
            <input type="file" hidden ref={fileInputRef} onChange={handleFileChange} accept="image/*" />
          </div>
        ) : (
          <div className="preview-container">
            <button className="btn-remove" onClick={() => { setFile(null); setPreview(null); setResult(null); }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
            </button>
            <img src={preview} alt="Cattle Preview" className="preview-img" />
          </div>
        )}
        
        <h2 style={{marginBottom: '1rem', fontWeight: 600}}>2. Select Model</h2>
        <div className="model-selector">
          <div 
            className={`model-radio ${modelType === 'breed' ? 'selected' : ''}`} 
            onClick={() => setModelType('breed')}
          >
            <h3 style={{margin: '0.5rem 0'}}>Breed Detection</h3>
            <p style={{fontSize: '0.8rem', color: 'var(--text-muted)'}}>Identify cattle breed</p>
          </div>
          <div 
            className={`model-radio ${modelType === 'disease' ? 'selected' : ''}`} 
            onClick={() => setModelType('disease')}
          >
            <h3 style={{margin: '0.5rem 0'}}>Disease Diagnosis</h3>
            <p style={{fontSize: '0.8rem', color: 'var(--text-muted)'}}>Classify skin/eye issues</p>
          </div>
        </div>
        
        <button 
          className="btn btn-primary" 
          onClick={runInference} 
          disabled={!file || loading}
          style={{padding: '1rem', fontSize: '1.1rem'}}
        >
          {loading ? <><span className="spinner"></span> Running Inference...</> : "Run Inference"}
        </button>
      </div>
      
      <div>
        <h2 style={{marginBottom: '1.5rem', fontWeight: 600}}>3. Results</h2>
        {result ? (
          <div className="glass-panel result-card">
            <div style={{color: 'var(--text-muted)'}}>Predicted {modelType === 'breed' ? 'Breed' : 'Disease'}:</div>
            <div className="result-val">{result.prediction}</div>
            
            {result.confidence && (
              <div style={{textAlign: 'left', marginTop: '2rem'}}>
                <div style={{display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem'}}>
                  <span>Confidence Score</span>
                  <span style={{color: 'var(--success-color)', fontWeight: 600}}>{result.confidence}</span>
                </div>
                <div className="conf-bar-bg">
                  <div className="conf-bar-fill" style={{width: result.confidence}}></div>
                </div>
              </div>
            )}
            
            <p style={{marginTop: '2rem', fontSize: '0.85rem', color: 'var(--text-muted)'}}>
              This result has been automatically saved to your history.
            </p>
          </div>
        ) : (
           <div className="glass-panel" style={{height: '300px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)'}}>
             Upload an image and run inference to see results here.
           </div>
        )}
      </div>
    </div>
  );
}

function History({ token }) {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${API_BASE}/cattle/history`, {
      headers: { "Authorization": `Bearer ${token}` }
    })
    .then(res => res.json())
    .then(data => {
      // Show newest first
      setRecords((data.history || []).reverse());
      setLoading(false);
    })
    .catch(err => {
      console.error(err);
      setLoading(false);
    });
  }, [token]);

  if (loading) return <div style={{textAlign: 'center', padding: '3rem'}}><span className="spinner"></span> Loading History...</div>;

  return (
    <div className="glass-panel" style={{padding: '2rem', overflow: 'hidden'}}>
      <h2 style={{marginBottom: '1.5rem'}}>Your Prediction History</h2>
      
      {records.length === 0 ? (
        <p style={{color: 'var(--text-muted)'}}>No history found. Head to the Inference Studio to make your first prediction.</p>
      ) : (
        <div style={{overflowX: 'auto'}}>
          <table className="history-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Model</th>
                <th>Prediction result</th>
                <th>Confidence</th>
              </tr>
            </thead>
            <tbody>
              {records.map((r, i) => (
                <tr key={i}>
                  <td>{new Date(r.timestamp).toLocaleString()}</td>
                  <td>
                    <span className={`badge badge-${r.model_type}`}>
                      {r.model_type.toUpperCase()}
                    </span>
                  </td>
                  <td style={{fontWeight: 500, color: 'var(--text-main)'}}>{r.prediction}</td>
                  <td>{r.confidence}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function App() {
  const [token, setToken] = useState(localStorage.getItem("token"));
  const [view, setView] = useState("studio");
  
  // Try to render icons if lucide is available
  useEffect(() => {
    if (window.lucide) {
      window.lucide.createIcons();
    }
  }, [view, token]);
  
  if (!token) {
    return <Auth onLogin={(t) => { setToken(t); localStorage.setItem("token", t); }} />;
  }
  
  return (
    <div className="dashboard">
      <header className="header">
        <div className="header-title">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#60a5fa" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 12h-4l-3 9L9 3l-3 9H2"></path></svg>
          <span style={{marginLeft: '0.5rem'}}>Cattle ML Hub</span>
        </div>
        <div className="nav-links">
          <button className={`nav-btn ${view === 'studio' ? 'active' : ''}`} onClick={() => setView('studio')}>Inference Studio</button>
          <button className={`nav-btn ${view === 'history' ? 'active' : ''}`} onClick={() => setView('history')}>History</button>
          <button className="nav-btn" style={{color: 'var(--danger-color)'}} onClick={() => { setToken(null); localStorage.removeItem("token"); }}>Logout</button>
        </div>
      </header>
      
      <main className="container" style={{animation: 'fadeIn 0.3s ease-out'}}>
        {view === 'studio' ? <InferenceStudio token={token} /> : <History token={token} />}
      </main>
    </div>
  );
}

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<App />);
