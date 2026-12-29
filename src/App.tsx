import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AudioLines, Bell, ChevronDown, Hash, Headphones, LogOut, Plus,
  Search, Send, Settings, Shield, Users, Volume2, X, MessageCircle, UserPlus, UserCheck, Paperclip, Link2, Phone, Video, Mic, MicOff, ScreenShare, VolumeX, Sparkles, Camera, RefreshCw, LayoutDashboard, MessagesSquare, Megaphone, BadgeCheck
} from "lucide-react";
import { supabase } from "./lib/supabase";
import type { Session } from "@supabase/supabase-js";

type ServerRow = { id: string; name: string; description: string; owner_id: string; icon_url?: string | null };
type ChannelRow = { id: string; server_id: string; name: string; channel_type: "text" | "voice"; topic: string; icon?: string | null };
type MessageRow = { id: string; channel_id: string; sender_id: string; content: string; created_at: string; edited_at: string | null };
type MessageView = MessageRow & { author: string; verified?: boolean };
type DirectMessageRow = { id: string; sender_id: string; recipient_id: string; content: string; created_at: string; read_at: string | null };
type ProfileRow = { id: string; username: string; display_name: string | null; avatar_url?: string | null; status?: string | null; profile_frame?: string | null; is_verified?: boolean };
type VerificationRequest = { id:string; user_id:string; email:string; message:string; status:"pending"|"approved"|"rejected"; created_at:string };
type VoicePresence = { user_id: string; name: string; avatar_url?: string | null; frame?: string | null; muted?: boolean; video?: boolean; screen?: boolean; verified?: boolean };
type VoiceRemote = { userId: string; stream: MediaStream };

