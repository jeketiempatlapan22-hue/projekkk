import React, { useState } from "react";
import { useLocation } from "wouter";
import { KeyRound, MessageSquare, Plus, Trash2, Copy, LogOut, Tv, RefreshCw, ExternalLink } from "lucide-react";
import { Card, Button, Badge, Dialog, Input, Select, Label } from "@/components/ui";
import { useToast } from "@/hooks/use-toast";
import { 
  useListModTokens, useCreateModToken, useDeleteModToken,
  useGetActiveShow, useCopyShowMessage,
  type TokenDurationType
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { LiveChat } from "@/components/chat/LiveChat";

export default function ModDashboard() {
  const [, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState("tokens");

  const handleLogout = () => {
    localStorage.removeItem("modToken");
    localStorage.removeItem("modUsername");
    setLocation("/mod/login");
  };

  const username = localStorage.getItem("modUsername") || "Moderator";

  return (
    <div className="min-h-screen bg-[#020611] text-white flex flex-col md:flex-row">
      {/* Sidebar */}
      <div className="w-full md:w-64 border-b md:border-r border-white/5 bg-black/40 backdrop-blur-xl flex flex-col z-10 relative">
        <div className="h-16 flex items-center px-6 border-b border-white/5 gap-3">
          <img src={`${import.meta.env.BASE_URL}images/logo.png`} alt="RealTime48" className="w-8 h-8 rounded-lg object-contain" />
          <h1 className="font-bold text-xl text-white">Mod<span className="text-accent">Panel</span></h1>
        </div>
        <nav className="flex-1 p-4 space-x-2 md:space-x-0 md:space-y-1 flex md:flex-col overflow-x-auto">
          {[
            { id: "tokens", label: "My Tokens", icon: KeyRound },
            { id: "sync", label: "Sync Show", icon: Tv },
            { id: "chat", label: "Chat Moderation", icon: MessageSquare },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all whitespace-nowrap ${activeTab === tab.id ? 'bg-accent/20 text-accent font-semibold' : 'text-muted-foreground hover:bg-white/5 hover:text-white'}`}
            >
              <tab.icon className="w-5 h-5" />
              {tab.label}
            </button>
          ))}
        </nav>
        <div className="p-4 border-t border-white/5 hidden md:block">
          <Button variant="outline" className="w-full" onClick={handleLogout}><LogOut className="w-4 h-4 mr-2"/> Logout</Button>
        </div>
      </div>

      {/* Main */}
      <div className="flex-1 flex flex-col relative z-10 h-screen overflow-hidden">
        <header className="h-16 border-b border-white/5 bg-black/20 flex items-center px-8">
          <h2 className="text-xl font-bold capitalize">{activeTab.replace("-", " ")}</h2>
        </header>
        <main className="flex-1 overflow-y-auto p-4 md:p-8">
          {activeTab === "tokens" && <ModTokensTab />}
          {activeTab === "sync" && <SyncShowTab />}
          {activeTab === "chat" && (
            <div className="max-w-2xl mx-auto h-[700px]">
              <LiveChat username={username} role="moderator" />
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

function SyncShowTab() {
  const { data: activeShow, refetch, isLoading } = useGetActiveShow();
  const { data: tokens } = useListModTokens();
  const consumeMut = useCopyShowMessage();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const getBaseUrl = () => window.location.origin;

  const latestToken = tokens && tokens.length > 0 ? tokens[tokens.length - 1] : null;

  const handleCopy = () => {
    if (!activeShow || !latestToken) return;

    const links = activeShow.links ?? [];
    const availUtama = links.filter(l => l.type === "utama" && !l.usedAt);
    const availCad2 = links.filter(l => l.type === "cadangan2" && !l.usedAt);
    const linkUtama = availUtama[0];
    const linkCad2 = availCad2[0];

    if (!linkUtama || !linkCad2) {
      toast({ title: "Error", description: "Tidak ada link streaming yang tersedia", variant: "destructive" });
      return;
    }

    const tokenUrl = `${getBaseUrl()}/?token=${latestToken.tokenCode}`;
    const year = activeShow.replayDate ? activeShow.replayDate.match(/\d{4}/)?.[0] || "2026" : "2026";

    const message = `Akses tanggal : ${activeShow.accessDate} jam : ${activeShow.accessTime} WIB

📢 AKSES LIVE STREAMING pada LINK UTAMA,LINK CADANGAN Dan REPLAY :

1️⃣ Link Utama: 🔗

${linkUtama.url}

2⃣ Link Cadangan 1 : 🔗

${tokenUrl}

3️⃣ Link Cadangan 2 : 🔗

${linkCad2.url}

🔗Replay ${year} : ${activeShow.replayLink || "-"}
🗝️ Sandi : ${latestToken.tokenCode}

⚠️ PENTING UNTUK DIPERHATIKAN:
1 Akun = 1 Device/browser : Jangan login di dua perangkat bersamaan.
Waktu Akses: Disarankan masuk website saat live sudah dimulai (Cek info terbaru di saluran).
Browser: Gunakan Chrome atau Opera untuk pengalaman terbaik.
Kendala Akses: Jika tombol masuk tidak berfungsi, mohon matikan AdBlock/DNS AdGuard.

Jika ada kendala, segera hubungi Admin. Selamat menonton! ✨.`;

    consumeMut.mutate({ id: activeShow.id, data: { linkUtamaId: linkUtama.id, linkCadangan2Id: linkCad2.id } }, {
      onSuccess: () => {
        navigator.clipboard.writeText(message);
        toast({ title: "Berhasil!", description: "Pesan berhasil disalin ke clipboard." });
        queryClient.invalidateQueries();
      },
      onError: () => {
        toast({ title: "Error", description: "Gagal mengonsumsi link. Coba lagi.", variant: "destructive" });
      }
    });
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex justify-between items-center">
        <p className="text-muted-foreground">Sinkronkan show aktif dan salin pesan terformat.</p>
        <Button variant="outline" onClick={() => refetch()} className="gap-2" disabled={isLoading}>
          <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`}/> Sync
        </Button>
      </div>

      {!activeShow ? (
        <Card className="p-8 text-center">
          <Tv className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
          <p className="text-muted-foreground">Tidak ada show aktif saat ini.</p>
          <p className="text-xs text-muted-foreground mt-2">Tekan Sync untuk memperbarui.</p>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="p-6 border-b border-white/5">
            <div className="flex items-center gap-3 mb-2">
              <h3 className="text-xl font-bold">{activeShow.name}</h3>
              <Badge variant="destructive" className="animate-pulse">Active</Badge>
            </div>
            <p className="text-sm text-muted-foreground">{activeShow.accessDate} • {activeShow.accessTime} WIB</p>
            {!latestToken && (
              <p className="text-sm text-orange-400 mt-2">Anda belum membuat token. Buat token terlebih dahulu di tab My Tokens.</p>
            )}
          </div>
          <div className="p-6 space-y-4">
            <div className="text-sm space-y-2">
              <div><span className="text-muted-foreground">Link Utama tersedia:</span> <span className="text-white">{activeShow.links?.filter(l => l.type === "utama" && !l.usedAt).length || 0}</span></div>
              <div><span className="text-muted-foreground">Link Cadangan 2 tersedia:</span> <span className="text-white">{activeShow.links?.filter(l => l.type === "cadangan2" && !l.usedAt).length || 0}</span></div>
              {latestToken && <div><span className="text-muted-foreground">Token Anda (Cadangan 1):</span> <span className="text-accent font-mono">{latestToken.tokenCode}</span></div>}
            </div>

            {latestToken && (() => {
              const links = activeShow.links ?? [];
              const linkUtama = links.filter(l => l.type === "utama" && !l.usedAt)[0];
              const linkCad2 = links.filter(l => l.type === "cadangan2" && !l.usedAt)[0];
              if (!linkUtama || !linkCad2) return null;
              const tokenUrl = `${getBaseUrl()}/?token=${latestToken.tokenCode}`;
              const year = activeShow.replayDate ? activeShow.replayDate.match(/\d{4}/)?.[0] || "2026" : "2026";
              return (
                <div className="bg-black/40 border border-white/10 rounded-xl p-4 text-xs whitespace-pre-wrap font-mono text-white/80 max-h-[300px] overflow-y-auto">
                  {`Akses tanggal : ${activeShow.accessDate} jam : ${activeShow.accessTime} WIB\n\n📢 AKSES LIVE STREAMING pada LINK UTAMA,LINK CADANGAN Dan REPLAY :\n\n1️⃣ Link Utama: 🔗\n\n${linkUtama.url}\n\n2⃣ Link Cadangan 1 : 🔗\n\n${tokenUrl}\n\n3️⃣ Link Cadangan 2 : 🔗\n\n${linkCad2.url}\n\n🔗Replay ${year} : ${activeShow.replayLink || "-"}\n🗝️ Sandi : ${latestToken.tokenCode}\n\n⚠️ PENTING UNTUK DIPERHATIKAN:\n1 Akun = 1 Device/browser : Jangan login di dua perangkat bersamaan.\nWaktu Akses: Disarankan masuk website saat live sudah dimulai (Cek info terbaru di saluran).\nBrowser: Gunakan Chrome atau Opera untuk pengalaman terbaik.\nKendala Akses: Jika tombol masuk tidak berfungsi, mohon matikan AdBlock/DNS AdGuard.\n\nJika ada kendala, segera hubungi Admin. Selamat menonton! ✨.`}
                </div>
              );
            })()}

            <Button
              className="w-full gap-2 bg-accent hover:bg-accent/90"
              disabled={!latestToken || consumeMut.isPending}
              onClick={handleCopy}
            >
              <Copy className="w-4 h-4"/> {consumeMut.isPending ? "Memproses..." : "Salin Pesan"}
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}

function ModTokensTab() {
  const { data: tokens } = useListModTokens();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const [createOpen, setCreateOpen] = useState(false);
  const createMut = useCreateModToken();
  const deleteMut = useDeleteModToken();

  const handleCreate = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    createMut.mutate({
      data: {
        durationType: fd.get("duration") as TokenDurationType,
        count: parseInt(fd.get("count") as string) || 1
      }
    }, {
      onSuccess: () => { setCreateOpen(false); queryClient.invalidateQueries(); }
    });
  };

  const [linkDialogOpen, setLinkDialogOpen] = useState(false);
  const [linkDialogUrl, setLinkDialogUrl] = useState("");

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
        <p className="text-muted-foreground">Manage your generated access tokens.</p>
        <Button onClick={() => setCreateOpen(true)} className="gap-2 bg-accent hover:bg-accent/90"><Plus className="w-4 h-4"/> Generate Tokens</Button>
      </div>

      <Card className="overflow-hidden border-white/5">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-white/5 border-b border-white/10 text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-6 py-4">Token Code</th>
                <th className="px-6 py-4">Duration</th>
                <th className="px-6 py-4">Device Bound</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {tokens?.map(t => (
                <tr key={t.id} className="hover:bg-white/5">
                  <td className="px-6 py-4 font-mono font-medium text-accent">{t.tokenCode}</td>
                  <td className="px-6 py-4 uppercase text-[10px]"><Badge variant="outline">{t.durationType}</Badge></td>
                  <td className="px-6 py-4 text-xs text-muted-foreground">{t.deviceId ? "Yes" : "No"}</td>
                  <td className="px-6 py-4 text-right space-x-2">
                    <Button variant="ghost" size="icon" title="Copy Link" onClick={() => openLinkDialog(t.accessUrl)}><ExternalLink className="w-4 h-4"/></Button>
                    <Button variant="ghost" size="icon" onClick={() => deleteMut.mutate({id: t.id}, {onSuccess: ()=>queryClient.invalidateQueries()})}><Trash2 className="w-4 h-4 text-destructive"/></Button>
                  </td>
                </tr>
              ))}
              {tokens?.length === 0 && <tr><td colSpan={4} className="px-6 py-8 text-center text-muted-foreground">You haven't generated any tokens yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </Card>

      <Dialog open={createOpen} onOpenChange={setCreateOpen} title="Generate Individual Tokens">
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
          <Button type="submit" className="w-full bg-accent hover:bg-accent/90" disabled={createMut.isPending}>Generate</Button>
        </form>
      </Dialog>

      <Dialog open={linkDialogOpen} onOpenChange={setLinkDialogOpen} title="Link Akses Penonton">
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">Link di bawah ini dapat langsung dibuka oleh penonton untuk masuk ke player tanpa mengetik token secara manual.</p>
          <div className="p-3 rounded-lg bg-black/40 border border-white/10 font-mono text-sm text-accent break-all select-all">
            {linkDialogUrl}
          </div>
          <Button className="w-full gap-2" onClick={handleCopyLink}>
            <Copy className="w-4 h-4" /> Salin Link
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
