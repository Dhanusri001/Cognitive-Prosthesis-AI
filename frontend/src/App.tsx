import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { 
  Heart, Brain, Eye, Compass, ArrowRight, Activity, ArrowLeft, 
  Camera, Upload, Send, User, Trash2, Plus, UserCheck, ShieldAlert,
  Smile, ShieldCheck, RefreshCw, MessageSquare
} from 'lucide-react';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

export default function App() {
  const [currentMode, setCurrentMode] = useState<'patient' | 'caregiver'>('patient');
  const [patientId, setPatientId] = useState<number | null>(null);
  const [patientName, setPatientName] = useState<string>('Bhava');
  const [patientAge, setPatientAge] = useState<number>(65);
  const [backendOnline, setBackendOnline] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);

  // Caregiver lists
  const [people, setPeople] = useState<any[]>([]);
  const [memories, setMemories] = useState<any[]>([]);
  const [interactions, setInteractions] = useState<any[]>([]);
  
  // Forms
  const [newPersonName, setNewPersonName] = useState('');
  const [newPersonRelationship, setNewPersonRelationship] = useState('');
  const [newPersonPhoto, setNewPersonPhoto] = useState<File | null>(null);
  const [newMemoryTitle, setNewMemoryTitle] = useState('');
  const [newMemoryContent, setNewMemoryContent] = useState('');

  // Active Patient Actions
  const [activeAction, setActiveAction] = useState<'home' | 'vision-face' | 'vision-object' | 'chat' | 'memories'>('home');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  
  // Vision Process Steps
  const [visionStep, setVisionStep] = useState<string>('');
  const [visionResult, setVisionResult] = useState<string | null>(null);
  const [visionDetail, setVisionDetail] = useState<any>(null);
  const [detectedEmotion, setDetectedEmotion] = useState<string | null>(null);

  // Chat conversation
  const [chatMessage, setChatMessage] = useState('');
  const [chatHistory, setChatHistory] = useState<{ sender: 'patient' | 'companion', text: string, details?: any }[]>([]);

  // Setup patient on load
  useEffect(() => {
    const checkBackendAndSetup = async () => {
      try {
        const healthRes = await axios.get(`${API_BASE_URL}/health`);
        if (healthRes.data && healthRes.data.status === 'healthy') {
          setBackendOnline(true);
          
          // Get or Create seed Patient (Bhava)
          const patRes = await axios.get(`${API_BASE_URL}/patients`);
          let patientObj = patRes.data.find((p: any) => p.full_name === 'Bhava');
          
          if (!patientObj && patRes.data.length > 0) {
            patientObj = patRes.data[0];
          } else if (!patientObj) {
            // Create patient
            const createRes = await axios.post(`${API_BASE_URL}/patients/`, {
              full_name: 'Bhava',
              age: 65
            });
            patientObj = createRes.data;
          }
          
          setPatientId(patientObj.id);
          setPatientName(patientObj.full_name);
          setPatientAge(patientObj.age);
          
          // Load dashboard details
          loadCaregiverData(patientObj.id);
        }
      } catch (err) {
        console.error("Backend not reachable:", err);
        setBackendOnline(false);
        // Load offline mockup if needed
      }
    };
    checkBackendAndSetup();
  }, []);

  const loadCaregiverData = async (pId: number) => {
    try {
      const [peopleRes, memRes, interRes] = await Promise.all([
        axios.get(`${API_BASE_URL}/patients/${pId}/people`),
        axios.get(`${API_BASE_URL}/patients/${pId}/memories`),
        axios.get(`${API_BASE_URL}/patients/${pId}/interactions`)
      ]);
      setPeople(peopleRes.data);
      setMemories(memRes.data);
      setInteractions(interRes.data);
    } catch (err) {
      console.error("Error loading caregiver dashboard details:", err);
    }
  };

  const handleRefreshCaregiver = () => {
    if (patientId) loadCaregiverData(patientId);
  };

  // Switch view handler
  const handleModeSwitch = () => {
    const nextMode = currentMode === 'patient' ? 'caregiver' : 'patient';
    setCurrentMode(nextMode);
    // Reload history/data when going to dashboard
    if (nextMode === 'caregiver' && patientId) {
      loadCaregiverData(patientId);
    }
  };

  // Add Known Person
  const handleAddPerson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientId || !newPersonName || !newPersonRelationship) return;
    
    setLoading(true);
    const formData = new FormData();
    formData.append('name', newPersonName);
    formData.append('relationship', newPersonRelationship);
    if (newPersonPhoto) {
      formData.append('photo', newPersonPhoto);
    }

    try {
      await axios.post(`${API_BASE_URL}/patients/${patientId}/people/`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setNewPersonName('');
      setNewPersonRelationship('');
      setNewPersonPhoto(null);
      // Reset file input element
      const fileInput = document.getElementById('person-photo-input') as HTMLInputElement;
      if (fileInput) fileInput.value = '';
      
      loadCaregiverData(patientId);
    } catch (err) {
      console.error("Error adding known person:", err);
      alert("Failed to register person. Make sure the backend is running and file format is valid.");
    } finally {
      setLoading(false);
    }
  };

  // Add Memory
  const handleAddMemory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientId || !newMemoryTitle || !newMemoryContent) return;

    setLoading(true);
    try {
      await axios.post(`${API_BASE_URL}/patients/${patientId}/memories/`, {
        title: newMemoryTitle,
        content: newMemoryContent
      });
      setNewMemoryTitle('');
      setNewMemoryContent('');
      loadCaregiverData(patientId);
    } catch (err) {
      console.error("Error adding memory:", err);
    } finally {
      setLoading(false);
    }
  };

  // Delete Memory
  const handleDeleteMemory = async (mId: number) => {
    if (!patientId) return;
    try {
      await axios.delete(`${API_BASE_URL}/patients/${patientId}/memories/${mId}`);
      loadCaregiverData(patientId);
    } catch (err) {
      console.error("Error deleting memory:", err);
    }
  };

  // Delete Known Person
  const handleDeletePerson = async (peId: number) => {
    if (!patientId) return;
    try {
      await axios.delete(`${API_BASE_URL}/patients/${patientId}/people/${peId}`);
      loadCaregiverData(patientId);
    } catch (err) {
      console.error("Error deleting known person:", err);
    }
  };

  // Handle image selection in Patient Mode
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
      setVisionResult(null);
      setVisionDetail(null);
      setDetectedEmotion(null);
    }
  };

  // Process Face Recognition ("Who is this?")
  const handleProcessFace = async () => {
    if (!selectedFile || !patientId) return;
    
    setLoading(true);
    setVisionResult(null);
    setVisionDetail(null);
    setDetectedEmotion(null);
    
    setVisionStep("Looking carefully...");

    const formData = new FormData();
    formData.append('patient_id', patientId.toString());
    formData.append('file', selectedFile);

    try {
      // 1. Run Face Recognition
      const recRes = await axios.post(`${API_BASE_URL}/recognize-face`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      setVisionStep("Checking your memories...");
      
      const recognized = recRes.data.recognized;
      const confidence = recRes.data.confidence;
      const personId = recRes.data.person_id;
      const name = recRes.data.name;
      const relationship = recRes.data.relationship;
      
      // 2. Fetch Emotion Cue
      let emotion = "neutral";
      try {
        const emoRes = await axios.post(`${API_BASE_URL}/estimate-emotion`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        emotion = emoRes.data.emotion;
        setDetectedEmotion(emotion);
      } catch (e) {
        console.warn("Emotion estimation service failed, continuing with neutral:", e);
      }

      setVisionStep("Building guidance response...");

      // 3. Orchestrate Chat to fuse Context
      const message = "Who is this?";
      const chatRes = await axios.post(`${API_BASE_URL}/chat`, {
        patient_id: patientId,
        message: message,
        recognized_person_id: personId,
        emotion_signal: emotion
      });

      setVisionStep("");
      setVisionResult(chatRes.data.response);
      setVisionDetail(chatRes.data.context);
      
      // Log interaction in state
      loadCaregiverData(patientId);

    } catch (err) {
      console.error("Error recognizing face:", err);
      setVisionStep("");
      setVisionResult("I couldn't identify the person from this image. Let's try another photo.");
    } finally {
      setLoading(false);
    }
  };

  // Process Object Detection ("What am I seeing?")
  const handleProcessObject = async () => {
    if (!selectedFile || !patientId) return;

    setLoading(true);
    setVisionResult(null);
    setVisionDetail(null);
    setVisionStep("Looking at the image...");

    const formData = new FormData();
    formData.append('file', selectedFile);

    try {
      // 1. Run YOLO Object Detection
      const detRes = await axios.post(`${API_BASE_URL}/detect-object`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      setVisionStep("Building guidance response...");
      
      // Construct a chat description
      const desc = detRes.data.description;
      const objects = detRes.data.objects;
      
      // log interaction as object detection
      const message = "What am I seeing?";
      const chatRes = await axios.post(`${API_BASE_URL}/chat`, {
        patient_id: patientId,
        message: message,
        emotion_signal: "neutral" // Keep emotion neutral for object checks
      });

      // Update response with description + general reassurance
      setVisionStep("");
      setVisionResult(desc);
      setVisionDetail({
        objects: objects
      });
      
      // Reload logs
      loadCaregiverData(patientId);

    } catch (err) {
      console.error("Error detecting object:", err);
      setVisionStep("");
      setVisionResult("I couldn't understand the image right now. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Send Patient Chat Message
  const handleSendChatMessage = async (e?: React.FormEvent, customMsg?: string) => {
    if (e) e.preventDefault();
    const msg = customMsg || chatMessage;
    if (!msg.trim() || !patientId) return;

    // Add user message to local log
    const newUserMsg = { sender: 'patient' as const, text: msg };
    setChatHistory(prev => [...prev, newUserMsg]);
    setChatMessage('');
    setLoading(true);

    try {
      // Fused chat call
      const res = await axios.post(`${API_BASE_URL}/chat`, {
        patient_id: patientId,
        message: msg,
        emotion_signal: "neutral"
      });

      setChatHistory(prev => [...prev, { 
        sender: 'companion' as const, 
        text: res.data.response,
        details: res.data.context
      }]);
      
      loadCaregiverData(patientId);
    } catch (err) {
      console.error("Error sending chat:", err);
      setChatHistory(prev => [...prev, { 
        sender: 'companion' as const, 
        text: "I'm right here with you. How can I support you?" 
      }]);
    } finally {
      setLoading(false);
    }
  };

  // Static templates helper
  const handleSelectPreMessage = (text: string) => {
    handleSendChatMessage(undefined, text);
  };

  return (
    <div className="relative min-h-screen bg-bg-primary text-text-primary flex flex-col font-sans antialiased">
      {/* Background ambient glow details */}
      <div className="ambient-glow -top-32 -left-32 opacity-40" />
      <div className="ambient-glow bottom-0 right-0 opacity-40" />

      {/* Main Top Header - Global Navbar */}
      <header className="relative z-20 w-full max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-row justify-between items-center border-b border-border/50">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-accent/15 flex items-center justify-center border border-accent/20">
            <Compass className="w-5 h-5 text-accent" />
          </div>
          <div>
            <span className="font-semibold text-lg tracking-tight">Antigravity</span>
            <span className="text-xs block text-text-muted -mt-1">Cognitive Prosthesis</span>
          </div>
        </div>

        <div className="flex items-center gap-4">
          {/* Connection Status indicator */}
          <div className="hidden sm:inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs bg-bg-secondary border border-border">
            <Activity className={`w-3.5 h-3.5 ${backendOnline ? 'text-accent animate-pulse' : 'text-accent-terracotta'}`} />
            <span className="text-text-secondary">
              Backend: {backendOnline ? 'Online' : 'Offline (Fallback Mode)'}
            </span>
          </div>

          <button
            onClick={handleModeSwitch}
            className="px-4 py-2 text-sm font-medium text-text-primary bg-bg-secondary hover:bg-bg-tertiary border border-border rounded-button transition-all duration-300 active:scale-95 flex items-center gap-2 shadow-sm"
          >
            {currentMode === 'patient' ? (
              <>
                <Heart className="w-4 h-4 text-accent-terracotta" />
                Caregiver Mode
              </>
            ) : (
              <>
                <User className="w-4 h-4 text-accent" />
                Patient View
              </>
            )}
          </button>
        </div>
      </header>

      {/* Main Application Container */}
      <main className="relative z-10 flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-6 flex flex-col justify-center">
        {currentMode === 'patient' ? (
          /* ========================================================================= */
          /* 1. PATIENT COMPANION VIEW                                                 */
          /* ========================================================================= */
          <div className="max-w-4xl mx-auto w-full flex-1 flex flex-col justify-center my-6">
            
            {activeAction === 'home' && (
              <div className="space-y-12 text-center py-6 animate-slide-up">
                {/* Reassuring Greeting & Dynamic Companion Avatar */}
                <div className="space-y-4">
                  <div className="relative w-36 h-36 mx-auto">
                    {/* Pulsing visual element representing the companion avatar */}
                    <div className="absolute inset-0 rounded-full bg-accent/5 animate-pulse-subtle scale-110" />
                    <div className="absolute inset-2 rounded-full bg-accent/10 border border-accent/20 flex items-center justify-center">
                      <Brain className="w-14 h-14 text-accent" />
                    </div>
                  </div>
                  <h1 className="text-4xl font-bold tracking-tight">
                    Hello, {patientName}.
                  </h1>
                  <p className="text-xl text-text-secondary font-light max-w-lg mx-auto">
                    I am your companion today. What would you like assistance with?
                  </p>
                </div>

                {/* Primary Touch Actions - Large, accessible touch targets */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 max-w-2xl mx-auto">
                  <button
                    onClick={() => { setActiveAction('vision-face'); setVisionResult(null); setVisionDetail(null); setPreviewUrl(null); }}
                    className="flex flex-col items-center justify-center p-8 bg-bg-secondary hover:bg-bg-tertiary border border-border hover:border-accent/40 rounded-premium transition-all duration-300 text-center space-y-4 group min-h-[160px] active:scale-98"
                  >
                    <div className="w-12 h-12 rounded-full bg-accent/10 flex items-center justify-center group-hover:bg-accent/20 transition-colors">
                      <UserCheck className="w-6 h-6 text-accent" />
                    </div>
                    <span className="text-xl font-medium">Who is this?</span>
                  </button>

                  <button
                    onClick={() => { setActiveAction('vision-object'); setVisionResult(null); setVisionDetail(null); setPreviewUrl(null); }}
                    className="flex flex-col items-center justify-center p-8 bg-bg-secondary hover:bg-bg-tertiary border border-border hover:border-accent/40 rounded-premium transition-all duration-300 text-center space-y-4 group min-h-[160px] active:scale-98"
                  >
                    <div className="w-12 h-12 rounded-full bg-accent/10 flex items-center justify-center group-hover:bg-accent/20 transition-colors">
                      <Eye className="w-6 h-6 text-accent" />
                    </div>
                    <span className="text-xl font-medium">What am I seeing?</span>
                  </button>

                  <button
                    onClick={() => setActiveAction('chat')}
                    className="flex flex-col items-center justify-center p-8 bg-bg-secondary hover:bg-bg-tertiary border border-border hover:border-accent/40 rounded-premium transition-all duration-300 text-center space-y-4 group min-h-[160px] active:scale-98"
                  >
                    <div className="w-12 h-12 rounded-full bg-accent/10 flex items-center justify-center group-hover:bg-accent/20 transition-colors">
                      <MessageSquare className="w-6 h-6 text-accent" />
                    </div>
                    <span className="text-xl font-medium">Talk to me</span>
                  </button>

                  <button
                    onClick={() => setActiveAction('memories')}
                    className="flex flex-col items-center justify-center p-8 bg-bg-secondary hover:bg-bg-tertiary border border-border hover:border-accent/40 rounded-premium transition-all duration-300 text-center space-y-4 group min-h-[160px] active:scale-98"
                  >
                    <div className="w-12 h-12 rounded-full bg-accent/10 flex items-center justify-center group-hover:bg-accent/20 transition-colors">
                      <Brain className="w-6 h-6 text-accent" />
                    </div>
                    <span className="text-xl font-medium">My family & memories</span>
                  </button>
                </div>
              </div>
            )}

            {/* A. WHO IS THIS? / WHAT AM I SEEING? (VISION ASSISTANT CAMERA INTERFACE) */}
            {(activeAction === 'vision-face' || activeAction === 'vision-object') && (
              <div className="bg-bg-secondary border border-border rounded-premium p-6 sm:p-8 space-y-6 animate-fade-in max-w-2xl mx-auto w-full">
                <div className="flex items-center justify-between border-b border-border/60 pb-4">
                  <div className="flex items-center gap-3">
                    <button 
                      onClick={() => setActiveAction('home')} 
                      className="p-2 bg-bg-primary border border-border rounded-full hover:bg-bg-tertiary"
                      aria-label="Back"
                    >
                      <ArrowLeft className="w-5 h-5" />
                    </button>
                    <h2 className="text-2xl font-bold">
                      {activeAction === 'vision-face' ? "Who is this?" : "What am I seeing?"}
                    </h2>
                  </div>
                  <span className="text-xs uppercase tracking-wider text-accent bg-accent-soft px-2.5 py-1 rounded-full font-medium">
                    Camera Assistant
                  </span>
                </div>

                {/* Upload / Capture Preview Area */}
                <div className="relative border-2 border-dashed border-border/80 rounded-premium min-h-[260px] flex flex-col items-center justify-center overflow-hidden bg-bg-primary">
                  {previewUrl ? (
                    <img 
                      src={previewUrl} 
                      alt="Captured scene" 
                      className="max-h-[300px] w-full object-contain"
                    />
                  ) : (
                    <div className="text-center p-6 space-y-4">
                      <div className="w-16 h-16 rounded-full bg-bg-secondary border border-border flex items-center justify-center mx-auto text-text-muted">
                        <Camera className="w-8 h-8" />
                      </div>
                      <div>
                        <p className="text-lg font-medium">Upload or select an image</p>
                        <p className="text-sm text-text-muted">Supports camera snapshots and photo uploads</p>
                      </div>
                    </div>
                  )}
                  
                  {/* File Upload Selector */}
                  <input
                    type="file"
                    accept="image/*"
                    id="vision-image-input"
                    className="absolute inset-0 opacity-0 cursor-pointer"
                    onChange={handleFileChange}
                    aria-label="Upload photo"
                  />
                </div>

                {/* Controls and feedback */}
                <div className="flex flex-col sm:flex-row gap-4 justify-between items-center">
                  <button
                    onClick={() => document.getElementById('vision-image-input')?.click()}
                    className="btn-secondary w-full sm:w-auto flex items-center justify-center gap-2"
                  >
                    <Upload className="w-5 h-5" />
                    Change Image
                  </button>

                  <button
                    disabled={!selectedFile || loading}
                    onClick={activeAction === 'vision-face' ? handleProcessFace : handleProcessObject}
                    className={`btn-primary w-full sm:w-auto flex items-center justify-center gap-2 ${(!selectedFile || loading) && 'opacity-50 cursor-not-allowed'}`}
                  >
                    {loading ? (
                      <>
                        <RefreshCw className="w-5 h-5 animate-spin" />
                        Analyzing...
                      </>
                    ) : (
                      <>
                        <ArrowRight className="w-5 h-5" />
                        Analyze Photo
                      </>
                    )}
                  </button>
                </div>

                {/* Loader status labels */}
                {loading && visionStep && (
                  <div className="text-center py-4 text-text-secondary animate-pulse flex items-center justify-center gap-3 font-medium">
                    <Activity className="w-5 h-5 text-accent" />
                    <span>{visionStep}</span>
                  </div>
                )}

                {/* Result Area */}
                {visionResult && (
                  <div className="p-6 bg-accent-soft/40 border border-accent/25 rounded-premium space-y-4 animate-slide-up">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-accent text-sm tracking-wider uppercase">Companion Answer</span>
                      {detectedEmotion && (
                        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold uppercase tracking-wider text-accent bg-accent/10">
                          <Smile className="w-3.5 h-3.5" />
                          Appears {detectedEmotion}
                        </div>
                      )}
                    </div>
                    <p className="text-2xl text-text-primary leading-relaxed font-light">
                      "{visionResult}"
                    </p>
                    
                    {/* Semantic memories details preview */}
                    {visionDetail && visionDetail.memories_used && visionDetail.memories_used.length > 0 && (
                      <div className="border-t border-accent/10 pt-3">
                        <span className="text-xs block text-text-muted uppercase tracking-wider">Memory context verified:</span>
                        <p className="text-xs text-text-secondary italic mt-1">
                          "{visionDetail.memories_used[0]}"
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* B. CONVERSATION VIEW ("Talk to me") */}
            {activeAction === 'chat' && (
              <div className="bg-bg-secondary border border-border rounded-premium p-6 sm:p-8 flex flex-col h-[580px] max-w-2xl mx-auto w-full animate-fade-in">
                <div className="flex items-center justify-between border-b border-border/60 pb-4">
                  <div className="flex items-center gap-3">
                    <button 
                      onClick={() => setActiveAction('home')} 
                      className="p-2 bg-bg-primary border border-border rounded-full hover:bg-bg-tertiary"
                      aria-label="Back"
                    >
                      <ArrowLeft className="w-5 h-5" />
                    </button>
                    <h2 className="text-2xl font-bold">Talk to me</h2>
                  </div>
                  <span className="text-xs uppercase tracking-wider text-accent bg-accent-soft px-2.5 py-1 rounded-full font-medium">
                    Companion Active
                  </span>
                </div>

                {/* Chat History bubble stream */}
                <div className="flex-1 overflow-y-auto py-4 space-y-4 pr-1">
                  {chatHistory.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center p-6 text-text-muted space-y-4">
                      <Brain className="w-12 h-12 text-accent/40" />
                      <div>
                        <p className="text-lg font-medium">Your companion is listening.</p>
                        <p className="text-sm">Ask a question or select one of the helpers below.</p>
                      </div>
                    </div>
                  ) : (
                    chatHistory.map((chat, idx) => (
                      <div 
                        key={idx} 
                        className={`flex flex-col max-w-[80%] ${chat.sender === 'patient' ? 'ml-auto items-end' : 'mr-auto items-start'}`}
                      >
                        <div 
                          className={`p-4 rounded-premium text-lg font-light leading-relaxed ${
                            chat.sender === 'patient' 
                              ? 'bg-accent text-white rounded-br-none' 
                              : 'bg-bg-primary text-text-primary border border-border rounded-bl-none'
                          }`}
                        >
                          {chat.text}
                        </div>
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

                {/* Pre-configured templates shortcuts */}
                {chatHistory.length === 0 && (
                  <div className="py-3 border-t border-border/40 space-y-2">
                    <p className="text-xs text-text-muted uppercase tracking-wider">Quick questions:</p>
                    <div className="flex flex-wrap gap-2">
                      <button 
                        onClick={() => handleSelectPreMessage("Who is Priya?")}
                        className="px-3 py-2 bg-bg-primary hover:bg-bg-tertiary border border-border rounded-button text-sm font-medium"
                      >
                        "Who is Priya?"
                      </button>
                      <button 
                        onClick={() => handleSelectPreMessage("What happened recently?")}
                        className="px-3 py-2 bg-bg-primary hover:bg-bg-tertiary border border-border rounded-button text-sm font-medium"
                      >
                        "What happened recently?"
                      </button>
                      <button 
                        onClick={() => handleSelectPreMessage("Can you remind me about Priya?")}
                        className="px-3 py-2 bg-bg-primary hover:bg-bg-tertiary border border-border rounded-button text-sm font-medium"
                      >
                        "Can you remind me about Priya?"
                      </button>
                    </div>
                  </div>
                )}

                {/* Text entry field */}
                <form onSubmit={handleSendChatMessage} className="mt-4 flex gap-3">
                  <input
                    type="text"
                    value={chatMessage}
                    onChange={(e) => setChatMessage(e.target.value)}
                    placeholder="Type your question..."
                    className="flex-1 px-4 py-3 border border-border focus:border-accent bg-bg-primary rounded-button text-lg focus:outline-none focus:ring-0"
                    disabled={loading}
                    aria-label="Type message"
                  />
                  <button
                    type="submit"
                    disabled={loading || !chatMessage.trim()}
                    className="p-4 bg-accent hover:bg-accent-hover text-white rounded-button transition-colors active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
                    aria-label="Send message"
                  >
                    <Send className="w-5 h-5" />
                  </button>
                </form>
              </div>
            )}

            {/* C. PATIENT MEMORIES VIEWER ("My Memories") */}
            {activeAction === 'memories' && (
              <div className="bg-bg-secondary border border-border rounded-premium p-6 sm:p-8 space-y-6 max-w-2xl mx-auto w-full animate-fade-in">
                <div className="flex items-center justify-between border-b border-border/60 pb-4">
                  <div className="flex items-center gap-3">
                    <button 
                      onClick={() => setActiveAction('home')} 
                      className="p-2 bg-bg-primary border border-border rounded-full hover:bg-bg-tertiary"
                      aria-label="Back"
                    >
                      <ArrowLeft className="w-5 h-5" />
                    </button>
                    <h2 className="text-2xl font-bold">My family & memories</h2>
                  </div>
                  <span className="text-xs uppercase tracking-wider text-accent bg-accent-soft px-2.5 py-1 rounded-full font-medium">
                    Memory Bank
                  </span>
                </div>

                {/* Known People relationship display */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-text-secondary">Familiar People</h3>
                  {people.length === 0 ? (
                    <p className="text-text-muted italic">No registered relationships yet.</p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {people.map((person) => (
                        <div key={person.id} className="bg-bg-primary p-4 rounded-premium border border-border flex items-center gap-4">
                          <div className="w-12 h-12 rounded-full bg-accent/10 border border-accent/20 flex items-center justify-center text-accent">
                            {person.photo_path ? (
                              <img 
                                src={`${API_BASE_URL}/${person.photo_path}`} 
                                alt={person.name} 
                                className="w-full h-full object-cover rounded-full"
                              />
                            ) : (
                              <User className="w-6 h-6" />
                            )}
                          </div>
                          <div>
                            <p className="font-semibold text-lg leading-tight">{person.name}</p>
                            <p className="text-sm text-accent tracking-wide uppercase font-medium">{person.relationship}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Important memories listings */}
                <div className="space-y-4 pt-4 border-t border-border/40">
                  <h3 className="text-lg font-semibold text-text-secondary">Important Memories</h3>
                  {memories.length === 0 ? (
                    <p className="text-text-muted italic">No saved memories found.</p>
                  ) : (
                    <div className="space-y-3">
                      {memories.map((mem) => (
                        <div key={mem.id} className="bg-bg-primary p-5 rounded-premium border border-border">
                          <h4 className="font-semibold text-lg text-text-primary">{mem.title}</h4>
                          <p className="text-text-secondary mt-1 leading-relaxed font-light">{mem.content}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

          </div>
        ) : (
          /* ========================================================================= */
          /* 2. CAREGIVER DASHBOARD VIEW                                               */
          /* ========================================================================= */
          <div className="space-y-8 animate-fade-in">
            {/* Caregiver Title Banner */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-border/60 pb-6">
              <div>
                <h1 className="text-3xl font-bold tracking-tight">Caregiver Dashboard</h1>
                <p className="text-text-secondary mt-1">
                  Monitoring cognitive assistance logs, registered relationships, and memory indexing for <strong>{patientName}</strong> (Age {patientAge}).
                </p>
              </div>
              <button
                onClick={handleRefreshCaregiver}
                className="btn-secondary flex items-center justify-center gap-2 min-h-0 py-2.5 px-4 text-sm"
              >
                <RefreshCw className="w-4 h-4" />
                Refresh Data
              </button>
            </div>

            {/* Dashboard grid layout */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              
              {/* LEFT & CENTER COLS: Interaction log and Memory CRUD */}
              <div className="lg:col-span-2 space-y-8">
                
                {/* A. REAL-TIME INTERACTIONS EVENT LOG */}
                <div className="bg-bg-secondary border border-border rounded-premium p-6 space-y-4">
                  <h2 className="text-xl font-bold flex items-center gap-2">
                    <Activity className="w-5 h-5 text-accent" />
                    Recent Patient Interactions
                  </h2>
                  <div className="divide-y divide-border/60 max-h-[480px] overflow-y-auto pr-2 space-y-4">
                    {interactions.length === 0 ? (
                      <p className="text-text-muted italic py-6 text-center">No interactions logged yet.</p>
                    ) : (
                      interactions.map((inter) => (
                        <div key={inter.id} className="pt-4 first:pt-0 space-y-2">
                          <div className="flex justify-between items-center">
                            <div className="flex items-center gap-2.5">
                              <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase tracking-wider ${
                                inter.interaction_type === 'face' 
                                  ? 'bg-accent/15 text-accent' 
                                  : inter.interaction_type === 'object'
                                    ? 'bg-blue-100 text-blue-800'
                                    : 'bg-bg-tertiary text-text-secondary'
                              }`}>
                                {inter.interaction_type}
                              </span>
                              {inter.emotion_signal && inter.emotion_signal !== 'neutral' && (
                                <span className="px-2 py-0.5 rounded-full text-xs font-semibold uppercase tracking-wider bg-accent-terracotta/10 text-accent-terracotta flex items-center gap-1">
                                  <ShieldAlert className="w-3 h-3" />
                                  {inter.emotion_signal}
                                </span>
                              )}
                            </div>
                            <span className="text-xs text-text-muted">
                              {new Date(inter.created_at).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                            </span>
                          </div>

                          <div className="bg-bg-primary p-3.5 rounded-premium border border-border/80">
                            <p className="text-sm text-text-secondary">
                              <strong className="text-text-primary">Patient:</strong> "{inter.user_message || 'Uploaded image'}"
                            </p>
                            <p className="text-sm text-text-secondary mt-1.5">
                              <strong className="text-text-primary">AI:</strong> "{inter.assistant_response}"
                            </p>
                          </div>

                          {inter.recognized_person_name && (
                            <div className="text-xs text-text-muted flex items-center gap-1.5">
                              <UserCheck className="w-3.5 h-3.5 text-accent" />
                              Recognized Person: <strong>{inter.recognized_person_name}</strong> ({inter.recognized_person_relationship})
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* B. MEMORY LIST AND CREATION CRUD */}
                <div className="bg-bg-secondary border border-border rounded-premium p-6 space-y-6">
                  <h2 className="text-xl font-bold flex items-center gap-2">
                    <Brain className="w-5 h-5 text-accent" />
                    Memory Bank (Vector Database Sync)
                  </h2>

                  {/* Add Memory Form */}
                  <form onSubmit={handleAddMemory} className="bg-bg-primary p-5 rounded-premium border border-border space-y-4">
                    <h3 className="font-semibold text-base">Register New Memory</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div className="sm:col-span-1">
                        <label className="block text-xs uppercase tracking-wider text-text-muted font-semibold mb-1" htmlFor="memory-title">Title</label>
                        <input
                          id="memory-title"
                          type="text"
                          value={newMemoryTitle}
                          onChange={(e) => setNewMemoryTitle(e.target.value)}
                          placeholder="Priya's Visit"
                          className="w-full px-3 py-2 border border-border bg-bg-secondary rounded-button focus:outline-none focus:border-accent text-sm"
                          required
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs uppercase tracking-wider text-text-muted font-semibold mb-1" htmlFor="memory-content">Memory Content</label>
                        <input
                          id="memory-content"
                          type="text"
                          value={newMemoryContent}
                          onChange={(e) => setNewMemoryContent(e.target.value)}
                          placeholder="Priya visited Bhava yesterday afternoon and they watered the garden flowers."
                          className="w-full px-3 py-2 border border-border bg-bg-secondary rounded-button focus:outline-none focus:border-accent text-sm"
                          required
                        />
                      </div>
                    </div>
                    <button
                      type="submit"
                      disabled={loading || !newMemoryTitle || !newMemoryContent}
                      className="btn-primary min-h-[40px] px-5 py-2.5 text-sm w-auto flex items-center gap-1.5 disabled:opacity-50"
                    >
                      <Plus className="w-4 h-4" />
                      Index in Vector DB
                    </button>
                  </form>

                  {/* Memories Grid list */}
                  <div className="space-y-3">
                    <h3 className="font-semibold text-base text-text-secondary">Indexed Memories</h3>
                    {memories.length === 0 ? (
                      <p className="text-text-muted italic">No memories indexed. Use the form above to add some.</p>
                    ) : (
                      <div className="grid grid-cols-1 gap-3 max-h-[300px] overflow-y-auto pr-1">
                        {memories.map((mem) => (
                          <div key={mem.id} className="bg-bg-primary p-4 rounded-premium border border-border flex justify-between items-start gap-4">
                            <div className="space-y-1">
                              <h4 className="font-semibold text-text-primary text-base">{mem.title}</h4>
                              <p className="text-sm text-text-secondary font-light">{mem.content}</p>
                            </div>
                            <button
                              onClick={() => handleDeleteMemory(mem.id)}
                              className="p-2 text-text-muted hover:text-accent-terracotta bg-bg-secondary border border-border hover:border-accent-terracotta/30 rounded-full transition-colors shrink-0"
                              aria-label="Delete memory"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

              </div>

              {/* RIGHT COL: Known People CRUD & Emotion Trends */}
              <div className="space-y-8">
                
                {/* C. KNOWN PEOPLE RELATIONSHIPS LIST & CRUD */}
                <div className="bg-bg-secondary border border-border rounded-premium p-6 space-y-6">
                  <h2 className="text-xl font-bold flex items-center gap-2">
                    <UserCheck className="w-5 h-5 text-accent" />
                    Familiar People (Face Recognition)
                  </h2>

                  {/* Add Person Form */}
                  <form onSubmit={handleAddPerson} className="bg-bg-primary p-5 rounded-premium border border-border space-y-4">
                    <h3 className="font-semibold text-base">Register Familiar Face</h3>
                    <div className="space-y-3">
                      <div>
                        <label className="block text-xs uppercase tracking-wider text-text-muted font-semibold mb-1" htmlFor="person-name">Full Name</label>
                        <input
                          id="person-name"
                          type="text"
                          value={newPersonName}
                          onChange={(e) => setNewPersonName(e.target.value)}
                          placeholder="Priya"
                          className="w-full px-3 py-2 border border-border bg-bg-secondary rounded-button focus:outline-none focus:border-accent text-sm"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-xs uppercase tracking-wider text-text-muted font-semibold mb-1" htmlFor="person-relationship">Relationship</label>
                        <input
                          id="person-relationship"
                          type="text"
                          value={newPersonRelationship}
                          onChange={(e) => setNewPersonRelationship(e.target.value)}
                          placeholder="Daughter"
                          className="w-full px-3 py-2 border border-border bg-bg-secondary rounded-button focus:outline-none focus:border-accent text-sm"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-xs uppercase tracking-wider text-text-muted font-semibold mb-1" htmlFor="person-photo-input">Face Photo (For FaceNet embedding)</label>
                        <input
                          id="person-photo-input"
                          type="file"
                          accept="image/*"
                          onChange={(e) => {
                            if (e.target.files && e.target.files[0]) {
                              setNewPersonPhoto(e.target.files[0]);
                            }
                          }}
                          className="w-full text-xs text-text-secondary file:mr-4 file:py-2 file:px-4 file:rounded-button file:border-0 file:text-xs file:font-semibold file:bg-accent/15 file:text-accent hover:file:bg-accent/25 cursor-pointer"
                        />
                      </div>
                    </div>
                    <button
                      type="submit"
                      disabled={loading || !newPersonName || !newPersonRelationship}
                      className="btn-primary min-h-[40px] px-5 py-2.5 text-sm w-full flex items-center justify-center gap-1.5 disabled:opacity-50"
                    >
                      {loading ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin" />
                          Processing Embedding...
                        </>
                      ) : (
                        <>
                          <Plus className="w-4 h-4" />
                          Register Face Embedding
                        </>
                      )}
                    </button>
                  </form>

                  {/* Registered List */}
                  <div className="space-y-3">
                    <h3 className="font-semibold text-base text-text-secondary">Registered Familiar Faces</h3>
                    {people.length === 0 ? (
                      <p className="text-text-muted italic">No registered faces found.</p>
                    ) : (
                      <div className="space-y-3 max-h-[340px] overflow-y-auto pr-1">
                        {people.map((person) => (
                          <div key={person.id} className="bg-bg-primary p-3.5 rounded-premium border border-border flex justify-between items-center gap-3">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-full bg-accent/10 border border-accent/20 flex items-center justify-center text-accent shrink-0 overflow-hidden">
                                {person.photo_path ? (
                                  <img 
                                    src={`${API_BASE_URL}/${person.photo_path}`} 
                                    alt={person.name} 
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <User className="w-5 h-5" />
                                )}
                              </div>
                              <div>
                                <p className="font-semibold text-sm leading-tight">{person.name}</p>
                                <p className="text-xs text-accent tracking-wide uppercase font-medium">{person.relationship}</p>
                                <span className="text-[10px] text-text-muted block">
                                  {person.face_embedding_path ? "✓ Embedding active" : "⚠ No embedding"}
                                </span>
                              </div>
                            </div>
                            <button
                              onClick={() => handleDeletePerson(person.id)}
                              className="p-1.5 text-text-muted hover:text-accent-terracotta bg-bg-secondary border border-border hover:border-accent-terracotta/30 rounded-full transition-colors shrink-0"
                              aria-label="Delete face"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* D. CLINICAL DISCLAIMER & SAFETY NOTICE */}
                <div className="bg-accent-soft/40 border border-accent/25 rounded-premium p-5 space-y-3">
                  <div className="flex items-center gap-2 text-accent font-semibold">
                    <ShieldCheck className="w-5 h-5" />
                    Cognitive Support Boundary
                  </div>
                  <p className="text-xs text-text-secondary leading-relaxed">
                    This prototype is an **assistive cognitive support system**. It is designed to aid memory recall by compiling structured relations and semantic memories.
                  </p>
                  <p className="text-xs text-text-secondary leading-relaxed">
                    It is **not** a clinical diagnostic system or medical treatment device. Facial emotion cues are **estimations** of visible expressions and should not be used as clinical indicators.
                  </p>
                </div>

              </div>

            </div>
          </div>
        )}
      </main>

      {/* Global Application Footer */}
      <footer className="w-full max-w-7xl mx-auto border-t border-border/40 py-6 px-4 sm:px-6 mt-12 flex flex-col md:flex-row justify-between items-center gap-3 text-text-muted">
        <p className="text-xs">
          &copy; {new Date().getFullYear()} Multimodal AI Cognitive Prosthesis. All rights reserved.
        </p>
        <p className="text-xs italic text-center md:text-right max-w-md">
          Assistive Prototype. Designed with accessibility guidelines (high contrast, readable typography, large touch areas).
        </p>
      </footer>
    </div>
  );
}
