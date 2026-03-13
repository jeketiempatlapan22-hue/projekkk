import React, { useState } from "react";
import { useLocation } from "wouter";
import { useModLogin } from "@workspace/api-client-react";
import { Card, Button, Input, Label } from "@/components/ui";
import { ShieldCheck } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { motion } from "framer-motion";

export default function ModLogin() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const loginMutation = useModLogin();

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    loginMutation.mutate({ data: { username, password } }, {
      onSuccess: (res) => {
        localStorage.setItem("modToken", res.token);
        localStorage.setItem("modUsername", res.username);
        toast({ title: `Welcome, ${res.username}` });
        setLocation("/mod");
      },
      onError: () => {
        toast({ title: "Login failed", description: "Invalid moderator credentials.", variant: "destructive" });
      }
    });
  };

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden bg-[#020611]">
      <div className="absolute inset-0 bg-accent/5 pointer-events-none mix-blend-screen" />
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="relative z-10 w-full max-w-md p-4">
        <Card className="p-8 border-accent/20">
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-accent/20 text-accent rounded-full flex items-center justify-center mx-auto mb-4">
              <ShieldCheck className="w-8 h-8" />
            </div>
            <h1 className="text-3xl font-bold text-white">Moderator Access</h1>
            <p className="text-muted-foreground mt-2">Manage streams and chat</p>
          </div>
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <Label className="mb-2 block">Username</Label>
              <Input value={username} onChange={e=>setUsername(e.target.value)} required autoFocus className="focus:border-accent focus:ring-accent" />
            </div>
            <div>
              <Label className="mb-2 block">Password</Label>
              <Input type="password" value={password} onChange={e=>setPassword(e.target.value)} required className="focus:border-accent focus:ring-accent" />
            </div>
            <Button type="submit" className="w-full h-12 mt-4 bg-accent hover:bg-accent/90" disabled={loginMutation.isPending}>
              {loginMutation.isPending ? "Authenticating..." : "Login"}
            </Button>
          </form>
        </Card>
      </motion.div>
    </div>
  );
}
