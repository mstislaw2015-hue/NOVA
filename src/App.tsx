import { useMemo, useState } from "react";
import {
  AudioLines, Bell, ChevronDown, Compass, Hash, Headphones, Inbox,
  MessageCircle, Mic, Plus, Search, Send, Settings, Shield, Sparkles,
  Users, Video, Volume2, Waves, X
} from "lucide-react";

type Channel = { id: string; name: string; kind: "text" | "voice" };
type Server = { id: string; name: string; icon: string; channels: Channel[] };
type Message = { id: number; author: string; initials: string; time: string; body: string; mine?: boolean };

const initialServers: Server[] = [
  { id: "nova", name: "NOVA HQ", icon: "N", channels: [
    { id: "welcome", name: "welcome", kind: "text" },
    { id: "general", name: "общение", kind: "text" },
    { id: "ideas", name: "идеи-и-предложения", kind: "text" },
    { id: "voice", name: "Главная комната", kind: "voice" },
  ]},
  { id: "games", name: "Игры", icon: "G", channels: [
    { id: "lobby", name: "игровой-чат", kind: "text" },
    { id: "party", name: "Пати", kind: "voice" },
  ]},
];

const seedMessages: Record<string, Message[]> = {
  welcome: [
    { id: 1, author: "NOVA Team", initials: "N", time: "Сегодня, 10:24", body: "Добро пожаловать в NOVA! Это пространство для друзей, сообществ и общих идей." },
    { id: 2, author: "NOVA Team", initials: "N", time: "Сегодня, 10:25", body: "Выбери канал слева и напиши первое сообщение. Сейчас это демонстрационный интерфейс: сообщения пока хранятся только в памяти страницы." },
  ],
  general: [
    { id: 3, author: "Alex", initials: "A", time: "Сегодня, 11:02", body: "Всем привет! Рады видеть вас в NOVA 👋" },
    { id: 4, author: "Mira", initials: "M", time: "Сегодня, 11:05", body: "Нравится тёмная тема и оформление!" },
  ],
  ideas: [{ id: 5, author: "NOVA Team", initials: "N", time: "Сегодня, 09:40", body: "Делитесь идеями для будущих функций NOVA." }],
  lobby: [{ id: 6, author: "PlayerOne", initials: "P", time: "Сегодня, 12:10", body: "Кто-нибудь хочет собрать команду?" }],
};

