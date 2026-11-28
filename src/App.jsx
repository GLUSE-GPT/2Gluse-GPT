import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUp, Plus, Search, Trash2, Paperclip, Sparkles, Zap, Code2, Brain, Sun, Moon, Download, X, PanelLeft, Settings, LogOut, Mail, Lock, UserRound, Check, Copy, RefreshCw, Menu } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import hljs from 'highlight.js';
import JSZip from 'jszip';
import { supabase, supabaseConfigured } from './lib/supabase.js';

const MODES = [
  { id: 'FAST', label: 'FAST', desc: 'Nhanh gọn', icon: Zap },
  { id: 'PRO', label: 'PRO', desc: 'Code & phân tích', icon: Code2 },
  { id: 'MAX', label: 'MAX', desc: 'Chuyên sâu', icon: Brain }
];
const uid = () => crypto.randomUUID();
const chatKey = userId => `gluse-gpt-chats-${userId}`;
const makeChat = () => ({ id: uid(), title: 'Cuộc trò chuyện mới', messages: [], updatedAt: Date.now() });
const allowed = /\.(txt|md|js|jsx|ts|tsx|py|html|css|json|csv|xml|sql|java|c|cpp|h|yaml|yml|sh|php|rb|go|rs|vue|svelte)$/i;

function loadLocal(userId) {
  try { return JSON.parse(localStorage.getItem(chatKey(userId)) || '[]'); }
  catch { return []; }
}
function saveLocal(userId, chats) {
  try { localStorage.setItem(chatKey(userId), JSON.stringify(chats.slice(0, 80))); }
  catch { throw new Error('Bộ nhớ thiết bị đã đầy. Hãy xuất lịch sử chat.'); }
}
function exportChats(chats) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(chats, null, 2)], { type: 'application/json' }));
  const a = document.createElement('a'); a.href = url; a.download = 'gluse-gpt-history.json'; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
async function exportCode(chats) {
  const zip = new JSZip(); let count = 0;
  chats.forEach((chat, ci) => chat.messages.forEach((m, mi) => {
    if (m.role !== 'assistant') return;
    const re = /```([\w+-]*)\n([\s\S]*?)```/g; let match; let n = 0;
    while ((match = re.exec(m.content || ''))) { zip.file(`chat-${ci + 1}/answer-${mi + 1}-${++n}.${match[1] || 'txt'}`, match[2]); count++; }
  }));
  if (!count) throw new Error('Chưa có đoạn code nào để xuất.');
  const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
  const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = 'gluse-gpt-code.zip'; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function readFiles(files) {
  return Promise.all([...files].map(file => new Promise((resolve, reject) => {
    if (file.size > 500 * 1024) return reject(new Error(`${file.name}: tối đa 500 KB.`));
    if (!allowed.test(file.name)) return reject(new Error(`${file.name}: định dạng chưa hỗ trợ.`));
    const reader = new FileReader(); reader.onload = () => resolve({ name: file.name, content: String(reader.result || '') });
    reader.onerror = () => reject(new Error(`Không đọc được ${file.name}.`)); reader.readAsText(file);
  })));
}

async function askAI({ messages, mode, model, files, token, signal }) {
  const response = await fetch('/api/chat', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ messages, mode, model, files }), signal
  });
  if (!response.ok) { let data = {}; try { data = await response.json(); } catch {} throw new Error(data.error || `Máy chủ phản hồi ${response.status}.`); }
  if (!response.body) throw new Error('Trình duyệt không hỗ trợ streaming.');
  const reader = response.body.getReader(); const decoder = new TextDecoder(); let buffer = ''; let answer = '';
  while (true) {
    const { value, done } = await reader.read(); if (done) break;
    buffer += decoder.decode(value, { stream: true }); const lines = buffer.split('\n'); buffer = lines.pop() || '';
    for (const line of lines) {
      if (!line.startsWith('data:')) continue; const raw = line.slice(5).trim(); if (raw === '[DONE]') continue;
      try { const item = JSON.parse(raw); if (item.error) throw new Error(item.error); if (item.text) answer += item.text; }
      catch (error) { if (error instanceof SyntaxError) continue; throw error; }
    }
  }
  return answer;
}

