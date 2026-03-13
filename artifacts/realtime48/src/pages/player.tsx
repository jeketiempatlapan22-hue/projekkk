import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { LogOut, CheckCircle2 } from "lucide-react";
import { Button, Input, Card, Badge } from "@/components/ui";
import { useToast } from "@/hooks/use-toast";
import { VideoPlayer } from "@/components/player/VideoPlayer";
import { LiveChat } from "@/components/chat/LiveChat";
import { useDeviceSession } from "@/hooks/use-device-session";
import { 
  useGetPlayerPlaylists, 
  useValidateToken, 
  useCheckChatModerator,
  getGetPlayerPlaylistsQueryKey,
  getCheckChatModeratorQueryKey,
  type StreamLink 
} from "@workspace/api-client-react";

export default function PlayerPage() {
  const { toast } = useToast();
  const deviceId = useDeviceSession();
  const [tokenInput, setTokenInput] = useState("");
  const [activeSession, setActiveSession] = useState<{ token: string, username: string } | null>(() => {
    const savedToken = sessionStorage.getItem("realtime48_activeToken");
    const savedUser = sessionStorage.getItem("realtime48_username");
    const savedSession = sessionStorage.getItem("realtime48_sessionId");
    return savedToken && savedUser && savedSession ? { token: savedToken, username: savedUser } : null;
  });

  const [activePlaylistId, setActivePlaylistId] = useState<number | null>(null);
  const [activeLink, setActiveLink] = useState<StreamLink | null>(null);
  const [displayName, setDisplayName] = useState<string | null>(() => {
    return sessionStorage.getItem("realtime48_displayName");
  });

  const { data: playlists } = useGetPlayerPlaylists({ query: { queryKey: getGetPlayerPlaylistsQueryKey(), enabled: !!activeSession } });
  const validateMutation = useValidateToken();
  const viewerUsername = activeSession?.username ?? "_";
  const { data: modCheck } = useCheckChatModerator(viewerUsername, { query: { queryKey: getCheckChatModeratorQueryKey(viewerUsername), enabled: !!activeSession } });
  const chatRole = modCheck?.isModerator ? "moderator" : "viewer";

  const doValidate = (code: string) => {
    validateMutation.mutate({ data: { tokenCode: code, deviceId } }, {
      onSuccess: (res) => {
        sessionStorage.setItem("realtime48_activeToken", code);
        sessionStorage.setItem("realtime48_username", res.username);
        sessionStorage.setItem("realtime48_sessionId", res.sessionId);
        setActiveSession({ token: code, username: res.username });
        toast({ title: "Access Granted", description: "Welcome to RealTime48" });
      },
      onError: (err: unknown) => {
        const apiErr = err as { data?: { error?: string } } | undefined;
        toast({ 
          title: "Access Denied", 
          description: apiErr?.data?.error || "Invalid or in-use token.", 
          variant: "destructive" 
        });
      }
    });
  };

  useEffect(() => {
    if (activeSession) return;
    const params = new URLSearchParams(window.location.search);
    const urlToken = params.get("token");
    if (urlToken) {
      doValidate(urlToken);
      const url = new URL(window.location.href);
      url.searchParams.delete("token");
      window.history.replaceState({}, "", url.toString());
    }
  }, []);

  const handleValidate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tokenInput.trim()) return;
    doValidate(tokenInput.trim());
  };

  const handleLogout = () => {
    const activeToken = sessionStorage.getItem("realtime48_activeToken");
    if (activeToken) {
      const body = JSON.stringify({ tokenCode: activeToken, deviceId });
      const blob = new Blob([body], { type: "application/json" });
      navigator.sendBeacon("/api/access/release", blob);
    }
    sessionStorage.removeItem("realtime48_activeToken");
    sessionStorage.removeItem("realtime48_username");
    sessionStorage.removeItem("realtime48_sessionId");
    sessionStorage.removeItem("realtime48_displayName");
    setActiveSession(null);
    setDisplayName(null);
  };

  if (!activeSession) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
        {/* Background Image injected via CSS variable/img tag if needed, but we use global body background */}
        <img src={`${import.meta.env.BASE_URL}images/hero-bg.png`} className="absolute inset-0 w-full h-full object-cover opacity-30 pointer-events-none mix-blend-screen" alt="Background" />
        
        <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md relative z-10">
          <Card className="p-8 border-primary/20 shadow-[0_0_50px_rgba(0,229,255,0.1)]">
            <div className="text-center mb-8">
              <img src={`${import.meta.env.BASE_URL}images/logo.png`} alt="RealTime48" className="w-20 h-20 mx-auto mb-4 rounded-2xl object-contain" />
              <h1 className="text-4xl font-bold text-white mb-2">RealTime<span className="text-primary">48</span></h1>
              <p className="text-muted-foreground">Enter your access token to join the stream</p>
            </div>

            <form onSubmit={handleValidate} className="space-y-4">
              <Input 
                placeholder="Paste your token here..." 
                value={tokenInput} 
                onChange={(e) => setTokenInput(e.target.value)}
                className="text-center text-lg tracking-widest"
                autoFocus
              />
              <Button type="submit" className="w-full h-12 text-lg" disabled={validateMutation.isPending}>
                {validateMutation.isPending ? "Verifying..." : "Access Stream"}
              </Button>
            </form>
          </Card>
        </motion.div>
      </div>
    );
  }

  // Find current playlist to display links
  const activePlaylist = playlists?.find(p => p.id === activePlaylistId) || playlists?.[0];

  return (
    <div className="min-h-screen flex flex-col relative">
      <img src={`${import.meta.env.BASE_URL}images/hero-bg.png`} className="fixed inset-0 w-full h-full object-cover opacity-10 pointer-events-none mix-blend-screen" alt="Background" />
      
      <header className="h-16 border-b border-white/5 bg-black/40 backdrop-blur-xl z-10 flex items-center justify-between px-6">
        <h1 className="text-xl font-bold text-white flex items-center gap-2">
          <img src={`${import.meta.env.BASE_URL}images/logo.png`} alt="RealTime48" className="w-8 h-8 rounded-lg object-contain" />
          RealTime<span className="text-primary">48</span>
        </h1>
        <div className="flex items-center gap-4">
          <div className="hidden md:flex items-center gap-2 text-sm text-muted-foreground bg-white/5 px-3 py-1.5 rounded-full border border-white/5">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            Connected as <strong className="text-white">{displayName || activeSession.username}</strong>
          </div>
          <Button variant="ghost" size="sm" onClick={handleLogout} className="text-muted-foreground hover:text-white">
            <LogOut className="w-4 h-4 mr-2" /> Leave
          </Button>
        </div>
      </header>

      <main className="flex-1 max-w-[1800px] w-full mx-auto p-4 md:p-6 grid grid-cols-1 lg:grid-cols-4 gap-6 z-10">
        <div className="lg:col-span-3 flex flex-col space-y-6">
          <VideoPlayer link={activeLink || activePlaylist?.links?.[0] || null} />
          
          <div className="glass-panel p-6 rounded-2xl">
            <h2 className="text-xl font-bold mb-4">Playlists</h2>
            <div className="flex flex-wrap gap-2 mb-6">
              {playlists?.map(p => (
                <Button 
                  key={p.id} 
                  variant={(activePlaylistId === p.id || (!activePlaylistId && p.id === activePlaylist?.id)) ? "default" : "outline"}
                  onClick={() => { setActivePlaylistId(p.id); setActiveLink(p.links[0] || null); }}
                >
                  {p.title}
                  {p.isLive && <Badge variant="destructive" className="ml-2 px-1 py-0 text-[10px] animate-pulse">LIVE</Badge>}
                </Button>
              ))}
              {playlists?.length === 0 && <p className="text-muted-foreground text-sm">No playlists available.</p>}
            </div>

            {activePlaylist && activePlaylist.links.length > 0 && (
              <div>
                <h3 className="text-sm font-semibold text-muted-foreground mb-3 uppercase tracking-wider">Available Streams</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {activePlaylist.links.map((link, idx) => (
                    <button
                      key={link.id}
                      onClick={() => setActiveLink(link)}
                      className={`p-3 rounded-xl border text-left transition-all ${activeLink?.id === link.id || (!activeLink && idx===0) ? 'bg-primary/20 border-primary text-white shadow-[0_0_15px_rgba(0,229,255,0.1)]' : 'bg-black/40 border-white/10 text-muted-foreground hover:bg-white/5 hover:text-white'}`}
                    >
                      <div className="font-semibold text-sm capitalize">{link.linkType}</div>
                      <div className="text-xs opacity-60 truncate mt-1">Source {idx + 1}</div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-1">
          <LiveChat username={activeSession.username} role={chatRole} onDisplayNameSet={(name) => setDisplayName(name)} />
        </div>
      </main>
    </div>
  );
}