export default function App() {
  const [servers, setServers] = useState(initialServers);
  const [serverId, setServerId] = useState("nova");
  const [channelId, setChannelId] = useState("welcome");
  const [messages, setMessages] = useState(seedMessages);
  const [draft, setDraft] = useState("");
  const [notice, setNotice] = useState("Демонстрационный режим · сообщения не синхронизируются между устройствами");
  const [showAuth, setShowAuth] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "register">("register");
  const [showCreate, setShowCreate] = useState(false);
  const [newServerName, setNewServerName] = useState("");
  const [search, setSearch] = useState("");
  const [mobileMenu, setMobileMenu] = useState(false);

  const server = servers.find(s => s.id === serverId) ?? servers[0];
  const channel = server.channels.find(c => c.id === channelId) ?? server.channels[0];
  const activeMessages = useMemo(() => messages[channelId] ?? [], [messages, channelId]);

  function selectServer(id: string) {
    const next = servers.find(s => s.id === id);
    if (!next) return;
    setServerId(id);
    setChannelId(next.channels[0]?.id ?? "");
    setMobileMenu(false);
  }

  function sendMessage() {
    const body = draft.trim();
    if (!body || !channel || channel.kind !== "text") return;
    const next: Message = {
      id: Date.now(), author: "Ты", initials: "Я",
      time: new Date().toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" }),
      body, mine: true,
    };
    setMessages(old => ({ ...old, [channelId]: [...(old[channelId] ?? []), next] }));
    setDraft("");
    setNotice("Сообщение добавлено в локальный предпросмотр. Для общей переписки подключим сервер.");
  }

  function createServer() {
    const name = newServerName.trim();
    if (!name) return;
    const id = "server-" + Date.now();
    const created: Server = { id, name, icon: name.slice(0, 1).toUpperCase(), channels: [
      { id: id + "-general", name: "общий", kind: "text" },
      { id: id + "-voice", name: "Голосовая", kind: "voice" },
    ]};
    setServers(old => [...old, created]);
    setServerId(id);
    setChannelId(created.channels[0].id);
    setNewServerName("");
    setShowCreate(false);
    setNotice("Сервер создан только в этом предпросмотре. Сохранение для всех пользователей подключим через базу данных.");
  }

  return (
    <main className="nova-app">
      <aside className="server-rail">
        <button className="nova-glyph" title="NOVA" onClick={() => selectServer("nova")}>N</button>
        <div className="rail-divider" />
        {servers.map(s => <button key={s.id} title={s.name} className={serverId === s.id ? "server-icon active" : "server-icon"} onClick={() => selectServer(s.id)}>{s.icon}</button>)}
        <button className="server-add" title="Создать сервер" onClick={() => setShowCreate(true)}><Plus size={20}/></button>
        <div className="rail-spacer"/>
        <button className="rail-tool" title="Обзор серверов" onClick={() => setNotice("Каталог серверов подключим после настройки backend.")}><Compass size={19}/></button>
        <button className="rail-tool" title="Настройки" onClick={() => setNotice("Настройки аккаунта появятся после авторизации.")}><Settings size={19}/></button>
      </aside>

      <aside className={mobileMenu ? "channel-sidebar mobile-open" : "channel-sidebar"}>
        <button className="server-heading" onClick={() => setNotice("Настройки сервера будут доступны его владельцу.")}>
          <span>{server.name}</span><ChevronDown size={16}/>
        </button>
        <div className="sidebar-search"><Search size={15}/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Найти канал"/></div>
        <div className="channel-scroll">
          <div className="channel-group-title">ТЕКСТОВЫЕ КАНАЛЫ <button onClick={() => setNotice("Создание каналов подключим к базе данных.")}><Plus size={15}/></button></div>
          {server.channels.filter(c => c.kind === "text" && c.name.toLowerCase().includes(search.toLowerCase())).map(c =>
            <button key={c.id} className={channelId === c.id ? "channel-item chosen" : "channel-item"} onClick={() => {setChannelId(c.id);setMobileMenu(false);}}>
              <Hash size={17}/><span>{c.name}</span>
            </button>
          )}
          <div className="channel-group-title voice-title">ГОЛОСОВЫЕ КАНАЛЫ <button onClick={() => setNotice("Создание голосовых комнат появится после подключения backend.")}><Plus size={15}/></button></div>
          {server.channels.filter(c => c.kind === "voice" && c.name.toLowerCase().includes(search.toLowerCase())).map(c =>
            <button key={c.id} className={channelId === c.id ? "channel-item chosen" : "channel-item"} onClick={() => {setChannelId(c.id);setMobileMenu(false);}}>
              <Volume2 size={16}/><span>{c.name}</span>
            </button>
          )}
        </div>
        <div className="profile-panel">
          <div className="profile-avatar">N</div>
          <div className="profile-meta"><b>Гость NOVA</b><span>Предпросмотр</span></div>
          <button title="Настройки профиля" onClick={() => {setAuthMode("login");setShowAuth(true);}}><Settings size={17}/></button>
          <button title="Микрофон пока недоступен" onClick={() => setNotice("Голосовые звонки подключим отдельным этапом через WebRTC.")}><Mic size={17}/></button>
        </div>
      </aside>

      <section className="chat-area">
        <header className="chat-topbar">
          <button className="mobile-menu-button" onClick={() => setMobileMenu(v => !v)}><Inbox size={19}/></button>
          <div className="chat-channel-title">{channel?.kind === "voice" ? <Volume2 size={19}/> : <Hash size={19}/>}<b>{channel?.name ?? "Канал"}</b><span className="topbar-separator"/> <span className="channel-topic">Добро пожаловать в пространство NOVA</span></div>
          <div className="chat-top-actions">
            <button title="Участники" onClick={() => setNotice("Список участников появится после регистрации пользователей.")}><Users size={18}/></button>
            <button title="Уведомления" onClick={() => setNotice("Настройки уведомлений появятся в профиле.")}><Bell size={18}/></button>
            <button title="Видеозвонок" onClick={() => setNotice("Видео и голос требуют отдельного WebRTC/TURN подключения.")}><Video size={18}/></button>
            <button title="Поиск" onClick={() => setNotice("Поиск по истории подключим после настройки базы данных.")}><Search size={18}/></button>
          </div>
        </header>

        {channel?.kind === "voice" ? (
          <div className="voice-placeholder"><div className="voice-art"><AudioLines size={38}/></div><h2>{channel.name}</h2><p>Голосовая комната будет доступна после подключения голосового сервиса.</p><button onClick={() => setNotice("Голосовой транспорт ещё не настроен.")}><Headphones size={17}/> Подключиться позже</button></div>
        ) : (
          <>
            <div className="messages-scroll">
              <div className="channel-welcome"><div className="welcome-hash"><Hash size={30}/></div><h1>Это канал #{channel?.name}</h1><p>Здесь начинается ваше общение. Напиши первое сообщение!</p></div>
              {activeMessages.map(m => <article className="message-row" key={m.id}>
                <div className={m.mine ? "message-avatar mine" : "message-avatar"}>{m.initials}</div>
                <div className="message-content"><div className="message-heading"><b>{m.author}</b><time>{m.time}</time></div><p>{m.body}</p></div>
              </article>)}
            </div>
            <form className="composer" onSubmit={e => {e.preventDefault();sendMessage();}}>
              <button type="button" title="Добавить вложение" onClick={() => setNotice("Загрузка файлов появится после подключения Storage.")}><Plus size={20}/></button>
              <input value={draft} onChange={e => setDraft(e.target.value)} placeholder={"Написать в #" + (channel?.name ?? "канал")} />
              <button type="button" title="Эмодзи пока не подключены" onClick={() => setDraft(v => v + " ✨")}><Sparkles size={18}/></button>
              <button className="send-button" type="submit" disabled={!draft.trim()} title="Отправить"><Send size={17}/></button>
            </form>
          </>
        )}
        <footer className="connection-notice"><span className="notice-dot"/>{notice}<span className="preview-tag">NOVA · PREVIEW</span></footer>
      </section>

      <aside className="member-sidebar">
        <div className="member-head">УЧАСТНИКИ — 2</div>
        <div className="member-category">КОМАНДА NOVA — 1</div>
        <div className="member-row"><div className="member-avatar">N<span/></div><div><b>NOVA Team</b><small>Создатель пространства</small></div></div>
        <div className="member-category">В СЕТИ — 1</div>
        <div className="member-row"><div className="member-avatar guest">G<span/></div><div><b>Гость</b><small>Предпросмотр</small></div></div>
        <div className="member-info"><Shield size={15}/> Список участников демонстрационный</div>
      </aside>

      {showCreate && <div className="modal-shade" onMouseDown={e => {if(e.target===e.currentTarget)setShowCreate(false);}}><section className="nova-modal"><button className="modal-close" onClick={() => setShowCreate(false)}><X size={19}/></button><div className="modal-mark"><Plus size={23}/></div><h2>Создать сервер</h2><p>Создай пространство для друзей или сообщества.</p><label>Название сервера<input value={newServerName} onChange={e => setNewServerName(e.target.value)} placeholder="Например, Моя команда" maxLength={32}/></label><button className="modal-primary" onClick={createServer} disabled={!newServerName.trim()}>Создать сервер <span>→</span></button></section></div>}

      {showAuth && <div className="modal-shade" onMouseDown={e => {if(e.target===e.currentTarget)setShowAuth(false);}}><section className="nova-modal auth-modal"><button className="modal-close" onClick={() => setShowAuth(false)}><X size={19}/></button><div className="modal-mark">N</div><div className="modal-kicker">WELCOME TO NOVA</div><h2>{authMode === "login" ? "С возвращением" : "Создай аккаунт"}</h2><p>Регистрация подключится после настройки защищённой облачной базы.</p>{authMode === "register" && <label>Имя пользователя<input placeholder="Твоё имя" autoComplete="username"/></label>}<label>Электронная почта<input type="email" placeholder="name@example.com" autoComplete="email"/></label><label>Пароль<input type="password" placeholder="Не менее 8 символов" autoComplete={authMode === "login" ? "current-password" : "new-password"}/></label><button className="modal-primary" onClick={() => setNotice("Авторизация пока демонстрационная. Подключим Supabase Auth после создания отдельного проекта.")}>{authMode === "login" ? "Войти" : "Зарегистрироваться"} <span>→</span></button><div className="auth-switch">{authMode === "login" ? "Нет аккаунта?" : "Уже зарегистрирован?"} <button onClick={() => setAuthMode(v => v === "login" ? "register" : "login")}>{authMode === "login" ? "Создать аккаунт" : "Войти"}</button></div><div className="auth-security"><Shield size={14}/> Защищённая авторизация будет подключена отдельно</div></section></div>}
    </main>
  );
}
