import { useState, useEffect, useRef } from 'react'
import * as api from './services/api'
import { auth } from './firebase'
import { RecaptchaVerifier, signInWithPhoneNumber } from "firebase/auth"
import { analyzeIntent, analyzeImage } from './services/ai'
import { locales } from './locales'
import AdminPanel from './AdminPanel'

function App() {
  const [lang, setLang] = useState('en') 
  const [isLoggedIn, setIsLoggedIn] = useState(false) 
  const [currentUser, setCurrentUser] = useState(null)
  const [userRole, setUserRole] = useState('none') // 'worker' | 'admin' | 'none'
  const [onboarded, setOnboarded] = useState(false) 
  const [isAdmin, setIsAdmin] = useState(false)
  const [loading, setLoading] = useState(false)

  const [phoneNumber, setPhoneNumber] = useState('')
  const [otp, setOtp] = useState('')
  const [generatedOtp, setGeneratedOtp] = useState('')
  const [authStep, setAuthStep] = useState('phone')
  const [authMode, setAuthMode] = useState('login') // 'login' | 'signup' | 'forgot'
  const [uan, setUan] = useState('9876543210')

  const [activeScreen, setActiveScreen] = useState(0)

  const [isRecording, setIsRecording] = useState(false)
  const [complaintText, setComplaintText] = useState('')
  const [complaints, setComplaints] = useState([])
  const [isSubmitting, setIsSubmitting] = useState(false)

  const [schemes, setSchemes] = useState([])
  const [offlineQueue, setOfflineQueue] = useState(JSON.parse(localStorage.getItem('saathi_queue') || '[]'))
  const [isOnline, setIsOnline] = useState(navigator.onLine)
  const [analysisLoading, setAnalysisLoading] = useState(false)
  const [selectedImage, setSelectedImage] = useState(null)
  const [isCameraOpen, setIsCameraOpen] = useState(false)
  const videoRef = useRef(null)

  const [job, setJob] = useState('Construction Worker')
  const [income, setIncome] = useState('₹10,000 - ₹20,000')

  const recognitionRef = useRef(null)
  const [adminAuth, setAdminAuth] = useState({ id: '', pass: '' })
  const [isStaffMode, setIsStaffMode] = useState(false)

  const t = locales[lang]
  const categoryIcons = { insurance: '🛡️', pension: '👴', health: '🏥', housing: '🏠', education: '📚', employment: '💼', welfare: '🤝' }
  const categoryColors = { insurance: '#E1F5FE', pension: '#FFF9C4', health: '#F8BBD0', housing: '#E8F5E9', education: '#E3F2FD', employment: '#F3E5F5', welfare: '#FFF3E0' }

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [complaintsData, schemesData] = await Promise.all([
          api.getComplaints(),
          api.getSchemes()
        ]);
        setComplaints(complaintsData);
        setSchemes(schemesData);
      } catch (err) {
        console.error("Fetch error:", err);
      }
    };
    fetchData();
    const interval = setInterval(fetchData, 10000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const handleOnline = () => { setIsOnline(true); if (offlineQueue.length > 0) syncOfflineComplaints(); };
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => { window.removeEventListener('online', handleOnline); window.removeEventListener('offline', handleOffline); };
  }, [offlineQueue]);

  const syncOfflineComplaints = async () => {
    for (const item of offlineQueue) {
      try { await api.createComplaint(item); } catch (e) { console.error(e); }
    }
    setOfflineQueue([]);
    localStorage.setItem('saathi_queue', '[]');
  };

  const handleImageAnalysis = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setAnalysisLoading(true);
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = async () => {
      try {
        const base64 = reader.result.split(',')[1];
        setSelectedImage(reader.result);
        const result = await analyzeImage({ inlineData: { data: base64, mimeType: file.type } }, lang);
        setComplaintText(result);
      } finally { setAnalysisLoading(false); }
    };
  };

  const startCamera = async () => {
    setIsCameraOpen(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      if (videoRef.current) videoRef.current.srcObject = stream;
    } catch (err) { setIsCameraOpen(false); }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) videoRef.current.srcObject.getTracks().forEach(t => t.stop());
    setIsCameraOpen(false);
  };

  const capturePhoto = async () => {
    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    canvas.getContext('2d').drawImage(videoRef.current, 0, 0);
    const base64withType = canvas.toDataURL('image/jpeg');
    setSelectedImage(base64withType);
    stopCamera();
    setAnalysisLoading(true);
    try {
      const result = await analyzeImage({ inlineData: { data: base64withType.split(',')[1], mimeType: 'image/jpeg' } }, lang);
      setComplaintText(result);
    } finally { setAnalysisLoading(false); }
  };

  const handleSendOtp = async (e) => {
    if (e) e.preventDefault();
    if (phoneNumber.length !== 10) return alert('Enter 10-digit number');
    setLoading(true);
    // Unique OTP Generation for Demo
    setTimeout(() => {
      const code = Math.floor(1000 + Math.random() * 9000).toString();
      setGeneratedOtp(code);
      setLoading(false);
      setAuthStep('otp'); 
    }, 1200);
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (otp !== generatedOtp) return alert("Incorrect OTP. For demo use: " + generatedOtp);
    
    try {
      const user = await api.workerLogin(phoneNumber);
      setCurrentUser(user);
      setIsLoggedIn(true);
      setUserRole('worker');
      setOnboarded(user.onboarded);
      if (user.uan) setUan(user.uan);
      if (user.job) setJob(user.job);
      if (user.income) setIncome(user.income);
    } catch (err) { alert("Login failed"); }
  };

  const handleAdminLogin = async (e) => {
    e.preventDefault();
    try {
      const user = await api.adminLogin(adminAuth.id, adminAuth.pass);
      setCurrentUser(user);
      setIsLoggedIn(true);
      setUserRole('admin');
      setIsAdmin(true);
    } catch (err) { alert("Invalid Credentials"); }
  };

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return;
    if (!recognitionRef.current) {
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = true;
    }
    recognitionRef.current.lang = lang === 'en' ? 'en-IN' : 'te-IN';
    recognitionRef.current.onresult = (event) => {
      let transcript = '';
      for (let i = event.resultIndex; i < event.results.length; i++) transcript += event.results[i][0].transcript;
      setComplaintText(transcript.trim());
    };
  }, [lang]);

  const go = (idx) => {
    window.history.pushState({ screen: idx }, "");
    setActiveScreen(idx);
  };

  useEffect(() => {
    const handlePop = (e) => {
      if (e.state && e.state.screen !== undefined) {
        setActiveScreen(e.state.screen);
      } else {
        setActiveScreen(0);
      }
    };
    window.addEventListener('popstate', handlePop);
    return () => window.removeEventListener('popstate', handlePop);
  }, []);

  const startRecording = () => { if (recognitionRef.current) { recognitionRef.current.start(); setIsRecording(true); } };
  const stopRecording = () => { if (recognitionRef.current) recognitionRef.current.stop(); setIsRecording(false); };

  const handleSOS = async () => {
    if (!confirm('🚨 EMERGENCY SOS?')) return;
    setLoading(true);
    try {
      await api.sendSMS({ to: '+919999999999', message: `🚨 SOS! Worker UAN: ${uan}` });
      alert('Help is on the way!');
    } finally { setLoading(false); }
  };

  const handleSubmit = async () => {
    if (!complaintText.trim() && !selectedImage) return alert('Enter details');
    setIsSubmitting(true);
    const complaintData = {
      uan, worker: 'Ramesh Kumar', issue: complaintText.slice(0, 40), details: complaintText,
      status: 'pending', imageURL: selectedImage, date: new Date().toLocaleDateString()
    };
    try {
      if (!isOnline) {
        const newQueue = [...offlineQueue, complaintData];
        setOfflineQueue(newQueue);
        localStorage.setItem('saathi_queue', JSON.stringify(newQueue));
        go(4);
      } else {
        await api.createComplaint(complaintData);
        go(4);
      }
      setComplaintText(''); setSelectedImage(null);
    } finally { setIsSubmitting(false); }
  };

  const LangToggle = () => {
    const langs = ['en', 'te', 'hi'];
    const nextLang = () => {
      const idx = langs.indexOf(lang);
      const nextIdx = (idx + 1) % langs.length;
      setLang(langs[nextIdx]);
    };
    return (
      <div style={{ position: 'absolute', top: '12px', right: '12px', zIndex: 100, display: 'flex', gap: '8px' }}>
        <button onClick={nextLang} className="back-btn" style={{ background: '#fff', color: '#0F6E56', width: 'auto', padding: '0 10px', borderRadius: '15px' }}>🌐 {lang.toUpperCase()}</button>
        {isLoggedIn && <button onClick={() => { setIsLoggedIn(false); setUserRole('none'); setOnboarded(false); }} className="back-btn" style={{ background: '#cc0000', color: '#fff', width: 'auto', padding: '0 10px', borderRadius: '15px' }}>Log Out</button>}
      </div>
    );
  };

  const renderScreen = () => {
    switch (activeScreen) {
      case 0: return (
        <div className="screen active">
          <div className="topbar"><div className="avatar-circle">R</div><div><h1>{t.namaste}, Ramesh</h1><p>{t.tagline}</p></div></div>
          <div className="screen-body">
            <p className="section-label">{t.recommended}</p>
            <div className="card" onClick={() => go(1)}><p>🏛️ Check Eligibility</p></div>
            <div className="card" onClick={() => alert('Min Wage: ₹563/day')}>💰 Wage Rate Check</div>
            <div className="card" onClick={() => alert('Call connecting...')}>🤝 Volunteer Support</div>
          </div>
        </div>
      );
      case 1: return (
        <div className="screen active">
          <div className="topbar">
            <button className="back-btn" onClick={() => window.history.back()}>←</button>
            <div><h1>{t.nav_schemes}</h1></div>
          </div>
          <div className="screen-body">
            {schemes.map(s => (
              <div key={s.id || s._id} className="card">
                <p><strong>{s.name}</strong></p>
                <p>{s.description}</p>
                <div className="badge">{s.category}</div>
              </div>
            ))}
          </div>
        </div>
      );
      case 3: return (
        <div className="screen active">
          <div className="topbar"><button className="back-btn" onClick={() => window.history.back()}>←</button><div><h1>{t.nav_complaint}</h1></div></div>
          <div className="screen-body">
            {isCameraOpen ? (
              <div className="camera-overlay"><video ref={videoRef} autoPlay playsInline muted className="camera-video"></video><button onClick={capturePhoto}>📸 Capture</button><button onClick={stopCamera}>✕</button></div>
            ) : (
              <>
                <div style={{ display: 'flex', gap: '10px' }}>
                  <button className="cta-btn" onClick={() => isRecording ? stopRecording() : startRecording()}>{isRecording ? "🔴 STOP" : "🎙️ Voice"}</button>
                  <button className="cta-btn" onClick={startCamera}>📸 Camera</button>
                </div>
                <textarea className="manual-input" style={{ width: '100%', height: '150px', marginTop: '10px' }} value={complaintText} onChange={e => setComplaintText(e.target.value)} placeholder="Enter details..." />
                <button className="cta-btn" onClick={handleSubmit} disabled={isSubmitting}>Submit Complaint</button>
              </>
            )}
          </div>
        </div>
      );
      case 4:
        const myComplaints = complaints.filter(c => c.uan === uan);
        return (
          <div className="screen active">
            <div className="topbar"><button className="back-btn" onClick={() => window.history.back()}>←</button><div><h1>{t.nav_track}</h1></div><button onClick={handleSOS} style={{ background: 'red', color: 'white' }}>SOS</button></div>
            <div className="screen-body">
              <div className="card"><h2>Ramesh Kumar</h2><p>UAN: {uan}</p></div>
              {myComplaints.map(c => (
                <div key={c.id || c._id} className="card">
                  <p><strong>{c.issue}</strong></p>
                  <p>{c.status}</p>
                </div>
              ))}
            </div>
          </div>
        );
      default: return null;
    }
  };

  return (
    <div className="app-container">
      <LangToggle />
      {!isLoggedIn && (
        <div className="auth-bg">
          <div className="auth-card">
            <h1 style={{ fontFamily: 'Outfit', fontWeight: 800, fontSize: '32px', marginBottom: '20px', letterSpacing: '-1px' }}>Nyaya Saathi</h1>
            
            {authMode === 'login' && authStep === 'phone' && (
              <>
                <form className="auth-form" onSubmit={handleSendOtp}>
                  {!isStaffMode ? (
                    <div className="input-group">
                      <span className="input-prefix">+91</span>
                      <input type="tel" maxLength={10} value={phoneNumber} onChange={e => setPhoneNumber(e.target.value.replace(/\D/g,''))} placeholder="Phone Number" />
                    </div>
                  ) : (
                    <>
                      <div className="input-group"><input type="text" value={adminAuth.id} onChange={e => setAdminAuth({...adminAuth, id: e.target.value})} placeholder="Admin ID" /></div>
                      <div className="input-group" style={{marginTop:'5px'}}><input type="password" value={adminAuth.pass} onChange={e => setAdminAuth({...adminAuth, pass: e.target.value})} placeholder="Password" /></div>
                    </>
                  )}
                  
                  <button className="cta-btn auth-btn" type="submit" style={{ marginTop: '15px' }}>
                    {loading ? '...' : (isStaffMode ? 'Log In' : 'Send OTP')}
                  </button>

                  <div style={{ marginTop: '15px', fontSize: '12px' }}>
                    <a onClick={() => setIsStaffMode(!isStaffMode)} style={{ color: '#00376b', fontWeight: 600, cursor: 'pointer' }}>
                      {isStaffMode ? 'Log in with Phone Number' : 'Log in as Admin'}
                    </a>
                  </div>
                  
                  <div style={{ marginTop: '15px' }}>
                    <a onClick={() => setAuthMode('forgot')} style={{ fontSize: '11px', color: '#00376b', cursor: 'pointer' }}>Forgot password?</a>
                  </div>
                </form>
              </>
            )}

            {authMode === 'signup' && (
              <form className="auth-form" onSubmit={handleSendOtp}>
                <p style={{ fontSize: '13px', color: '#8e8e8e', fontWeight: 600, marginBottom: '10px' }}>Sign up to help and protect unorganized workers.</p>
                <div className="input-group"><input type="text" placeholder="Full Name" /></div>
                <div className="input-group"><span className="input-prefix">+91</span><input type="tel" maxLength={10} value={phoneNumber} onChange={e => setPhoneNumber(e.target.value.replace(/\D/g,''))} placeholder="Mobile Number" /></div>
                <button className="cta-btn auth-btn" type="submit" style={{ marginTop: '10px' }}>Sign Up</button>
                <p style={{ fontSize: '11px', color: '#8e8e8e', marginTop: '10px' }}>By signing up, you agree to our Terms , Privacy Policy and Cookies Policy .</p>
              </form>
            )}

            {authMode === 'forgot' && (
              <div className="auth-form">
                <div style={{ marginBottom: '15px' }}><span style={{ fontSize: '48px' }}>🔒</span></div>
                <h2 style={{ fontSize: '16px', fontWeight: 600 }}>Trouble Logging In?</h2>
                <p style={{ fontSize: '13px', color: '#8e8e8e', margin: '10px 0' }}>Enter your phone number and we'll send you a link to get back into your account.</p>
                <div className="input-group"><span className="input-prefix">+91</span><input type="tel" maxLength={10} placeholder="Phone Number" /></div>
                <button className="cta-btn auth-btn" onClick={() => setAuthMode('login')}>Send Login Link</button>
                <div style={{ marginTop: '20px', borderTop: '1px solid #dbdbdb', paddingTop: '15px' }}>
                  <a onClick={() => setAuthMode('login')} style={{ fontSize: '12px', fontWeight: 600, color: '#262626', cursor: 'pointer' }}>Back To Login</a>
                </div>
              </div>
            )}

            {authStep === 'otp' && (
               <form className="auth-form" onSubmit={handleVerifyOtp}>
                <div style={{ background: '#E1F5EE', color: '#0F6E56', padding: '10px', borderRadius: '4px', fontSize: '12px', marginBottom: '15px', fontWeight: 600 }}>
                  🛡️ Your unique code is <span style={{ fontSize: '16px' }}>{generatedOtp}</span>
                </div>
                <div className="input-group">
                  <input type="text" maxLength={4} value={otp} onChange={e => setOtp(e.target.value.replace(/\D/g,''))} placeholder="0 0 0 0" style={{ textAlign: 'center', letterSpacing: '5px' }} />
                </div>
                <button className="cta-btn auth-btn" type="submit" style={{ marginTop: '10px' }}>Confirm</button>
                <a onClick={() => setAuthStep('phone')} style={{ fontSize: '12px', color: '#00376b', fontWeight: 600, cursor: 'pointer', marginTop: '10px' }}>Change Number</a>
              </form>
            )}
          </div>

          {(authMode === 'login' || authMode === 'signup') && authStep === 'phone' && (
            <div className="auth-footer-card">
              {authMode === 'login' ? (
                <p>Don't have an account? <a onClick={() => setAuthMode('signup')}>Sign up</a></p>
              ) : (
                <p>Have an account? <a onClick={() => setAuthMode('login')}>Log in</a></p>
              )}
            </div>
          )}
        </div>
      )}

      {isLoggedIn && userRole === 'admin' && <AdminPanel lang={lang} onExit={() => { setIsLoggedIn(false); setUserRole('none'); }} />}

      {isLoggedIn && userRole === 'worker' && !onboarded && (
        <div className="auth-bg">
          <div className="auth-card">
            <h2>Complete Profile</h2>
            <select className="input-group" style={{ width: '100%', padding: '10px' }} value={job} onChange={e => setJob(e.target.value)}>
              <option>Construction Worker</option>
              <option>Delivery Partner</option>
            </select>
            <button className="cta-btn auth-btn" style={{ marginTop: '20px' }} onClick={async () => {
              const updated = await api.updateProfile(currentUser._id, { job, income });
              setCurrentUser(updated);
              setOnboarded(true);
            }}>Start My Journey</button>
            <button type="button" className="text-btn" style={{ marginTop: '12px', width: '100%' }} onClick={() => { setIsLoggedIn(false); setAuthStep('phone'); }}>← Logout</button>
          </div>
        </div>
      )}

      {isLoggedIn && userRole === 'worker' && onboarded && (
        <>
          <div className="screens-wrapper">{renderScreen()}</div>
          <nav className="bottom-nav">
            <div className={`nav-item ${activeScreen === 0 ? 'active' : ''}`} onClick={() => go(0)}>🏠<span>Home</span></div>
            <div className={`nav-item ${activeScreen === 1 ? 'active' : ''}`} onClick={() => go(1)}>🏛️<span>Schemes</span></div>
            <div className={`nav-item ${activeScreen === 3 ? 'active' : ''}`} onClick={() => go(3)}>📁<span>File</span></div>
            <div className={`nav-item ${activeScreen === 4 ? 'active' : ''}`} onClick={() => go(4)}>👤<span>Track</span></div>
          </nav>
        </>
      )}
    </div>
  );
}

export default App;