function AuthScreen() {
  const [register, setRegister] = useState(false); const [email, setEmail] = useState('');
  const [password, setPassword] = useState(''); const [displayName, setDisplayName] = useState('');
  const [busy, setBusy] = useState(false); const [error, setError] = useState(''); const [notice, setNotice] = useState('');
  async function submit(event) {
    event.preventDefault(); setBusy(true); setError(''); setNotice('');
    try {
      if (!supabaseConfigured) throw new Error('Chưa cấu hình Supabase. Xem README để thêm VITE_SUPABASE_URL và VITE_SUPABASE_ANON_KEY trên Netlify.');
      if (password.length < 8) throw new Error('Mật khẩu cần ít nhất 8 ký tự.');
      if (register) {
        const { data, error: authError } = await supabase.auth.signUp({ email: email.trim(), password, options: { data: { display_name: displayName.trim() } } });
        if (authError) throw authError;
        if (!data.session) setNotice('Đăng ký thành công! Hãy kiểm tra email để xác nhận tài khoản rồi đăng nhập.');
      } else {
        const { error: authError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (authError) throw authError;
      }
    } catch (e) { setError(e.message || 'Không thể xác thực tài khoản.'); }
    finally { setBusy(false); }
  }
  return <div className="auth-screen"><div className="auth-card"><div className="auth-logo">G</div><div className="eyebrow"><span/> GLUSE GPT · MINI PREMIUM</div><h1>{register ? 'Tạo tài khoản' : 'Chào mừng trở lại'}</h1><p className="auth-sub">{register ? 'Đăng ký để đồng bộ lịch sử chat của bạn.' : 'Đăng nhập để tiếp tục trò chuyện cùng AI.'}</p>
    {!supabaseConfigured && <div className="setup-warning">Website chưa được kết nối Supabase. Cần thêm hai biến môi trường theo README trước khi đăng ký hoặc đăng nhập.</div>}
    <form onSubmit={submit}>
      {register && <label className="auth-field"><UserRound size={17}/><input value={displayName} onChange={e => setDisplayName(e.target.value)} placeholder="Tên hiển thị" maxLength={60}/></label>}
      <label className="auth-field"><Mail size={17}/><input type="email" required autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="Email"/></label>
      <label className="auth-field"><Lock size={17}/><input type="password" required autoComplete={register ? 'new-password' : 'current-password'} minLength={8} value={password} onChange={e => setPassword(e.target.value)} placeholder="Mật khẩu (ít nhất 8 ký tự)"/></label>
      {error && <p className="auth-error">{error}</p>}{notice && <p className="auth-notice">{notice}</p>}
      <button className="primary-btn full" disabled={busy || !supabaseConfigured}>{busy ? 'Đang xử lý…' : register ? 'Đăng ký tài khoản' : 'Đăng nhập'}</button>
    </form>
    <p className="switch-auth">{register ? 'Đã có tài khoản?' : 'Chưa có tài khoản?'} <button onClick={() => { setRegister(!register); setError(''); setNotice(''); }}>{register ? 'Đăng nhập' : 'Đăng ký ngay'}</button></p>
    <small className="auth-security">Tài khoản được xác thực bởi Supabase Auth. Mật khẩu không lưu trong ứng dụng.</small>
  </div></div>;
}

function CodeBlock({ inline, className, children, ...props }) {
  const code = String(children).replace(/\n$/, '');
  if (inline) return <code className="inline-code" {...props}>{children}</code>;
  const language = (/language-(\w+)/.exec(className || '') || [])[1];
  const html = language && hljs.getLanguage(language) ? hljs.highlight(code, { language }).value : hljs.highlightAuto(code).value;
  return <div className="code-wrap"><div className="code-head"><span>{language || 'code'}</span><button onClick={() => navigator.clipboard?.writeText(code)}><Copy size={13}/> Sao chép</button><button onClick={() => { const url = URL.createObjectURL(new Blob([code])); const a = document.createElement('a'); a.href = url; a.download = `gluse-code.${language || 'txt'}`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); }}><Download size={13}/> Tải</button></div><pre><code className="hljs" dangerouslySetInnerHTML={{ __html: html }}/></pre></div>;
}
function Message({ message, onRegenerate, onEdit }) {
  const [copied, setCopied] = useState(false);
  async function copy() { try { await navigator.clipboard.writeText(message.content || ''); setCopied(true); setTimeout(() => setCopied(false), 1200); } catch {} }
  return <article className={`message-row ${message.role}`}><div className={`avatar ${message.role === 'assistant' ? 'ai-avatar' : ''}`}>{message.role === 'assistant' ? <Sparkles size={17}/> : <UserRound size={17}/>}</div><div className="message-body"><div className="message-label">{message.role === 'assistant' ? 'GLUSE GPT' : 'Bạn'}</div>{message.pending ? <div className="thinking"><i/><i/><i/><span>GLUSE đang xử lý...</span></div> : <div className="markdown"><ReactMarkdown remarkPlugins={[remarkGfm]} components={{ code: CodeBlock }}>{message.content}</ReactMarkdown></div>}{message.role === 'assistant' && !message.pending && <div className="message-actions"><button onClick={copy}>{copied ? <Check size={14}/> : <Copy size={14}/>} {copied ? 'Đã sao chép' : 'Sao chép'}</button>{onRegenerate && <button onClick={onRegenerate}><RefreshCw size={14}/> Tạo lại</button>}</div>}{message.role === 'user' && onEdit && <div className="message-actions"><button onClick={onEdit}>Chỉnh sửa</button></div>}</div></article>;
}

