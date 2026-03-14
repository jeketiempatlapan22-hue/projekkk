import React, { useState } from "react";
import { Link, useLocation } from "wouter";
import { 
  Users, KeyRound, PlaySquare, MessageSquare, Settings, Copy, 
  Trash2, Plus, Ban, RotateCcw, Power, ShieldAlert, Pin, Tv, Check, RefreshCw,
  HelpCircle, ExternalLink, Eye, EyeOff
} from "lucide-react";
import { Card, Button, Badge, Table, Dialog, Input, Select, Label } from "@/components/ui";
import { useToast } from "@/hooks/use-toast";
import { formatDate } from "@/lib/utils";
import { 
  useListPlaylists, useCreatePlaylist, useUpdatePlaylist, useDeletePlaylist,
  useListPlaylistLinks, useCreateStreamLink, useDeleteStreamLink,
  useListTokens, useCreateToken, useBlockToken, useResetToken, useDeleteToken,
  useListModerators, useCreateModerator, useDeleteModerator,
  useGetChatMessages, useDeleteChatMessage, usePinChatMessage, 
  useGetBlockedChatUsers, useUnblockChatUser, useAssignChatModerator, useGetChatModerators, useRemoveChatModerator,
  useGetLiveStatus, useToggleLive,
  useListShows, useCreateShow, useUpdateShow, useDeleteShow,
  useCreateShowLink, useDeleteShowLink, useCopyShowMessage,
  useChangeAdminPassword,
  type StreamLinkLinkType, type TokenDurationType
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";

export default function AdminDashboard() {
  const [location, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState("playlists");
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [helpOpen, setHelpOpen] = useState(false);

  const handleLogout = () => {
    localStorage.removeItem("adminToken");
    setLocation("/panel/login");
  };

  return (
    <div className="min-h-screen bg-[#020611] text-white flex">
      <img src={`${import.meta.env.BASE_URL}images/admin-bg.png`} className="fixed inset-0 w-full h-full object-cover opacity-10 pointer-events-none mix-blend-screen" alt="Background" />
      
      {/* Sidebar */}
      <div className="w-64 border-r border-white/5 bg-black/40 backdrop-blur-xl flex flex-col z-10 relative">
        <div className="h-16 flex items-center px-6 border-b border-white/5 gap-3">
          <img src={`${import.meta.env.BASE_URL}images/logo.png`} alt="RealTime48" className="w-8 h-8 rounded-lg object-contain" />
          <h1 className="font-bold text-xl text-white">Admin<span className="text-primary">Panel</span></h1>
        </div>
        <nav className="flex-1 p-4 space-y-1">
          {[
            { id: "playlists", label: "Playlist Manager", icon: PlaySquare },
            { id: "shows", label: "Show Manager", icon: Tv },
            { id: "tokens", label: "Token Manager", icon: KeyRound },
            { id: "moderators", label: "Mod Manager", icon: Users },
            { id: "chat", label: "Chat Manager", icon: MessageSquare },
            { id: "settings", label: "Settings", icon: Settings },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${activeTab === tab.id ? 'bg-primary/20 text-primary font-semibold' : 'text-muted-foreground hover:bg-white/5 hover:text-white'}`}
            >
              <tab.icon className="w-5 h-5" />
              {tab.label}
            </button>
          ))}
        </nav>
        <div className="p-4 border-t border-white/5">
          <Button variant="outline" className="w-full" onClick={handleLogout}>Logout</Button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col relative z-10 h-screen overflow-hidden">
        <header className="h-16 border-b border-white/5 bg-black/20 flex items-center justify-between px-8">
          <h2 className="text-xl font-bold capitalize">{activeTab.replace("-", " ")}</h2>
          <div className="flex items-center gap-3">
            <button onClick={() => setHelpOpen(true)} className="w-9 h-9 rounded-full border border-white/10 bg-white/5 flex items-center justify-center hover:bg-white/10 transition-colors" title="Panduan Penggunaan">
              <HelpCircle className="w-5 h-5 text-muted-foreground" />
            </button>
            <LiveStatusToggle />
          </div>
        </header>
        <main className="flex-1 overflow-y-auto p-8">
          {activeTab === "playlists" && <PlaylistsTab />}
          {activeTab === "shows" && <ShowsTab />}
          {activeTab === "tokens" && <TokensTab />}
          {activeTab === "moderators" && <ModeratorsTab />}
          {activeTab === "chat" && <ChatTab />}
          {activeTab === "settings" && <SettingsTab />}
        </main>
      </div>

      <HelpModal open={helpOpen} onOpenChange={setHelpOpen} />
    </div>
  );
}

// --- Sub Components for Tabs ---

function LiveStatusToggle() {
  const { data } = useGetLiveStatus();
  const toggleMutation = useToggleLive();
  const queryClient = useQueryClient();

  const toggle = () => {
    toggleMutation.mutate({ data: { isLive: !data?.isLive } }, {
      onSuccess: () => queryClient.invalidateQueries()
    });
  };

  return (
    <Button variant={data?.isLive ? "destructive" : "outline"} onClick={toggle} className="gap-2" disabled={toggleMutation.isPending}>
      <Power className="w-4 h-4" />
      {data?.isLive ? "END LIVE" : "GO LIVE"}
    </Button>
  );
}

// PLAYLISTS
function PlaylistsTab() {
  const { data: playlists } = useListPlaylists();
  const [createOpen, setCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [editId, setEditId] = useState<number | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const createMut = useCreatePlaylist();
  const updateMut = useUpdatePlaylist();
  const deleteMut = useDeletePlaylist();
  const queryClient = useQueryClient();
  const [expandedId, setExpandedId] = useState<number | null>(null);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    createMut.mutate({ data: { title: newTitle } }, {
      onSuccess: () => { setCreateOpen(false); setNewTitle(""); queryClient.invalidateQueries(); }
    });
  };

  const handleEditSave = () => {
    if (editId === null) return;
    updateMut.mutate({ id: editId, data: { title: editTitle } }, {
      onSuccess: () => { setEditId(null); queryClient.invalidateQueries(); }
    });
  };

  const handleToggleLive = (id: number, currentLive: boolean) => {
    updateMut.mutate({ id, data: { isLive: !currentLive } }, {
      onSuccess: () => queryClient.invalidateQueries()
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Button onClick={() => setCreateOpen(true)} className="gap-2"><Plus className="w-4 h-4"/> New Playlist</Button>
      </div>
      <div className="grid gap-4">
        {playlists?.map(p => (
          <Card key={p.id} className="overflow-hidden transition-all hover:border-primary/50">
            <div className="p-6 flex items-center justify-between cursor-pointer" onClick={() => setExpandedId(expandedId === p.id ? null : p.id)}>
              <div className="flex items-center gap-4">
                {editId === p.id ? (
                  <div className="flex items-center gap-2" onClick={e => e.stopPropagation()}>
                    <Input value={editTitle} onChange={e => setEditTitle(e.target.value)} className="w-64" />
                    <Button size="sm" onClick={handleEditSave} disabled={updateMut.isPending}>Save</Button>
                    <Button size="sm" variant="outline" onClick={() => setEditId(null)}>Cancel</Button>
                  </div>
                ) : (
                  <>
                    <h3 className="text-xl font-bold">{p.title}</h3>
                    <Button variant="ghost" size="sm" className="text-xs text-muted-foreground" onClick={(e) => { e.stopPropagation(); setEditId(p.id); setEditTitle(p.title); }}>Edit</Button>
                  </>
                )}
                {p.isLive && <Badge variant="destructive" className="animate-pulse">Live</Badge>}
              </div>
              <div className="flex items-center gap-2">
                <Button variant={p.isLive ? "destructive" : "default"} size="sm" onClick={(e) => { e.stopPropagation(); handleToggleLive(p.id, p.isLive); }} className="gap-1">
                  <Power className="w-3 h-3" /> {p.isLive ? "Stop Live" : "Go Live"}
                </Button>
                <Button variant="ghost" size="icon" onClick={(e) => { e.stopPropagation(); deleteMut.mutate({id: p.id}, { onSuccess: () => queryClient.invalidateQueries()}) }}>
                  <Trash2 className="w-4 h-4 text-destructive" />
                </Button>
              </div>
            </div>
            {expandedId === p.id && (
              <div className="bg-black/30 p-6 border-t border-white/5">
                <LinksManager playlistId={p.id} />
              </div>
            )}
          </Card>
        ))}
      </div>
      
      <Dialog open={createOpen} onOpenChange={setCreateOpen} title="Create Playlist">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <Label className="mb-2 block text-sm">Playlist Title</Label>
            <Input value={newTitle} onChange={e=>setNewTitle(e.target.value)} required />
          </div>
          <Button type="submit" className="w-full" disabled={createMut.isPending}>Save Playlist</Button>
        </form>
      </Dialog>
    </div>
  );
}

function LinksManager({ playlistId }: { playlistId: number }) {
  const { data: links } = useListPlaylistLinks(playlistId);
  const createMut = useCreateStreamLink();
  const deleteMut = useDeleteStreamLink();
  const queryClient = useQueryClient();
  const [type, setType] = useState<StreamLinkLinkType>("m3u8");
  const [url, setUrl] = useState("");

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    createMut.mutate({ id: playlistId, data: { linkType: type, url } }, {
      onSuccess: () => { setUrl(""); queryClient.invalidateQueries(); }
    });
  };

  return (
    <div className="space-y-4">
      <h4 className="font-semibold text-muted-foreground uppercase text-xs tracking-wider">Stream Links</h4>
      {links?.map(l => (
        <div key={l.id} className="flex items-center justify-between p-3 rounded-lg bg-white/5 border border-white/5">
          <div className="flex items-center gap-3 overflow-hidden">
            <Badge variant="outline" className="uppercase text-[10px] shrink-0">{l.linkType}</Badge>
            <span className="text-sm truncate text-white/80">{l.url}</span>
          </div>
          <Button variant="ghost" size="icon" onClick={() => deleteMut.mutate({id: l.id}, { onSuccess: () => queryClient.invalidateQueries()})}><Trash2 className="w-4 h-4 text-destructive"/></Button>
        </div>
      ))}
      <form onSubmit={handleAdd} className="flex gap-2 pt-2">
        <Select value={type} onChange={e=>setType(e.target.value as "m3u8" | "cloudflare" | "youtube" | "slug")} className="w-40">
          <option value="m3u8">M3U8 / HLS</option>
          <option value="cloudflare">Cloudflare</option>
          <option value="youtube">YouTube</option>
          <option value="slug">Slug (Iframe)</option>
        </Select>
        <Input placeholder="Stream URL" value={url} onChange={e=>setUrl(e.target.value)} required className="flex-1" />
        <Button type="submit" disabled={createMut.isPending}>Add Link</Button>
      </form>
    </div>
  );
}

// SHOWS
function ShowsTab() {
  const { data: shows } = useListShows();
  const { data: tokens } = useListTokens();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const createMut = useCreateShow();
  const updateMut = useUpdateShow();
  const deleteMut = useDeleteShow();
  const createLinkMut = useCreateShowLink();
  const deleteLinkMut = useDeleteShowLink();
  const consumeMut = useCopyShowMessage();

  const [createOpen, setCreateOpen] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [copyOpen, setCopyOpen] = useState(false);
  const [copyShowId, setCopyShowId] = useState<number | null>(null);
  const [selectedTokenId, setSelectedTokenId] = useState<string>("");
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [linkType, setLinkType] = useState<"utama" | "cadangan2">("utama");
  const [linkUrl, setLinkUrl] = useState("");
  const [linkReusable, setLinkReusable] = useState(false);

  const handleCreate = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    createMut.mutate({
      data: {
        name: fd.get("name") as string,
        accessDate: fd.get("accessDate") as string,
        accessTime: fd.get("accessTime") as string,
        replayDate: (fd.get("replayDate") as string) || undefined,
        replayLink: (fd.get("replayLink") as string) || undefined,
        isActive: fd.get("isActive") === "on",
      }
    }, {
      onSuccess: () => { setCreateOpen(false); queryClient.invalidateQueries(); }
    });
  };

  const handleEdit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (editId === null) return;
    const fd = new FormData(e.currentTarget);
    updateMut.mutate({
      id: editId,
      data: {
        name: fd.get("name") as string,
        accessDate: fd.get("accessDate") as string,
        accessTime: fd.get("accessTime") as string,
        replayDate: (fd.get("replayDate") as string) || undefined,
        replayLink: (fd.get("replayLink") as string) || undefined,
        isActive: fd.get("isActive") === "on",
      }
    }, {
      onSuccess: () => { setEditId(null); queryClient.invalidateQueries(); }
    });
  };

  const handleAddLink = (showId: number, e: React.FormEvent) => {
    e.preventDefault();
    createLinkMut.mutate({ id: showId, data: { type: linkType, url: linkUrl, isReusable: linkReusable } }, {
      onSuccess: () => { setLinkUrl(""); setLinkReusable(false); queryClient.invalidateQueries(); }
    });
  };

  const openCopyDialog = (showId: number) => {
    setCopyShowId(showId);
    setSelectedTokenId("");
    setCopyOpen(true);
  };

  const getBaseUrl = () => {
    const host = window.location.origin;
    return host;
  };

  const handleCopyMessage = () => {
    if (!copyShowId || !selectedTokenId) return;
    const show = shows?.find(s => s.id === copyShowId);
    const token = tokens?.find(t => t.id === parseInt(selectedTokenId));
    if (!show || !token) return;

    const availUtama = show.links.filter(l => l.type === "utama" && !l.usedAt);
    const availCad2 = show.links.filter(l => l.type === "cadangan2" && !l.usedAt);
    const linkUtama = availUtama[0];
    const linkCad2 = availCad2[0];

    if (!linkUtama || !linkCad2) {
      toast({ title: "Error", description: "Tidak ada link utama atau cadangan2 yang tersedia", variant: "destructive" });
      return;
    }

    const tokenUrl = `${getBaseUrl()}/?token=${token.tokenCode}`;
    const year = show.replayDate ? show.replayDate.match(/\d{4}/)?.[0] || "2026" : "2026";

    const message = `Akses tanggal : ${show.accessDate} jam : ${show.accessTime} WIB

📢 AKSES LIVE STREAMING pada LINK UTAMA,LINK CADANGAN Dan REPLAY :

1️⃣ Link Utama: 🔗

${linkUtama.url}

2⃣ Link Cadangan 1 : 🔗

${tokenUrl}

3️⃣ Link Cadangan 2 : 🔗

${linkCad2.url}

🔗Replay ${year} : ${show.replayLink || "-"}
🗝️ Sandi : ${token.tokenCode}

⚠️ PENTING UNTUK DIPERHATIKAN:
1 Akun = 1 Device/browser : Jangan login di dua perangkat bersamaan.
Waktu Akses: Disarankan masuk website saat live sudah dimulai (Cek info terbaru di saluran).
Browser: Gunakan Chrome atau Opera untuk pengalaman terbaik.
Kendala Akses: Jika tombol masuk tidak berfungsi, mohon matikan AdBlock/DNS AdGuard.

Jika ada kendala, segera hubungi Admin. Selamat menonton! ✨.`;

    consumeMut.mutate({ id: copyShowId, data: { linkUtamaId: linkUtama.id, linkCadangan2Id: linkCad2.id } }, {
      onSuccess: () => {
        navigator.clipboard.writeText(message);
        toast({ title: "Berhasil!", description: "Pesan berhasil disalin ke clipboard." });
        queryClient.invalidateQueries();
        setCopyOpen(false);
      },
      onError: () => {
        toast({ title: "Error", description: "Gagal mengonsumsi link. Coba lagi.", variant: "destructive" });
      }
    });
  };

  const activeTokens = tokens?.filter(t => !t.isBlocked && (!t.expiresAt || new Date(t.expiresAt) > new Date())) || [];

  const editShow = editId !== null ? shows?.find(s => s.id === editId) : null;
  const copyShow = copyShowId !== null ? shows?.find(s => s.id === copyShowId) : null;
  const selectedToken = selectedTokenId ? tokens?.find(t => t.id === parseInt(selectedTokenId)) : null;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <p className="text-muted-foreground">Kelola show dan template pesan streaming.</p>
        <Button onClick={() => setCreateOpen(true)} className="gap-2"><Plus className="w-4 h-4"/> New Show</Button>
      </div>

      <div className="grid gap-4">
        {shows?.map(show => (
          <Card key={show.id} className="overflow-hidden transition-all hover:border-primary/50">
            <div className="p-6 flex items-center justify-between cursor-pointer" onClick={() => setExpandedId(expandedId === show.id ? null : show.id)}>
              <div className="flex items-center gap-4">
                <h3 className="text-xl font-bold">{show.name}</h3>
                {show.isActive && <Badge variant="destructive" className="animate-pulse">Active</Badge>}
                <span className="text-sm text-muted-foreground">{show.accessDate} • {show.accessTime} WIB</span>
              </div>
              <div className="flex items-center gap-2">
                <Button size="sm" onClick={(e) => { e.stopPropagation(); openCopyDialog(show.id); }} className="gap-1">
                  <Copy className="w-3 h-3"/> Copy Pesan
                </Button>
                <Button variant={show.isActive ? "destructive" : "default"} size="sm" onClick={(e) => { e.stopPropagation(); updateMut.mutate({ id: show.id, data: { isActive: !show.isActive } }, { onSuccess: () => queryClient.invalidateQueries() }); }} className="gap-1">
                  <Power className="w-3 h-3"/> {show.isActive ? "Nonaktifkan" : "Aktifkan"}
                </Button>
                <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); setEditId(show.id); }}>Edit</Button>
                <Button variant="ghost" size="icon" onClick={(e) => { e.stopPropagation(); deleteMut.mutate({ id: show.id }, { onSuccess: () => queryClient.invalidateQueries() }); }}>
                  <Trash2 className="w-4 h-4 text-destructive"/>
                </Button>
              </div>
            </div>
            {expandedId === show.id && (
              <div className="bg-black/30 p-6 border-t border-white/5 space-y-4">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div><span className="text-muted-foreground">Replay Date:</span> <span className="text-white">{show.replayDate || "-"}</span></div>
                  <div><span className="text-muted-foreground">Replay Link:</span> <span className="text-white break-all">{show.replayLink || "-"}</span></div>
                </div>

                <h4 className="font-semibold text-muted-foreground uppercase text-xs tracking-wider mt-4">Link Streaming</h4>
                {show.links.map(link => (
                  <div key={link.id} className="flex items-center justify-between p-3 rounded-lg bg-white/5 border border-white/5">
                    <div className="flex items-center gap-3 overflow-hidden flex-1">
                      <Badge variant="outline" className="uppercase text-[10px] shrink-0">{link.type}</Badge>
                      <span className="text-sm truncate text-white/80">{link.url}</span>
                      {link.isReusable && <Badge variant="success" className="text-[9px] shrink-0">Reusable</Badge>}
                      {link.usedAt && <Badge variant="destructive" className="text-[9px] shrink-0">Used</Badge>}
                    </div>
                    <Button variant="ghost" size="icon" onClick={() => deleteLinkMut.mutate({ id: link.id }, { onSuccess: () => queryClient.invalidateQueries() })}>
                      <Trash2 className="w-4 h-4 text-destructive"/>
                    </Button>
                  </div>
                ))}
                <form onSubmit={(e) => handleAddLink(show.id, e)} className="flex gap-2 items-end pt-2">
                  <Select value={linkType} onChange={e => setLinkType(e.target.value as "utama" | "cadangan2")} className="w-40">
                    <option value="utama">Link Utama</option>
                    <option value="cadangan2">Cadangan 2</option>
                  </Select>
                  <Input placeholder="URL streaming" value={linkUrl} onChange={e => setLinkUrl(e.target.value)} required className="flex-1" />
                  <div className="flex items-center gap-2 shrink-0">
                    <input type="checkbox" id={`reusable-${show.id}`} checked={linkReusable} onChange={e => setLinkReusable(e.target.checked)} className="w-4 h-4 accent-primary" />
                    <label htmlFor={`reusable-${show.id}`} className="text-xs text-muted-foreground whitespace-nowrap">Reusable</label>
                  </div>
                  <Button type="submit" disabled={createLinkMut.isPending}>Add</Button>
                </form>
              </div>
            )}
          </Card>
        ))}
        {(!shows || shows.length === 0) && <p className="text-muted-foreground text-sm text-center py-8">Belum ada show.</p>}
      </div>

      <Dialog open={createOpen} onOpenChange={setCreateOpen} title="Create New Show">
        <form onSubmit={handleCreate} className="space-y-4">
          <div><Label className="mb-2 block text-sm">Nama Show</Label><Input name="name" required /></div>
          <div className="grid grid-cols-2 gap-4">
            <div><Label className="mb-2 block text-sm">Tanggal Akses</Label><Input name="accessDate" placeholder="13 Maret 2026" required /></div>
            <div><Label className="mb-2 block text-sm">Jam (WIB)</Label><Input name="accessTime" placeholder="20.00" required /></div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div><Label className="mb-2 block text-sm">Tanggal Replay</Label><Input name="replayDate" placeholder="14 Maret 2026" /></div>
            <div><Label className="mb-2 block text-sm">Link Replay</Label><Input name="replayLink" placeholder="https://..." /></div>
          </div>
          <div className="flex items-center gap-3 p-4 bg-white/5 rounded-xl border border-white/5">
            <input type="checkbox" name="isActive" id="showActive" className="w-5 h-5 accent-primary" />
            <div><Label htmlFor="showActive" className="font-semibold block">Set as Active Show</Label><p className="text-xs text-muted-foreground">Show ini akan jadi show aktif saat ini.</p></div>
          </div>
          <Button type="submit" className="w-full" disabled={createMut.isPending}>Create Show</Button>
        </form>
      </Dialog>

      <Dialog open={editId !== null} onOpenChange={() => setEditId(null)} title="Edit Show">
        {editShow && (
          <form onSubmit={handleEdit} className="space-y-4">
            <div><Label className="mb-2 block text-sm">Nama Show</Label><Input name="name" defaultValue={editShow.name} required /></div>
            <div className="grid grid-cols-2 gap-4">
              <div><Label className="mb-2 block text-sm">Tanggal Akses</Label><Input name="accessDate" defaultValue={editShow.accessDate} required /></div>
              <div><Label className="mb-2 block text-sm">Jam (WIB)</Label><Input name="accessTime" defaultValue={editShow.accessTime} required /></div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div><Label className="mb-2 block text-sm">Tanggal Replay</Label><Input name="replayDate" defaultValue={editShow.replayDate || ""} /></div>
              <div><Label className="mb-2 block text-sm">Link Replay</Label><Input name="replayLink" defaultValue={editShow.replayLink || ""} /></div>
            </div>
            <div className="flex items-center gap-3 p-4 bg-white/5 rounded-xl border border-white/5">
              <input type="checkbox" name="isActive" id="editShowActive" defaultChecked={editShow.isActive} className="w-5 h-5 accent-primary" />
              <div><Label htmlFor="editShowActive" className="font-semibold block">Active Show</Label></div>
            </div>
            <Button type="submit" className="w-full" disabled={updateMut.isPending}>Save Changes</Button>
          </form>
        )}
      </Dialog>

      <Dialog open={copyOpen} onOpenChange={setCopyOpen} title="Copy Pesan Show">
        {copyShow && (
          <div className="space-y-4">
            <div>
              <Label className="mb-2 block text-sm">Pilih Token untuk Link Cadangan 1 & Sandi</Label>
              <Select value={selectedTokenId} onChange={e => setSelectedTokenId(e.target.value)}>
                <option value="">-- Pilih Token --</option>
                {activeTokens.map(t => (
                  <option key={t.id} value={t.id.toString()}>{t.tokenCode} ({t.durationType}{t.isPublic ? " • PUBLIC" : ""})</option>
                ))}
              </Select>
            </div>

            {selectedToken && (
              <div className="bg-black/40 border border-white/10 rounded-xl p-4 text-sm whitespace-pre-wrap font-mono text-white/80 max-h-[400px] overflow-y-auto">
                {(() => {
                  const availUtama = copyShow.links.filter(l => l.type === "utama" && !l.usedAt);
                  const availCad2 = copyShow.links.filter(l => l.type === "cadangan2" && !l.usedAt);
                  const linkUtama = availUtama[0];
                  const linkCad2 = availCad2[0];
                  const tokenUrl = `${getBaseUrl()}/?token=${selectedToken.tokenCode}`;
                  const year = copyShow.replayDate ? copyShow.replayDate.match(/\d{4}/)?.[0] || "2026" : "2026";

                  if (!linkUtama || !linkCad2) {
                    return <p className="text-destructive">Tidak ada link utama atau cadangan2 yang tersedia!</p>;
                  }

                  return `Akses tanggal : ${copyShow.accessDate} jam : ${copyShow.accessTime} WIB

📢 AKSES LIVE STREAMING pada LINK UTAMA,LINK CADANGAN Dan REPLAY :

1️⃣ Link Utama: 🔗

${linkUtama.url}

2⃣ Link Cadangan 1 : 🔗

${tokenUrl}

3️⃣ Link Cadangan 2 : 🔗

${linkCad2.url}

🔗Replay ${year} : ${copyShow.replayLink || "-"}
🗝️ Sandi : ${selectedToken.tokenCode}

⚠️ PENTING UNTUK DIPERHATIKAN:
1 Akun = 1 Device/browser : Jangan login di dua perangkat bersamaan.
Waktu Akses: Disarankan masuk website saat live sudah dimulai (Cek info terbaru di saluran).
Browser: Gunakan Chrome atau Opera untuk pengalaman terbaik.
Kendala Akses: Jika tombol masuk tidak berfungsi, mohon matikan AdBlock/DNS AdGuard.

Jika ada kendala, segera hubungi Admin. Selamat menonton! ✨.`;
                })()}
              </div>
            )}

            <Button
              className="w-full gap-2"
              disabled={!selectedTokenId || consumeMut.isPending}
              onClick={handleCopyMessage}
            >
              <Copy className="w-4 h-4"/> Salin Pesan & Gunakan Link
            </Button>
          </div>
        )}
      </Dialog>
    </div>
  );
}

// TOKENS
function TokensTab() {
  const { data: tokens } = useListTokens();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const [createOpen, setCreateOpen] = useState(false);
  const [linkDialogOpen, setLinkDialogOpen] = useState(false);
  const [linkDialogUrl, setLinkDialogUrl] = useState("");
  const createMut = useCreateToken();
  const blockMut = useBlockToken();
  const resetMut = useResetToken();
  const deleteMut = useDeleteToken();

  const handleCreate = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    createMut.mutate({
      data: {
        durationType: fd.get("duration") as TokenDurationType,
        isPublic: fd.get("isPublic") === "on",
        count: parseInt(fd.get("count") as string) || 1
      }
    }, {
      onSuccess: () => { setCreateOpen(false); queryClient.invalidateQueries(); }
    });
  };

  const openLinkDialog = (url: string) => {
    setLinkDialogUrl(url);
    setLinkDialogOpen(true);
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(linkDialogUrl);
    toast({ title: "Link berhasil disalin!" });
    setLinkDialogOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <p className="text-muted-foreground">Manage access tokens for viewers.</p>
        <Button onClick={() => setCreateOpen(true)} className="gap-2"><Plus className="w-4 h-4"/> Generate Tokens</Button>
      </div>

      <Card className="overflow-hidden border-white/5">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-white/5 border-b border-white/10 text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-6 py-4">Token Code</th>
                <th className="px-6 py-4">Type</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Device</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {tokens?.map(t => (
                <tr key={t.id} className="hover:bg-white/5 transition-colors">
                  <td className="px-6 py-4 font-mono font-medium text-primary">{t.tokenCode}</td>
                  <td className="px-6 py-4">
                    <Badge variant={t.isPublic ? "success" : "outline"} className="uppercase text-[10px]">
                      {t.isPublic ? "PUBLIC" : "INDIVIDUAL"} • {t.durationType}
                    </Badge>
                  </td>
                  <td className="px-6 py-4">
                    {t.isBlocked ? <Badge variant="destructive">Blocked</Badge> : <Badge variant="success">Active</Badge>}
                  </td>
                  <td className="px-6 py-4 text-xs text-muted-foreground truncate max-w-[150px]">
                    {t.isPublic ? "N/A" : (t.deviceId || "Unbound")}
                  </td>
                  <td className="px-6 py-4 text-right space-x-2">
                    <Button variant="ghost" size="icon" title="Copy Link" onClick={() => openLinkDialog(t.accessUrl)}><ExternalLink className="w-4 h-4"/></Button>
                    <Button variant="ghost" size="icon" title={t.isBlocked ? "Unblock" : "Block"} onClick={() => blockMut.mutate({id: t.id, data: {isBlocked: !t.isBlocked}}, {onSuccess: ()=>queryClient.invalidateQueries()})}>
                      <Ban className={`w-4 h-4 ${t.isBlocked ? 'text-success' : 'text-orange-500'}`} />
                    </Button>
                    {!t.isPublic && (
                      <Button variant="ghost" size="icon" title="Reset Device" onClick={() => resetMut.mutate({id: t.id}, {onSuccess: ()=>queryClient.invalidateQueries()})}><RotateCcw className="w-4 h-4 text-blue-400"/></Button>
                    )}
                    <Button variant="ghost" size="icon" title="Delete" onClick={() => deleteMut.mutate({id: t.id}, {onSuccess: ()=>queryClient.invalidateQueries()})}><Trash2 className="w-4 h-4 text-destructive"/></Button>
                  </td>
                </tr>
              ))}
              {tokens?.length === 0 && (
                <tr><td colSpan={5} className="px-6 py-8 text-center text-muted-foreground">No tokens generated yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <Dialog open={createOpen} onOpenChange={setCreateOpen} title="Generate Tokens">
        <form onSubmit={handleCreate} className="space-y-5">
          <div>
            <Label className="mb-2 block text-sm">Duration</Label>
            <Select name="duration" required>
              <option value="single">Single Show</option>
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
            </Select>
          </div>
          <div>
            <Label className="mb-2 block text-sm">Quantity</Label>
            <Input name="count" type="number" min="1" max="100" defaultValue="1" required />
          </div>
          <div className="flex items-center gap-3 p-4 bg-white/5 rounded-xl border border-white/5">
            <input type="checkbox" name="isPublic" id="isPublic" className="w-5 h-5 accent-primary bg-black/40 rounded border-white/10" />
            <div>
              <Label htmlFor="isPublic" className="font-semibold block">Public Token</Label>
              <p className="text-xs text-muted-foreground">Allows multiple devices to use the same token.</p>
            </div>
          </div>
          <Button type="submit" className="w-full" disabled={createMut.isPending}>Generate</Button>
        </form>
      </Dialog>

      <TokenLinkDialog open={linkDialogOpen} onOpenChange={setLinkDialogOpen} url={linkDialogUrl} />
    </div>
  );
}

function TokenLinkDialog({ open, onOpenChange, url }: { open: boolean; onOpenChange: (v: boolean) => void; url: string }) {
  const { toast } = useToast();
  const handleCopy = () => {
    navigator.clipboard.writeText(url);
    toast({ title: "Link berhasil disalin!" });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="Link Akses Penonton">
      <div className="space-y-4">
        <p className="text-sm text-muted-foreground">Link di bawah ini dapat langsung dibuka oleh penonton untuk masuk ke player tanpa mengetik token secara manual.</p>
        <div className="p-3 rounded-lg bg-black/40 border border-white/10 font-mono text-sm text-primary break-all select-all">
          {url}
        </div>
        <Button className="w-full gap-2" onClick={handleCopy}>
          <Copy className="w-4 h-4" /> Salin Link
        </Button>
      </div>
    </Dialog>
  );
}

// MODERATORS
function ModeratorsTab() {
  const { data: mods } = useListModerators();
  const queryClient = useQueryClient();
  const [createOpen, setCreateOpen] = useState(false);
  const createMut = useCreateModerator();
  const deleteMut = useDeleteModerator();

  const handleCreate = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    createMut.mutate({
      data: { username: fd.get("username") as string, password: fd.get("password") as string }
    }, {
      onSuccess: () => { setCreateOpen(false); queryClient.invalidateQueries(); }
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Button onClick={() => setCreateOpen(true)} className="gap-2"><Plus className="w-4 h-4"/> Add Moderator</Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {mods?.map(m => (
          <Card key={m.id} className="p-6 relative group">
            <div className="flex justify-between items-start mb-4">
              <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center text-primary text-xl font-bold">
                {m.username.charAt(0).toUpperCase()}
              </div>
              <Button variant="ghost" size="icon" className="opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => deleteMut.mutate({id: m.id}, {onSuccess: ()=>queryClient.invalidateQueries()})}>
                <Trash2 className="w-4 h-4 text-destructive"/>
              </Button>
            </div>
            <h3 className="text-xl font-bold text-white mb-1">{m.username}</h3>
            <p className="text-sm text-muted-foreground">Tokens Created: <strong className="text-white">{m.tokenCount}</strong></p>
            <p className="text-xs text-muted-foreground mt-4">Joined {formatDate(m.createdAt)}</p>
          </Card>
        ))}
      </div>

      <Dialog open={createOpen} onOpenChange={setCreateOpen} title="New Moderator Account">
        <form onSubmit={handleCreate} className="space-y-4">
          <div><Label className="mb-2 block text-sm">Username</Label><Input name="username" required /></div>
          <div><Label className="mb-2 block text-sm">Password</Label><Input type="password" name="password" required minLength={6} /></div>
          <Button type="submit" className="w-full" disabled={createMut.isPending}>Create Account</Button>
        </form>
      </Dialog>
    </div>
  );
}

// CHAT MANAGER
function ChatTab() {
  const { data: chatState } = useGetChatMessages();
  const { data: blocked } = useGetBlockedChatUsers();
  const { data: chatMods } = useGetChatModerators();
  const queryClient = useQueryClient();
  const unblockMut = useUnblockChatUser();
  const assignModMut = useAssignChatModerator();
  const removeModMut = useRemoveChatModerator();
  const deleteMsgMut = useDeleteChatMessage();
  const pinMsgMut = usePinChatMessage();
  const [modUser, setModUser] = useState("");
  const { toast } = useToast();

  const handleAssignMod = (e: React.FormEvent) => {
    e.preventDefault();
    assignModMut.mutate({ data: { username: modUser } }, {
      onSuccess: () => { setModUser(""); queryClient.invalidateQueries(); }
    });
  };

  const handleDeleteMsg = (id: number) => {
    deleteMsgMut.mutate({ id }, { onSuccess: () => queryClient.invalidateQueries() });
  };

  const handlePinMsg = (id: number, isPinned: boolean) => {
    pinMsgMut.mutate({ id, data: { isPinned } }, { onSuccess: () => queryClient.invalidateQueries() });
  };

  return (
    <div className="space-y-8">
      <Card className="p-6">
        <h3 className="text-xl font-bold mb-4 flex items-center gap-2"><MessageSquare className="w-5 h-5 text-primary"/> Chat Messages</h3>
        {chatState?.pinnedMessages && chatState.pinnedMessages.length > 0 && (
          <div className="mb-4 p-3 rounded-lg bg-primary/10 border border-primary/20">
            <p className="text-xs font-semibold text-primary mb-2">Pinned Messages</p>
            {chatState.pinnedMessages.map(msg => (
              <div key={`pin-${msg.id}`} className="flex items-center justify-between py-1">
                <div className="text-sm"><span className="font-bold text-primary mr-2">{msg.username}</span><span className="text-white">{msg.message}</span></div>
                <Button size="sm" variant="ghost" onClick={() => handlePinMsg(msg.id, false)} className="text-xs">Unpin</Button>
              </div>
            ))}
          </div>
        )}
        <div className="max-h-[400px] overflow-y-auto space-y-2">
          {chatState?.messages?.map(msg => (
            <div key={msg.id} className="flex items-center justify-between p-2 rounded-lg bg-black/40 border border-white/5 group">
              <div className="text-sm flex-1 min-w-0">
                <span className="text-[10px] text-muted-foreground mr-2">{formatDate(msg.createdAt)}</span>
                <span className="font-bold text-white mr-2">{msg.username}</span>
                <span className="text-gray-300 break-words">{msg.message}</span>
              </div>
              <div className="flex gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                <Button size="icon" variant="ghost" title="Pin" onClick={() => handlePinMsg(msg.id, true)} className="h-7 w-7"><Pin className="w-3 h-3"/></Button>
                <Button size="icon" variant="ghost" title="Delete" onClick={() => handleDeleteMsg(msg.id)} className="h-7 w-7 text-destructive"><Trash2 className="w-3 h-3"/></Button>
              </div>
            </div>
          ))}
          {(!chatState?.messages || chatState.messages.length === 0) && <p className="text-muted-foreground text-sm text-center py-4">No messages yet.</p>}
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <Card className="p-6">
          <h3 className="text-xl font-bold mb-6 flex items-center gap-2"><ShieldAlert className="w-5 h-5 text-orange-500"/> Blocked Users</h3>
          <div className="space-y-3">
            {blocked?.map(u => (
              <div key={u.id} className="flex items-center justify-between p-3 rounded-lg bg-black/40 border border-white/5">
                <div>
                  <p className="font-semibold text-white">{u.username}</p>
                  <p className="text-xs text-muted-foreground">Blocked by {u.blockedBy} on {formatDate(u.createdAt)}</p>
                </div>
                <Button size="sm" variant="outline" onClick={() => unblockMut.mutate({data: {username: u.username}}, {onSuccess: ()=>queryClient.invalidateQueries()})}>Unblock</Button>
              </div>
            ))}
            {blocked?.length === 0 && <p className="text-muted-foreground text-sm">No blocked users.</p>}
          </div>
        </Card>

        <Card className="p-6">
          <h3 className="text-xl font-bold mb-6 flex items-center gap-2"><ShieldAlert className="w-5 h-5 text-primary"/> Chat Moderators</h3>
          <form onSubmit={handleAssignMod} className="flex gap-2 mb-6">
            <Input placeholder="Enter username..." value={modUser} onChange={e=>setModUser(e.target.value)} required />
            <Button type="submit" disabled={assignModMut.isPending}>Assign</Button>
          </form>
          <div className="space-y-3">
            {chatMods?.map(m => (
              <div key={m.id} className="flex items-center justify-between p-3 rounded-lg bg-black/40 border border-white/5">
                <span className="font-semibold text-primary">{m.username}</span>
                <Button size="icon" variant="ghost" onClick={() => removeModMut.mutate({id: m.id}, {onSuccess: ()=>queryClient.invalidateQueries()})}><Trash2 className="w-4 h-4 text-destructive"/></Button>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

function SettingsTab() {
  const { toast } = useToast();
  const changePwMut = useChangeAdminPassword();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);

  const handleChangePassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      toast({ title: "Error", description: "Password baru dan konfirmasi tidak cocok.", variant: "destructive" });
      return;
    }
    if (newPassword.length < 6) {
      toast({ title: "Error", description: "Password baru minimal 6 karakter.", variant: "destructive" });
      return;
    }
    changePwMut.mutate({ data: { currentPassword, newPassword } }, {
      onSuccess: () => {
        toast({ title: "Berhasil!", description: "Password admin berhasil diubah." });
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
      },
      onError: (err: unknown) => {
        const apiErr = err as { data?: { error?: string } } | undefined;
        toast({ title: "Gagal", description: apiErr?.data?.error || "Gagal mengubah password.", variant: "destructive" });
      }
    });
  };

  return (
    <div className="max-w-lg space-y-6">
      <Card className="p-6">
        <h3 className="text-xl font-bold mb-6 flex items-center gap-2"><KeyRound className="w-5 h-5 text-primary" /> Ubah Password Admin</h3>
        <form onSubmit={handleChangePassword} className="space-y-4">
          <div>
            <Label className="mb-2 block text-sm">Password Saat Ini</Label>
            <div className="relative">
              <Input type={showCurrent ? "text" : "password"} value={currentPassword} onChange={e => setCurrentPassword(e.target.value)} required className="pr-10" />
              <button type="button" onClick={() => setShowCurrent(!showCurrent)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-white">
                {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
          <div>
            <Label className="mb-2 block text-sm">Password Baru</Label>
            <div className="relative">
              <Input type={showNew ? "text" : "password"} value={newPassword} onChange={e => setNewPassword(e.target.value)} required minLength={6} className="pr-10" />
              <button type="button" onClick={() => setShowNew(!showNew)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-white">
                {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
          <div>
            <Label className="mb-2 block text-sm">Konfirmasi Password Baru</Label>
            <Input type="password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} required minLength={6} />
          </div>
          <Button type="submit" className="w-full" disabled={changePwMut.isPending}>
            {changePwMut.isPending ? "Menyimpan..." : "Simpan Password Baru"}
          </Button>
        </form>
      </Card>
    </div>
  );
}

function HelpModal({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const baseUrl = window.location.origin;

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="Panduan Penggunaan">
      <div className="space-y-6 text-sm max-h-[70vh] overflow-y-auto pr-2">
        <div>
          <h4 className="font-bold text-white mb-3 text-base">Cara Menggunakan RealTime48</h4>
          <ol className="space-y-4 list-none">
            <li className="flex gap-3">
              <span className="shrink-0 w-7 h-7 rounded-full bg-primary/20 text-primary flex items-center justify-center font-bold text-xs">1</span>
              <div>
                <p className="font-semibold text-white">Akses Player sebagai Penonton</p>
                <p className="text-muted-foreground mt-1">Buka halaman utama di <span className="text-primary font-mono">{baseUrl}</span>. Masukkan token akses yang diberikan oleh admin, lalu klik "Access Stream". Atau, buka langsung link token yang diberikan admin (format: <span className="text-primary font-mono">{baseUrl}/?token=KODE</span>).</p>
              </div>
            </li>
            <li className="flex gap-3">
              <span className="shrink-0 w-7 h-7 rounded-full bg-primary/20 text-primary flex items-center justify-center font-bold text-xs">2</span>
              <div>
                <p className="font-semibold text-white">Membuat Token untuk Penonton</p>
                <p className="text-muted-foreground mt-1">Buka menu <strong>Token Manager</strong>, klik "Generate Tokens". Pilih durasi dan jumlah token. Gunakan tombol link (<ExternalLink className="w-3 h-3 inline" />) untuk menyalin link akses penonton.</p>
              </div>
            </li>
            <li className="flex gap-3">
              <span className="shrink-0 w-7 h-7 rounded-full bg-primary/20 text-primary flex items-center justify-center font-bold text-xs">3</span>
              <div>
                <p className="font-semibold text-white">Membuat Moderator</p>
                <p className="text-muted-foreground mt-1">Buka menu <strong>Mod Manager</strong>, klik "Add Moderator". Isi username dan password. Moderator dapat login untuk mengelola token dan membantu admin.</p>
              </div>
            </li>
            <li className="flex gap-3">
              <span className="shrink-0 w-7 h-7 rounded-full bg-primary/20 text-primary flex items-center justify-center font-bold text-xs">4</span>
              <div>
                <p className="font-semibold text-white">URL Panel Moderator</p>
                <p className="text-muted-foreground mt-1">Moderator dapat login di: <span className="text-primary font-mono">{baseUrl}/mod/login</span></p>
              </div>
            </li>
            <li className="flex gap-3">
              <span className="shrink-0 w-7 h-7 rounded-full bg-primary/20 text-primary flex items-center justify-center font-bold text-xs">5</span>
              <div>
                <p className="font-semibold text-white">Login Admin</p>
                <p className="text-muted-foreground mt-1">Admin login di: <span className="text-primary font-mono">{baseUrl}/panel/login</span>. Gunakan username dan password yang telah dikonfigurasi. Password dapat diubah melalui menu <strong>Settings</strong>.</p>
              </div>
            </li>
            <li className="flex gap-3">
              <span className="shrink-0 w-7 h-7 rounded-full bg-primary/20 text-primary flex items-center justify-center font-bold text-xs">6</span>
              <div>
                <p className="font-semibold text-white">Mengelola Show & Copy Pesan</p>
                <p className="text-muted-foreground mt-1">Buka <strong>Show Manager</strong> untuk membuat show, tambahkan link streaming, lalu gunakan "Copy Pesan" untuk menyalin template pesan lengkap ke clipboard.</p>
              </div>
            </li>
          </ol>
        </div>
      </div>
    </Dialog>
  );
}
