import { useState } from "react";
import {
  AudioLines, Bell, Compass, Gamepad2, Hash, Headphones,
  MessageCircle, Plus, Search, Settings, Shield, Sparkles,
  Users, Video, Waves, Zap
} from "lucide-react";

type AuthMode = "login" | "register";

export default function App() {
  const [mode, setMode] = useState<AuthMode>("login");
  const [showAuth, setShowAuth] = useState(true);
  const [notice, setNotice] = useState("Подключение Supabase ещё не настроено");

  const notify = (text: string) => setNotice(text);

  return (
    <main className="app-shell">
      <aside className="rail">
        <div className="brand-mark">N</div>
        <button className="rail-button active" title="Главная" onClick={() => setShowAuth(false)}><Waves /></button>
        <button className="rail-button" title="Сообщества" onClick={() => notify("Сообщества появятся после подключения базы данных")}><Compass /></button>
        <button className="rail-button" title="Сообщения" onClick={() => notify("Личные сообщения будут подключены через Supabase Realtime")}><MessageCircle /></button>
        <div className="rail-spacer" />
        <button className="rail-button" title="Настройки" onClick={() => notify("Настройки аккаунта появятся после авторизации")}><Settings /></button>
        <div className="avatar-mini">N</div>
      </aside>

      <aside className="sidebar">
        <div className="wordmark">NOVA<span>✦</span></div>
        <div className="search"><Search size={16} /><span>Поиск в NOVA</span><kbd>⌘ K</kbd></div>
        <div className="side-label">ПЛАТФОРМА</div>
        <button className="nav-item selected"><Sparkles size={17} /> Обзор</button>
        <button className="nav-item" onClick={() => notify("Раздел друзей будет подключён следующим этапом")}><Users size={17} /> Друзья</button>
        <button className="nav-item" onClick={() => notify("Личные сообщения скоро появятся")}><MessageCircle size={17} /> Сообщения</button>
        <button className="nav-item" onClick={() => notify("Каталог сообществ будет подключён к базе данных")}><Compass size={17} /> Обзор серверов</button>
        <div className="side-label community-label">ТВОИ СООБЩЕСТВА <button onClick={() => notify("Создание серверов появится после настройки Supabase")}><Plus size={15}/></button></div>
        <div className="empty-communities">Здесь будут твои серверы</div>
        <div className="sidebar-bottom"><Shield size={15} /> Безопасное пространство</div>
      </aside>

      <section className="main-panel">
        <header className="topbar">
          <div className="breadcrumb"><span>Главная</span><span className="slash">/</span><b>Обзор</b></div>
          <div className="top-actions">
            <button className="icon-button" onClick={() => notify("Уведомления появятся после подключения аккаунта")}><Bell size={18}/></button>
            <button className="connect-button" onClick={() => { setMode("login"); setShowAuth(true); }}>Войти <span>↗</span></button>
          </div>
        </header>

        <div className="content">
          <div className="hero">
            <div className="hero-glow" />
            <div className="eyebrow"><span className="live-dot" /> YOUR SPACE. YOUR PEOPLE.</div>
            <h1>Общение на<br/><em>новом уровне.</em></h1>
            <p>NOVA объединяет друзей, сообщества и идеи<br className="desktop-break"/> в одном красивом пространстве.</p>
            <div className="hero-actions">
              <button className="primary-button" onClick={() => { setMode("register"); setShowAuth(true); }}>Создать аккаунт <span>→</span></button>
              <button className="secondary-button" onClick={() => notify("Сначала подключим облачную базу NOVA")}>Узнать больше</button>
            </div>
            <div className="hero-orb"><div className="orb-core">N</div><div className="orb-ring ring-one"/><div className="orb-ring ring-two"/></div>
          </div>

          <div className="section-heading"><div><div className="eyebrow muted">ОТКРОЙ ВОЗМОЖНОСТИ</div><h2>Всё для общения</h2></div><span className="section-note">ЕДИНАЯ ПЛАТФОРМА</span></div>
          <div className="feature-grid">
            <Feature icon={<Hash/>} title="Сообщества" text="Создавай серверы, каналы и собственные пространства." />
            <Feature icon={<Headphones/>} title="Голосовые комнаты" text="Общайся голосом и собирай друзей в комнатах." />
            <Feature icon={<Video/>} title="Видео и экран" text="Видеозвонки и совместная работа над идеями." />
            <Feature icon={<Gamepad2/>} title="NOVA Moments" text="События, активности и совместные впечатления." />
          </div>
          <div className="status-line"><span className="status-dot"/>{notice}<span className="status-right"><Zap size={13}/> NOVA PREVIEW 0.1</span></div>
        </div>
      </section>

      {showAuth && <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setShowAuth(false); }}>
        <section className="auth-card">
          <button className="close-modal" onClick={() => setShowAuth(false)}>×</button>
          <div className="auth-logo">N</div>
          <div className="eyebrow muted centered">WELCOME TO NOVA</div>
          <h2>{mode === "login" ? "С возвращением" : "Создай свой аккаунт"}</h2>
          <p className="auth-subtitle">{mode === "login" ? "Войди, чтобы продолжить общение." : "Присоединяйся к новому пространству общения."}</p>
          {mode === "register" && <label>Имя пользователя<input placeholder="Например, NovaUser" autoComplete="username"/></label>}
          <label>Электронная почта<input type="email" placeholder="name@example.com" autoComplete="email"/></label>
          <label>Пароль<input type="password" placeholder="Не менее 8 символов" autoComplete={mode === "login" ? "current-password" : "new-password"}/></label>
          <button className="primary-button full" onClick={() => notify("Форма готова. Для настоящей регистрации сначала подключим Supabase.")}>{mode === "login" ? "Войти в NOVA" : "Зарегистрироваться"} <span>→</span></button>
          <div className="switch-auth">{mode === "login" ? "Впервые в NOVA?" : "Уже есть аккаунт?"} <button onClick={() => setMode(mode === "login" ? "register" : "login")}>{mode === "login" ? "Создать аккаунт" : "Войти"}</button></div>
          <div className="auth-foot"><Shield size={13}/> Твои данные должны быть защищены</div>
        </section>
      </div>}
    </main>
  );
}

function Feature({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return <article className="feature-card"><div className="feature-icon">{icon}</div><h3>{title}</h3><p>{text}</p></article>;
}