export default function App() {
  const [session, setSession] = useState(null); const [authReady, setAuthReady] = useState(false);
  const [chats, setChats] = useState([]); const [activeId, setActiveId] = useState(null); const [chatsLoaded, setChatsLoaded] = useState(false);
  const [mode, setMode] = useState('FAST'); const [model, setModel] = useState(''); const [prompt, setPrompt] = useState('');
  const [files, setFiles] = useState([]); const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  const [search, setSearch] = useState(''); const [sidebar, setSidebar] = useState(false); const [settings, setSettings] = useState(false);
  const [dark, setDark] = useState(() => localStorage.getItem('gluse-theme') !== 'light');
  const inputRef = useRef(null); const fileRef = useRef(null); const bottomRef = useRef(null); const abortRef = useRef(null); const touchStart = useRef(null);
  const user = session?.user || null; const token = session?.access_token;
  const active = chats.find(c => c.id === activeId) || null;
  const filtered = useMemo(() => chats.filter(c => c.title.toLowerCase().includes(search.toLowerCase())), [chats, search]);

  useEffect(() => {
    if (!supabase) { setAuthReady(true); return; }
    let alive = true;
    supabase.auth.getSession().then(({ data }) => { if (alive) { setSession(data.session); setAuthReady(true); } });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => { setSession(nextSession); setAuthReady(true); });
    return () => { alive = false; listener.subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    if (!user) { setChats([]); setActiveId(null); setChatsLoaded(false); return; }
    setChatsLoaded(false);
    let cancelled = false;
    (async () => {
      const local = loadLocal(user.id); setChats(local); setActiveId(local[0]?.id || null);
      try {
        const { data, error: dbError } = await supabase.from('user_chats').select('chats').eq('user_id', user.id).maybeSingle();
        if (dbError) throw dbError;
        if (cancelled) return;
        if (Array.isArray(data?.chats) && data.chats.length) { setChats(data.chats); setActiveId(data.chats[0]?.id || null); saveLocal(user.id, data.chats); }
        else if (local.length) await supabase.from('user_chats').upsert({ user_id: user.id, chats: local }, { onConflict: 'user_id' });
        if (!cancelled) setChatsLoaded(true);
      } catch (e) { if (!cancelled) { setError(`Không đồng bộ được lịch sử: ${e.message}`); setChatsLoaded(true); } }
    })();
    return () => { cancelled = true; };
  }, [user?.id]);

  useEffect(() => {
    if (!user || !chatsLoaded) return;
    try { saveLocal(user.id, chats); } catch (e) { setError(e.message); }
    const timer = setTimeout(async () => {
      try { const { error: dbError } = await supabase.from('user_chats').upsert({ user_id: user.id, chats }, { onConflict: 'user_id' }); if (dbError) throw dbError; }
      catch (e) { setError(`Chưa đồng bộ được cloud: ${e.message}`); }
    }, 900);
    return () => clearTimeout(timer);
  }, [chats, user?.id, chatsLoaded]);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [active?.messages.length, busy]);
  useEffect(() => { localStorage.setItem('gluse-theme', dark ? 'dark' : 'light'); }, [dark]);
  useEffect(() => {
    const onKey = e => { if (e.key === 'Escape') { setSidebar(false); setSettings(false); } };
    document.addEventListener('keydown', onKey); return () => document.removeEventListener('keydown', onKey);
  }, []);

  const update = useCallback((id, fn) => setChats(old => old.map(c => c.id === id ? fn(c) : c)), []);
  function createChat() { const chat = makeChat(); setChats(old => [chat, ...old]); setActiveId(chat.id); setPrompt(''); setFiles([]); setError(''); setSidebar(false); }
  function removeChat(id) { const rest = chats.filter(c => c.id !== id); setChats(rest); if (activeId === id) setActiveId(rest[0]?.id || null); }
  async function send(text = prompt, attachments = files) {
    const value = text.trim(); if ((!value && !attachments.length) || busy || !token) return;
    let chat = active; if (!chat) { chat = makeChat(); setChats(old => [chat, ...old]); setActiveId(chat.id); }
    const userMsg = { id: uid(), role: 'user', content: value + (attachments.length ? `\n\nTệp: ${attachments.map(f => f.name).join(', ')}` : '') };
    const history = [...chat.messages, userMsg]; const pendingId = uid();
    update(chat.id, c => ({ ...c, title: c.messages.length ? c.title : (value.slice(0, 42) || 'Phân tích tệp'), updatedAt: Date.now(), messages: [...c.messages, userMsg, { id: pendingId, role: 'assistant', content: '', pending: true }] }));
    setPrompt(''); setFiles([]); setError(''); setBusy(true); abortRef.current = new AbortController();
    try {
      const answer = await askAI({ messages: history.map(m => ({ role: m.role, content: m.content })), mode, model, files: attachments, token, signal: abortRef.current.signal });
      update(chat.id, c => ({ ...c, updatedAt: Date.now(), messages: c.messages.map(m => m.id === pendingId ? { ...m, content: answer, pending: false } : m) }));
    } catch (e) { update(chat.id, c => ({ ...c, messages: c.messages.filter(m => m.id !== pendingId) })); setError(e.name === 'AbortError' ? 'Đã dừng phản hồi.' : e.message); }
    finally { setBusy(false); }
  }
  async function attach(event) { try { const parsed = await readFiles(event.target.files); setFiles(old => [...old, ...parsed].slice(0, 5)); setError(''); } catch (e) { setError(e.message); } event.target.value = ''; }
  function regenerate() { if (!active || busy) return; const previous = active.messages.filter(m => !m.pending).slice(0, -1); const last = [...previous].reverse().find(m => m.role === 'user'); if (last) { update(active.id, c => ({ ...c, messages: previous })); send(last.content, []); } }
  async function signOut() { await supabase.auth.signOut(); setChats([]); setActiveId(null); setSidebar(false); }
  function onTouchStart(e) { touchStart.current = e.touches[0]?.clientX ?? null; }
  function onTouchEnd(e) { const end = e.changedTouches[0]?.clientX; if (touchStart.current !== null && touchStart.current - end > 65) setSidebar(false); touchStart.current = null; }

  if (!authReady) return <div className="auth-screen"><div className="auth-card"><div className="auth-logo">G</div><p className="auth-sub">Đang tải GLUSE GPT…</p></div></div>;
  if (!user) return <AuthScreen/>;

  return <div className={`app-shell ${dark ? 'dark' : 'light'}`} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
    {sidebar && <button className="sidebar-backdrop" aria-label="Đóng menu" onClick={() => setSidebar(false)}/>}
    <aside className={`sidebar ${sidebar ? 'open' : 'collapsed'}`}>
      <div className="side-top"><div className="brand"><div className="brand-mark">G</div><div><b>GLUSE <span>GPT</span></b><small>MINI PREMIUM</small></div></div><button className="icon-btn side-toggle" aria-label="Đóng menu" onClick={() => setSidebar(false)}><X size={19}/></button></div>
      <button className="new-chat" onClick={createChat}><Plus size={18}/>Cuộc trò chuyện mới</button>
      <label className="search-box"><Search size={16}/><input placeholder="Tìm hội thoại" value={search} onChange={e => setSearch(e.target.value)}/></label>
      <div className="history-label">LỊCH SỬ</div><div className="chat-list">{filtered.map(c => <div key={c.id} className={`chat-item ${c.id === activeId ? 'selected' : ''}`}><button className="chat-select" onClick={() => { setActiveId(c.id); setSidebar(false); }}><span>{c.title}</span></button><button className="delete-chat" onClick={() => removeChat(c.id)} title="Xóa"><Trash2 size={14}/></button></div>)}</div>
      <div className="side-bottom"><div className="plan-card"><div className="plan-icon"><Sparkles size={16}/></div><b>{user.user_metadata?.display_name || user.email}</b><p>Lịch sử được đồng bộ theo tài khoản.</p><span className="plan-pill">ĐÃ ĐĂNG NHẬP</span></div><button className="profile-button" onClick={() => setSettings(true)}><div className="profile-avatar">{(user.email || 'G').slice(0, 1).toUpperCase()}</div><div className="profile-info"><b>Tài khoản & cài đặt</b><small>{user.email}</small></div><Settings size={16}/></button></div>
    </aside>
    <main className="main-area"><header className="topbar"><div className="top-left"><button className="icon-btn mobile-menu" aria-label="Mở menu" onClick={() => setSidebar(true)}><Menu size={20}/></button><div className="breadcrumb">GLUSE <span>/</span> <b>{active?.title || 'AI Workspace'}</b></div></div><div className="top-right"><span className="status-dot"/><span className="online-label">AI CHAT</span><button className="icon-btn" aria-label="Đổi giao diện" onClick={() => setDark(!dark)}>{dark ? <Sun size={18}/> : <Moon size={18}/>}</button><button className="icon-btn" aria-label="Cài đặt" onClick={() => setSettings(true)}><Settings size={17}/></button></div></header>
      <div className="workspace">{!active || !active.messages.length ? <section className="welcome"><div className="orb"><div className="orb-core"><Sparkles size={27}/></div><span className="orbit orbit-one"/><span className="orbit orbit-two"/></div><div className="eyebrow"><span/> GLUSE GPT · MINI</div><h1>Xin chào!<br/>Bạn muốn <span>tạo ra điều gì?</span></h1><p className="welcome-sub">Trò chuyện, học hỏi và xây dựng dự án cùng AI.</p><div className="mode-grid">{MODES.map(m => <button key={m.id} className={`mode-card ${mode === m.id ? 'active' : ''}`} onClick={() => setMode(m.id)}><div className="mode-icon"><m.icon size={19}/></div><div><b>{m.label}</b><small>{m.desc}</small></div>{mode === m.id && <span className="mode-check">✓</span>}</button>)}</div><div className="suggestions"><button onClick={() => send('Hãy giúp tôi tạo một website hiện đại bằng React.')}>✦ Tạo website</button><button onClick={() => send('Giải thích một khái niệm khó bằng tiếng Việt dễ hiểu.')}>◈ Giải thích kiến thức</button><button onClick={() => send('Hãy giúp tôi sửa lỗi code sau:')}>⌘ Sửa lỗi code</button></div></section> : <section className="conversation"><div className="messages">{active.messages.map((m, i) => <Message key={m.id} message={m} onRegenerate={m.role === 'assistant' && i === active.messages.length - 1 ? regenerate : null} onEdit={m.role === 'user' ? () => { setPrompt(m.content); inputRef.current?.focus(); } : null}/>)}</div><div ref={bottomRef}/></section>}
        <div className="composer-area"><div className="composer"><textarea ref={inputRef} rows={1} value={prompt} onChange={e => setPrompt(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }} placeholder="Nhắn tin cho GLUSE GPT…"/><input ref={fileRef} type="file" hidden multiple onChange={attach}/>{files.length > 0 && <div className="file-chips">{files.map((f, i) => <span key={i}>{f.name}<button onClick={() => setFiles(old => old.filter((_, j) => j !== i))}><X size={12}/></button></span>)}</div>}<div className="composer-tools"><div className="tool-left"><button className="tool-btn" onClick={() => fileRef.current?.click()}><Paperclip size={16}/><span>Đính kèm</span></button><div className="mode-select">{MODES.map(m => <button key={m.id} className={mode === m.id ? 'chosen' : ''} onClick={() => setMode(m.id)}>{m.label}</button>)}</div></div><button className={`send-btn ${busy ? 'stop' : ''}`} onClick={busy ? () => abortRef.current?.abort() : () => send()} disabled={!busy && !prompt.trim() && !files.length}>{busy ? '■' : <ArrowUp size={19}/>}</button></div></div><div className="composer-foot"><span>Enter để gửi · Shift + Enter xuống dòng</span><span>AI có thể mắc lỗi, hãy kiểm tra thông tin quan trọng.</span></div>{error && <div className="error-banner">{error}<button onClick={() => setError('')}><X size={14}/></button></div>}</div>
      </div>
    </main>
    {settings && <div className="modal-backdrop" onMouseDown={e => e.target === e.currentTarget && setSettings(false)}><section className="settings-modal"><div className="settings-head"><div><span className="eyebrow">PREFERENCES</span><h2>Cài đặt GLUSE</h2></div><button className="icon-btn" onClick={() => setSettings(false)}><X/></button></div><div className="settings-user"><div className="profile-avatar">{(user.email || 'G').slice(0, 1).toUpperCase()}</div><div><b>{user.user_metadata?.display_name || 'Tài khoản GLUSE'}</b><small>{user.email}</small></div></div><div className="setting-row"><div><b>Model OpenRouter</b><small>Để trống để dùng model mặc định.</small></div><input className="model-input" value={model} onChange={e => setModel(e.target.value)} placeholder="Nhập model ID (vd: provider/model)"/></div><div className="setting-row"><div><b>Giao diện</b><small>Chọn giao diện sáng hoặc tối.</small></div><button className="secondary-btn" onClick={() => setDark(!dark)}>{dark ? 'Dark' : 'Light'}</button></div><button className="secondary-btn full" onClick={() => exportChats(chats)}><Download size={16}/> Xuất lịch sử chat</button><button className="secondary-btn full" onClick={() => exportCode(chats).catch(e => setError(e.message))}><Code2 size={16}/> Xuất code thành ZIP</button><button className="danger-btn full" onClick={signOut}><LogOut size={16}/> Đăng xuất</button><p className="settings-note">Lịch sử được lưu trên thiết bị và đồng bộ vào tài khoản của bạn. API key được giữ ở backend Netlify.</p></section></div>}
  </div>;
}