function ProfileAvatar({ profile, label, className = "" }: { profile?: Partial<ProfileRow> | null; label: string; className?: string }) {
  return <div className={`profile-avatar-frame frame-${profile?.profile_frame || "aurora"} ${className}`}>{profile?.avatar_url ? <img src={profile.avatar_url} alt={label} /> : <span>{label.slice(0,1).toUpperCase()}</span>}</div>;
}
type DirectMessageView = DirectMessageRow & { author: string; verified?: boolean };

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "register">("register");
  const [showAuth, setShowAuth] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [servers, setServers] = useState<ServerRow[]>([]);
  const [channels, setChannels] = useState<ChannelRow[]>([]);
  const [selectedServerId, setSelectedServerId] = useState("");
  const [selectedChannelId, setSelectedChannelId] = useState("");
  const [messages, setMessages] = useState<MessageView[]>([]);
  const [draft, setDraft] = useState("");
  const [notice, setNotice] = useState("Подключаем NOVA…");
  const [loadingWorkspace, setLoadingWorkspace] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [showChannelSettings, setShowChannelSettings] = useState(false);
  const [showServerSettings, setShowServerSettings] = useState(false);
  const [channelNameDraft, setChannelNameDraft] = useState("");
  const [channelTopicDraft, setChannelTopicDraft] = useState("");
  const [channelIconDraft, setChannelIconDraft] = useState("＃");
  const [serverNameDraft, setServerNameDraft] = useState("");
  const [serverDescriptionDraft, setServerDescriptionDraft] = useState("");
  const [serverIconDraft, setServerIconDraft] = useState("🌐");
  const [settingsBusy, setSettingsBusy] = useState(false);
  const [newServerName, setNewServerName] = useState("");
  const [mobileMenu, setMobileMenu] = useState(false);
  const [search, setSearch] = useState("");
  const [dmSearch, setDmSearch] = useState("");
  const [dmSearchResults, setDmSearchResults] = useState<ProfileRow[]>([]);
  const [dmContacts, setDmContacts] = useState<ProfileRow[]>([]);
  const [selectedDmUserId, setSelectedDmUserId] = useState("");
  const [dmMessages, setDmMessages] = useState<DirectMessageView[]>([]);
  const [dmDraft, setDmDraft] = useState("");
  const [dmBusy, setDmBusy] = useState(false);
  const [friendRows, setFriendRows] = useState<ProfileRow[]>([]);
  const [friendRequests, setFriendRequests] = useState<{id:string; profile?:ProfileRow}[]>([]);
  const [inviteModal, setInviteModal] = useState(false);
  const [inviteUrl, setInviteUrl] = useState("");
  const [inviteToken, setInviteToken] = useState("");
  const [callIncoming, setCallIncoming] = useState<{from:string; mode:"audio"|"video"; offer:RTCSessionDescriptionInit}|null>(null);
  const [callActive, setCallActive] = useState(false);
  const [callMode, setCallMode] = useState<"audio"|"video">("audio");
  const [callStatus, setCallStatus] = useState("");
  const [callMicMuted, setCallMicMuted] = useState(false);
  const [callCameraOn, setCallCameraOn] = useState(true);
  const [callSpeakerMuted, setCallSpeakerMuted] = useState(false);
  const [callSharingScreen, setCallSharingScreen] = useState(false);
  const screenStreamRef = useRef<MediaStream|null>(null);
  const remoteAudioRef = useRef<HTMLAudioElement|null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream|null>(null);
  const pcRef = useRef<RTCPeerConnection|null>(null);
  const localStreamRef = useRef<MediaStream|null>(null);
  const callChannelRef = useRef<any>(null);
  const localVideoRef = useRef<HTMLVideoElement|null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement|null>(null);
  const [myProfile, setMyProfile] = useState<ProfileRow | null>(null);
  const [showProfile, setShowProfile] = useState(false);
  const [profileNameDraft, setProfileNameDraft] = useState("");
  const [profileFrameDraft, setProfileFrameDraft] = useState("aurora");
  const [verificationMessage, setVerificationMessage] = useState("");
  const [verificationRequest, setVerificationRequest] = useState<VerificationRequest|null>(null);
  const [verificationBusy, setVerificationBusy] = useState(false);
  const [onlineProfiles, setOnlineProfiles] = useState<VoicePresence[]>([]);
  const [showHome, setShowHome] = useState(true);
  const [voiceParticipants, setVoiceParticipants] = useState<VoicePresence[]>([]);
  const [voiceRemoteStreams, setVoiceRemoteStreams] = useState<VoiceRemote[]>([]);
  const [voiceJoined, setVoiceJoined] = useState(false);
  const [voiceMuted, setVoiceMuted] = useState(false);
  const [voiceCameraOn, setVoiceCameraOn] = useState(false);
  const [voiceScreenSharing, setVoiceScreenSharing] = useState(false);
  const [voiceSpeakerMuted, setVoiceSpeakerMuted] = useState(false);
  const voiceScreenStreamRef = useRef<MediaStream|null>(null);
  const voiceLocalVideoRef = useRef<HTMLVideoElement|null>(null);
  const voiceChannelRef = useRef<any>(null);
  const voiceLocalStreamRef = useRef<MediaStream | null>(null);
  const voicePeersRef = useRef<Map<string, RTCPeerConnection>>(new Map());
  const voicePendingIceRef = useRef<Map<string, RTCIceCandidateInit[]>>(new Map());

  const user = session?.user ?? null;

  useEffect(() => {
    if (!user) { setMyProfile(null); return; }
    let cancelled = false;
    void supabase.from("profiles").select("id,username,display_name,avatar_url,status,profile_frame,is_verified").eq("id", user.id).maybeSingle()
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error) { console.warn("Профиль NOVA:", error.message); return; }
        const profile = data as ProfileRow | null;
        setMyProfile(profile);
        setProfileNameDraft(profile?.display_name || "");
        setProfileFrameDraft(profile?.profile_frame || "aurora");
      });
    return () => { cancelled = true; };
  }, [user?.id]);

  useEffect(() => {
    if (!user) { setOnlineProfiles([]); return; }
    const lobby = supabase.channel("nova-presence", { config: { private: true, presence: { key: user.id } } });
    lobby.on("presence", { event: "sync" }, () => {
      const state = lobby.presenceState<VoicePresence>();
      const people = Object.values(state).flat().filter(person => person.user_id !== user.id);
      setOnlineProfiles(people);
    }).subscribe(async status => {
      if (status === "SUBSCRIBED") {
        await lobby.track({
          user_id: user.id,
          name: myProfile?.display_name || user.email?.split("@")[0] || "Пользователь",
          avatar_url: myProfile?.avatar_url || null,
          frame: myProfile?.profile_frame || "aurora", verified: !!myProfile?.is_verified
        });
      }
    });
    return () => { void lobby.untrack(); void supabase.removeChannel(lobby); };
  }, [user?.id, myProfile?.display_name, myProfile?.avatar_url, myProfile?.profile_frame, myProfile?.is_verified]);
  const [isPlatformOwner, setIsPlatformOwner] = useState(false);
  const [showOwnerPanel, setShowOwnerPanel] = useState(false);
  const [ownerTab, setOwnerTab] = useState<"overview"|"users"|"servers"|"verification"|"announcements"|"settings">("overview");
  const [ownerStats, setOwnerStats] = useState<Record<string, number>>({});
  const [ownerUsers, setOwnerUsers] = useState<ProfileRow[]>([]);
  const [ownerServers, setOwnerServers] = useState<ServerRow[]>([]);
  const [ownerAnnouncements, setOwnerAnnouncements] = useState<{id:string;title:string;body:string;is_published:boolean;created_at:string}[]>([]);
  const [ownerVerificationRequests, setOwnerVerificationRequests] = useState<VerificationRequest[]>([]);
  const [ownerSearch, setOwnerSearch] = useState("");
  const [announcementTitle, setAnnouncementTitle] = useState("");
  const [announcementBody, setAnnouncementBody] = useState("");
  const [ownerLoading, setOwnerLoading] = useState(false);
  const [ownerBusy, setOwnerBusy] = useState(false);


  useEffect(() => {
    let cancelled = false;
    async function loadPlatformRole() {
      if (!user) { setIsPlatformOwner(false); return; }
      const { data, error } = await supabase.from("platform_roles").select("role").eq("user_id", user.id).maybeSingle();
      if (!cancelled) {
        setIsPlatformOwner(!error && data?.role === "owner");
        if (error) console.warn("Не удалось проверить роль NOVA:", error.message);
      }
    }
    void loadPlatformRole();
    return () => { cancelled = true; };
  }, [user?.id]);

  const loadOwnerDashboard = useCallback(async () => {
    if (!user || !isPlatformOwner) return;
    setOwnerLoading(true);
    const [stats, users, communities, announcements] = await Promise.all([
      supabase.rpc("get_nova_owner_stats"),
      supabase.from("profiles").select("id,username,display_name,avatar_url,status,profile_frame,is_verified,created_at").order("created_at", { ascending: false }).limit(100),
      supabase.from("servers").select("id,name,description,owner_id,created_at").order("created_at", { ascending: false }).limit(100),
      supabase.from("platform_announcements").select("id,title,body,is_published,created_at").order("created_at", { ascending: false }).limit(30)
    ]);
    if (stats.error) setNotice("Не удалось загрузить статистику: " + stats.error.message);
    else setOwnerStats(stats.data || {});
    if (users.error) setNotice("Не удалось загрузить пользователей: " + users.error.message);
    else setOwnerUsers((users.data || []) as ProfileRow[]);
    if (communities.error) setNotice("Не удалось загрузить сообщества: " + communities.error.message);
    else setOwnerServers((communities.data || []) as ServerRow[]);
    if (announcements.error) setNotice("Не удалось загрузить объявления: " + announcements.error.message);
    else setOwnerAnnouncements((announcements.data || []) as any[]);
    const requests = await supabase.from("verification_requests")
      .select("id,user_id,email,message,status,created_at")
      .order("created_at", {ascending:false}).limit(100);
    if (requests.error) setNotice("Не удалось загрузить заявки на галочку: " + requests.error.message);
    else setOwnerVerificationRequests((requests.data || []) as VerificationRequest[]);
    setOwnerLoading(false);
  }, [user?.id, isPlatformOwner]);

  useEffect(() => {
    if (showOwnerPanel && isPlatformOwner) void loadOwnerDashboard();
  }, [showOwnerPanel, isPlatformOwner, loadOwnerDashboard]);


  useEffect(() => {
    if (!user) { setVerificationRequest(null); return; }
    void supabase.from("verification_requests").select("id,user_id,email,message,status,created_at")
      .eq("user_id", user.id).order("created_at", {ascending:false}).limit(1).maybeSingle()
      .then(({data}) => setVerificationRequest((data || null) as VerificationRequest|null));
  }, [user?.id]);

  async function submitVerificationRequest(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user || !user.email || !verificationMessage.trim()) return;
    setVerificationBusy(true);
    const {data,error}=await supabase.from("verification_requests").insert({
      user_id:user.id,email:user.email,message:verificationMessage.trim()
    }).select("id,user_id,email,message,status,created_at").single();
    setVerificationBusy(false);
    if(error){setNotice(error.code==="23505"?"У тебя уже есть заявка на проверке.":"Не удалось отправить заявку: "+error.message);return;}
    setVerificationRequest(data as VerificationRequest);
    setVerificationMessage("");
    setNotice("Заявка на подтверждение аккаунта отправлена владельцу NOVA.");
  }

  async function reviewVerificationRequest(request: VerificationRequest, approve: boolean) {
    if(!isPlatformOwner)return;
    setOwnerBusy(true);
    const {error}=await supabase.rpc("review_verification_request",{p_request_id:request.id,p_approve:approve});
    setOwnerBusy(false);
    if(error){setNotice("Не удалось обработать заявку: "+error.message);return;}
    setNotice(approve?"Аккаунт подтверждён. Галочка выдана.":"Заявка отклонена.");
    await loadOwnerDashboard();
  }

  async function publishOwnerAnnouncement(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user || !isPlatformOwner) return;
    const title = announcementTitle.trim();
    const body = announcementBody.trim();
    if (!title || !body) return;
    setOwnerBusy(true);
    const { error } = await supabase.from("platform_announcements").insert({
      title, body, is_published: true, created_by: user.id
    });
    setOwnerBusy(false);
    if (error) { setNotice("Не удалось опубликовать объявление: " + error.message); return; }
    setAnnouncementTitle(""); setAnnouncementBody("");
    setNotice("Объявление опубликовано для пользователей NOVA.");
    await loadOwnerDashboard();
  }

  async function toggleOwnerAnnouncement(item: {id:string;is_published:boolean}) {
    if (!isPlatformOwner) return;
    const { error } = await supabase.from("platform_announcements")
      .update({ is_published: !item.is_published }).eq("id", item.id);
    if (error) { setNotice("Не удалось изменить объявление: " + error.message); return; }
    await loadOwnerDashboard();
  }

  const server = servers.find(item => item.id === selectedServerId) ?? servers[0];
  const serverChannels = useMemo(
    () => channels.filter(item => item.server_id === server?.id),
    [channels, server?.id]
  );
  const channel = serverChannels.find(item => item.id === selectedChannelId) ?? serverChannels[0];
  const textChannels = serverChannels.filter(item => item.channel_type === "text");
  const voiceChannels = serverChannels.filter(item => item.channel_type === "voice");

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setAuthReady(true);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setAuthReady(true);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  const loadWorkspace = useCallback(async () => {
    if (!user) {
      setServers([]);
      setChannels([]);
      setMessages([]);
      return;
    }
    setLoadingWorkspace(true);
    const { data: memberships, error: memberError } = await supabase
      .from("server_members").select("server_id").eq("user_id", user.id);
    if (memberError) {
      setNotice("Не удалось загрузить серверы: " + memberError.message);
      setLoadingWorkspace(false);
      return;
    }
    const ids = (memberships ?? []).map(item => item.server_id as string);
    if (ids.length === 0) {
      setServers([]);
      setChannels([]);
      setSelectedServerId("");
      setSelectedChannelId("");
      setNotice("Аккаунт готов. Создай первый сервер NOVA.");
      setLoadingWorkspace(false);
      return;
    }
    const [{ data: serverRows, error: serverError }, { data: channelRows, error: channelError }] = await Promise.all([
      supabase.from("servers").select("id,name,description,owner_id,icon_url").in("id", ids).order("created_at"),
      supabase.from("channels").select("id,server_id,name,channel_type,topic,icon").in("server_id", ids).order("position")
    ]);
    if (serverError || channelError) {
      setNotice("Ошибка загрузки: " + (serverError?.message ?? channelError?.message));
      setLoadingWorkspace(false);
      return;
    }
    const nextServers = (serverRows ?? []) as ServerRow[];
    const nextChannels = (channelRows ?? []) as ChannelRow[];
    setServers(nextServers);
    setChannels(nextChannels);
    setSelectedServerId(current => nextServers.some(item => item.id === current) ? current : (nextServers[0]?.id ?? ""));
    setSelectedChannelId(current => nextChannels.some(item => item.id === current) ? current : (nextChannels[0]?.id ?? ""));
    setNotice("NOVA подключена · облачная синхронизация включена");
    setLoadingWorkspace(false);
  }, [user]);

  useEffect(() => { void loadWorkspace(); }, [loadWorkspace]);

  const loadMessages = useCallback(async (channelId: string) => {
    if (!user || !channelId) {
      setMessages([]);
      return;
    }
    const { data, error } = await supabase.from("messages")
      .select("id,channel_id,sender_id,content,created_at,edited_at")
      .eq("channel_id", channelId).order("created_at", { ascending: true }).limit(100);
    if (error) {
      setNotice("Не удалось загрузить сообщения: " + error.message);
      return;
    }
    const rows = (data ?? []) as MessageRow[];
    const senderIds = [...new Set(rows.map(row => row.sender_id))];
    const { data: profiles } = senderIds.length
      ? await supabase.from("profiles").select("id,username,display_name,is_verified").in("id", senderIds)
      : { data: [] as ProfileRow[] };
    const profileMap = new Map((profiles ?? []).map(profile => [profile.id, profile]));
    setMessages(rows.map(row => {
      const sender = profileMap.get(row.sender_id);
      return {
        ...row,
        author: row.sender_id === user.id ? "Ты" : (sender?.display_name || sender?.username || "Пользователь"),
        verified: !!sender?.is_verified
      };
    }));
  }, [user]);


  const loadDirectConversations = useCallback(async () => {
    if (!user) {
      setDmContacts([]);
      setDmMessages([]);
      setSelectedDmUserId("");
      return;
    }
    const { data, error } = await supabase.from("direct_messages")
      .select("sender_id,recipient_id,created_at")
      .or("sender_id.eq." + user.id + ",recipient_id.eq." + user.id)
      .order("created_at", { ascending: false }).limit(200);
    if (error) {
      setNotice("Не удалось загрузить личные сообщения: " + error.message);
      return;
    }
    const ids = [...new Set((data ?? []).map(row =>
      row.sender_id === user.id ? row.recipient_id : row.sender_id
    ))];
    if (!ids.length) {
      setDmContacts([]);
      return;
    }
    const { data: profiles, error: profileError } = await supabase.from("profiles")
      .select("id,username,display_name,avatar_url,status,is_verified").in("id", ids);
    if (profileError) {
      setNotice("Не удалось загрузить список собеседников: " + profileError.message);
      return;
    }
    const byId = new Map((profiles ?? []).map(profile => [profile.id, profile as ProfileRow]));
    setDmContacts(ids.map(id => byId.get(id)).filter((item): item is ProfileRow => Boolean(item)));
  }, [user]);

  useEffect(() => { void loadDirectConversations(); }, [loadDirectConversations]);

  useEffect(() => {
    if (!user || !dmSearch.trim()) {
      setDmSearchResults([]);
      return;
    }
    const term = dmSearch.trim().replace(/[^a-zA-Zа-яА-ЯёЁ0-9 _-]/g, " ").slice(0, 40);
    if (!term) { setDmSearchResults([]); return; }
    let cancelled = false;
    const searchProfiles = async () => {
      const { data, error } = await supabase.from("profiles")
        .select("id,username,display_name,avatar_url,status,is_verified")
        .or("username.ilike.%"+term+"%,display_name.ilike.%"+term+"%")
        .neq("id", user.id).limit(8);
      if (!cancelled) {
        if (error) setNotice("Поиск пользователей недоступен: " + error.message);
        else setDmSearchResults((data ?? []) as ProfileRow[]);
      }
    };
    void searchProfiles();
    return () => { cancelled = true; };
  }, [dmSearch, user]);


  const loadFriends = useCallback(async () => {
    if (!user) { setFriendRows([]); setFriendRequests([]); return; }
    const { data, error } = await supabase.from("friendships").select("id,requester_id,addressee_id,status").or("requester_id.eq."+user.id+",addressee_id.eq."+user.id);
    if (error) { setNotice("Не удалось загрузить друзей: "+error.message); return; }
    const rows = data ?? [];
    const friends = rows.filter((r:any)=>r.status==="accepted").map((r:any)=>r.requester_id===user.id?r.addressee_id:r.requester_id);
    const incoming = rows.filter((r:any)=>r.status==="pending" && r.addressee_id===user.id);
    const ids = [...new Set([...friends,...incoming.map((r:any)=>r.requester_id)])];
    const { data: profiles } = ids.length ? await supabase.from("profiles").select("id,username,display_name,avatar_url,status,is_verified").in("id",ids) : {data:[] as ProfileRow[]};
    const map = new Map((profiles??[]).map((p:any)=>[p.id,p as ProfileRow]));
    setFriendRows(friends.map((id:string)=>map.get(id)).filter(Boolean) as ProfileRow[]);
    setFriendRequests(incoming.map((r:any)=>({id:r.id,profile:map.get(r.requester_id)})));
  },[user]);
  useEffect(()=>{void loadFriends();},[loadFriends]);

  async function addFriend(profile:ProfileRow) {
    if (!user) return;
    const {error}=await supabase.from("friendships").insert({requester_id:user.id,addressee_id:profile.id,status:"pending"});
    setNotice(error ? "Не удалось отправить заявку: "+error.message : "Заявка в друзья отправлена.");
    if (!error) await loadFriends();
  }
  async function acceptFriend(id:string) {
    const {error}=await supabase.from("friendships").update({status:"accepted"}).eq("id",id);
    setNotice(error ? "Не удалось принять заявку: "+error.message : "Теперь вы друзья в NOVA.");
    if (!error) await loadFriends();
  }
  async function createInvite() {
    if (!user || !server) return;
    const {data,error}=await supabase.from("server_invites").insert({server_id:server.id,created_by:user.id}).select("token").single();
    if (error) {setNotice("Не удалось создать приглашение: "+error.message);return;}
    setInviteUrl(window.location.origin+window.location.pathname+"?invite="+data.token);
    setInviteModal(true);
  }
  async function joinInvite(event:React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const token=inviteToken.trim().split("invite=").pop()?.split("&")[0] || "";
    const {data,error}=await supabase.rpc("join_server_invite",{p_token:token});
    if (error) {setNotice("Не удалось присоединиться: "+error.message);return;}
    setInviteToken("");setInviteModal(false);await loadWorkspace();setSelectedServerId(data as string);setNotice("Ты присоединился к серверу!");
    window.history.replaceState({},"",window.location.pathname);
  }
  async function uploadProfilePhoto(file?: File) {
    if (!file || !user) return;
    if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type)) {
      setNotice("Выбери изображение JPG, PNG, WEBP или GIF."); return;
    }
    if (file.size > 5 * 1024 * 1024) { setNotice("Фото должно быть не больше 5 МБ."); return; }
    const ext = file.type.split("/")[1].replace("jpeg", "jpg");
    const path = user.id + "/avatar-" + crypto.randomUUID() + "." + ext;
    const { error: uploadError } = await supabase.storage.from("nova-avatars").upload(path, file, { contentType: file.type, cacheControl: "3600" });
    if (uploadError) { setNotice("Не удалось загрузить фото: " + uploadError.message); return; }
    const { data } = supabase.storage.from("nova-avatars").getPublicUrl(path);
    const { data: updated, error } = await supabase.from("profiles").update({ avatar_url: data.publicUrl }).eq("id", user.id)
      .select("id,username,display_name,avatar_url,status,profile_frame,is_verified").single();
    if (error) { setNotice("Фото загружено, но профиль не обновился: " + error.message); return; }
    setMyProfile(updated as ProfileRow);
    setNotice("Фото профиля обновлено.");
  }

  async function saveProfile() {
    if (!user) return;
    const name = profileNameDraft.trim().slice(0, 64);
    if (!name) { setNotice("Имя не может быть пустым."); return; }
    const { data, error } = await supabase.from("profiles")
      .update({ display_name: name, profile_frame: profileFrameDraft })
      .eq("id", user.id).select("id,username,display_name,avatar_url,status,profile_frame,is_verified").single();
    if (error) { setNotice("Не удалось сохранить профиль: " + error.message); return; }
    setMyProfile(data as ProfileRow);
    setShowProfile(false);
    setNotice("Профиль NOVA сохранён.");
  }

  async function uploadAttachment(file?:File) {
    if (!file || !user) return;
    if (file.size>10*1024*1024) {setNotice("Максимальный размер файла — 10 МБ.");return;}
    const path=user.id+"/"+crypto.randomUUID()+"-"+file.name.replace(/[^a-zA-Z0-9._-]/g,"_");
    const {error:upError}=await supabase.storage.from("nova-files").upload(path,file,{contentType:file.type||"application/octet-stream"});
    if (upError) {setNotice("Файл не загружен: "+upError.message);return;}
    const {data,error}=await supabase.storage.from("nova-files").createSignedUrl(path,604800);
    if (error) {setNotice("Не удалось создать ссылку: "+error.message);return;}
    const content="📎 "+file.name+" — "+data.signedUrl;
    if (selectedDmUserId) {
      const {error:sendError}=await supabase.from("direct_messages").insert({sender_id:user.id,recipient_id:selectedDmUserId,content});
      if(sendError)setNotice("Не удалось отправить файл: "+sendError.message);else await loadDirectMessages(selectedDmUserId);
    } else if(channel?.channel_type==="text") {
      const {error:sendError}=await supabase.from("messages").insert({channel_id:channel.id,sender_id:user.id,content});
      if(sendError)setNotice("Не удалось отправить файл: "+sendError.message);else await loadMessages(channel.id);
    }
  }


  const callTopic = user && selectedDmUserId ? "nova-call:"+[user.id,selectedDmUserId].sort().join(":") : "";
  const sendCallSignal = async (event:string,payload:any) => {
    if (callChannelRef.current) await callChannelRef.current.send({type:"broadcast",event,payload});
  };
  const stopCall = async (notify=true) => {
    if (notify) await sendCallSignal("hangup",{from:user?.id});
    pcRef.current?.close(); pcRef.current=null;
    localStreamRef.current?.getTracks().forEach(track=>track.stop());localStreamRef.current=null;
    screenStreamRef.current?.getTracks().forEach(track=>track.stop());screenStreamRef.current=null;
    setCallMicMuted(false);setCallCameraOn(false);setCallSpeakerMuted(false);setCallSharingScreen(false);
    setRemoteStream(null);setCallActive(false);setCallIncoming(null);setCallStatus("");
  };

  function toggleCallMic() {
    const next=!callMicMuted;
    localStreamRef.current?.getAudioTracks().forEach(track=>{track.enabled=!next;});
    setCallMicMuted(next);
  }
  async function toggleCallCamera() {
    try {
      if (callCameraOn) {
        localStreamRef.current?.getVideoTracks().forEach(track=>{track.enabled=false;});
        setCallCameraOn(false);
        return;
      }
      if (!localStreamRef.current) return;
      let track=localStreamRef.current.getVideoTracks()[0];
      if (!track) {
        const camera=await navigator.mediaDevices.getUserMedia({video:true});
        track=camera.getVideoTracks()[0];
        if (!track) return;
        localStreamRef.current.addTrack(track);
        const sender=pcRef.current?.getSenders().find(item=>item.track?.kind==="video");
        if (sender) await sender.replaceTrack(track); else pcRef.current?.addTrack(track,localStreamRef.current);
      } else track.enabled=true;
      setCallCameraOn(true);
      if(localVideoRef.current)localVideoRef.current.srcObject=localStreamRef.current;
    } catch(error:any) { setNotice("Не удалось включить камеру: "+(error?.message||"проверь разрешение браузера")); }
  }
  async function toggleCallScreenShare() {
    try {
      if (callSharingScreen) {
        screenStreamRef.current?.getTracks().forEach(track=>track.stop());
        screenStreamRef.current=null;
        const cameraTrack=localStreamRef.current?.getVideoTracks()[0] || null;
        const sender=pcRef.current?.getSenders().find(item=>item.track?.kind==="video");
        if(sender) await sender.replaceTrack(callCameraOn?cameraTrack:null);
        setCallSharingScreen(false);
        if(localVideoRef.current && localStreamRef.current)localVideoRef.current.srcObject=localStreamRef.current;
        return;
      }
      if(!navigator.mediaDevices?.getDisplayMedia) {
        setNotice("Демонстрация экрана не поддерживается этим браузером."); return;
      }
      const display=await navigator.mediaDevices.getDisplayMedia({video:true,audio:false});
      const track=display.getVideoTracks()[0];
      if(!track)return;
      screenStreamRef.current=display;
      const sender=pcRef.current?.getSenders().find(item=>item.track?.kind==="video");
      if(sender) await sender.replaceTrack(track); else {
        if(!localStreamRef.current) return;
        pcRef.current?.addTrack(track,localStreamRef.current);
      }
      track.onended=()=>{void toggleCallScreenShare();};
      setCallSharingScreen(true);
      if(localVideoRef.current)localVideoRef.current.srcObject=display;
    } catch(error:any) { setNotice("Не удалось начать демонстрацию экрана: "+(error?.message||"доступ отменён")); }
  }

  useEffect(()=>{
    if (!user || !selectedDmUserId || !callTopic) return;
    const ch=supabase.channel(callTopic,{config:{private:true}})
      .on("broadcast",{event:"offer"},({payload}:any)=>{if(payload?.from!==user.id)setCallIncoming({from:payload.from,mode:payload.mode==="video"?"video":"audio",offer:payload.offer});})
      .on("broadcast",{event:"answer"},async({payload}:any)=>{if(payload?.from!==user.id && pcRef.current && payload.answer)await pcRef.current.setRemoteDescription(payload.answer);})
      .on("broadcast",{event:"ice"},async({payload}:any)=>{if(payload?.from!==user.id && pcRef.current && payload.candidate){try{await pcRef.current.addIceCandidate(payload.candidate);}catch{}}})
      .on("broadcast",{event:"hangup"},({payload}:any)=>{if(payload?.from!==user.id)void stopCall(false);});
    callChannelRef.current=ch;
    ch.subscribe();
    return ()=>{void stopCall(false);void supabase.removeChannel(ch);callChannelRef.current=null;};
  },[user?.id,selectedDmUserId,callTopic]);

  useEffect(()=>{if(localVideoRef.current && localStreamRef.current)localVideoRef.current.srcObject=screenStreamRef.current||localStreamRef.current;if(remoteVideoRef.current && remoteStream)remoteVideoRef.current.srcObject=remoteStream;if(remoteAudioRef.current && remoteStream)remoteAudioRef.current.srcObject=remoteStream;},[callActive,remoteStream,callMode]);

  async function makePeer(mode:"audio"|"video") {
    const stream=await navigator.mediaDevices.getUserMedia({audio:true,video:mode==="video"});
    localStreamRef.current=stream;
    const pc=new RTCPeerConnection({iceServers:[{urls:"stun:stun.l.google.com:19302"},{urls:"stun:stun1.l.google.com:19302"}]});
    pcRef.current=pc;
    stream.getTracks().forEach(track=>pc.addTrack(track,stream));
    pc.ontrack=event=>setRemoteStream(event.streams[0]);
    pc.onicecandidate=event=>{if(event.candidate)void sendCallSignal("ice",{from:user?.id,candidate:event.candidate.toJSON()});};
    setCallMode(mode);setCallCameraOn(mode==="video");setCallMicMuted(false);setCallSpeakerMuted(false);setCallActive(true);setCallStatus("Соединяем…");
    return pc;
  }
  async function startCall(mode:"audio"|"video") {
    if(!user || !selectedDmUserId || !callChannelRef.current){setNotice("Открой личный чат и дождись подключения.");return;}
    try{
      const pc=await makePeer(mode);
      const offer=await pc.createOffer();await pc.setLocalDescription(offer);
      await sendCallSignal("offer",{from:user.id,mode,offer});
      setCallStatus(mode==="video"?"Видеозвонок · ожидаем ответ":"Аудиозвонок · ожидаем ответ");
    }catch(error:any){setNotice("Не удалось начать звонок: "+(error?.message||"проверь доступ к микрофону/камере"));await stopCall(false);}
  }
  async function acceptCall() {
    if(!callIncoming || !user)return;
    try{
      const incoming=callIncoming;
      const pc=await makePeer(incoming.mode);
      await pc.setRemoteDescription(incoming.offer);
      const answer=await pc.createAnswer();await pc.setLocalDescription(answer);
      await sendCallSignal("answer",{from:user.id,answer});
      setCallIncoming(null);setCallStatus(incoming.mode==="video"?"Видеозвонок активен":"Аудиозвонок активен");
    }catch(error:any){setNotice("Не удалось принять звонок: "+(error?.message||"ошибка устройства"));await stopCall(false);}
  }

  async function sendVoiceSignal(to: string, kind: string, data: unknown) {
    const room = voiceChannelRef.current;
    if (room) await room.send({ type: "broadcast", event: "signal", payload: { from: user?.id, to, kind, data } });
  }

  async function ensureVoicePeer(peerId: string, initiator: boolean): Promise<RTCPeerConnection | null> {
    if (!user || !voiceLocalStreamRef.current) return null;
    const existing = voicePeersRef.current.get(peerId);
    if (existing) return existing;
    const pc = new RTCPeerConnection({ iceServers: [
      { urls: "stun:stun.l.google.com:19302" },
      { urls: "stun:stun1.l.google.com:19302" }
    ] });
    voicePeersRef.current.set(peerId, pc);
    voiceLocalStreamRef.current.getTracks().forEach(track => pc.addTrack(track, voiceLocalStreamRef.current!));
    pc.onicecandidate = event => {
      if (event.candidate) void sendVoiceSignal(peerId, "ice", event.candidate.toJSON());
    };
    pc.ontrack = event => {
      const stream = event.streams[0];
      if (stream) setVoiceRemoteStreams(current => current.some(item => item.userId === peerId)
        ? current.map(item => item.userId === peerId ? { userId: peerId, stream } : item)
        : [...current, { userId: peerId, stream }]);
    };
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === "failed" || pc.connectionState === "closed") {
        voicePeersRef.current.delete(peerId);
        setVoiceRemoteStreams(current => current.filter(item => item.userId !== peerId));
      }
    };
    if (initiator) {
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      await sendVoiceSignal(peerId, "offer", offer);
    }
    return pc;
  }


  async function renegotiateVoicePeer(peerId: string, pc: RTCPeerConnection) {
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    await sendVoiceSignal(peerId, "offer", offer);
  }

  async function toggleVoiceCamera() {
    if (!voiceJoined || !voiceLocalStreamRef.current) return;
    if (voiceCameraOn) {
      voiceLocalStreamRef.current.getVideoTracks().forEach(track => { track.enabled = false; });
      setVoiceCameraOn(false);
      if (voiceChannelRef.current && user) await voiceChannelRef.current.track({
        user_id:user.id,name:myProfile?.display_name||user.email?.split("@")[0]||"Пользователь",
        avatar_url:myProfile?.avatar_url||null,frame:myProfile?.profile_frame||"aurora",muted:voiceMuted,video:false,screen:voiceScreenSharing
      });
      return;
    }
    try {
      const camera = await navigator.mediaDevices.getUserMedia({video:true,audio:false});
      const track = camera.getVideoTracks()[0];
      if (!track) return;
      const existing = voiceLocalStreamRef.current.getVideoTracks()[0];
      if (existing) { existing.stop(); voiceLocalStreamRef.current.removeTrack(existing); }
      voiceLocalStreamRef.current.addTrack(track);
      for (const [peerId,pc] of voicePeersRef.current.entries()) {
        const sender=pc.getSenders().find(item=>item.track?.kind==="video");
        if(sender) await sender.replaceTrack(track);
        else { pc.addTrack(track,voiceLocalStreamRef.current); await renegotiateVoicePeer(peerId,pc); }
      }
      setVoiceCameraOn(true);
      if(voiceLocalVideoRef.current) voiceLocalVideoRef.current.srcObject=voiceLocalStreamRef.current;
      if (voiceChannelRef.current && user) await voiceChannelRef.current.track({
        user_id:user.id,name:myProfile?.display_name||user.email?.split("@")[0]||"Пользователь",
        avatar_url:myProfile?.avatar_url||null,frame:myProfile?.profile_frame||"aurora",muted:voiceMuted,video:true,screen:voiceScreenSharing
      });
    } catch(error:any) { setNotice("Не удалось включить камеру: "+(error?.message||"проверь разрешение браузера")); }
  }

  async function stopVoiceScreenShare() {
    const display=voiceScreenStreamRef.current;
    voiceScreenStreamRef.current=null;
    const displayTrack=display?.getVideoTracks()[0]||null;
    if(displayTrack) voiceLocalStreamRef.current?.removeTrack(displayTrack);
    display?.getTracks().forEach(track=>{if(track.readyState==="live")track.stop();});
    const cameraTrack=voiceCameraOn?voiceLocalStreamRef.current?.getVideoTracks()[0]||null:null;
    for(const pc of voicePeersRef.current.values()) {
      const sender=pc.getSenders().find(item=>item.track?.kind==="video");
      if(sender) await sender.replaceTrack(cameraTrack);
    }
    setVoiceScreenSharing(false);
    if(voiceLocalVideoRef.current)voiceLocalVideoRef.current.srcObject=voiceLocalStreamRef.current;
    if(voiceChannelRef.current&&user)await voiceChannelRef.current.track({
      user_id:user.id,name:myProfile?.display_name||user.email?.split("@")[0]||"Пользователь",
      avatar_url:myProfile?.avatar_url||null,frame:myProfile?.profile_frame||"aurora",
      muted:voiceMuted,video:voiceCameraOn,screen:false,verified:!!myProfile?.is_verified
    });
  }

  async function toggleVoiceScreenShare() {
    if (!voiceJoined || !voiceLocalStreamRef.current) return;
    try {
      if (voiceScreenSharing) { await stopVoiceScreenShare(); return; }
      if(!navigator.mediaDevices?.getDisplayMedia){setNotice("Демонстрация экрана не поддерживается этим браузером.");return;}
      const display=await navigator.mediaDevices.getDisplayMedia({video:true,audio:false});
      const track=display.getVideoTracks()[0];
      if(!track)return;
      voiceScreenStreamRef.current=display;
      voiceLocalStreamRef.current.addTrack(track);
      for(const [peerId,pc] of voicePeersRef.current.entries()) {
        const sender=pc.getSenders().find(item=>item.track?.kind==="video");
        if(sender) await sender.replaceTrack(track);
        else {pc.addTrack(track,voiceLocalStreamRef.current);await renegotiateVoicePeer(peerId,pc);}
      }
      setVoiceScreenSharing(true);
      if(voiceLocalVideoRef.current)voiceLocalVideoRef.current.srcObject=display;
      track.onended=()=>{void stopVoiceScreenShare();};
      if(voiceChannelRef.current&&user)await voiceChannelRef.current.track({
        user_id:user.id,name:myProfile?.display_name||user.email?.split("@")[0]||"Пользователь",
        avatar_url:myProfile?.avatar_url||null,frame:myProfile?.profile_frame||"aurora",
        muted:voiceMuted,video:voiceCameraOn,screen:true,verified:!!myProfile?.is_verified
      });
    } catch(error:any) { setNotice("Не удалось поделиться экраном: "+(error?.message||"доступ отменён")); }
  }

  async function joinVoiceRoom() {
    if (!user || !channel || channel.channel_type !== "voice" || voiceJoined) return;
    if (!navigator.mediaDevices?.getUserMedia) {
      setNotice("Браузер не поддерживает доступ к микрофону. Открой NOVA через HTTPS.");
      return;
    }
    try {
      setNotice("Запрашиваем доступ к микрофону…");
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      voiceLocalStreamRef.current = stream;
      const room = supabase.channel("nova-voice:" + channel.id, {
        config: { private: true, presence: { key: user.id } }
      });
      voiceChannelRef.current = room;
      room.on("presence", { event: "sync" }, () => {
        const state = room.presenceState<VoicePresence>();
        const people = Object.values(state).flat();
        setVoiceParticipants(people);
        const activeIds = new Set(people.map(person => person.user_id));
        for (const [peerId, pc] of voicePeersRef.current.entries()) {
          if (!activeIds.has(peerId)) { pc.close(); voicePeersRef.current.delete(peerId); }
        }
        for (const person of people) {
          if (person.user_id !== user.id && user.id.localeCompare(person.user_id) < 0) {
            void ensureVoicePeer(person.user_id, true).catch(error => setNotice("Не удалось подключить участника: " + String(error)));
          }
        }
      });
      room.on("broadcast", { event: "signal" }, async ({ payload }: any) => {
        if (!payload || payload.to !== user.id || !payload.from) return;
        const peerId = String(payload.from);
        try {
          if (payload.kind === "offer") {
            const pc = await ensureVoicePeer(peerId, false);
            if (!pc) return;
            await pc.setRemoteDescription(payload.data);
            const pending = voicePendingIceRef.current.get(peerId) || [];
            for (const candidate of pending) await pc.addIceCandidate(candidate);
            voicePendingIceRef.current.delete(peerId);
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            await sendVoiceSignal(peerId, "answer", answer);
          } else if (payload.kind === "answer") {
            const pc = voicePeersRef.current.get(peerId);
            if (!pc) return;
            await pc.setRemoteDescription(payload.data);
            const pending = voicePendingIceRef.current.get(peerId) || [];
            for (const candidate of pending) await pc.addIceCandidate(candidate);
            voicePendingIceRef.current.delete(peerId);
          } else if (payload.kind === "ice") {
            const pc = voicePeersRef.current.get(peerId);
            if (pc?.remoteDescription) await pc.addIceCandidate(payload.data);
            else voicePendingIceRef.current.set(peerId, [...(voicePendingIceRef.current.get(peerId) || []), payload.data]);
          }
        } catch (error) {
          console.warn("NOVA voice signal:", error);
          setNotice("Проблема соединения с участником. Попробуй переподключиться.");
        }
      });
      room.subscribe(async (status: string) => {
        if (status === "SUBSCRIBED") {
          await room.track({
            user_id: user.id,
            name: myProfile?.display_name || user.email?.split("@")[0] || "Пользователь",
            avatar_url: myProfile?.avatar_url || null,
            frame: myProfile?.profile_frame || "aurora", verified: !!myProfile?.is_verified,
            muted: false, video: voiceCameraOn, screen: voiceScreenSharing
          });
          setVoiceJoined(true);
          setVoiceMuted(false);
          setNotice("Ты в голосовой комнате " + channel.name + ".");
        } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          setNotice("Не удалось подключиться к голосовой комнате. Проверь доступ участников.");
          await leaveVoiceRoom();
        }
      });
    } catch (error: any) {
      voiceLocalStreamRef.current?.getTracks().forEach(track => track.stop());
      voiceLocalStreamRef.current = null;
      setNotice("Не удалось включить микрофон: " + (error?.message || "проверь разрешение браузера"));
    }
  }

  async function toggleVoiceMute() {
    const next = !voiceMuted;
    voiceLocalStreamRef.current?.getAudioTracks().forEach(track => { track.enabled = !next; });
    setVoiceMuted(next);
    if (voiceChannelRef.current && user) {
      await voiceChannelRef.current.track({
        user_id: user.id,
        name: myProfile?.display_name || user.email?.split("@")[0] || "Пользователь",
        avatar_url: myProfile?.avatar_url || null,
        frame: myProfile?.profile_frame || "aurora", verified: !!myProfile?.is_verified,
        muted: next, video: voiceCameraOn, screen: voiceScreenSharing
      });
    }
  }

  async function leaveVoiceRoom() {
    const room = voiceChannelRef.current;
    voiceChannelRef.current = null;
    if (room) {
      try { await room.untrack(); } catch {}
      await supabase.removeChannel(room);
    }
    voicePeersRef.current.forEach(pc => pc.close());
    voicePeersRef.current.clear();
    voicePendingIceRef.current.clear();
    voiceLocalStreamRef.current?.getTracks().forEach(track => track.stop());
    voiceLocalStreamRef.current = null;
    voiceScreenStreamRef.current?.getTracks().forEach(track=>track.stop());
    voiceScreenStreamRef.current=null;
    setVoiceCameraOn(false);setVoiceScreenSharing(false);setVoiceSpeakerMuted(false);
    setVoiceRemoteStreams([]);
    setVoiceParticipants([]);
    setVoiceJoined(false);
    setVoiceMuted(false);
  }

  const selectedDmProfile = [...dmContacts, ...dmSearchResults].find(profile => profile.id === selectedDmUserId);

  const loadDirectMessages = useCallback(async (otherUserId: string) => {
    if (!user || !otherUserId) { setDmMessages([]); return; }
    const { data, error } = await supabase.from("direct_messages")
      .select("id,sender_id,recipient_id,content,created_at,read_at")
      .or("and(sender_id.eq."+user.id+",recipient_id.eq."+otherUserId+"),and(sender_id.eq."+otherUserId+",recipient_id.eq."+user.id+")")
      .order("created_at", { ascending: true }).limit(200);
    if (error) {
      setNotice("Не удалось открыть переписку: " + error.message);
      return;
    }
    const rows = (data ?? []) as DirectMessageRow[];
    const unreadIds = rows.filter(row => row.recipient_id === user.id && !row.read_at).map(row => row.id);
    if (unreadIds.length) {
      await supabase.from("direct_messages").update({ read_at: new Date().toISOString() })
        .in("id", unreadIds);
    }
    setDmMessages(rows.map(row => ({
      ...row,
      author: row.sender_id === user.id ? "Ты" : (selectedDmProfile?.display_name || selectedDmProfile?.username || "Пользователь"),
      verified: row.sender_id === user.id ? !!myProfile?.is_verified : !!selectedDmProfile?.is_verified
    })));
  }, [user, selectedDmProfile?.display_name, selectedDmProfile?.username, selectedDmProfile?.is_verified, myProfile?.is_verified]);

  useEffect(() => {
    if (!selectedDmUserId || !user) { setDmMessages([]); return; }
    void loadDirectMessages(selectedDmUserId);
    const subscription = supabase.channel("nova-dm-" + [user.id, selectedDmUserId].sort().join("-"))
      .on("postgres_changes", { event: "*", schema: "public", table: "direct_messages" }, () => {
        void loadDirectMessages(selectedDmUserId);
        void loadDirectConversations();
      }).subscribe();
    return () => { void supabase.removeChannel(subscription); };
  }, [selectedDmUserId, user, loadDirectMessages, loadDirectConversations]);

  async function sendDirectMessage(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const content = dmDraft.trim();
    if (!user || !selectedDmUserId || !content || dmBusy) return;
    setDmBusy(true);
    const { error } = await supabase.from("direct_messages").insert({
      sender_id: user.id, recipient_id: selectedDmUserId, content
    });
    setDmBusy(false);
    if (error) {
      setNotice("Личное сообщение не отправлено: " + error.message);
      return;
    }
    setDmDraft("");
    await loadDirectMessages(selectedDmUserId);
    await loadDirectConversations();
  }

  useEffect(() => {
    if (!channel || channel.channel_type !== "text" || !user) {
      setMessages([]);
      return;
    }
    void loadMessages(channel.id);
    const subscription = supabase.channel("nova-messages-" + channel.id)
      .on("postgres_changes", {
        event: "INSERT", schema: "public", table: "messages",
        filter: "channel_id=eq." + channel.id
      }, () => { void loadMessages(channel.id); })
      .subscribe();
    return () => { void supabase.removeChannel(subscription); };
  }, [channel?.id, channel?.channel_type, loadMessages, user]);

  async function submitAuth(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAuthBusy(true);
    const result = authMode === "register"
      ? await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { display_name: displayName.trim() || "Новый пользователь" } }
        })
      : await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setAuthBusy(false);
    if (result.error) {
      setNotice("Ошибка авторизации: " + result.error.message);
      return;
    }
    if (authMode === "register" && !result.data.session) {
      setNotice("Проверь почту и подтверди регистрацию, затем войди в NOVA.");
      setAuthMode("login");
      return;
    }
    setShowAuth(false);
    setPassword("");
    setNotice(authMode === "register" ? "Аккаунт NOVA создан." : "Ты вошёл в NOVA.");
  }

  async function saveChannelSettings(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user || !channel) return;
    const name = channelNameDraft.trim();
    if (!name) { setNotice("Название канала не может быть пустым."); return; }
    setSettingsBusy(true);
    const { error } = await supabase.from("channels").update({ name, topic: channelTopicDraft.trim(), icon: channelIconDraft }).eq("id", channel.id);
    setSettingsBusy(false);
    if (error) { setNotice("Не удалось сохранить канал: " + error.message); return; }
    setChannels(current => current.map(item => item.id === channel.id ? { ...item, name, topic: channelTopicDraft.trim(), icon: channelIconDraft } : item));
    setShowChannelSettings(false);
    setNotice("Настройки канала сохранены в облаке.");
  }

  async function saveServerSettings(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user || !server) return;
    const name = serverNameDraft.trim();
    if (!name) { setNotice("Название сервера не может быть пустым."); return; }
    setSettingsBusy(true);
    const { error } = await supabase.from("servers").update({ name, description: serverDescriptionDraft.trim(), icon_url: serverIconDraft }).eq("id", server.id);
    setSettingsBusy(false);
    if (error) { setNotice("Не удалось сохранить сервер: " + error.message); return; }
    setServers(current => current.map(item => item.id === server.id ? { ...item, name, description: serverDescriptionDraft.trim(), icon_url: serverIconDraft } : item));
    setShowServerSettings(false);
    setNotice("Настройки сервера сохранены в облаке.");
  }

  async function createServer(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user || !newServerName.trim()) return;
    setNotice("Создаём сервер…");
    const id = crypto.randomUUID();
    const { error: serverError } = await supabase.from("servers").insert({
      id, name: newServerName.trim(), owner_id: user.id
    });
    if (serverError) {
      setNotice("Не удалось создать сервер: " + serverError.message);
      return;
    }
    const { error: memberError } = await supabase.from("server_members").insert({
      server_id: id, user_id: user.id, role: "owner"
    });
    if (memberError) {
      setNotice("Сервер создан, но не удалось добавить владельца: " + memberError.message);
      return;
    }
    const { error: channelError } = await supabase.from("channels").insert([
      { server_id: id, name: "общение", channel_type: "text", icon: "＃", position: 0 },
      { server_id: id, name: "Голосовая", channel_type: "voice", icon: "🔊", position: 1 }
    ]);
    if (channelError) {
      setNotice("Сервер создан, ошибка создания каналов: " + channelError.message);
    } else {
      setNotice("Сервер создан и сохранён в облаке.");
    }
    setNewServerName("");
    setShowCreate(false);
    setSelectedServerId(id);
    await loadWorkspace();
  }

  async function sendMessage(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const content = draft.trim();
    if (!user || !channel || channel.channel_type !== "text" || !content) return;
    setDraft("");
    const { error } = await supabase.from("messages").insert({
      channel_id: channel.id, sender_id: user.id, content
    });
    if (error) {
      setDraft(content);
      setNotice("Сообщение не отправлено: " + error.message);
    }
  }

  async function signOut() {
    const { error } = await supabase.auth.signOut();
    setNotice(error ? "Не удалось выйти: " + error.message : "Ты вышел из NOVA.");
  }

  if (!authReady) return <main className="nova-app"><div className="voice-placeholder"><div className="voice-art">N</div><h2>NOVA</h2><p>Подключение к облаку…</p></div></main>;

  if (!user) return (
    <main className="nova-landing">
      <div className="landing-stars" aria-hidden="true"><i/><i/><i/><i/><i/></div>
      <header className="landing-nav">
        <div className="landing-brand"><span className="landing-brand-icon">N</span><span>NOVA</span></div>
        <span className="landing-nav-caption">YOUR SPACE. YOUR PEOPLE.</span>
        <button className="landing-nav-login" onClick={() => { setAuthMode("login"); setShowAuth(true); }}>Войти</button>
      </header>
      <section className="landing-hero">
        <div className="landing-copy">
          <div className="landing-pill"><span/> ОБЩАЙСЯ БЕЗ ГРАНИЦ</div>
          <h1>Твоё место<br/>для <em>общения.</em></h1>
          <p>Создавай сообщества, находи друзей и общайся в одном пространстве. Всё важное — в NOVA.</p>
          <div className="landing-actions">
            <button className="landing-primary" onClick={() => { setAuthMode("register"); setShowAuth(true); }}>Создать аккаунт <span>↗</span></button>
            <button className="landing-secondary" onClick={() => { setAuthMode("login"); setShowAuth(true); }}>У меня уже есть аккаунт</button>
          </div>
          <div className="landing-trust"><Shield size={15}/> Безопасный вход и синхронизация аккаунта</div>
        </div>
        <div className="landing-visual" aria-hidden="true">
          <div className="landing-orbit orbit-a"/><div className="landing-orbit orbit-b"/><div className="landing-orbit orbit-c"/>
          <div className="landing-glow"/>
          <div className="landing-nova-core">N<span>✦</span></div>
          <div className="floating-chip chip-one"><span className="chip-dot purple"/> Общение</div>
          <div className="floating-chip chip-two"><span className="chip-dot blue"/> Сообщества</div>
          <div className="floating-chip chip-three"><span className="chip-dot green"/> Друзья</div>
        </div>
      </section>
      <section className="landing-features">
        <article><div>✦</div><b>Свои сообщества</b><span>Создавай серверы и каналы по интересам.</span></article>
        <article><div>◉</div><b>Личные сообщения</b><span>Общайся с людьми напрямую.</span></article>
        <article><div>⌁</div><b>Всё синхронно</b><span>Твои переписки хранятся в облаке.</span></article>
      </section>
      <footer className="landing-footer"><span>© NOVA</span><span>ПРОСТРАНСТВО ДЛЯ ТВОИХ ИДЕЙ</span></footer>
      {showAuth && <div className="modal-shade" onMouseDown={event => {if (event.target === event.currentTarget) setShowAuth(false);}}><form className="nova-modal auth-modal" onSubmit={submitAuth}>
        <button type="button" className="modal-close" onClick={() => setShowAuth(false)}><X size={19}/></button><div className="modal-mark">N</div><div className="modal-kicker">WELCOME TO NOVA</div><h2>{authMode === "login" ? "С возвращением" : "Создай аккаунт"}</h2><p>Аккаунт защищён Supabase Auth.</p>
        {authMode === "register" && <label>Имя пользователя<input value={displayName} onChange={event => setDisplayName(event.target.value)} placeholder="Как тебя показывать" maxLength={64}/></label>}
        <label>Электронная почта<input type="email" value={email} onChange={event => setEmail(event.target.value)} placeholder="name@example.com" autoComplete="email" required/></label>
        <label>Пароль<input type="password" value={password} onChange={event => setPassword(event.target.value)} placeholder="Не менее 8 символов" autoComplete={authMode === "login" ? "current-password" : "new-password"} minLength={8} required/></label>
        <button className="modal-primary" type="submit" disabled={authBusy}>{authBusy ? "Подожди…" : authMode === "login" ? "Войти" : "Зарегистрироваться"} <span>→</span></button>
        <div className="auth-switch">{authMode === "login" ? "Нет аккаунта?" : "Уже зарегистрирован?"} <button type="button" onClick={() => setAuthMode(value => value === "login" ? "register" : "login")}>{authMode === "login" ? "Создать аккаунт" : "Войти"}</button></div>
        <div className="auth-security"><Shield size={14}/> Пароль обрабатывается Supabase Auth</div>
      </form></div>}
    </main>
  );

  return (
    <main className="nova-app">
      <aside className="server-rail">
        <button className="nova-glyph" title="Главная NOVA" onClick={() => { setSelectedDmUserId(""); setShowHome(true); }}>N</button>
        <div className="rail-divider" />
        {servers.map(item => <button key={item.id} title={item.name}
          className={server?.id === item.id ? "server-icon active" : "server-icon"}
          onClick={() => { setSelectedDmUserId(""); setSelectedServerId(item.id); setSelectedChannelId(channels.find(c => c.server_id === item.id)?.id ?? ""); setShowHome(false); setMobileMenu(false); }}>
          {item.icon_url || item.name.slice(0, 1).toUpperCase()}
        </button>)}
        {user && <button className="server-add" title="Создать сервер" onClick={() => setShowCreate(true)}><Plus size={20}/></button>}
        <div className="rail-spacer"/>
        <button className="rail-tool" title="Настроить профиль" onClick={() => setShowProfile(true)}><Camera size={19}/></button>
      </aside>

      <aside className={mobileMenu ? "channel-sidebar mobile-open" : "channel-sidebar"}>
        <button className="server-heading" onClick={() => { if (!server) return; setServerNameDraft(server.name); setServerDescriptionDraft(server.description || ""); setServerIconDraft(server.icon_url || "🌐"); setShowServerSettings(true); }}>
          <span>{server?.icon_url || "🌐"}　{server?.name ?? "NOVA"}</span><Settings size={16}/>
        </button>
        <div className="sidebar-search"><Search size={15}/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Найти канал"/></div>
        <div className="channel-scroll">
          <div className="channel-group-title">ТЕКСТОВЫЕ КАНАЛЫ</div>
          {textChannels.filter(item => item.name.toLowerCase().includes(search.toLowerCase())).map(item =>
            <button key={item.id} className={channel?.id === item.id ? "channel-item chosen" : "channel-item"}
              onClick={() => { setSelectedDmUserId(""); setSelectedChannelId(item.id); setShowHome(false); setMobileMenu(false); }}>
              <span className="channel-custom-icon">{item.icon || "＃"}</span><span>{item.name}</span><span className="channel-settings-trigger" role="button" title="Настройки канала" onClick={event => { event.stopPropagation(); setChannelNameDraft(item.name); setChannelTopicDraft(item.topic || ""); setChannelIconDraft(item.icon || "＃"); setSelectedChannelId(item.id); setShowChannelSettings(true); }}><Settings size={13}/></span>
            </button>
          )}
          <div className="channel-group-title voice-title">ГОЛОСОВЫЕ КАНАЛЫ</div>
          {voiceChannels.filter(item => item.name.toLowerCase().includes(search.toLowerCase())).map(item =>
            <button key={item.id} className={channel?.id === item.id ? "channel-item chosen" : "channel-item"}
              onClick={() => { setSelectedDmUserId(""); setSelectedChannelId(item.id); setShowHome(false); setMobileMenu(false); }}>
              <span className="channel-custom-icon">{item.icon || "🔊"}</span><span>{item.name}</span><span className="channel-settings-trigger" role="button" title="Настройки канала" onClick={event => { event.stopPropagation(); setChannelNameDraft(item.name); setChannelTopicDraft(item.topic || ""); setChannelIconDraft(item.icon || "🔊"); setSelectedChannelId(item.id); setShowChannelSettings(true); }}><Settings size={13}/></span>
            </button>
          )}
        </div>
        <section className="dm-sidebar-section">
          <div className="channel-group-title"><span>ЛИЧНЫЕ СООБЩЕНИЯ</span><MessageCircle size={14}/></div>
          {user && <div className="dm-search"><Search size={14}/><input value={dmSearch} onChange={event => setDmSearch(event.target.value)} placeholder="Найти пользователя"/></div>}
          {dmSearchResults.map(profile => <div className="dm-search-result" key={profile.id}><button className="dm-contact" onClick={() => {setSelectedDmUserId(profile.id);setSelectedChannelId("");setShowHome(false);setMobileMenu(false);}}>
            <span className="dm-avatar">{(profile.display_name || profile.username || "U").slice(0,1).toUpperCase()}</span><span className="dm-contact-name">{profile.display_name || profile.username} {profile.is_verified&&<BadgeCheck className="verified-inline" size={13}/>}</span>
          </button><button className="friend-add" title="Добавить в друзья" onClick={()=>void addFriend(profile)}><UserPlus size={14}/></button></div>)}
          {friendRequests.map(request => <div className="friend-request" key={request.id}><span>{request.profile?.display_name || request.profile?.username || "Заявка в друзья"}</span><button onClick={()=>void acceptFriend(request.id)} title="Принять"><UserCheck size={14}/></button></div>)}
          {friendRows.map(profile => <button key={"friend-"+profile.id} className="dm-contact" onClick={()=>{setSelectedDmUserId(profile.id);setSelectedChannelId("");setShowHome(false);}}><span className="dm-avatar">{(profile.display_name||profile.username).slice(0,1).toUpperCase()}</span><span className="dm-contact-name">{profile.display_name||profile.username} {profile.is_verified&&<BadgeCheck className="verified-inline" size={13}/>} · друг</span></button>)}
          {dmContacts.map(profile => <button key={profile.id} className={selectedDmUserId === profile.id ? "dm-contact selected" : "dm-contact"} onClick={() => {setSelectedDmUserId(profile.id);setSelectedChannelId("");setShowHome(false);setMobileMenu(false);}}>
            <span className="dm-avatar">{(profile.display_name || profile.username || "U").slice(0,1).toUpperCase()}</span><span className="dm-contact-name">{profile.display_name || profile.username} {profile.is_verified&&<BadgeCheck className="verified-inline" size={13}/>}</span>
          </button>)}
          {!dmContacts.length && !dmSearchResults.length && user && <p className="dm-empty">Найди пользователя, чтобы начать переписку.</p>}
        </section>
        <div className="profile-panel">
          <div className="profile-avatar">{user ? (user.email?.slice(0,1).toUpperCase() ?? "U") : "N"}</div>
          <div className="profile-meta"><b>{user ? (user.user_metadata?.display_name ?? user.email) : "Гость NOVA"}</b><span>{user ? "В сети" : "Не авторизован"}</span></div>
          {user ? <button title="Выйти" onClick={() => void signOut()}><LogOut size={17}/></button> : <button title="Войти" onClick={() => {setAuthMode("login");setShowAuth(true);}}>Войти</button>}
        </div>
      </aside>

      <section className="chat-area">
        <header className="chat-topbar">
          <button className="mobile-menu-button" onClick={() => setMobileMenu(value => !value)}><Users size={19}/></button>
          <div className="chat-channel-title">{selectedDmUserId ? <MessageCircle size={19}/> : channel?.icon ? <span className="channel-custom-icon">{channel.icon}</span> : channel?.channel_type === "voice" ? <Volume2 size={19}/> : <Hash size={19}/>}<b>{selectedDmUserId ? (selectedDmProfile?.display_name || selectedDmProfile?.username || "Личные сообщения") : (channel?.name ?? "Выбери канал")}</b><span className="topbar-separator"/><span className="channel-topic">{selectedDmUserId ? "Личная переписка · только участники могут читать сообщения" : (channel?.topic || "Пространство для общения в NOVA")}</span></div>
          <div className="chat-top-actions">{isPlatformOwner && <button title="Панель владельца" onClick={() => setShowOwnerPanel(true)}><Shield size={18}/></button>}{selectedDmUserId && <><button title="Аудиозвонок" onClick={()=>void startCall("audio")}><Phone size={18}/></button><button title="Видеозвонок" onClick={()=>void startCall("video")}><Video size={18}/></button></>}<button title="Пригласить на сервер" onClick={()=>void createInvite()}><Link2 size={18}/></button><button title="Вступить по приглашению" onClick={()=>{setInviteUrl("");setInviteModal(true);}}><UserPlus size={18}/></button><button title="Участники" onClick={() => setNotice("Участники сервера появятся в отдельной панели.")}><Users size={18}/></button><button title="Уведомления" onClick={() => setNotice("Уведомления будут добавлены следующим этапом.")}><Bell size={18}/></button></div>
        </header>
        {showHome ? (
          <div className="home-dashboard messages-scroll">
            <section className="home-hero">
              <div className="home-kicker"><Sparkles size={14}/> ТВОЁ ПРОСТРАНСТВО</div>
              <h1>С возвращением, <em>{myProfile?.display_name || user.email?.split("@")[0] || "друг"}</em></h1>
              <p>Твои сообщества, друзья и голосовые комнаты — всё в одном месте.</p>
              <div className="home-stats"><span><b>{servers.length}</b> сообществ</span><span><b>{onlineProfiles.length + 1}</b> в сети</span><span><b>{voiceChannels.length}</b> голосовых каналов</span></div>
            </section>
            <div className="home-section-head"><div><small>ТВОИ МЕСТА</small><h2>Сообщества</h2></div><button onClick={() => setShowCreate(true)}><Plus size={16}/> Создать</button></div>
            <div className="home-server-grid">
              {servers.map(item => <button className="home-server-card" key={item.id} onClick={() => { setSelectedServerId(item.id); setSelectedChannelId(channels.find(c => c.server_id === item.id && c.channel_type === "text")?.id || channels.find(c => c.server_id === item.id)?.id || ""); setShowHome(false); }}>
                <span className="home-server-icon">{item.icon_url || item.name.slice(0,1).toUpperCase()}</span><b>{item.name}</b><small>{channels.filter(c => c.server_id === item.id).length} каналов</small><span className="home-card-arrow">↗</span>
              </button>)}
              {!servers.length && <div className="home-empty"><div>✦</div><b>Здесь будет твоё сообщество</b><span>Создай сервер или присоединись по приглашению.</span><button onClick={() => setShowCreate(true)}>Создать сервер</button></div>}
            </div>
            <div className="home-section-head"><div><small>СЕЙЧАС В NOVA</small><h2>Друзья онлайн</h2></div><span className="online-count">{onlineProfiles.length} в сети</span></div>
            <div className="home-friends">
              {onlineProfiles.map(person => <div className="home-friend" key={person.user_id}><ProfileAvatar profile={{avatar_url:person.avatar_url,profile_frame:person.frame}} label={person.name}/><span><b>{person.name} {person.verified&&<BadgeCheck className="verified-inline" size={13}/>}</b><small>В сети</small></span><i/></div>)}
              {!onlineProfiles.length && <p className="home-muted">Пока никого нет онлайн. Когда друзья откроют NOVA, они появятся здесь.</p>}
            </div>
            <div className="home-profile-banner"><ProfileAvatar profile={myProfile} label={myProfile?.display_name || "N"} className="home-big-avatar"/><div><small>ТВОЙ ПРОФИЛЬ</small><b>{myProfile?.display_name || user.email}</b><span>Добавь фото и выбери рамку профиля.</span></div><button onClick={() => setShowProfile(true)}>Настроить профиль</button></div>
          </div>
        ) : selectedDmUserId && user ? (
          <>
            <div className="messages-scroll">
              <div className="channel-welcome"><div className="welcome-hash"><MessageCircle size={27}/></div><h1>{selectedDmProfile?.display_name || selectedDmProfile?.username || "Личная переписка"}</h1><p>Это начало вашей личной переписки. Сообщения видны только вам двоим.</p></div>
              {dmMessages.map(message => <article className="message-row" key={message.id}>
                <div className={message.sender_id === user.id ? "message-avatar mine" : "message-avatar"}>{message.author.slice(0,1).toUpperCase()}</div>
                <div className="message-content"><div className="message-heading"><b>{message.author} {message.verified&&<BadgeCheck className="verified-inline" size={14}/>}</b><time>{new Date(message.created_at).toLocaleString("ru-RU", {hour:"2-digit",minute:"2-digit",day:"2-digit",month:"short"})}</time></div><p>{message.content}</p></div>
              </article>)}
            </div>
            <form className="composer" onSubmit={sendDirectMessage}>
              <label className="attach-button" title="Прикрепить файл"><Paperclip size={18}/><input type="file" hidden onChange={event=>{void uploadAttachment(event.target.files?.[0]);event.currentTarget.value="";}} /></label>
              <input value={dmDraft} onChange={event => setDmDraft(event.target.value)} placeholder={"Написать "+(selectedDmProfile?.display_name || selectedDmProfile?.username || "пользователю")+"…"} maxLength={4000}/>
              <button className="send-button" type="submit" disabled={!dmDraft.trim() || dmBusy} title="Отправить"><Send size={17}/></button>
            </form>
          </>
        ) : channel?.channel_type === "voice" ? (
          <div className="voice-placeholder voice-room">
            <div className="voice-art"><AudioLines size={38}/></div>
            <div className="voice-room-kicker">NOVA VOICE ROOM</div>
            <h2>{channel.name}</h2>
            <p>{voiceJoined ? "Ты подключён к голосовой комнате." : "Подключись, чтобы поговорить с участниками сообщества."}</p>
            <div className="voice-participants">
              {voiceParticipants.map(person=><div className="voice-person" key={person.user_id}>
                <div className={person.user_id===user?.id?"voice-person-avatar self":"voice-person-avatar"}>{person.avatar_url?<img src={person.avatar_url} alt=""/>:(person.name||"U").slice(0,1).toUpperCase()}</div>
                <b>{person.name}{person.verified&&<BadgeCheck className="verified-inline" size={13}/>}{person.user_id===user?.id?" (ты)":""}</b>
                <span>{person.muted?<MicOff size={15}/>:<Mic size={15}/>}</span>
              </div>)}
              {!voiceParticipants.length && <div className="voice-empty">Пока никого нет. Стань первым участником!</div>}
            </div>
            <div className="voice-media-grid">
              {voiceCameraOn||voiceScreenSharing ? <div className="voice-local-preview"><video autoPlay playsInline muted ref={element=>{voiceLocalVideoRef.current=element;if(element)element.srcObject=voiceScreenStreamRef.current||voiceLocalStreamRef.current;}}/><small>{voiceScreenSharing?"Твой экран":"Твоя камера"}</small></div> : null}
              {voiceRemoteStreams.filter(item=>item.stream.getVideoTracks().length>0).map(item=><div className="voice-local-preview" key={"video-"+item.userId}><video autoPlay playsInline muted={true} ref={element=>{if(element && element.srcObject!==item.stream)element.srcObject=item.stream;}}/><small>{voiceParticipants.find(p=>p.user_id===item.userId)?.name||"Участник"}</small></div>)}
            </div>
            <div className="voice-controls">
              {!voiceJoined ? <button className="voice-join" disabled={!user} onClick={()=>void joinVoiceRoom()}><Headphones size={17}/> Подключиться</button> : <>
                <button className={voiceMuted?"voice-control muted":"voice-control"} onClick={()=>void toggleVoiceMute()}>{voiceMuted?<MicOff size={18}/>:<Mic size={18}/>} {voiceMuted?"Включить микрофон":"Выключить микрофон"}</button>
                <button disabled={voiceScreenSharing} className={voiceCameraOn?"voice-control":"voice-control muted"} onClick={()=>void toggleVoiceCamera()}>{voiceCameraOn?<Camera size={18}/>:<Camera size={18}/>} {voiceCameraOn?"Камера вкл.":"Включить камеру"}</button>
                <button className={voiceScreenSharing?"voice-control active":"voice-control"} onClick={()=>void toggleVoiceScreenShare()}><ScreenShare size={18}/> {voiceScreenSharing?"Остановить экран":"Экран"}</button>
                <button className={voiceSpeakerMuted?"voice-control muted":"voice-control"} onClick={()=>setVoiceSpeakerMuted(value=>!value)}>{voiceSpeakerMuted?<VolumeX size={18}/>:<Volume2 size={18}/>} {voiceSpeakerMuted?"Включить звук":"Отключить звук"}</button>
                <button className="voice-leave" onClick={()=>void leaveVoiceRoom()}><Phone size={17}/> Выйти</button>
              </>}
            </div>
            <div className="voice-audio-streams">{voiceRemoteStreams.map(item=><audio key={item.userId} autoPlay playsInline muted={voiceSpeakerMuted} ref={element=>{if(element && element.srcObject!==item.stream) element.srcObject=item.stream;}} />)}</div>
          </div>
        ) : (
          <>
            <div className="messages-scroll">
              {!user ? <div className="channel-welcome"><div className="welcome-hash"><Shield size={28}/></div><h1>Добро пожаловать в NOVA</h1><p>Войди или создай аккаунт, чтобы увидеть свои серверы и переписку.</p><button className="modal-primary" onClick={() => {setAuthMode("register");setShowAuth(true);}}>Создать аккаунт</button></div>
              : !server ? <div className="channel-welcome"><div className="welcome-hash"><Hash size={30}/></div><h1>Твоё пространство NOVA</h1><p>Пока нет серверов. Создай первый сервер, чтобы начать общение.</p><button className="modal-primary" onClick={() => setShowCreate(true)}>Создать сервер</button></div>
              : <div className="channel-welcome"><div className="welcome-hash"><Hash size={30}/></div><h1>Это канал #{channel?.name}</h1><p>Сообщения синхронизируются через облачную базу NOVA.</p></div>}
              {messages.map(message => <article className="message-row" key={message.id}>
                <div className={message.sender_id === user?.id ? "message-avatar mine" : "message-avatar"}>{message.author.slice(0,1).toUpperCase()}</div>
                <div className="message-content"><div className="message-heading"><b>{message.author} {message.verified&&<BadgeCheck className="verified-inline" size={14}/>}</b><time>{new Date(message.created_at).toLocaleString("ru-RU", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "short" })}</time></div><p>{message.content}</p></div>
              </article>)}
              {loadingWorkspace && <p className="muted">Загружаем серверы…</p>}
            </div>
            <form className="composer" onSubmit={sendMessage}>
              <label className="attach-button" title="Прикрепить файл"><Paperclip size={18}/><input type="file" hidden disabled={!channel || channel.channel_type!=="text"} onChange={event=>{void uploadAttachment(event.target.files?.[0]);event.currentTarget.value="";}} /></label>
              <input value={draft} onChange={event => setDraft(event.target.value)} placeholder={user && channel ? "Написать в #" + channel.name : "Сначала войди в NOVA"} disabled={!user || !channel || channel.channel_type !== "text"}/>
              <button className="send-button" type="submit" disabled={!user || !channel || channel.channel_type !== "text" || !draft.trim()} title="Отправить"><Send size={17}/></button>
            </form>
          </>
        )}
        {callIncoming && <div className="call-overlay"><div className="call-card"><div className="modal-mark">{callIncoming.mode==="video"?<Video/>:<Phone/>}</div><h2>Входящий {callIncoming.mode==="video"?"видеозвонок":"аудиозвонок"}</h2><p>{selectedDmProfile?.display_name||selectedDmProfile?.username||"Пользователь"} звонит тебе.</p><button className="modal-primary" onClick={()=>void acceptCall()}>Принять звонок</button><button className="call-decline" onClick={()=>{setCallIncoming(null);void sendCallSignal("hangup",{from:user?.id});}}>Отклонить</button></div></div>}
        {callActive && <div className="call-stage">
          <div className="call-stage-head"><span>{callStatus||"Звонок NOVA"}</span><button onClick={()=>void stopCall()}>Завершить</button></div>
          <div className="call-videos">
            {callMode==="video" ? <video ref={remoteVideoRef} autoPlay playsInline/> : <audio ref={remoteAudioRef} autoPlay/>}
            <video ref={localVideoRef} autoPlay playsInline muted/>
          </div>
          <div className="call-controls">
            <button className={callMicMuted?"call-control active":"call-control"} onClick={toggleCallMic} title={callMicMuted?"Включить микрофон":"Выключить микрофон"}>{callMicMuted?<MicOff size={18}/>:<Mic size={18}/>}<span>{callMicMuted?"Микрофон выкл.":"Микрофон"}</span></button>
            <button className={!callCameraOn?"call-control active":"call-control"} onClick={()=>void toggleCallCamera()} title={callCameraOn?"Выключить камеру":"Включить камеру"}><Camera size={18}/><span>{callCameraOn?"Камера вкл.":"Камера выкл."}</span></button>
            <button className={callSharingScreen?"call-control active":"call-control"} onClick={()=>void toggleCallScreenShare()} title="Демонстрация экрана"><ScreenShare size={18}/><span>{callSharingScreen?"Остановить экран":"Экран"}</span></button>
            <button className={callSpeakerMuted?"call-control active":"call-control"} onClick={()=>setCallSpeakerMuted(value=>!value)} title="Отключить звук собеседника">{callSpeakerMuted?<VolumeX size={18}/>:<Volume2 size={18}/>}<span>{callSpeakerMuted?"Звук выкл.":"Звук"}</span></button>
          </div>
        </div>}
        <footer className="connection-notice"><span className="notice-dot"/>{notice}<span className="preview-tag">NOVA · CLOUD</span></footer>
      </section>


      {showProfile && <div className="modal-shade" onMouseDown={event => { if (event.target === event.currentTarget) setShowProfile(false); }}><div className="nova-modal profile-modal">
        <button className="modal-close" onClick={() => setShowProfile(false)}><X size={19}/></button>
        <div className="modal-kicker">NOVA IDENTITY</div><h2>Твой профиль</h2><p>Добавь собственное фото и выбери оформление рамки.</p>
        <div className="profile-preview"><ProfileAvatar profile={{...myProfile,profile_frame:profileFrameDraft}} label={profileNameDraft || "N"} className="profile-preview-avatar"/><span><b>{profileNameDraft || "Твоё имя"}</b><small>Предпросмотр профиля</small></span></div>
        <label>Имя в NOVA<input value={profileNameDraft} onChange={event => setProfileNameDraft(event.target.value)} maxLength={64} placeholder="Твоё имя"/></label>
        <label className="photo-upload-label"><Camera size={16}/> Загрузить своё фото<input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={event => { void uploadProfilePhoto(event.target.files?.[0]); event.currentTarget.value = ""; }}/></label>
        <div className="frame-picker-title">ВЫБЕРИ РАМКУ</div>
        <div className="frame-picker">{[{id:"aurora",name:"Аврора"},{id:"neon",name:"Неон"},{id:"gold",name:"Золото"},{id:"prism",name:"Призма"},{id:"ruby",name:"Рубин"}].map(frame => <button type="button" key={frame.id} className={profileFrameDraft===frame.id?"frame-option selected":"frame-option"} onClick={()=>setProfileFrameDraft(frame.id)}><span className={"frame-swatch frame-"+frame.id}/>{frame.name}</button>)}</div>
        <div className="verification-profile-box">
          {myProfile?.is_verified ? <div className="verification-approved"><BadgeCheck size={18}/> Аккаунт подтверждён</div> : verificationRequest?.status==="pending" ? <div className={"verification-pending "+verificationRequest.status}><b>{verificationRequest.status==="pending"?"Заявка рассматривается":verificationRequest.status==="rejected"?"Заявка отклонена":"Статус аккаунта обновлён."}</b><small>{verificationRequest.status==="pending"?"Владелец NOVA проверит твою заявку.":"Можно отправить новую заявку позже."}</small></div> : <form onSubmit={submitVerificationRequest} className="verification-request-form"><b><BadgeCheck size={17}/> Получить галочку подтверждения</b><p>Напиши, почему аккаунт должен получить отметку. Владелец NOVA рассмотрит заявку вручную.</p><textarea rows={3} maxLength={1000} minLength={10} value={verificationMessage} onChange={event=>setVerificationMessage(event.target.value)} placeholder="Здравствуйте! Это мой аккаунт NOVA. Хочу подтвердить его, потому что…"/><button className="modal-primary" disabled={verificationBusy||verificationMessage.trim().length<10}>{verificationBusy?"Отправляем…":"Отправить заявку"}</button></form>}
        </div>
        <button className="modal-primary" onClick={() => void saveProfile()}>Сохранить профиль <span>→</span></button>
      </div></div>}
      {showOwnerPanel && isPlatformOwner && <div className="modal-shade owner-shade" onMouseDown={event=>{if(event.target===event.currentTarget)setShowOwnerPanel(false);}}>
        <div className="nova-modal owner-dashboard-modal">
          <button className="modal-close" onClick={()=>setShowOwnerPanel(false)}><X size={19}/></button>
          <div className="owner-dashboard-head"><div className="modal-mark"><Shield size={22}/></div><div><div className="modal-kicker">NOVA CONTROL CENTER</div><h2>Панель владельца</h2><p>{user?.email} · полный доступ</p></div><button className="owner-refresh" onClick={()=>void loadOwnerDashboard()} title="Обновить"><RefreshCw size={17}/></button></div>
          <div className="owner-tabs">
            {([{id:"overview",label:"Обзор",icon:"layout-dashboard"},{id:"users",label:"Пользователи",icon:"users"},{id:"servers",label:"Сообщества",icon:"messages-square"},{id:"verification",label:"Галочки",icon:"badge-check"},{id:"announcements",label:"Объявления",icon:"megaphone"},{id:"settings",label:"Система",icon:"settings"}] as const).map(tab=><button key={tab.id} className={ownerTab===tab.id?"owner-tab active":"owner-tab"} onClick={()=>setOwnerTab(tab.id)}>{tab.id==="overview"?<LayoutDashboard size={15}/>:tab.id==="users"?<Users size={15}/>:tab.id==="servers"?<MessagesSquare size={15}/>:tab.id==="verification"?<BadgeCheck size={15}/>:tab.id==="announcements"?<Megaphone size={15}/>:<Settings size={15}/>}{tab.label}</button>)}
          </div>
          <div className="owner-dashboard-content">
            {ownerLoading && <div className="owner-loading"><span className="owner-spinner"/> Обновляем данные NOVA…</div>}
            {ownerTab==="overview" && <>
              <div className="owner-welcome"><small>ПАНЕЛЬ УПРАВЛЕНИЯ</small><h3>Всё под контролем.</h3><p>Основные показатели платформы в одном месте.</p></div>
              <div className="owner-stat-grid">
                {[{key:"users",label:"Пользователи",icon:"users"},{key:"servers",label:"Сообщества",icon:"messages-square"},{key:"channels",label:"Каналы",icon:"hash"},{key:"messages",label:"Сообщения",icon:"message-circle"},{key:"voice_channels",label:"Голосовые",icon:"headphones"},{key:"announcements",label:"Объявления",icon:"megaphone"}].map(item=><div className="owner-stat-card" key={item.key}><span>{item.key==="users"?<Users size={17}/>:item.key==="servers"?<MessagesSquare size={17}/>:item.key==="channels"?<Hash size={17}/>:item.key==="messages"?<MessageCircle size={17}/>:item.key==="voice_channels"?<Headphones size={17}/>:<Megaphone size={17}/>}</span><b>{(ownerStats[item.key] ?? 0).toLocaleString("ru-RU")}</b><small>{item.label}</small></div>)}
              </div>
              <div className="owner-info-row"><span>Владелец</span><b>{user?.email}</b></div><div className="owner-info-row"><span>Проверка доступа</span><b className="owner-ok">Защищённая роль подтверждена</b></div>
              <button className="owner-action-wide" onClick={()=>setOwnerTab("announcements")}><Megaphone size={16}/> Опубликовать новость <span>→</span></button>
            </>}
            {ownerTab==="users" && <>
              <div className="owner-section-heading"><h3>Пользователи</h3><span>{ownerUsers.length} последних профилей</span></div>
              <input className="owner-search" value={ownerSearch} onChange={event=>setOwnerSearch(event.target.value)} placeholder="Поиск по имени или username…"/>
              <div className="owner-list">{ownerUsers.filter(p=>(p.display_name||"").toLowerCase().includes(ownerSearch.toLowerCase())||(p.username||"").toLowerCase().includes(ownerSearch.toLowerCase())).map(p=><div className="owner-list-row" key={p.id}><ProfileAvatar profile={p} label={p.display_name||p.username}/><span><b>{p.display_name||p.username} {p.is_verified&&<BadgeCheck className="verified-inline" size={14}/>}</b><small>@{p.username} · {p.id.slice(0,8)}…</small></span><em className={p.status==="online"?"owner-status online":"owner-status"}>{p.status||"offline"}</em></div>)}</div>
            </>}
            {ownerTab==="servers" && <>
              <div className="owner-section-heading"><h3>Сообщества</h3><span>{ownerServers.length} последних</span></div>
              <div className="owner-list">{ownerServers.map(item=><div className="owner-list-row" key={item.id}><span className="owner-server-mark">{item.name.slice(0,1).toUpperCase()}</span><span><b>{item.name}</b><small>{item.description||"Без описания"} · ID {item.id.slice(0,8)}…</small></span><em>Сообщество</em></div>)}</div>
            </>}
            {ownerTab==="verification" && <>
              <div className="owner-section-heading"><h3>Заявки на подтверждение</h3><span>{ownerVerificationRequests.filter(r=>r.status==="pending").length} ожидают проверки</span></div>
              <div className="owner-list">{ownerVerificationRequests.map(request=><div className="owner-verification-card" key={request.id}>
                <div className="owner-verification-top"><span className="owner-verified-avatar"><BadgeCheck size={18}/></span><div><b>{request.email}</b><small>{new Date(request.created_at).toLocaleString("ru-RU")} · ID {request.user_id.slice(0,8)}…</small></div><em className={"verification-state "+request.status}>{request.status==="pending"?"Ожидает":request.status==="approved"?"Выдана":"Отклонена"}</em></div>
                <p>{request.message}</p>
                {request.status==="pending" && <div className="owner-verification-actions"><button disabled={ownerBusy} onClick={()=>void reviewVerificationRequest(request,true)}><BadgeCheck size={15}/> Подтвердить</button><button disabled={ownerBusy} onClick={()=>void reviewVerificationRequest(request,false)}>Отклонить</button></div>}
              </div>)}
              {!ownerVerificationRequests.length && <div className="voice-empty">Заявок пока нет.</div>}</div>
            </>}
            {ownerTab==="announcements" && <>
              <div className="owner-section-heading"><h3>Объявления платформы</h3><span>Публикации для всех</span></div>
              <form className="owner-announcement-form" onSubmit={publishOwnerAnnouncement}><label>Заголовок<input value={announcementTitle} onChange={event=>setAnnouncementTitle(event.target.value)} maxLength={100} placeholder="Например: Обновление NOVA"/></label><label>Текст объявления<textarea value={announcementBody} onChange={event=>setAnnouncementBody(event.target.value)} maxLength={1000} rows={3} placeholder="Напиши новость для пользователей…"/></label><button className="modal-primary" disabled={ownerBusy||!announcementTitle.trim()||!announcementBody.trim()}>{ownerBusy?"Публикуем…":"Опубликовать объявление"} <span>→</span></button></form>
              <div className="owner-list">{ownerAnnouncements.map(item=><div className="owner-announcement-row" key={item.id}><div><b>{item.title}</b><p>{item.body}</p><small>{new Date(item.created_at).toLocaleString("ru-RU")}</small></div><button className={item.is_published?"owner-published":"owner-unpublished"} onClick={()=>void toggleOwnerAnnouncement(item)}>{item.is_published?"Опубликовано":"Скрыто"}</button></div>)}</div>
            </>}
            {ownerTab==="settings" && <>
              <div className="owner-section-heading"><h3>Состояние системы</h3><span>Техническая информация</span></div>
              <div className="owner-system-row"><span><i/> Авторизация Supabase</span><b>Подключена</b></div>
              <div className="owner-system-row"><span><i/> База данных</span><b>Подключена</b></div>
              <div className="owner-system-row"><span><i/> Облачные профили</span><b>Активны</b></div>
              <div className="owner-system-row"><span><i/> Голосовые комнаты</span><b>WebRTC / Realtime</b></div>
              <div className="owner-system-row"><span><i/> Роль владельца</span><b>Подтверждена</b></div>
              <p className="owner-settings-note">Секретные ключи и пароли не отображаются в панели. Изменение инфраструктурных настроек выполняется отдельно, чтобы случайно не отключить платформу.</p>
            </>}
          </div>
          <div className="owner-dashboard-footer"><span><i/> NOVA CONTROL CENTER</span><button onClick={()=>setShowOwnerPanel(false)}>Закрыть панель</button></div>
        </div>
      </div>}
      {inviteModal && <div className="modal-shade" onMouseDown={event=>{if(event.target===event.currentTarget)setInviteModal(false);}}><div className="nova-modal"><button className="modal-close" onClick={()=>setInviteModal(false)}><X size={19}/></button><div className="modal-mark"><Link2 size={22}/></div><h2>Приглашение в NOVA</h2><p>Создай ссылку для текущего сервера или вставь приглашение, чтобы присоединиться.</p>{inviteUrl ? <><input readOnly value={inviteUrl}/><button className="modal-primary" onClick={()=>{void navigator.clipboard.writeText(inviteUrl);setNotice("Ссылка скопирована.");}}>Скопировать ссылку</button></> : <><form onSubmit={joinInvite}><label>Ссылка или код приглашения<input value={inviteToken} onChange={e=>setInviteToken(e.target.value)} placeholder="Вставь ссылку или код"/></label><button className="modal-primary" type="submit" disabled={!inviteToken.trim()}>Присоединиться</button></form><button className="modal-primary" onClick={()=>void createInvite()} disabled={!server}>Создать ссылку текущего сервера</button></>}</div></div>}
      {showChannelSettings && channel && <div className="modal-shade" onMouseDown={event => { if (event.target === event.currentTarget) setShowChannelSettings(false); }}><form className="nova-modal" onSubmit={saveChannelSettings}>
        <button type="button" className="modal-close" onClick={() => setShowChannelSettings(false)}><X size={19}/></button>
        <div className="modal-mark"><Settings size={22}/></div><h2>Настройки канала</h2><p>Эти параметры сохраняются отдельно для выбранного канала.</p>
        <label>Название канала<input value={channelNameDraft} onChange={event => setChannelNameDraft(event.target.value)} maxLength={80}/></label>
        <label>Описание канала<input value={channelTopicDraft} onChange={event => setChannelTopicDraft(event.target.value)} placeholder="О чём этот канал" maxLength={300}/></label>
        <div className="settings-icon-label">Иконка канала</div><div className="settings-icon-picker">{["＃","💬","📢","📌","🎮","🎨","📚","🔊","🎙️","🎵","🛠️","⭐"].map(icon => <button type="button" key={icon} className={channelIconDraft===icon?"settings-icon-choice selected":"settings-icon-choice"} onClick={() => setChannelIconDraft(icon)}>{icon}</button>)}</div>
        <button className="modal-primary" type="submit" disabled={!channelNameDraft.trim() || settingsBusy}>{settingsBusy ? "Сохраняем…" : "Сохранить канал"} <span>→</span></button>
      </form></div>}
      {showServerSettings && server && <div className="modal-shade" onMouseDown={event => { if (event.target === event.currentTarget) setShowServerSettings(false); }}><form className="nova-modal" onSubmit={saveServerSettings}>
        <button type="button" className="modal-close" onClick={() => setShowServerSettings(false)}><X size={19}/></button>
        <div className="modal-mark"><Settings size={22}/></div><h2>Настройки сервера</h2><p>Настройки сервера не меняют параметры его каналов.</p>
        <label>Название сервера<input value={serverNameDraft} onChange={event => setServerNameDraft(event.target.value)} maxLength={80}/></label>
        <label>Описание сервера<input value={serverDescriptionDraft} onChange={event => setServerDescriptionDraft(event.target.value)} placeholder="Расскажи о своём сервере" maxLength={500}/></label>
        <div className="settings-icon-label">Иконка сервера</div><div className="settings-icon-picker">{["🌐","🚀","🎮","💬","🎨","📚","🎵","⚡","🌙","🔥","⭐","🛡️"].map(icon => <button type="button" key={icon} className={serverIconDraft===icon?"settings-icon-choice selected":"settings-icon-choice"} onClick={() => setServerIconDraft(icon)}>{icon}</button>)}</div>
        <button className="modal-primary" type="submit" disabled={!serverNameDraft.trim() || settingsBusy}>{settingsBusy ? "Сохраняем…" : "Сохранить сервер"} <span>→</span></button>
      </form></div>}
      {showCreate && <div className="modal-shade" onMouseDown={event => {if (event.target === event.currentTarget) setShowCreate(false);}}><form className="nova-modal" onSubmit={createServer}>
        <button type="button" className="modal-close" onClick={() => setShowCreate(false)}><X size={19}/></button><div className="modal-mark"><Plus size={23}/></div><h2>Создать сервер</h2><p>Сервер сохранится в облаке и будет доступен после входа в аккаунт.</p>
        <label>Название сервера<input value={newServerName} onChange={event => setNewServerName(event.target.value)} placeholder="Например, Моя команда" maxLength={80}/></label>
        <button className="modal-primary" type="submit" disabled={!newServerName.trim()}>Создать сервер <span>→</span></button>
      </form></div>}

      {showAuth && <div className="modal-shade" onMouseDown={event => {if (event.target === event.currentTarget) setShowAuth(false);}}><form className="nova-modal auth-modal" onSubmit={submitAuth}>
        <button type="button" className="modal-close" onClick={() => setShowAuth(false)}><X size={19}/></button><div className="modal-mark">N</div><div className="modal-kicker">WELCOME TO NOVA</div><h2>{authMode === "login" ? "С возвращением" : "Создай аккаунт"}</h2><p>Аккаунт защищён Supabase Auth.</p>
        {authMode === "register" && <label>Имя пользователя<input value={displayName} onChange={event => setDisplayName(event.target.value)} placeholder="Как тебя показывать" maxLength={64}/></label>}
        <label>Электронная почта<input type="email" value={email} onChange={event => setEmail(event.target.value)} placeholder="name@example.com" autoComplete="email" required/></label>
        <label>Пароль<input type="password" value={password} onChange={event => setPassword(event.target.value)} placeholder="Не менее 8 символов" autoComplete={authMode === "login" ? "current-password" : "new-password"} minLength={8} required/></label>
        <button className="modal-primary" type="submit" disabled={authBusy}>{authBusy ? "Подожди…" : authMode === "login" ? "Войти" : "Зарегистрироваться"} <span>→</span></button>
        <div className="auth-switch">{authMode === "login" ? "Нет аккаунта?" : "Уже зарегистрирован?"} <button type="button" onClick={() => setAuthMode(value => value === "login" ? "register" : "login")}>{authMode === "login" ? "Создать аккаунт" : "Войти"}</button></div>
        <div className="auth-security"><Shield size={14}/> Пароль обрабатывается Supabase Auth</div>
      </form></div>}
    </main>
  );
}
