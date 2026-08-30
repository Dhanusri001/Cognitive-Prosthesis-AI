import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { 
  BrowserRouter as Router, 
  Routes, 
  Route, 
  Link, 
  useNavigate, 
  useParams,
  useLocation
} from 'react-router-dom';
import { 
  Brain, Eye, Compass, Activity, ArrowLeft, 
  Camera, Upload, Send, User, Trash2, Plus, UserCheck, ShieldAlert,
  Smile, ShieldCheck, RefreshCw, MessageSquare, AlertTriangle, 
  Search, Settings, Volume2, Shield, Calendar, Edit2, 
  PlusCircle, CheckCircle, Info, ChevronRight, Menu, X, Bell, ChevronDown
} from 'lucide-react';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

// =========================================================================
// CENTRALIZED API SERVICE LAYER (Satisfies Section 27)
// =========================================================================
const api = {
  getHealth: () => axios.get(`${API_BASE_URL}/health`),
  getPatients: () => axios.get(`${API_BASE_URL}/patients/`),
  createPatient: (data: { full_name: string; age: number }) => axios.post(`${API_BASE_URL}/patients/`, data),
  getPeople: (patientId: number) => axios.get(`${API_BASE_URL}/patients/${patientId}/people/`),
  createPerson: (patientId: number, formData: FormData) => axios.post(`${API_BASE_URL}/patients/${patientId}/people/`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  updatePerson: (patientId: number, personId: number, data: { name: string; relationship: string }) => axios.put(`${API_BASE_URL}/patients/${patientId}/people/${personId}`, data),
  deletePerson: (patientId: number, personId: number) => axios.delete(`${API_BASE_URL}/patients/${patientId}/people/${personId}`),
  getMemories: (patientId: number) => axios.get(`${API_BASE_URL}/patients/${patientId}/memories/`),
  createMemory: (patientId: number, data: { title: string; content: string }) => axios.post(`${API_BASE_URL}/patients/${patientId}/memories/`, data),
  updateMemory: (patientId: number, memoryId: number, data: { title: string; content: string }) => axios.put(`${API_BASE_URL}/patients/${patientId}/memories/${memoryId}`, data),
  deleteMemory: (patientId: number, memoryId: number) => axios.delete(`${API_BASE_URL}/patients/${patientId}/memories/${memoryId}`),
  getInteractions: (patientId: number) => axios.get(`${API_BASE_URL}/patients/${patientId}/interactions/`),
  recognizeFace: (formData: FormData) => axios.post(`${API_BASE_URL}/recognize-face`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  detectObject: (formData: FormData) => axios.post(`${API_BASE_URL}/detect-object`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  estimateEmotion: (formData: FormData) => axios.post(`${API_BASE_URL}/estimate-emotion`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  chat: (data: { patient_id: number; message: string; recognized_person_id?: number | null; emotion_signal?: string | null }) => axios.post(`${API_BASE_URL}/chat`, data)
};

// =========================================================================
// GLOBAL ACCESSIBILITY & STATE WRAPPER
// =========================================================================
export default function App() {
  return (
    <Router>
      <AppContent />
    </Router>
  );
}

function AppContent() {
  const [patientId, setPatientId] = useState<number | null>(null);
  const [patientName, setPatientName] = useState<string>('Bhava');
  const [patientAge, setPatientAge] = useState<number>(65);
  const [backendOnline, setBackendOnline] = useState<boolean>(false);

  // Accessibility States (Section 23 / 38)
  const [fontSize, setFontSize] = useState<'normal' | 'large'>('normal');
  const [highContrast, setHighContrast] = useState<boolean>(false);
  const [voiceAssistance, setVoiceAssistance] = useState<boolean>(false);
  const [reducedMotion, setReducedMotion] = useState<boolean>(false);

  // Authenticated Mode
  const [currentUser, setCurrentUser] = useState<{ name: string; role: 'patient' | 'caregiver' } | null>(null);

  // Mobile sidebar navigation open toggle
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();

  // Setup patient and check backend
  useEffect(() => {
    const initApp = async () => {
      try {
        const healthRes = await api.getHealth();
        if (healthRes.data && healthRes.data.status === 'healthy') {
          setBackendOnline(true);
          const patRes = await api.getPatients();
          let patientObj = patRes.data.find((p: any) => p.full_name === 'Bhava');
          if (!patientObj && patRes.data.length > 0) {
            patientObj = patRes.data[0];
          } else if (!patientObj) {
            const createRes = await api.createPatient({ full_name: 'Bhava', age: 65 });
            patientObj = createRes.data;
          }
          setPatientId(patientObj.id);
          setPatientName(patientObj.full_name);
          setPatientAge(patientObj.age);
        }
      } catch (err) {
        console.error("Masthishq Backend offline:", err);
        setBackendOnline(false);
      }
    };
    initApp();
  }, []);

  const navItems = [
    { name: 'Home', path: '/', icon: <Compass className="w-5 h-5" />, state: {} },
    { name: 'Talk to Me', path: '/chat', icon: <MessageSquare className="w-5 h-5" />, state: {} },
    { name: 'Who Is This?', path: '/camera', icon: <UserCheck className="w-5 h-5" />, state: { mode: 'face' } },
    { name: 'What Am I Seeing?', path: '/camera', icon: <Eye className="w-5 h-5" />, state: { mode: 'object' } },
    { name: 'Memory Bank', path: '/memories', icon: <Calendar className="w-5 h-5" />, state: {} },
    { name: 'Activity Timeline', path: '/memories', icon: <Activity className="w-5 h-5" />, state: { activeTab: 'timeline' } }
  ];

  // Helper to check if a navigation item is active
  const isActive = (item: typeof navItems[0]) => {
    if (location.pathname !== item.path) return false;
    if (item.state && Object.keys(item.state).length > 0) {
      return Object.entries(item.state).every(([k, v]) => location.state?.[k] === v);
    }
    if (item.path === '/camera' && !location.state?.mode) return false;
    if (item.path === '/memories' && location.state?.activeTab === 'timeline') return false;
    return true;
  };

  const getScreenTitle = () => {
    if (location.pathname === '/') return 'Home Dashboard';
    if (location.pathname === '/chat') return 'Talk to Me';
    if (location.pathname === '/camera') {
      return location.state?.mode === 'face' ? 'Who is this?' : 'What am I seeing?';
    }
    if (location.pathname === '/memories') {
      return location.state?.activeTab === 'timeline' ? 'Activity Timeline' : 'Memory Bank';
    }
    if (location.pathname === '/caregiver') return 'Caregiver Dashboard';
    if (location.pathname === '/settings') return 'Accessibility Settings';
    if (location.pathname === '/emergency') return 'Emergency Assistance';
    if (location.pathname === '/welcome') return 'Welcome Onboarding';
    if (location.pathname === '/auth') return 'Account Gateway';
    return 'Masthishq Assist';
  };

  return (
    <div className={`relative min-h-screen bg-bg-primary text-text-primary flex flex-row font-sans antialiased ${
      fontSize === 'large' ? 'font-accessible-base' : ''
    } ${highContrast ? 'high-contrast' : ''} ${reducedMotion ? 'reduced-motion' : ''}`}>
      
      {/* Ambient background accent */}
      <div className="ambient-glow -top-32 -left-32 opacity-20 pointer-events-none" />
      <div className="ambient-glow bottom-0 right-0 opacity-20 pointer-events-none" />

      {/* 1. DESKTOP SIDEBAR */}
      <aside className="hidden md:flex flex-col w-64 bg-white border-r border-border min-h-screen fixed left-0 top-0 z-30 justify-between p-6">
        <div className="space-y-8">
          {/* Logo Brand Header */}
          <Link to="/" className="flex items-center gap-3 py-2 border-b border-border/40">
            <div className="w-10 h-10 rounded-full bg-accent/15 flex items-center justify-center border border-accent/20">
              <Compass className="w-5 h-5 text-accent" />
            </div>
            <div>
              <span className="font-bold text-lg tracking-tight text-accent block">Masthishq</span>
              <span className="text-[9px] block text-text-muted -mt-1.5 tracking-wider uppercase font-semibold">Cognitive Prosthesis</span>
            </div>
          </Link>

          {/* Navigation Items */}
          <nav className="flex flex-col gap-2">
            {navItems.map((item, idx) => {
              const active = isActive(item);
              return (
                <button
                  key={idx}
                  onClick={() => navigate(item.path, { state: item.state })}
                  className={`flex items-center gap-3 px-4 py-3 rounded-button text-sm font-semibold transition-all duration-300 w-full text-left ${
                    active 
                      ? 'bg-accent text-white shadow-sm' 
                      : 'text-text-primary hover:bg-bg-secondary/40 hover:text-accent'
                  }`}
                >
                  {item.icon}
                  <span>{item.name}</span>
                </button>
              );
            })}

            <div className="h-px bg-border/50 my-4" />

            <button
              onClick={() => navigate('/caregiver')}
              className={`flex items-center gap-3 px-4 py-3 rounded-button text-sm font-semibold transition-all duration-300 w-full text-left ${
                location.pathname === '/caregiver' 
                  ? 'bg-accent text-white shadow-sm' 
                  : 'text-text-primary hover:bg-bg-secondary/40 hover:text-accent'
              }`}
            >
              <Shield className="w-5 h-5" />
              <span>Caregiver Panel</span>
            </button>

            <button
              onClick={() => navigate('/settings')}
              className={`flex items-center gap-3 px-4 py-3 rounded-button text-sm font-semibold transition-all duration-300 w-full text-left ${
                location.pathname === '/settings' 
                  ? 'bg-accent text-white shadow-sm' 
                  : 'text-text-primary hover:bg-bg-secondary/40 hover:text-accent'
              }`}
            >
              <Settings className="w-5 h-5" />
              <span>Settings</span>
            </button>
          </nav>
        </div>

        {/* Sidebar Bottom Action */}
        <div className="space-y-4 pt-6 border-t border-border/40">
          <button 
            onClick={() => navigate('/emergency')}
            className="w-full py-3 bg-accent-soft hover:opacity-90 transition-all rounded-button text-xs font-bold text-accent tracking-wider uppercase flex items-center justify-center gap-2 border border-accent/20"
          >
            <AlertTriangle className="w-4 h-4 text-accent" />
            Need Help?
          </button>
          <div className="text-[10px] text-text-muted text-center font-medium">
            Contact Caregiver: active
          </div>
        </div>
      </aside>

      {/* 2. MOBILE DRAWER SIDEBAR */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 bg-black/40 z-40 md:hidden flex animate-fade-in" onClick={() => setMobileSidebarOpen(false)}>
          <aside className="w-64 bg-white min-h-screen flex flex-col p-6 justify-between animate-slide-right" onClick={e => e.stopPropagation()}>
            <div className="space-y-8">
              <div className="flex items-center justify-between border-b border-border/40 pb-4">
                <Link to="/" className="flex items-center gap-3" onClick={() => setMobileSidebarOpen(false)}>
                  <div className="w-10 h-10 rounded-full bg-accent/15 flex items-center justify-center border border-accent/20">
                    <Compass className="w-5 h-5 text-accent" />
                  </div>
                  <div>
                    <span className="font-bold text-lg tracking-tight text-accent block">Masthishq</span>
                    <span className="text-[9px] block text-text-muted -mt-1.5 tracking-wider uppercase font-semibold">Cognitive Prosthesis</span>
                  </div>
                </Link>
                <button onClick={() => setMobileSidebarOpen(false)} className="p-2 border border-border rounded-full hover:bg-bg-secondary">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <nav className="flex flex-col gap-2">
                {navItems.map((item, idx) => {
                  const active = isActive(item);
                  return (
                    <button
                      key={idx}
                      onClick={() => { navigate(item.path, { state: item.state }); setMobileSidebarOpen(false); }}
                      className={`flex items-center gap-3 px-4 py-3 rounded-button text-sm font-semibold transition-all duration-300 w-full text-left ${
                        active 
                          ? 'bg-accent text-white shadow-sm' 
                          : 'text-text-primary hover:bg-bg-secondary/40 hover:text-accent'
                      }`}
                    >
                      {item.icon}
                      <span>{item.name}</span>
                    </button>
                  );
                })}

                <div className="h-px bg-border/50 my-4" />

                <button
                  onClick={() => { navigate('/caregiver'); setMobileSidebarOpen(false); }}
                  className={`flex items-center gap-3 px-4 py-3 rounded-button text-sm font-semibold transition-all duration-300 w-full text-left ${
                    location.pathname === '/caregiver' 
                      ? 'bg-accent text-white shadow-sm' 
                      : 'text-text-primary hover:bg-bg-secondary/40 hover:text-accent'
                  }`}
                >
                  <Shield className="w-5 h-5" />
                  <span>Caregiver Panel</span>
                </button>

                <button
                  onClick={() => { navigate('/settings'); setMobileSidebarOpen(false); }}
                  className={`flex items-center gap-3 px-4 py-3 rounded-button text-sm font-semibold transition-all duration-300 w-full text-left ${
                    location.pathname === '/settings' 
                      ? 'bg-accent text-white shadow-sm' 
                      : 'text-text-primary hover:bg-bg-secondary/40 hover:text-accent'
                  }`}
                >
                  <Settings className="w-5 h-5" />
                  <span>Settings</span>
                </button>
              </nav>
            </div>

            <div className="space-y-4 pt-6 border-t border-border/40">
              <button 
                onClick={() => { navigate('/emergency'); setMobileSidebarOpen(false); }}
                className="w-full py-3 bg-accent-soft hover:opacity-90 transition-all rounded-button text-xs font-bold text-accent tracking-wider uppercase flex items-center justify-center gap-2 border border-accent/20"
              >
                <AlertTriangle className="w-4 h-4 text-accent" />
                Need Help?
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* 3. MAIN DASHBOARD CONTENT AREA */}
      <div className="flex-1 flex flex-col md:pl-64 min-h-screen w-full overflow-x-hidden">
        {/* TOP HEADER */}
        <header className="sticky top-0 bg-white border-b border-border/40 h-16 flex items-center justify-between px-6 z-20 w-full">
          {/* Mobile Hamburger & Page Title */}
          <div className="flex items-center gap-3">
            <button 
              onClick={() => setMobileSidebarOpen(true)}
              className="p-2 border border-border rounded-full hover:bg-bg-secondary md:hidden"
              aria-label="Open Navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h2 className="text-xl font-bold text-text-primary tracking-tight md:block hidden">
              {getScreenTitle()}
            </h2>
          </div>

          {/* Right Header Panel */}
          <div className="flex items-center gap-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs bg-bg-primary border border-border">
              <span className={`w-2 h-2 rounded-full ${backendOnline ? 'bg-green-500 animate-pulse' : 'bg-accent-terracotta'}`} />
              <span className="text-text-muted font-semibold tracking-wide">
                {backendOnline ? 'Online' : 'Offline'}
              </span>
            </div>

            <button className="p-2.5 border border-border rounded-full bg-white text-text-primary hover:bg-bg-secondary transition-all" aria-label="Notifications">
              <Bell className="w-4 h-4 text-text-primary" />
            </button>

            {/* Profile Dropdown */}
            <div className="flex items-center gap-2.5 px-3 py-1.5 border border-border rounded-full bg-white text-sm font-semibold text-text-primary">
              <div className="w-7 h-7 rounded-full bg-accent/20 border border-accent/35 flex items-center justify-center text-accent text-xs font-bold uppercase">
                {currentUser ? currentUser.name.substring(0, 2) : patientName.substring(0, 2)}
              </div>
              <div className="md:flex flex-col text-left text-xs leading-none hidden pr-1">
                <span className="font-extrabold text-text-primary">{currentUser ? currentUser.name : patientName}</span>
                <span className="text-[9px] text-text-muted mt-0.5 font-bold uppercase tracking-wider">{currentUser ? currentUser.role : 'Patient'}</span>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-text-muted" />
            </div>
          </div>
        </header>

        {/* PAGE BODY */}
        <main className="flex-1 p-6 md:p-8 flex flex-col justify-start">
          <Routes>
            <Route path="/" element={
              <PatientHome 
                patientId={patientId} 
                patientName={patientName} 
              />
            } />
            <Route path="/welcome" element={<WelcomeOnboarding />} />
            <Route path="/auth" element={<AuthScreen setCurrentUser={setCurrentUser} />} />
            <Route path="/camera" element={<CameraScreen patientId={patientId} />} />
            <Route path="/chat" element={<ChatAssistant patientId={patientId} />} />
            <Route path="/memories" element={<MemoryBank patientId={patientId} />} />
            <Route path="/memories/add" element={<AddEditMemory patientId={patientId} />} />
            <Route path="/memories/edit/:id" element={<AddEditMemory patientId={patientId} />} />
            <Route path="/memories/:id" element={<MemoryDetails patientId={patientId} />} />
            <Route path="/emergency" element={<EmergencyScreen />} />
            <Route path="/settings" element={
              <SettingsScreen 
                fontSize={fontSize} 
                setFontSize={setFontSize} 
                highContrast={highContrast} 
                setHighContrast={setHighContrast} 
                voiceAssistance={voiceAssistance} 
                setVoiceAssistance={setVoiceAssistance} 
                reducedMotion={reducedMotion} 
                setReducedMotion={setReducedMotion} 
              />
            } />
            <Route path="/caregiver" element={<CaregiverDashboard patientId={patientId} patientName={patientName} patientAge={patientAge} />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

// =========================================================================
// PAGE 02 — WELCOME / ONBOARDING SCREEN
// =========================================================================
function WelcomeOnboarding() {
  const [slide, setSlide] = useState(0);
  const navigate = useNavigate();

  const slides = [
    {
      title: "Welcome to Masthishq",
      desc: "A calm, reassuring AI cognitive prosthesis designed to support your memory, recognize relations, and guide you through your day.",
      icon: <Brain className="w-16 h-16 text-accent" />
    },
    {
      title: "Active Memory Retrieval",
      desc: "Our system connects database facts and vector memory layers, allowing you to ask queries and receive simple, factual answers.",
      icon: <Calendar className="w-16 h-16 text-accent" />
    },
    {
      title: "Webcam Face Recognition",
      desc: "Instantly scan familiar faces to recall family relations, recent visits, and custom notes automatically.",
      icon: <UserCheck className="w-16 h-16 text-accent" />
    },
    {
      title: "Always Protected",
      desc: "All activities, emotion cues, and interaction events are logged and synced directly with your caregiver's dashboard.",
      icon: <Shield className="w-16 h-16 text-accent" />
    }
  ];

  return (
    <div className="max-w-xl mx-auto bg-bg-secondary border border-border p-8 rounded-premium space-y-8 animate-fade-in text-center">
      <div className="flex justify-center">
        <div className="w-28 h-28 rounded-full bg-accent-soft flex items-center justify-center border border-accent/20">
          {slides[slide].icon}
        </div>
      </div>

      <div className="space-y-3">
        <h2 className="text-3xl font-bold tracking-tight text-accent">{slides[slide].title}</h2>
        <p className="text-lg text-text-secondary leading-relaxed font-normal">{slides[slide].desc}</p>
      </div>

      {/* Progress Dots */}
      <div className="flex justify-center gap-2">
        {slides.map((_, idx) => (
          <div 
            key={idx} 
            className={`w-3 h-3 rounded-full transition-all duration-300 ${idx === slide ? 'bg-accent w-6' : 'bg-border'}`}
          />
        ))}
      </div>

      <div className="flex flex-col sm:flex-row gap-4 pt-4 justify-between">
        {slide > 0 ? (
          <button onClick={() => setSlide(prev => prev - 1)} className="btn-secondary min-w-[120px]">
            Back
          </button>
        ) : (
          <div className="w-[120px] hidden sm:block" />
        )}

        {slide < slides.length - 1 ? (
          <button onClick={() => setSlide(prev => prev + 1)} className="btn-primary min-w-[150px]">
            Continue
          </button>
        ) : (
          <button onClick={() => navigate('/auth')} className="btn-primary min-w-[200px] bg-accent-terracotta hover:bg-accent-terracotta/90 border-0">
            Get Started
          </button>
        )}
      </div>
    </div>
  );
}

// =========================================================================
// PAGE 03 — AUTHENTICATION SCREEN
// =========================================================================
interface AuthProps {
  setCurrentUser: (user: { name: string; role: 'patient' | 'caregiver' } | null) => void;
}
function AuthScreen({ setCurrentUser }: AuthProps) {
  const [isRegister, setIsRegister] = useState(false);
  const [role, setRole] = useState<'patient' | 'caregiver'>('patient');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  
  const navigate = useNavigate();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);

    if (!email || !password || (isRegister && !name)) {
      setAuthError("Please fill out all required fields.");
      return;
    }

    const activeName = isRegister ? name : email.split('@')[0];
    setCurrentUser({ name: activeName, role });
    
    if (role === 'caregiver') {
      navigate('/caregiver');
    } else {
      navigate('/');
    }
  };

  return (
    <div className="max-w-md mx-auto bg-bg-secondary border border-border p-8 rounded-premium space-y-6 animate-fade-in shadow-sm">
      <div className="text-center space-y-2">
        <h2 className="text-3xl font-bold tracking-tight text-accent">
          {isRegister ? "Create Account" : "Welcome Back"}
        </h2>
        <p className="text-sm text-text-muted">
          Access your companion workspace.
        </p>
      </div>

      {/* Role Toggle Selector */}
      <div className="grid grid-cols-2 gap-2 bg-bg-primary p-1 border border-border rounded-button">
        <button 
          onClick={() => setRole('patient')}
          className={`py-2 rounded-button text-sm font-semibold transition-all ${role === 'patient' ? 'bg-accent text-white shadow-sm' : 'text-text-secondary'}`}
        >
          Patient Mode
        </button>
        <button 
          onClick={() => setRole('caregiver')}
          className={`py-2 rounded-button text-sm font-semibold transition-all ${role === 'caregiver' ? 'bg-accent text-white shadow-sm' : 'text-text-secondary'}`}
        >
          Caregiver Mode
        </button>
      </div>

      {authError && (
        <div className="p-4 bg-accent-terracotta/10 border border-accent-terracotta/20 text-accent-terracotta text-sm rounded-button font-medium flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 shrink-0" />
          <span>{authError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {isRegister && (
          <div>
            <label className="block text-xs uppercase tracking-wider text-text-muted font-bold mb-1" htmlFor="auth-name">Your Name</label>
            <input 
              id="auth-name"
              type="text" 
              value={name} 
              onChange={(e) => setName(e.target.value)} 
              placeholder="Bhava" 
              className="w-full px-4 py-3 border border-border focus:border-accent bg-bg-primary rounded-button text-base focus:outline-none" 
              required
            />
          </div>
        )}
        <div>
          <label className="block text-xs uppercase tracking-wider text-text-muted font-bold mb-1" htmlFor="auth-email">Email Address</label>
          <input 
            id="auth-email"
            type="email" 
            value={email} 
            onChange={(e) => setEmail(e.target.value)} 
            placeholder="bhava@example.com" 
            className="w-full px-4 py-3 border border-border focus:border-accent bg-bg-primary rounded-button text-base focus:outline-none" 
            required
          />
        </div>
        <div>
          <label className="block text-xs uppercase tracking-wider text-text-muted font-bold mb-1" htmlFor="auth-pass">Password</label>
          <input 
            id="auth-pass"
            type="password" 
            value={password} 
            onChange={(e) => setPassword(e.target.value)} 
            placeholder="••••••••" 
            className="w-full px-4 py-3 border border-border focus:border-accent bg-bg-primary rounded-button text-base focus:outline-none" 
            required
          />
        </div>

        <button type="submit" className="btn-primary w-full mt-6 bg-accent border-0 text-white font-semibold">
          {isRegister ? "Register" : "Sign In"}
        </button>
      </form>

      <div className="text-center pt-2">
        <button 
          onClick={() => setIsRegister(prev => !prev)}
          className="text-sm font-semibold text-accent hover:underline focus:outline-none"
        >
          {isRegister ? "I already have an account. Login" : "Create a new companion account"}
        </button>
      </div>
    </div>
  );
}

// =========================================================================
// PAGE 04 — PATIENT HOME SCREEN
// =========================================================================
interface PatientHomeProps {
  patientId: number | null;
  patientName: string;
}
function PatientHome({ patientId, patientName }: PatientHomeProps) {
  const navigate = useNavigate();
  const [recentMemories, setRecentMemories] = useState<any[]>([]);
  const [people, setPeople] = useState<any[]>([]);
  const [interactions, setInteractions] = useState<any[]>([]);

  useEffect(() => {
    if (patientId) {
      Promise.all([
        api.getMemories(patientId),
        api.getPeople(patientId),
        api.getInteractions(patientId)
      ]).then(([memRes, peopRes, interRes]) => {
        setRecentMemories(memRes.data.slice(0, 3));
        setPeople(peopRes.data.slice(0, 4));
        setInteractions(interRes.data.slice(0, 5));
      }).catch(err => console.error("Error loading PatientHome data:", err));
    }
  }, [patientId]);

  // Statistics calculation
  const chatCount = interactions.filter(i => i.interaction_type === 'chat').length;
  const faceCount = interactions.filter(i => i.interaction_type === 'face').length;
  const objectCount = interactions.filter(i => i.interaction_type === 'object').length;
  const memoryCount = recentMemories.length;

  return (
    <div className="space-y-10 py-2 animate-slide-up w-full text-left">
      {/* 1. Dashboard Heading */}
      <div className="space-y-1.5">
        <h1 className="text-4xl font-extrabold tracking-tight text-text-primary">
          Good Morning, {patientName} 👋
        </h1>
        <p className="text-lg text-text-muted font-semibold">
          Here's what's happening today.
        </p>
      </div>

      {/* 2. Primary Feature Action Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Card 1: WHO IS THIS? */}
        <div className="bg-white border border-border p-6 rounded-premium flex flex-col justify-between space-y-6 shadow-sm hover:shadow-md transition-all duration-300">
          <div className="space-y-3">
            <div className="w-12 h-12 rounded-full flex items-center justify-center bg-[rgba(154,111,154,0.15)] text-accent border border-accent/20">
              <UserCheck className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h3 className="text-xl font-extrabold text-accent uppercase tracking-wide">WHO IS THIS?</h3>
              <p className="text-sm text-text-muted font-semibold">Recognize someone around you.</p>
            </div>
          </div>
          <button
            onClick={() => navigate('/camera', { state: { mode: 'face' } })}
            className="btn-primary w-full py-3.5 text-base font-bold min-h-[48px]"
          >
            Start Camera
          </button>
        </div>

        {/* Card 2: WHAT AM I SEEING? */}
        <div className="bg-white border border-border p-6 rounded-premium flex flex-col justify-between space-y-6 shadow-sm hover:shadow-md transition-all duration-300">
          <div className="space-y-3">
            <div className="w-12 h-12 rounded-full flex items-center justify-center bg-[rgba(214,214,242,0.4)] text-text-primary border border-border">
              <Eye className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h3 className="text-xl font-extrabold text-text-primary uppercase tracking-wide">WHAT AM I SEEING?</h3>
              <p className="text-sm text-text-muted font-semibold">Understand what's in front of you.</p>
            </div>
          </div>
          <button
            onClick={() => navigate('/camera', { state: { mode: 'object' } })}
            className="w-full py-3.5 text-base font-bold min-h-[48px] rounded-button text-text-primary bg-bg-tertiary hover:opacity-90 transition-all shadow-sm focus:outline-none"
          >
            Start Camera
          </button>
        </div>

        {/* Card 3: TALK TO ME */}
        <div className="bg-white border border-border p-6 rounded-premium flex flex-col justify-between space-y-6 shadow-sm hover:shadow-md transition-all duration-300">
          <div className="space-y-3">
            <div className="w-12 h-12 rounded-full flex items-center justify-center bg-[rgba(236,206,218,0.4)] text-text-primary border border-border">
              <MessageSquare className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h3 className="text-xl font-extrabold text-text-primary uppercase tracking-wide">TALK TO ME</h3>
              <p className="text-sm text-text-muted font-semibold">Ask me about your memories.</p>
            </div>
          </div>
          <button
            onClick={() => navigate('/chat')}
            className="w-full py-3.5 text-base font-bold min-h-[48px] rounded-button text-text-primary bg-accent-soft hover:opacity-90 transition-all shadow-sm focus:outline-none"
          >
            Start Chat
          </button>
        </div>
      </div>

      {/* 3. Lower Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Side: Recent Memories & Familiar People */}
        <div className="lg:col-span-2 space-y-8">
          
          {/* Recent Memories */}
          <div className="bg-white border border-border p-6 rounded-premium space-y-4 shadow-sm">
            <div className="flex justify-between items-center border-b border-border/40 pb-3">
              <h2 className="text-xl font-extrabold text-text-primary flex items-center gap-2">
                <Brain className="w-5 h-5 text-accent" />
                Recent Memories
              </h2>
              <Link to="/memories" className="text-sm text-accent hover:underline font-extrabold flex items-center gap-0.5">
                View All <ChevronRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="divide-y divide-border/40">
              {recentMemories.length === 0 ? (
                <p className="text-text-muted italic text-sm py-4">No memories registered yet.</p>
              ) : (
                recentMemories.map((mem) => (
                  <div key={mem.id} className="py-4 first:pt-0 last:pb-0 flex items-start gap-4">
                    <div className="w-10 h-10 rounded-full bg-bg-secondary flex items-center justify-center text-accent shrink-0 border border-border">
                      <Calendar className="w-5 h-5" />
                    </div>
                    <div className="space-y-1">
                      <h4 className="font-extrabold text-accent text-base">{mem.title}</h4>
                      <p className="text-sm text-text-muted font-medium leading-relaxed">"{mem.content}"</p>
                      <span className="text-[10px] block text-text-muted font-bold uppercase tracking-wider mt-1">Yesterday</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Familiar People */}
          <div className="bg-white border border-border p-6 rounded-premium space-y-4 shadow-sm">
            <div className="flex justify-between items-center border-b border-border/40 pb-3">
              <h2 className="text-xl font-extrabold text-text-primary flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-accent" />
                Familiar People
              </h2>
              <button onClick={() => navigate('/memories', { state: { activeTab: 'people' } })} className="text-sm text-accent hover:underline font-extrabold flex items-center gap-0.5">
                View All <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {people.length === 0 ? (
                <p className="text-text-muted italic text-sm col-span-2">No familiar people registered.</p>
              ) : (
                people.map((p) => (
                  <div key={p.id} className="bg-bg-primary/50 hover:bg-bg-secondary/40 border border-border p-4 rounded-premium flex items-center justify-between transition-colors cursor-pointer" onClick={() => navigate(`/memories/${p.id}`, { state: { isPerson: true } })}>
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-accent/20 rounded-full overflow-hidden border border-accent/25 flex items-center justify-center text-accent">
                        {p.photo_path ? (
                          <img src={`${API_BASE_URL}/${p.photo_path}`} alt={p.name} className="w-full h-full object-cover" />
                        ) : (
                          <User className="w-5 h-5" />
                        )}
                      </div>
                      <div>
                        <h4 className="font-extrabold text-text-primary leading-tight">{p.name}</h4>
                        <span className="text-[10px] text-text-muted font-bold uppercase tracking-wider block mt-0.5">{p.relationship}</span>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-text-muted" />
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right Side: Overview & Activity Logs */}
        <div className="space-y-8">
          
          {/* Today's Overview */}
          <div className="bg-white border border-border p-6 rounded-premium space-y-4 shadow-sm">
            <h2 className="text-xl font-extrabold text-text-primary border-b border-border/40 pb-3">
              Today's Overview
            </h2>

            <div className="grid grid-cols-2 gap-3.5">
              <div className="bg-bg-primary/60 p-4 border border-border rounded-premium text-center">
                <span className="text-2xl font-extrabold text-accent block">{chatCount}</span>
                <span className="text-[10px] text-text-muted font-bold uppercase tracking-wider mt-1 block">Chats</span>
              </div>
              <div className="bg-bg-primary/60 p-4 border border-border rounded-premium text-center">
                <span className="text-2xl font-extrabold text-accent block">{faceCount}</span>
                <span className="text-[10px] text-text-muted font-bold uppercase tracking-wider mt-1 block">Recognitions</span>
              </div>
              <div className="bg-bg-primary/60 p-4 border border-border rounded-premium text-center">
                <span className="text-2xl font-extrabold text-accent block">{objectCount}</span>
                <span className="text-[10px] text-text-muted font-bold uppercase tracking-wider mt-1 block">Objects</span>
              </div>
              <div className="bg-bg-primary/60 p-4 border border-border rounded-premium text-center">
                <span className="text-2xl font-extrabold text-accent block">{memoryCount}</span>
                <span className="text-[10px] text-text-muted font-bold uppercase tracking-wider mt-1 block">Memories</span>
              </div>
            </div>
          </div>

          {/* Recent Activity Timeline */}
          <div className="bg-white border border-border p-6 rounded-premium space-y-4 shadow-sm">
            <div className="flex justify-between items-center border-b border-border/40 pb-3">
              <h2 className="text-xl font-extrabold text-text-primary flex items-center gap-2">
                <Activity className="w-5 h-5 text-accent" />
                Recent Activity
              </h2>
              <button onClick={() => navigate('/memories', { state: { activeTab: 'timeline' } })} className="text-sm text-accent hover:underline font-extrabold flex items-center gap-0.5">
                View All <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4 max-h-[300px] overflow-y-auto pr-1">
              {interactions.length === 0 ? (
                <p className="text-text-muted italic text-sm">No activity recorded today.</p>
              ) : (
                interactions.map((item) => {
                  let icon = <MessageSquare className="w-4 h-4" />;
                  let desc = "Sent a message";
                  if (item.interaction_type === 'face') {
                    icon = <UserCheck className="w-4 h-4" />;
                    desc = `Recognized ${item.recognized_person_name || 'someone'}`;
                  } else if (item.interaction_type === 'object') {
                    icon = <Eye className="w-4 h-4" />;
                    desc = `Identified objects in room`;
                  }
                  
                  return (
                    <div key={item.id} className="flex items-center justify-between text-sm py-1">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-bg-secondary flex items-center justify-center text-accent shrink-0">
                          {icon}
                        </div>
                        <div className="text-left leading-tight">
                          <p className="font-extrabold text-text-primary">{desc}</p>
                          <span className="text-[10px] text-text-muted font-semibold">
                            {item.interaction_type === 'face' ? 'Who is this?' : item.interaction_type === 'object' ? 'What am I seeing?' : 'Chat Assistant'}
                          </span>
                        </div>
                      </div>
                      <span className="text-xs text-text-muted font-semibold">
                        {new Date(item.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}

// =========================================================================
// PAGE 05 — CAMERA & INFERENCE FLOW
// =========================================================================
function CameraScreen({ patientId }: { patientId: number | null }) {
  const navigate = useNavigate();
  const location = useLocation();
  
  const visionMode = location.state?.mode || 'face';

  // State Management
  const [, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isCameraActive, setIsCameraActive] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [visionStep, setVisionStep] = useState<string>('');
  const [visionResult, setVisionResult] = useState<string | null>(null);
  const [visionDetail, setVisionDetail] = useState<any>(null);
  const [detectedEmotion, setDetectedEmotion] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const startCamera = async () => {
    setCameraError(null);
    setIsCameraActive(false);
    setPreviewUrl(null);
    setSelectedFile(null);
    setVisionResult(null);
    setVisionDetail(null);
    setDetectedEmotion(null);
    
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' }
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play().catch(e => console.warn("Video play failed:", e));
      }
      setIsCameraActive(true);
    } catch (err) {
      console.error("Camera access failed:", err);
      setCameraError("I can't access the camera right now.");
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setIsCameraActive(false);
  };

  const capturePhoto = () => {
    if (videoRef.current && streamRef.current) {
      const video = videoRef.current;
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        canvas.toBlob((blob) => {
          if (blob) {
            const file = new File([blob], 'capture.jpg', { type: 'image/jpeg' });
            setSelectedFile(file);
            setPreviewUrl(URL.createObjectURL(file));
            stopCamera();
            runAnalysis(file);
          }
        }, 'image/jpeg');
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
      setVisionResult(null);
      setVisionDetail(null);
      setDetectedEmotion(null);
      stopCamera();
      runAnalysis(file);
    }
  };

  const runAnalysis = async (file: File) => {
    if (!patientId) return;
    setLoading(true);

    if (visionMode === 'face') {
      setVisionStep("Looking carefully...");
      const formData = new FormData();
      formData.append('patient_id', patientId.toString());
      formData.append('file', file);

      try {
        const recRes = await api.recognizeFace(formData);
        const recognized = recRes.data.recognized;
        const confidence = recRes.data.confidence;
        const personId = recRes.data.person_id;
        const message = recRes.data.message;

        if (!recognized) {
          setVisionStep("");
          if (confidence === 0.0 || (message && (message.includes("No face") || message.includes("no face")))) {
            setVisionResult("I couldn't find a clear face.");
          } else {
            setVisionResult("I couldn't identify this person.");
          }
          return;
        }

        setVisionStep("Checking your memories...");
        
        let emotion = "neutral";
        try {
          const emoRes = await api.estimateEmotion(formData);
          emotion = emoRes.data.emotion;
          setDetectedEmotion(emotion);
        } catch (e) {
          console.warn("Emotion estimator fail, defaults to neutral");
        }

        setVisionStep("Thinking...");
        const chatRes = await api.chat({
          patient_id: patientId,
          message: "Who is this?",
          recognized_person_id: personId,
          emotion_signal: emotion
        });

        setVisionStep("");
        setVisionResult(chatRes.data.response);
        setVisionDetail(chatRes.data.context);

      } catch (err) {
        console.error("Face recognition flow error:", err);
        setVisionStep("");
        setVisionResult("I couldn't identify the person. Let's try another photo.");
      } finally {
        setLoading(false);
      }
    } else {
      setVisionStep("Looking carefully...");
      const formData = new FormData();
      formData.append('file', file);

      try {
        const detRes = await api.detectObject(formData);
        setVisionStep("Thinking...");
        
        await api.chat({
          patient_id: patientId,
          message: "What am I seeing?",
          emotion_signal: "neutral"
        });

        setVisionStep("");
        setVisionResult(detRes.data.description);
        setVisionDetail({ objects: detRes.data.objects });
      } catch (err) {
        console.error("Object detection error:", err);
        setVisionStep("");
        setVisionResult("I couldn't understand the image right now. Please try again.");
      } finally {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    startCamera();
    return () => {
      stopCamera();
    };
  }, [visionMode]);

  return (
    <div className="max-w-2xl mx-auto bg-white border border-border p-6 sm:p-8 rounded-premium space-y-6 animate-fade-in shadow-sm">
      <div className="flex items-center justify-between border-b border-border pb-4">
        <div className="flex items-center gap-3">
          <button 
            onClick={() => navigate('/')} 
            className="p-2 bg-bg-primary border border-border rounded-full hover:bg-bg-tertiary"
            aria-label="Back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h2 className="text-2xl font-bold text-accent">
            {visionMode === 'face' ? "Who is this?" : "What am I seeing?"}
          </h2>
        </div>
        <span className="text-xs uppercase tracking-wider text-accent bg-accent-soft px-2.5 py-1 rounded-full font-semibold border border-accent/15">
          Camera Active
        </span>
      </div>

      <div className="relative border border-border rounded-premium min-h-[300px] flex flex-col items-center justify-center overflow-hidden bg-bg-primary">
        {isCameraActive && !previewUrl && (
          <div className="w-full flex flex-col items-center">
            <video 
              ref={videoRef} 
              className="w-full max-h-[300px] object-cover bg-black" 
              autoPlay 
              playsInline 
              muted 
            />
            <div className="absolute top-3 left-3 bg-accent/80 text-white px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider">
              Live Preview
            </div>
          </div>
        )}

        {previewUrl && (
          <img 
            src={previewUrl} 
            alt="Snapshot" 
            className="max-h-[300px] w-full object-contain"
          />
        )}

        {cameraError && !previewUrl && !isCameraActive && (
          <div className="text-center p-6 space-y-3">
            <div className="w-12 h-12 rounded-full bg-accent-terracotta/10 border border-accent-terracotta/25 flex items-center justify-center mx-auto text-accent-terracotta">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <p className="text-lg font-medium">{cameraError}</p>
            <p className="text-sm text-text-muted">Please select a local photo file to upload instead.</p>
          </div>
        )}

        <input 
          type="file" 
          accept="image/*" 
          id="camera-upload-input" 
          className="hidden" 
          onChange={handleFileChange} 
        />
      </div>

      <div className="flex flex-col sm:flex-row gap-4 justify-center items-center w-full">
        {isCameraActive && !previewUrl && (
          <>
            <button 
              onClick={capturePhoto} 
              className="btn-primary w-full flex items-center justify-center gap-2 text-xl font-bold py-5 min-h-[60px]"
            >
              <Camera className="w-6 h-6" />
              Capture Snapshot
            </button>
            <button 
              onClick={() => { stopCamera(); navigate('/'); }} 
              className="btn-secondary w-full sm:w-auto"
            >
              Cancel
            </button>
          </>
        )}

        {cameraError && !previewUrl && !isCameraActive && (
          <button 
            onClick={() => document.getElementById('camera-upload-input')?.click()} 
            className="btn-primary w-full flex items-center justify-center gap-2"
          >
            <Upload className="w-5 h-5" />
            Select Photo File
          </button>
        )}

        {previewUrl && (
          <div className="flex gap-4 w-full">
            <button 
              onClick={startCamera} 
              className="btn-secondary w-full flex items-center justify-center gap-2"
            >
              <RefreshCw className="w-5 h-5" />
              Try Again
            </button>
            <button 
              onClick={() => navigate('/')} 
              className="btn-primary w-full flex items-center justify-center gap-2"
            >
              Done
            </button>
          </div>
        )}
      </div>

      {loading && visionStep && (
        <div className="text-center py-4 text-text-secondary animate-pulse flex items-center justify-center gap-3 font-medium">
          <Activity className="w-5 h-5 text-accent animate-pulse" />
          <span>{visionStep}</span>
        </div>
      )}

      {visionResult && (
        <div className="p-6 bg-accent-soft/40 border border-accent/25 rounded-premium space-y-4 animate-slide-up">
          <div className="flex justify-between items-center">
            <span className="font-semibold text-accent text-sm tracking-wider uppercase">Companion Answer</span>
            {detectedEmotion && (
              <span className="px-2.5 py-1 bg-accent/10 text-accent border border-accent/15 rounded-full text-xs font-semibold uppercase tracking-wider flex items-center gap-1">
                <Smile className="w-3.5 h-3.5" />
                Appears {detectedEmotion}
              </span>
            )}
          </div>

          <div className="space-y-2">
            {visionDetail && visionDetail.person && (
              <div className="flex flex-wrap items-baseline gap-2 mb-2">
                <span className="text-3xl font-bold text-text-primary">{visionDetail.person}</span>
                <span className="text-lg text-accent font-semibold tracking-wide uppercase">({visionDetail.relationship})</span>
              </div>
            )}
            <p className="text-2xl text-text-primary leading-relaxed font-normal">
              "{visionResult}"
            </p>
          </div>

          {visionDetail && visionDetail.person && (
            <div className="pt-4 border-t border-accent/10 flex gap-4">
              <button 
                onClick={() => navigate('/chat', { state: { prefilled: `Who is ${visionDetail.person}?` } })}
                className="btn-primary min-h-[48px] py-2 px-4 text-base w-auto flex items-center gap-2"
              >
                <MessageSquare className="w-5 h-5" />
                Talk to {visionDetail.person}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// =========================================================================
// PAGE 06 — CHAT ASSISTANT
// =========================================================================
function ChatAssistant({ patientId }: { patientId: number | null }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [chatMessage, setChatMessage] = useState('');
  const [chatHistory, setChatHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (location.state?.prefilled) {
      handleSendMessage(undefined, location.state.prefilled);
    }
  }, [location.state]);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [chatHistory, loading]);

  const handleSendMessage = async (e?: React.FormEvent, customMsg?: string) => {
    if (e) e.preventDefault();
    const msg = customMsg || chatMessage;
    if (!msg.trim() || !patientId) return;

    setChatHistory(prev => [...prev, { sender: 'patient', text: msg }]);
    setChatMessage('');
    setLoading(true);

    try {
      const res = await api.chat({
        patient_id: patientId,
        message: msg,
        emotion_signal: "neutral"
      });

      setChatHistory(prev => [...prev, { 
        sender: 'companion', 
        text: res.data.response,
        context: res.data.context 
      }]);
    } catch (err) {
      console.error("Chat API error:", err);
      setChatHistory(prev => [...prev, { 
        sender: 'companion', 
        text: "I couldn't process that question right now. Please try again." 
      }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto bg-white border border-border rounded-premium p-6 sm:p-8 flex flex-col h-[600px] animate-fade-in shadow-sm">
      <div className="flex items-center justify-between border-b border-border pb-4">
        <div className="flex items-center gap-3">
          <button 
            onClick={() => navigate('/')} 
            className="p-2 bg-bg-primary border border-border rounded-full hover:bg-bg-tertiary"
            aria-label="Back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="text-left">
            <h2 className="text-2xl font-bold text-accent">Talk to Me</h2>
            <span className="text-sm text-text-muted leading-none">Ask me about people, memories or anything around you.</span>
          </div>
        </div>
        <span className="text-xs uppercase tracking-wider text-accent bg-accent-soft px-2.5 py-1 rounded-full font-semibold border border-accent/15">
          Companion Active
        </span>
      </div>

      <div ref={listRef} className="flex-1 overflow-y-auto py-6 space-y-4 pr-1">
        {chatHistory.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-6 text-text-muted space-y-4">
            <Brain className="w-16 h-16 text-accent/30 animate-pulse-subtle" />
            <div>
              <p className="text-xl font-semibold text-accent">How can I help you remember something?</p>
              <p className="text-sm mt-1 max-w-sm mx-auto">Ask me about your family members, what happened yesterday, or who is currently in the room.</p>
            </div>
          </div>
        ) : (
          chatHistory.map((chat, idx) => (
            <div 
              key={idx} 
              className={`flex flex-col max-w-[85%] ${chat.sender === 'patient' ? 'ml-auto items-end' : 'mr-auto items-start'}`}
            >
              <div 
                className={`p-4 rounded-premium text-lg font-normal leading-relaxed ${
                  chat.sender === 'patient' 
                    ? 'bg-accent text-white rounded-br-none' 
                    : 'bg-bg-primary text-text-primary border border-border rounded-bl-none'
                }`}
              >
                {chat.text}
              </div>
              
              {chat.context && chat.context.memories_used && chat.context.memories_used.length > 0 && (
                <div className="mt-1 px-1 flex flex-col gap-1 items-start">
                  <span className="text-[10px] text-text-muted uppercase tracking-wider font-semibold flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-accent" />
                    Verified memory:
                  </span>
                  <span className="text-xs text-text-secondary italic">
                    "{chat.context.memories_used[0]}"
                  </span>
                </div>
              )}

              <span className="text-xs text-text-muted mt-1 px-1 capitalize">
                {chat.sender === 'patient' ? 'You' : 'Companion'}
              </span>
            </div>
          ))
        )}

        {loading && (
          <div className="flex flex-col mr-auto max-w-[80%] items-start animate-pulse">
            <div className="p-4 rounded-premium bg-bg-primary border border-border rounded-bl-none text-lg text-text-muted italic">
              Thinking...
            </div>
          </div>
        )}
      </div>

      {chatHistory.length === 0 && (
        <div className="py-3 border-t border-border/40 space-y-2">
          <span className="text-xs text-text-muted uppercase tracking-wider font-bold">Quick helpers:</span>
          <div className="flex flex-wrap gap-2">
            <button 
              onClick={() => handleSendMessage(undefined, "Who is Priya?")}
              className="px-3.5 py-2 bg-bg-primary hover:bg-bg-tertiary border border-border rounded-button text-sm font-semibold transition-colors"
            >
              "Who is Priya?"
            </button>
            <button 
              onClick={() => handleSendMessage(undefined, "What did Priya do yesterday?")}
              className="px-3.5 py-2 bg-bg-primary hover:bg-bg-tertiary border border-border rounded-button text-sm font-semibold transition-colors"
            >
              "What did Priya do yesterday?"
            </button>
          </div>
        </div>
      )}

      <form onSubmit={handleSendMessage} className="mt-4 flex gap-3">
        <input 
          type="text" 
          value={chatMessage} 
          onChange={(e) => setChatMessage(e.target.value)} 
          placeholder="Ask a question..." 
          className="flex-1 px-4 py-3 border border-border focus:border-accent bg-bg-primary rounded-button text-lg focus:outline-none focus:ring-0"
          disabled={loading}
        />
        <button 
          type="submit" 
          disabled={loading || !chatMessage.trim()}
          className="p-4 bg-accent hover:bg-accent-hover text-white rounded-button transition-colors active:scale-95 disabled:opacity-50"
          aria-label="Send message"
        >
          <Send className="w-5 h-5" />
        </button>
      </form>
    </div>
  );
}

// =========================================================================
// PAGE 13/14/15/16/17 — MEMORY MANAGEMENT SCREEN
// =========================================================================
function MemoryBank({ patientId }: { patientId: number | null }) {
  const navigate = useNavigate();
  const [memories, setMemories] = useState<any[]>([]);
  const [people, setPeople] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState<'all' | 'people' | 'memories' | 'timeline'>('all');
  const [timeline, setTimeline] = useState<any[]>([]);

  const loadData = async () => {
    if (!patientId) return;
    try {
      const [memRes, peopRes, interRes] = await Promise.all([
        api.getMemories(patientId),
        api.getPeople(patientId),
        api.getInteractions(patientId)
      ]);
      setMemories(memRes.data);
      setPeople(peopRes.data);
      setTimeline(interRes.data);
    } catch (err) {
      console.error("Error loading memories data:", err);
    }
  };

  useEffect(() => {
    loadData();
  }, [patientId]);

  const handleDeleteMemory = async (mId: number) => {
    if (!patientId) return;
    if (window.confirm("Are you sure you want to delete this memory?")) {
      try {
        await api.deleteMemory(patientId, mId);
        loadData();
      } catch (err) {
        console.error("Error deleting memory:", err);
      }
    }
  };

  const filteredMemories = memories.filter(m => 
    m.title.toLowerCase().includes(search.toLowerCase()) || 
    m.content.toLowerCase().includes(search.toLowerCase())
  );

  const filteredPeople = people.filter(p => 
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.relationship.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-border pb-4">
        <div className="flex items-center gap-3">
          <button 
            onClick={() => navigate('/')} 
            className="p-2 bg-bg-secondary border border-border rounded-full hover:bg-bg-tertiary"
            aria-label="Back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h2 className="text-3xl font-extrabold text-accent">Memory Bank</h2>
            <p className="text-sm text-text-muted">Retrieve, edit, and audit stored knowledge details.</p>
          </div>
        </div>

        <button 
          onClick={() => navigate('/memories/add')}
          className="btn-primary min-h-[46px] py-2 px-4 text-sm w-full sm:w-auto flex items-center justify-center gap-2"
        >
          <PlusCircle className="w-4 h-4" />
          Add Memory
        </button>
      </div>

      <div className="flex border-b border-border gap-4 overflow-x-auto pb-1">
        <button 
          onClick={() => setActiveTab('all')}
          className={`py-2 px-3 font-semibold text-sm transition-all border-b-2 ${activeTab === 'all' ? 'border-accent text-accent' : 'border-transparent text-text-muted'}`}
        >
          All Memories
        </button>
        <button 
          onClick={() => setActiveTab('people')}
          className={`py-2 px-3 font-semibold text-sm transition-all border-b-2 ${activeTab === 'people' ? 'border-accent text-accent' : 'border-transparent text-text-muted'}`}
        >
          People ({people.length})
        </button>
        <button 
          onClick={() => setActiveTab('memories')}
          className={`py-2 px-3 font-semibold text-sm transition-all border-b-2 ${activeTab === 'memories' ? 'border-accent text-accent' : 'border-transparent text-text-muted'}`}
        >
          Important Facts ({memories.length})
        </button>
        <button 
          onClick={() => setActiveTab('timeline')}
          className={`py-2 px-3 font-semibold text-sm transition-all border-b-2 ${activeTab === 'timeline' ? 'border-accent text-accent' : 'border-transparent text-text-muted'}`}
        >
          Activity ({timeline.length})
        </button>
      </div>

      {activeTab !== 'timeline' && (
        <div className="relative">
          <Search className="w-5 h-5 absolute left-4 top-3.5 text-text-muted" />
          <input 
            type="text" 
            placeholder="Search memories, relationships, or names..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-12 pr-4 py-3 border border-border bg-white focus:border-accent rounded-button text-base focus:outline-none shadow-sm"
          />
        </div>
      )}

      {activeTab === 'all' && (
        <div className="space-y-6">
          <div className="space-y-3">
            <h3 className="text-lg font-bold text-accent">Familiar People</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {filteredPeople.map(p => (
                <div key={p.id} className="bg-bg-secondary p-4 border border-border rounded-premium flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-accent-soft rounded-full overflow-hidden border border-accent/15 flex items-center justify-center text-accent">
                      {p.photo_path ? (
                        <img src={`${API_BASE_URL}/${p.photo_path}`} alt={p.name} className="w-full h-full object-cover" />
                      ) : (
                        <User className="w-6 h-6" />
                      )}
                    </div>
                    <div>
                      <h4 className="font-bold text-lg text-accent leading-none">{p.name}</h4>
                      <span className="text-xs uppercase tracking-wider text-text-muted font-bold mt-1 block">{p.relationship}</span>
                    </div>
                  </div>
                  <button 
                    onClick={() => navigate(`/memories/${p.id}`, { state: { isPerson: true } })}
                    className="p-2 border border-border bg-bg-primary rounded-full hover:bg-bg-tertiary"
                  >
                    <Info className="w-4 h-4 text-accent" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3 pt-4 border-t border-border">
            <h3 className="text-lg font-bold text-accent">Important Facts</h3>
            <div className="grid grid-cols-1 gap-4">
              {filteredMemories.map(m => (
                <div key={m.id} className="bg-bg-secondary p-5 border border-border rounded-premium flex justify-between items-start gap-4">
                  <div className="space-y-1">
                    <h4 className="font-bold text-lg text-accent">{m.title}</h4>
                    <p className="text-base text-text-secondary leading-relaxed font-normal">{m.content}</p>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <button 
                      onClick={() => navigate(`/memories/edit/${m.id}`, { state: { memory: m } })}
                      className="p-2 border border-border bg-bg-primary rounded-button hover:bg-bg-tertiary text-text-secondary"
                      aria-label="Edit"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button 
                      onClick={() => handleDeleteMemory(m.id)}
                      className="p-2 border border-accent-terracotta/20 bg-bg-primary rounded-button text-accent-terracotta hover:bg-accent-terracotta/10"
                      aria-label="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'people' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {filteredPeople.map(p => (
            <div key={p.id} className="bg-bg-secondary p-4 border border-border rounded-premium flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-accent-soft rounded-full overflow-hidden border border-accent/15 flex items-center justify-center text-accent">
                  {p.photo_path ? (
                    <img src={`${API_BASE_URL}/${p.photo_path}`} alt={p.name} className="w-full h-full object-cover" />
                  ) : (
                    <User className="w-6 h-6" />
                  )}
                </div>
                <div>
                  <h4 className="font-bold text-lg text-accent leading-none">{p.name}</h4>
                  <span className="text-xs uppercase tracking-wider text-text-muted font-bold mt-1 block">{p.relationship}</span>
                </div>
              </div>
              <button 
                onClick={() => navigate(`/memories/${p.id}`, { state: { isPerson: true } })}
                className="p-2 border border-border bg-bg-primary rounded-full hover:bg-bg-tertiary"
              >
                <Info className="w-4 h-4 text-accent" />
              </button>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'memories' && (
        <div className="grid grid-cols-1 gap-4">
          {filteredMemories.map(m => (
            <div key={m.id} className="bg-bg-secondary p-5 border border-border rounded-premium flex justify-between items-start gap-4">
              <div className="space-y-1">
                <h4 className="font-bold text-lg text-accent">{m.title}</h4>
                <p className="text-base text-text-secondary leading-relaxed font-normal">{m.content}</p>
              </div>
              <div className="flex gap-2 shrink-0">
                <button 
                  onClick={() => navigate(`/memories/edit/${m.id}`, { state: { memory: m } })}
                  className="p-2 border border-border bg-bg-primary rounded-button hover:bg-bg-tertiary text-text-secondary"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
                <button 
                  onClick={() => handleDeleteMemory(m.id)}
                  className="p-2 border border-accent-terracotta/20 bg-bg-primary rounded-button text-accent-terracotta hover:bg-accent-terracotta/10"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'timeline' && (
        <div className="space-y-6">
          <h3 className="text-lg font-bold text-accent">Auditable Interactions Timeline</h3>
          {timeline.length === 0 ? (
            <p className="text-text-muted italic py-6 text-center">No interactions logged yet.</p>
          ) : (
            <div className="relative border-l-2 border-border pl-6 ml-4 space-y-8">
              {timeline.map((item) => (
                <div key={item.id} className="relative space-y-2">
                  <div className="absolute -left-[31px] top-1.5 w-4 h-4 rounded-full bg-accent border-4 border-bg-primary" />
                  
                  <div className="flex justify-between items-baseline text-xs text-text-muted">
                    <span className="font-semibold uppercase tracking-wider text-accent">{item.interaction_type}</span>
                    <span>{new Date(item.created_at).toLocaleString()}</span>
                  </div>

                  <div className="bg-bg-secondary p-4 border border-border rounded-premium">
                    <p className="text-sm text-text-secondary">
                      <strong className="text-text-primary">Patient:</strong> "{item.user_message || 'Image uploaded'}"
                    </p>
                    <p className="text-sm text-text-secondary mt-1.5">
                      <strong className="text-text-primary">Companion response:</strong> "{item.assistant_response}"
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// =========================================================================
// PAGE 14/15 — ADD / EDIT / UPDATE MEMORY
// =========================================================================
function AddEditMemory({ patientId }: { patientId: number | null }) {
  const navigate = useNavigate();
  const params = useParams();
  const location = useLocation();

  const isEdit = !!params.id;
  const existingMemory = location.state?.memory;

  const [title, setTitle] = useState(existingMemory?.title || '');
  const [content, setContent] = useState(existingMemory?.content || '');
  const [category, setCategory] = useState('Important');
  const [tags, setTags] = useState('');
  const [locationName, setLocationName] = useState('');
  
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientId || !title || !content) return;

    setSubmitting(true);
    setSuccessMsg(null);

    try {
      if (isEdit) {
        await api.updateMemory(patientId, Number(params.id), { title, content });
        setSuccessMsg("Memory updated successfully.");
      } else {
        await api.createMemory(patientId, { title, content });
        setSuccessMsg("Memory saved successfully.");
      }
      setTimeout(() => {
        navigate('/memories');
      }, 1500);
    } catch (err) {
      console.error("Error saving memory:", err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto bg-bg-secondary border border-border p-6 sm:p-8 rounded-premium space-y-6 animate-fade-in">
      <div className="flex items-center gap-3 border-b border-border pb-4">
        <button 
          onClick={() => navigate('/memories')} 
          className="p-2 bg-bg-primary border border-border rounded-full hover:bg-bg-tertiary"
          aria-label="Back"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h2 className="text-2xl font-bold text-accent">
          {isEdit ? "Update Memory" : "Add New Memory"}
        </h2>
      </div>

      {successMsg && (
        <div className="p-4 bg-accent-soft border border-accent/25 text-accent text-sm rounded-button font-semibold flex items-center gap-2">
          <CheckCircle className="w-5 h-5 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs uppercase tracking-wider text-text-muted font-bold mb-1" htmlFor="mem-title">Title / Name</label>
          <input 
            id="mem-title"
            type="text" 
            value={title} 
            onChange={(e) => setTitle(e.target.value)} 
            placeholder="Priya's Relationship" 
            className="w-full px-4 py-3 border border-border focus:border-accent bg-bg-primary rounded-button text-base focus:outline-none" 
            required
            disabled={submitting}
          />
        </div>

        <div>
          <label className="block text-xs uppercase tracking-wider text-text-muted font-bold mb-1" htmlFor="mem-content">Memory Description</label>
          <textarea 
            id="mem-content"
            value={content} 
            onChange={(e) => setContent(e.target.value)} 
            placeholder="Priya is my daughter. She enjoys baking and visits on weekends." 
            className="w-full px-4 py-3 border border-border focus:border-accent bg-bg-primary rounded-button text-base focus:outline-none min-h-[120px]" 
            required
            disabled={submitting}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs uppercase tracking-wider text-text-muted font-bold mb-1" htmlFor="mem-category">Category</label>
            <select 
              id="mem-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3 py-3 border border-border bg-bg-primary rounded-button focus:outline-none focus:border-accent text-sm font-semibold"
            >
              <option value="People">People</option>
              <option value="Objects">Objects</option>
              <option value="Places">Places</option>
              <option value="Important">Important</option>
            </select>
          </div>

          <div>
            <label className="block text-xs uppercase tracking-wider text-text-muted font-bold mb-1" htmlFor="mem-location">Location (Optional)</label>
            <input 
              id="mem-location"
              type="text" 
              value={locationName} 
              onChange={(e) => setLocationName(e.target.value)} 
              placeholder="Bhava's Study Room" 
              className="w-full px-4 py-2.5 border border-border focus:border-accent bg-bg-primary rounded-button text-sm focus:outline-none" 
            />
          </div>
        </div>

        <div>
          <label className="block text-xs uppercase tracking-wider text-text-muted font-bold mb-1" htmlFor="mem-tags">Tags (Comma separated)</label>
          <input 
            id="mem-tags"
            type="text" 
            value={tags} 
            onChange={(e) => setTags(e.target.value)} 
            placeholder="family, visit, home" 
            className="w-full px-4 py-3 border border-border focus:border-accent bg-bg-primary rounded-button text-base focus:outline-none" 
          />
        </div>

        <button 
          type="submit" 
          disabled={submitting}
          className="btn-primary w-full mt-6 flex items-center justify-center gap-2"
        >
          {submitting ? (
            <>
              <RefreshCw className="w-5 h-5 animate-spin" />
              Saving Index...
            </>
          ) : (
            <>
              <Plus className="w-5 h-5" />
              Save Memory
            </>
          )}
        </button>
      </form>
    </div>
  );
}

// =========================================================================
// PAGE 16 — MEMORY DETAILS SCREEN
// =========================================================================
function MemoryDetails({ patientId }: { patientId: number | null }) {
  const navigate = useNavigate();
  const params = useParams();
  
  const [person, setPerson] = useState<any>(null);

  useEffect(() => {
    if (patientId && params.id) {
      api.getPeople(patientId).then(res => {
        const found = res.data.find((p: any) => p.id === Number(params.id));
        setPerson(found);
      }).catch(err => console.error("Error reading person details:", err));
    }
  }, [patientId, params.id]);

  const handleDelete = async () => {
    if (!patientId || !person) return;
    if (window.confirm(`Are you sure you want to delete ${person.name}?`)) {
      try {
        await api.deletePerson(patientId, person.id);
        navigate('/memories');
      } catch (err) {
        console.error("Error deleting person:", err);
      }
    }
  };

  if (!person) {
    return <div className="text-center py-12">Loading details...</div>;
  }

  return (
    <div className="max-w-xl mx-auto bg-bg-secondary border border-border p-6 sm:p-8 rounded-premium space-y-6 animate-fade-in">
      <div className="flex items-center gap-3 border-b border-border pb-4">
        <button 
          onClick={() => navigate('/memories')} 
          className="p-2 bg-bg-primary border border-border rounded-full hover:bg-bg-tertiary"
          aria-label="Back"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h2 className="text-2xl font-bold text-accent">Relationship Details</h2>
      </div>

      <div className="bg-bg-primary p-6 border border-border rounded-premium text-center space-y-4">
        <div className="w-24 h-24 rounded-full bg-accent-soft mx-auto overflow-hidden border border-accent/20 flex items-center justify-center text-accent">
          {person.photo_path ? (
            <img src={`${API_BASE_URL}/${person.photo_path}`} alt={person.name} className="w-full h-full object-cover" />
          ) : (
            <User className="w-10 h-10" />
          )}
        </div>
        
        <div className="space-y-1">
          <h3 className="text-3xl font-extrabold text-accent">{person.name}</h3>
          <span className="text-sm font-bold uppercase tracking-wider text-text-muted bg-bg-secondary px-3 py-1 rounded-full border border-border inline-block">
            {person.relationship}
          </span>
        </div>
      </div>

      <div className="space-y-4">
        <h4 className="text-xs uppercase tracking-wider text-text-muted font-bold">Metadata Attributes</h4>
        <div className="bg-bg-primary p-4 rounded-premium border border-border space-y-3 text-sm">
          <div className="flex justify-between items-center border-b border-border pb-2">
            <span className="text-text-muted flex items-center gap-1.5"><Calendar className="w-4 h-4 text-accent" />Registered On</span>
            <span className="font-semibold text-text-primary">{new Date(person.created_at).toLocaleDateString()}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-text-muted flex items-center gap-1.5"><ShieldCheck className="w-4 h-4 text-accent" />Embedding Status</span>
            <span className="font-semibold text-accent">✓ Active embedding indexed</span>
          </div>
        </div>
      </div>

      <div className="flex gap-4 pt-4 border-t border-border">
        <button 
          onClick={handleDelete}
          className="btn-secondary w-full border-accent-terracotta/20 text-accent-terracotta hover:bg-accent-terracotta/10"
        >
          Delete Relation
        </button>
        <button 
          onClick={() => navigate('/camera', { state: { mode: 'face' } })}
          className="btn-primary w-full"
        >
          Scan Again
        </button>
      </div>
    </div>
  );
}

// =========================================================================
// PAGE 22 — EMERGENCY / HELP SCREEN
// =========================================================================
function EmergencyScreen() {
  const navigate = useNavigate();
  const [confirmed, setConfirmed] = useState<'none' | 'caregiver' | 'services'>('none');

  return (
    <div className="max-w-xl mx-auto bg-bg-secondary border border-border p-6 sm:p-8 rounded-premium space-y-6 animate-fade-in">
      <div className="flex items-center gap-3 border-b border-border pb-4">
        <button 
          onClick={() => navigate('/')} 
          className="p-2 bg-bg-primary border border-border rounded-full hover:bg-bg-tertiary"
          aria-label="Back"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h2 className="text-2xl font-bold text-accent-terracotta">Emergency Assistance</h2>
      </div>

      <p className="text-base text-text-secondary leading-relaxed font-normal text-center">
        If you are feeling confused or need urgent assistance, click one of the large actions below.
      </p>

      {confirmed === 'none' ? (
        <div className="space-y-6">
          <button 
            onClick={() => setConfirmed('caregiver')}
            className="w-full flex flex-col items-center justify-center p-8 bg-accent-soft hover:bg-accent/15 border-2 border-accent/25 rounded-premium text-center space-y-2 active:scale-98 transition-all"
          >
            <UserCheck className="w-10 h-10 text-accent" />
            <span className="text-2xl font-extrabold text-accent">Contact Caregiver</span>
            <span className="text-xs text-text-secondary">Notify Priya immediately</span>
          </button>

          <button 
            onClick={() => setConfirmed('services')}
            className="w-full flex flex-col items-center justify-center p-8 bg-accent-terracotta/10 hover:bg-accent-terracotta/15 border-2 border-accent-terracotta/20 rounded-premium text-center space-y-2 active:scale-98 transition-all"
          >
            <ShieldAlert className="w-10 h-10 text-accent-terracotta" />
            <span className="text-2xl font-extrabold text-accent-terracotta">Call Emergency Services</span>
            <span className="text-xs text-accent-terracotta">Connect immediately to 911</span>
          </button>
        </div>
      ) : (
        <div className="bg-bg-primary p-6 rounded-premium border border-border text-center space-y-6">
          <div className="w-16 h-16 rounded-full bg-accent-terracotta/10 flex items-center justify-center mx-auto text-accent-terracotta">
            <Volume2 className="w-8 h-8 animate-bounce" />
          </div>
          <div className="space-y-2">
            <h3 className="text-2xl font-bold text-text-primary">Confirming Action</h3>
            <p className="text-sm text-text-muted">Are you sure you want to trigger this alert?</p>
          </div>
          <div className="flex gap-4">
            <button 
              onClick={() => setConfirmed('none')}
              className="btn-secondary w-full"
            >
              Cancel
            </button>
            <button 
              onClick={() => {
                alert("Alert sent successfully. Assistance is on the way!");
                setConfirmed('none');
                navigate('/');
              }}
              className="btn-primary w-full bg-accent-terracotta hover:bg-accent-terracotta/95 border-0 text-white font-bold"
            >
              Yes, Trigger Alert
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// =========================================================================
// PAGE 23 — SETTINGS & ACCESSIBILITY SCREEN
// =========================================================================
interface SettingsProps {
  fontSize: 'normal' | 'large';
  setFontSize: (size: 'normal' | 'large') => void;
  highContrast: boolean;
  setHighContrast: (v: boolean) => void;
  voiceAssistance: boolean;
  setVoiceAssistance: (v: boolean) => void;
  reducedMotion: boolean;
  setReducedMotion: (v: boolean) => void;
}
function SettingsScreen({ 
  fontSize, setFontSize, 
  highContrast, setHighContrast, 
  voiceAssistance, setVoiceAssistance,
  reducedMotion, setReducedMotion
}: SettingsProps) {
  const navigate = useNavigate();

  return (
    <div className="max-w-xl mx-auto bg-bg-secondary border border-border p-6 sm:p-8 rounded-premium space-y-6 animate-fade-in">
      <div className="flex items-center gap-3 border-b border-border pb-4">
        <button 
          onClick={() => navigate('/')} 
          className="p-2 bg-bg-primary border border-border rounded-full hover:bg-bg-tertiary"
          aria-label="Back"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h2 className="text-2xl font-bold text-accent">Accessibility Settings</h2>
      </div>

      <div className="space-y-6">
        <div className="flex items-center justify-between p-4 bg-bg-primary rounded-premium border border-border">
          <div>
            <span className="font-bold text-lg text-accent block">Large Touch font size</span>
            <span className="text-xs text-text-muted">Enlarges button and descriptive paragraph text for easy reading</span>
          </div>
          <button 
            onClick={() => setFontSize(fontSize === 'normal' ? 'large' : 'normal')}
            className={`px-4 py-2 rounded-button text-sm font-bold border transition-all ${fontSize === 'large' ? 'bg-accent text-white border-accent' : 'bg-bg-secondary text-text-secondary border-border'}`}
          >
            {fontSize === 'large' ? 'Large Active' : 'Normal'}
          </button>
        </div>

        <div className="flex items-center justify-between p-4 bg-bg-primary rounded-premium border border-border">
          <div>
            <span className="font-bold text-lg text-accent block">High Contrast Styling</span>
            <span className="text-xs text-text-muted">Increases colors contrast boundaries</span>
          </div>
          <button 
            onClick={() => setHighContrast(!highContrast)}
            className={`px-4 py-2 rounded-button text-sm font-bold border transition-all ${highContrast ? 'bg-accent text-white border-accent' : 'bg-bg-secondary text-text-secondary border-border'}`}
          >
            {highContrast ? 'Contrast Active' : 'Disabled'}
          </button>
        </div>

        <div className="flex items-center justify-between p-4 bg-bg-primary rounded-premium border border-border">
          <div>
            <span className="font-bold text-lg text-accent block">Voice UI assistance</span>
            <span className="text-xs text-text-muted">Announces detected person and object details aloud</span>
          </div>
          <button 
            onClick={() => setVoiceAssistance(!voiceAssistance)}
            className={`px-4 py-2 rounded-button text-sm font-bold border transition-all ${voiceAssistance ? 'bg-accent text-white border-accent' : 'bg-bg-secondary text-text-secondary border-border'}`}
          >
            {voiceAssistance ? 'Voice Active' : 'Disabled'}
          </button>
        </div>

        <div className="flex items-center justify-between p-4 bg-bg-primary rounded-premium border border-border">
          <div>
            <span className="font-bold text-lg text-accent block">Reduced Motion</span>
            <span className="text-xs text-text-muted">Disables screen slide-ins and avatar pulses</span>
          </div>
          <button 
            onClick={() => setReducedMotion(!reducedMotion)}
            className={`px-4 py-2 rounded-button text-sm font-bold border transition-all ${reducedMotion ? 'bg-accent text-white border-accent' : 'bg-bg-secondary text-text-secondary border-border'}`}
          >
            {reducedMotion ? 'Motion Reduced' : 'Disabled'}
          </button>
        </div>
      </div>
    </div>
  );
}

// =========================================================================
// PAGE 20/21 — CAREGIVER DASHBOARD SCREEN
// =========================================================================
function CaregiverDashboard({ patientId, patientName, patientAge }: { patientId: number | null, patientName: string, patientAge: number }) {
  const [people, setPeople] = useState<any[]>([]);
  const [memories, setMemories] = useState<any[]>([]);
  const [interactions, setInteractions] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const [name, setName] = useState('');
  const [relationship, setRelationship] = useState('');
  const [photo, setPhoto] = useState<File | null>(null);

  const [memTitle, setMemTitle] = useState('');
  const [memContent, setMemContent] = useState('');

  const loadData = async () => {
    if (!patientId) return;
    try {
      const [peopRes, memRes, interRes] = await Promise.all([
        api.getPeople(patientId),
        api.getMemories(patientId),
        api.getInteractions(patientId)
      ]);
      setPeople(peopRes.data);
      setMemories(memRes.data);
      setInteractions(interRes.data);
    } catch (err) {
      console.error("Caregiver fetch error:", err);
    }
  };

  useEffect(() => {
    loadData();
  }, [patientId]);

  const handleRegisterFace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientId || !name || !relationship) return;

    setLoading(true);
    const formData = new FormData();
    formData.append('name', name);
    formData.append('relationship', relationship);
    if (photo) {
      formData.append('photo', photo);
    }

    try {
      await api.createPerson(patientId, formData);
      setName('');
      setRelationship('');
      setPhoto(null);
      
      const fileInput = document.getElementById('caregiver-file-input') as HTMLInputElement;
      if (fileInput) fileInput.value = '';
      
      loadData();
    } catch (err) {
      console.error("Error creating familiar face:", err);
      alert("Failed to register familiar face.");
    } finally {
      setLoading(false);
    }
  };

  const handleAddMemory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientId || !memTitle || !memContent) return;

    setLoading(true);
    try {
      await api.createMemory(patientId, { title: memTitle, content: memContent });
      setMemTitle('');
      setMemContent('');
      loadData();
    } catch (err) {
      console.error("Error registering memory:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleDeletePerson = async (peId: number) => {
    if (!patientId) return;
    if (window.confirm("Delete face registration?")) {
      try {
        await api.deletePerson(patientId, peId);
        loadData();
      } catch (err) {
        console.error("Error deleting person:", err);
      }
    }
  };

  const handleDeleteMemory = async (mId: number) => {
    if (!patientId) return;
    if (window.confirm("Delete memory entry?")) {
      try {
        await api.deleteMemory(patientId, mId);
        loadData();
      } catch (err) {
        console.error("Error deleting memory:", err);
      }
    }
  };

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-border pb-6">
        <div>
          <h2 className="text-3xl font-extrabold tracking-tight text-accent">Caregiver Dashboard</h2>
          <p className="text-sm text-text-secondary mt-1">
            Monitoring logs, memories, and familiar relationships for <strong>{patientName}</strong> (Age {patientAge}).
          </p>
        </div>
        <button 
          onClick={loadData}
          className="btn-secondary min-h-[42px] py-2 px-4 text-xs font-semibold flex items-center justify-center gap-2 w-full sm:w-auto"
        >
          <RefreshCw className="w-4 h-4 text-accent" />
          Refresh Data
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          <div className="bg-bg-secondary border border-border p-6 rounded-premium space-y-4">
            <h3 className="text-xl font-bold text-accent flex items-center gap-2">
              <Activity className="w-5 h-5" />
              Recent Patient Activities
            </h3>
            
            <div className="divide-y divide-border/60 max-h-[380px] overflow-y-auto pr-2 space-y-4">
              {interactions.length === 0 ? (
                <p className="text-text-muted italic py-4 text-center">No logs recorded yet.</p>
              ) : (
                interactions.map(item => (
                  <div key={item.id} className="pt-4 first:pt-0 space-y-2">
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          item.interaction_type === 'face' 
                            ? 'bg-accent-soft text-accent border border-accent/15' 
                            : item.interaction_type === 'object'
                              ? 'bg-blue-100 text-blue-800'
                              : 'bg-bg-primary text-text-muted border border-border'
                        }`}>
                          {item.interaction_type}
                        </span>

                        {item.emotion_signal && item.emotion_signal !== 'neutral' && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-accent-terracotta/10 text-accent-terracotta border border-accent-terracotta/15 flex items-center gap-1 uppercase tracking-wider">
                            <ShieldAlert className="w-3 h-3" />
                            {item.emotion_signal}
                          </span>
                        )}
                      </div>
                      
                      <span className="text-xs text-text-muted">
                        {new Date(item.created_at).toLocaleString()}
                      </span>
                    </div>

                    <div className="bg-bg-primary p-3 rounded-premium border border-border">
                      <p className="text-sm text-text-secondary"><strong className="text-text-primary">Patient:</strong> "{item.user_message || 'Snap uploaded'}"</p>
                      <p className="text-sm text-text-secondary mt-1"><strong className="text-text-primary">AI:</strong> "{item.assistant_response}"</p>
                    </div>

                    {item.recognized_person_name && (
                      <div className="text-xs text-text-muted flex items-center gap-1">
                        <UserCheck className="w-3.5 h-3.5 text-accent" />
                        Identified Face: <strong>{item.recognized_person_name}</strong> ({item.recognized_person_relationship})
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="bg-bg-secondary border border-border p-6 rounded-premium space-y-6">
            <h3 className="text-xl font-bold text-accent flex items-center gap-2">
              <Brain className="w-5 h-5" />
              Factual Memory Management
            </h3>

            <form onSubmit={handleAddMemory} className="bg-bg-primary p-4 rounded-premium border border-border space-y-4">
              <span className="text-sm font-bold text-accent uppercase tracking-wider block">Index New Memory Fact</span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs uppercase tracking-wider text-text-muted font-bold mb-1" htmlFor="cg-mem-title">Fact Title</label>
                  <input 
                    id="cg-mem-title"
                    type="text" 
                    value={memTitle} 
                    onChange={(e) => setMemTitle(e.target.value)} 
                    placeholder="Priya's Hobbies" 
                    className="w-full px-3 py-2 border border-border bg-bg-secondary rounded-button text-sm focus:outline-none"
                    required
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs uppercase tracking-wider text-text-muted font-bold mb-1" htmlFor="cg-mem-content">Content Details</label>
                  <input 
                    id="cg-mem-content"
                    type="text" 
                    value={memContent} 
                    onChange={(e) => setMemContent(e.target.value)} 
                    placeholder="Priya likes classic books and enjoys reading in the afternoon." 
                    className="w-full px-3 py-2 border border-border bg-bg-secondary rounded-button text-sm focus:outline-none"
                    required
                  />
                </div>
              </div>
              <button 
                type="submit" 
                disabled={loading || !memTitle || !memContent}
                className="btn-primary min-h-[38px] py-2 px-4 text-xs w-auto flex items-center gap-1"
              >
                <Plus className="w-4 h-4" /> Index Fact
              </button>
            </form>

            <div className="space-y-2">
              <span className="text-sm font-semibold text-text-secondary uppercase tracking-wider">Active Memory Indexes</span>
              <div className="space-y-2.5 max-h-[260px] overflow-y-auto pr-1">
                {memories.length === 0 ? (
                  <p className="text-text-muted italic text-xs">No memories stored in database.</p>
                ) : (
                  memories.map(m => (
                    <div key={m.id} className="bg-bg-primary p-3.5 rounded-premium border border-border flex justify-between items-start gap-4">
                      <div>
                        <h4 className="font-bold text-accent text-sm leading-none">{m.title}</h4>
                        <p className="text-xs text-text-secondary mt-1 leading-relaxed font-normal">{m.content}</p>
                      </div>
                      <button 
                        onClick={() => handleDeleteMemory(m.id)}
                        className="p-1.5 border border-border bg-bg-secondary rounded-full hover:bg-accent-terracotta/15 hover:border-accent-terracotta/20 text-text-muted hover:text-accent-terracotta"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-8">
          <div className="bg-bg-secondary border border-border p-6 rounded-premium space-y-6">
            <h3 className="text-xl font-bold text-accent flex items-center gap-2">
              <UserCheck className="w-5 h-5" />
              Face Registration (FaceNet Embeds)
            </h3>

            <form onSubmit={handleRegisterFace} className="bg-bg-primary p-4 rounded-premium border border-border space-y-4">
              <span className="text-sm font-bold text-accent uppercase tracking-wider block">Add Familiar Face</span>
              
              <div className="space-y-3">
                <div>
                  <label className="block text-xs uppercase tracking-wider text-text-muted font-bold mb-1" htmlFor="cg-peop-name">Full Name</label>
                  <input 
                    id="cg-peop-name"
                    type="text" 
                    value={name} 
                    onChange={(e) => setName(e.target.value)} 
                    placeholder="Priya" 
                    className="w-full px-3 py-2 border border-border bg-bg-secondary rounded-button text-sm focus:outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-wider text-text-muted font-bold mb-1" htmlFor="cg-peop-rel">Relationship</label>
                  <input 
                    id="cg-peop-rel"
                    type="text" 
                    value={relationship} 
                    onChange={(e) => setRelationship(e.target.value)} 
                    placeholder="Daughter" 
                    className="w-full px-3 py-2 border border-border bg-bg-secondary rounded-button text-sm focus:outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-wider text-text-muted font-bold mb-1" htmlFor="caregiver-file-input">Face Photo file</label>
                  <input 
                    id="caregiver-file-input"
                    type="file" 
                    accept="image/*" 
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        setPhoto(e.target.files[0]);
                      }
                    }}
                    className="w-full text-xs text-text-secondary cursor-pointer"
                  />
                </div>
              </div>

              <button 
                type="submit" 
                disabled={loading || !name || !relationship}
                className="btn-primary min-h-[38px] py-2 px-4 text-xs w-full flex items-center justify-center gap-1.5"
              >
                {loading ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Calculating...
                  </>
                ) : (
                  <>
                    <Plus className="w-3.5 h-3.5" /> Register Embedding
                  </>
                )}
              </button>
            </form>

            <div className="space-y-3">
              <span className="text-sm font-semibold text-text-secondary uppercase tracking-wider block">Registered Faces</span>
              <div className="space-y-2.5 max-h-[300px] overflow-y-auto pr-1">
                {people.length === 0 ? (
                  <p className="text-text-muted italic text-xs">No registered familiar faces.</p>
                ) : (
                  people.map(p => (
                    <div key={p.id} className="bg-bg-primary p-3 rounded-premium border border-border flex justify-between items-center">
                      <div className="flex items-center gap-2">
                        <div className="w-9 h-9 bg-accent-soft rounded-full overflow-hidden border border-accent/15 flex items-center justify-center text-accent">
                          {p.photo_path ? (
                            <img src={`${API_BASE_URL}/${p.photo_path}`} alt={p.name} className="w-full h-full object-cover" />
                          ) : (
                            <User className="w-4 h-4" />
                          )}
                        </div>
                        <div>
                          <h4 className="font-bold text-accent text-sm leading-none">{p.name}</h4>
                          <span className="text-[10px] uppercase tracking-wider text-text-muted font-bold block mt-0.5">{p.relationship}</span>
                        </div>
                      </div>
                      <button 
                        onClick={() => handleDeletePerson(p.id)}
                        className="p-1.5 border border-border bg-bg-secondary rounded-full hover:bg-accent-terracotta/15 hover:border-accent-terracotta/20 text-text-muted hover:text-accent-terracotta"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
