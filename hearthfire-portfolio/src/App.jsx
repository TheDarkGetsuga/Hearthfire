//TO START THE WEBSITE: npm run dev on cd src, npm start on cd backend

import { useState, useEffect, useRef, Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import Universe from './Universe';
import AdminPanel from './AdminPanel';
import './App.css';
import './ProjectOverlay.css';
import gsap from 'gsap';
import { ScrollToPlugin } from 'gsap/ScrollToPlugin';

import bgMusic from './assets/hearthfire-bg.mp3';
import explosionSound from './assets/bigbang.mp3';

gsap.registerPlugin(ScrollToPlugin);

const API_BASE = "http://localhost:5000/api";

const defaultContent = {
  navAbout: "About",
  descAbout: "Learn more about Hearthfire Studios",
  navProjects: "Projects",
  descProjects: "View our immersive 3D experiences",
  navUpdates: "Updates",
  descUpdates: "Read our latest developer logs",
  navContact: "Contact Us",
  descContact: "Get in touch with our team",
  aboutTitle: "Hearthfire Studios",
  aboutDesc: "Pushing the boundaries of immersive digital experiences through 3D web technology.",
  aboutTitle2: "Innovation",
  aboutDesc2: "We blend cutting-edge technology with creative vision to create unforgettable experiences.",
  aboutTitle3: "Collaboration",
  aboutDesc3: "Working together to bring ideas to life in the digital realm.",
  contactPhone: "Phone",
  descContactPhone: "Call us to discuss your project",
  contactMail: "Mail",
  descContactMail: "Send us an email with your inquiry",
  contactLocation: "Our Office",
  descContactLocation: "Visit us at our studio"
};

export default function App() {
  // --- DATABASE STATE ---
  const [posts, setPosts] = useState([]);
  const [projects, setProjects] = useState([]);
  const [siteContent, setSiteContent] = useState(defaultContent);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${API_BASE}/data`)
      .then(res => res.json())
      .then(data => {
        if (data.siteContent) {
          setSiteContent({ ...defaultContent, ...data.siteContent });
        }
        setPosts(data.posts || []);
        setProjects(data.projects || []);
        setLoading(false);
      })
      .catch(err => {
        console.error("Database connection failed:", err);
        setLoading(false);
      });
  }, []);

  const refreshData = () => {
    fetch(`${API_BASE}/data`)
      .then(res => res.json())
      .then(data => {
        if (data.siteContent) setSiteContent({ ...defaultContent, ...data.siteContent });
        setPosts(data.posts || []);
        setProjects(data.projects || []);
      });
  };

  // --- UI STATE ---
  const [history, setHistory] = useState([]);
  const [inputValue, setInputValue] = useState("");
  const [phase, setPhase] = useState("typing_initial");
  const [showUniverse, setShowUniverse] = useState(false);
  const [isWhiteOut, setIsWhiteOut] = useState(false);
  const [consoleVisible, setConsoleVisible] = useState(true);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [isProjectScrollHovered, setIsProjectScrollHovered] = useState(false);
  
  const [selectedPost, setSelectedPost] = useState(null);
  const [selectedProject, setSelectedProject] = useState(null);
  const [showAuthPrompt, setShowAuthPrompt] = useState(false);
  const [authInput, setAuthInput] = useState("");
  const [showAdmin, setShowAdmin] = useState(false);
  const [showContactForm, setShowContactForm] = useState(false);
  const [contactFormData, setContactFormData] = useState({ name: '', email: '', message: '' });
  
  const blogListRef = useRef();
  const bgAudio = useRef(new Audio(bgMusic));
  const boomAudio = useRef(new Audio(explosionSound));

  useEffect(() => {
    if (posts.length > 0 && !selectedPost) {
      setSelectedPost(posts[0]);
    }
  }, [posts, selectedPost]);

  useEffect(() => {
    bgAudio.current.loop = true;
    bgAudio.current.volume = 0.4;
    const handleScroll = () => {
      const total = document.documentElement.scrollHeight - window.innerHeight;
      if (total > 0) setScrollProgress(window.scrollY / total);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    const el = blogListRef.current;
    if (!el || !showUniverse) return;
    const onWheel = (e) => {
      if (e.deltaY !== 0) {
        e.preventDefault();
        el.scrollLeft += e.deltaY;
      }
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [showUniverse, posts]);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = isProjectScrollHovered ? 'hidden' : previousOverflow;
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isProjectScrollHovered]);

  const typeText = async (text, speedRange = [50, 100]) => {
    let current = "";
    for (const char of text) {
      current += char;
      setInputValue(current);
      await new Promise(r => setTimeout(r, Math.random() * (speedRange[1] - speedRange[0]) + speedRange[0]));
    }
  };

  useEffect(() => {
    if (phase === "typing_initial" && !loading) {
      setTimeout(async () => {
        await typeText("load hearthfire.d7");
        setPhase("wait_enter");
      }, 1000);
    }
  }, [phase, loading]);

  useEffect(() => {
    const handleKeyDown = async (e) => {
      if (phase === "wait_enter" && e.key === "Enter") {
        bgAudio.current.play().catch(() => {});
        setPhase("loading");
        setHistory(prev => [...prev, `> LOAD HEARTHFIRE.D7`]);
        setInputValue("");
        runLoadingSequence();
      }
      if (phase === "wait_yn" && e.key.toLowerCase() === 'y') {
        setInputValue("Y");
        setPhase("processing_choice");
        triggerBigBang();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [phase]);

  const runLoadingSequence = async () => {
    const lines = ["BOOTING CORE...", "SYNCING SQLITE...", "READY."];
    for (let line of lines) {
      await new Promise(r => setTimeout(r, 600));
      setHistory(prev => [...prev, line]);
    }
    setHistory(prev => [...prev, "LAUNCH PROJECT HEARTHFIRE? (Y/N)"]);
    setPhase("wait_yn");
  };

  const triggerBigBang = async () => {
    await new Promise(r => setTimeout(r, 500));
    setHistory([]); setInputValue("");
    await typeText("Let there be light", [120, 180]);
    setConsoleVisible(false); setIsWhiteOut(true); 
    boomAudio.current.play().catch(() => {});
    setTimeout(() => {
      setShowUniverse(true);
      window.scrollTo(0, document.body.scrollHeight);
      gsap.to(window, { scrollTo: 0, duration: 5, ease: "power2.inOut" });
    }, 50);
    setTimeout(() => setIsWhiteOut(false), 1500);
  };

  const scrollToProgress = (targetProgress, duration = 2) => {
    const total = document.documentElement.scrollHeight - window.innerHeight;
    gsap.to(window, { scrollTo: total * targetProgress, duration, ease: "power3.inOut" });
  };

  const sendContactEmail = async (e) => {
    e.preventDefault();
    try {
      const response = await fetch(`${API_BASE}/send-email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject: contactFormData.name,
          replyTo: contactFormData.email,
          message: contactFormData.message
        })
      });
      if (response.ok) {
        alert('Email sent successfully!');
        setShowContactForm(false);
        setContactFormData({ name: '', email: '', message: '' });
      } else {
        alert('Failed to send email.');
      }
    } catch (err) {
      console.error('Email send error:', err);
      alert('Error sending email.');
    }
  };

  const handleAdminAuth = (e) => {
    e.preventDefault();
    if (authInput === "admin") {
      setShowAuthPrompt(false); setShowAdmin(true); setAuthInput("");
    } else {
      alert("Unauthorized Access."); setShowAuthPrompt(false);
    }
  };

  if (loading) return <div className="loading-screen">CONNECTING TO DATABASE...</div>;

  return (
    <div className="main-container">
      {showUniverse && (
        <>
          <header className="site-header">
            <div className="header-content">
              <h1 className="logo" onClick={() => scrollToProgress(0)}>Hearthfire</h1>
              <nav className="nav-links">
                
                <button className="nav-item" onClick={() => scrollToProgress(0.32)}>{siteContent.navAbout}</button>

                <button className="nav-item" onClick={() => scrollToProgress(0.70)}>{siteContent.navProjects}</button>

                <button className="nav-item" onClick={() => scrollToProgress(1)}>{siteContent.navUpdates}</button>

                <button className="nav-item" onClick={() => scrollToProgress(0.60)}>{siteContent.navContact}</button>

              </nav>
            </div>
            <div className="line-container"><div className="sleek-line"></div></div>
          </header>

          <footer className="site-footer">
             <div className="line-container"><div className="sleek-line mirrored"></div></div>
             <button className="admin-trigger" onClick={() => setShowAuthPrompt(true)}>Admin</button>
          </footer>
        </>
      )}

      {showAuthPrompt && (
        <div className="auth-overlay">
          <form className="auth-modal" onSubmit={handleAdminAuth}>
            <h3>SYSTEM OVERRIDE</h3>
            <input type="password" placeholder="Access Code" value={authInput} onChange={e => setAuthInput(e.target.value)} autoFocus />
            <div className="auth-buttons">
              <button type="button" onClick={() => setShowAuthPrompt(false)}>Cancel</button>
              <button type="submit" className="auth-submit">Enter</button>
            </div>
          </form>
        </div>
      )}

      <div className={`canvas-container ${showUniverse ? 'visible' : ''}`}>
        <Canvas camera={{ position: [0, 0, 5], fov: 75 }}>
          <color attach="background" args={['#000']} />
          <Suspense fallback={null}>
            {showUniverse && <Universe isExploding={showUniverse} scrollProgress={scrollProgress} onNavigate={scrollToProgress} siteContent={siteContent} projects={projects} onProjectClick={setSelectedProject} onOpenContactForm={() => setShowContactForm(true)} />}
          </Suspense>
        </Canvas>
      </div>

      {consoleVisible && (
        <div className="crt-wrapper">
          <div className="crt-scanlines"></div>
          <div className="crt-container">
            <div className="console-history">{history.map((line, i) => <div key={i} className="console-line">{line}</div>)}</div>
            <div className="input-area"><span>&lt; {inputValue}</span><span className="cursor"></span><span> &gt;</span></div>
          </div>
        </div>
      )}

      {showUniverse && (
        <div className="scroll-height-provider">
          <div className="blog-section">
              <div className="blog-container">
                <div className="blog-top">
                   {selectedPost ? (
                     <>
                        <h2 className="blog-title">{selectedPost.title}</h2>
                        <span className="blog-date">{selectedPost.date}</span>
                        <div className="blog-content" dangerouslySetInnerHTML={{ __html: selectedPost.content }} />
                     </>
                   ) : <p className="blog-empty">Select an update.</p>}
                </div>
                <div className="blog-bottom" ref={blogListRef}
                     onMouseEnter={() => setIsProjectScrollHovered(true)}
                     onMouseLeave={() => setIsProjectScrollHovered(false)}>
                   {posts.map(post => (
                     <div key={post.id} className={`blog-card ${selectedPost?.id === post.id ? 'active' : ''}`} onClick={() => setSelectedPost(post)}>
                        <h3>{post.title}</h3>
                        <span className="card-date">{post.date}</span>
                        <p>{post.desc}</p>
                     </div>
                   ))}
                </div>
              </div>
          </div>
        </div>
      )}
      
      <div className={`explosion-overlay ${isWhiteOut ? 'active' : ''}`} />

      {showAdmin && (
        <AdminPanel 
          posts={posts} 
          projects={projects}
          siteContent={siteContent} 
          refresh={refreshData}
          close={() => setShowAdmin(false)} 
        />
      )}

      {selectedProject && (
        <div className="project-overlay">
          <div className="project-window">
            <button className="project-close" onClick={() => setSelectedProject(null)}>×</button>
            <h1 className="project-title">{selectedProject.title}</h1>
            <video className="project-video" src={`/src/assets/projects/${selectedProject.video_file}`} controls autoPlay muted />
            <div className="project-content" dangerouslySetInnerHTML={{ __html: selectedProject.long_desc }} />
            {selectedProject.playable && (
              <button className="project-play" onClick={() => window.open(`/src/${selectedProject.name}.html`, '_blank')}>Play</button>
            )}
          </div>
        </div>
      )}

      {showContactForm && (
        <div className="contact-form-overlay">
          <div className="contact-form-window">
            <button className="contact-form-close" onClick={() => setShowContactForm(false)}>×</button>
            <h2 className="contact-form-title">Send Us a Message</h2>
            <form onSubmit={sendContactEmail} className="contact-form">
              <input
                type="text"
                placeholder="Your Name"
                value={contactFormData.name}
                onChange={(e) => setContactFormData({...contactFormData, name: e.target.value})}
                required
              />
              <input
                type="email"
                placeholder="Your Email"
                value={contactFormData.email}
                onChange={(e) => setContactFormData({...contactFormData, email: e.target.value})}
                required
              />
              <textarea
                placeholder="Your Message"
                value={contactFormData.message}
                onChange={(e) => setContactFormData({...contactFormData, message: e.target.value})}
                required
                rows="6"
              />
              <button type="submit" className="contact-form-submit">Send</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}