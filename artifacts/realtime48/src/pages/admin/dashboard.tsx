import React, { useState } from "react";
import { Link, useLocation } from "wouter";
import { 
  Users, KeyRound, PlaySquare, MessageSquare, Settings, Copy, 
  Trash2, Plus, Ban, RotateCcw, Power, ShieldAlert, Pin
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
  type StreamLinkLinkType, type TokenDurationType
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";

export default function AdminDashboard() {
  const [location, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState("playlists");
  const { toast } = useToast();
  const queryClient = useQueryClient();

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
            { id: "tokens", label: "Show Manager", icon: KeyRound },
            { id: "moderators", label: "Mod Manager", icon: Users },
            { id: "chat", label: "Chat Manager", icon: MessageSquare },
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
          <LiveStatusToggle />
        </header>
        <main className="flex-1 overflow-y-auto p-8">
          {activeTab === "playlists" && <PlaylistsTab />}
          {activeTab === "tokens" && <TokensTab />}
          {activeTab === "moderators" && <ModeratorsTab />}
          {activeTab === "chat" && <ChatTab />}
        </main>
      </div>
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

// TOKENS
function TokensTab() {
  const { data: tokens } = useListTokens();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const [createOpen, setCreateOpen] = useState(false);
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

  const copyUrl = (url: string) => {
    navigator.clipboard.writeText(url);
    toast({ title: "Copied!", description: "Access URL copied to clipboard." });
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
                    <Button variant="ghost" size="icon" title="Copy URL" onClick={() => copyUrl(t.accessUrl)}><Copy className="w-4 h-4"/></Button>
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
    </div>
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
