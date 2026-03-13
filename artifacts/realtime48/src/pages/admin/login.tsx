import React, { useState } from "react";
import { useLocation } from "wouter";
import { useAdminLogin } from "@workspace/api-client-react";
import { Card, Button, Input, Label } from "@/components/ui";
import { Lock } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { motion } from "framer-motion";

export default function AdminLogin() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const loginMutation = useAdminLogin();

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    loginMutation.mutate({ data: { username, password } }, {
      onSuccess: (res) => {
        localStorage.setItem("adminToken", res.token);
        toast({ title: "Welcome back, Admin" });
        setLocation("/panel");
      },
      onError: () => {
        toast({ title: "Login failed", description: "Invalid credentials.", variant: "destructive" });
      }
    });
  };

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden bg-[#020611]">
      <div className="absolute inset-0 bg-primary/5 pointer-events-none mix-blend-screen" />
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="relative z-10 w-full max-w-md p-4">
        <Card className="p-8">
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-primary/20 text-primary rounded-full flex items-center justify-center mx-auto mb-4">
              <Lock className="w-8 h-8" />
            </div>
            <h1 className="text-3xl font-bold text-white">Admin Access</h1>
            <p className="text-muted-foreground mt-2">RealTime48 Control Panel</p>
          </div>
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <Label className="mb-2 block">Username</Label>
              <Input value={username} onChange={e=>setUsername(e.target.value)} required autoFocus />
            </div>
            <div>
              <Label className="mb-2 block">Password</Label>
              <Input type="password" value={password} onChange={e=>setPassword(e.target.value)} required />
            </div>
            <Button type="submit" className="w-full h-12 mt-4" disabled={loginMutation.isPending}>
              {loginMutation.isPending ? "Authenticating..." : "Login"}
            </Button>
          </form>
        </Card>
      </motion.div>
    </div>
  );
}
