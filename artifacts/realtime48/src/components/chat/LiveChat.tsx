import React, { useState, useRef, useEffect } from "react";
import { Send, Pin, Trash2, ShieldBan } from "lucide-react";
import { formatTimeOnly } from "@/lib/utils";
import { 
  useGetChatMessages, 
  useSendChatMessage, 
  useDeleteChatMessage, 
  usePinChatMessage, 
  useBlockChatUser 
} from "@workspace/api-client-react";
import { useChatWebsocket } from "@/hooks/use-websocket";
import { Button, Input, Badge } from "@/components/ui";
import { useToast } from "@/hooks/use-toast";

interface LiveChatProps {
  username: string;
  isModOrAdmin?: boolean;
}

export function LiveChat({ username, isModOrAdmin = false }: LiveChatProps) {
  const [message, setMessage] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  
  // Enable websocket live updates
  useChatWebsocket();

  const { data: chatState, isLoading } = useGetChatMessages();
  const sendMutation = useSendChatMessage();
  const deleteMutation = useDeleteChatMessage();
  const pinMutation = usePinChatMessage();
  const blockMutation = useBlockChatUser();

  // Auto-scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [chatState?.messages]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    
    sendMutation.mutate({
      data: { username, message: message.trim() }
    }, {
      onSuccess: () => setMessage(""),
      onError: () => toast({ title: "Failed to send", description: "You might be blocked.", variant: "destructive" })
    });
  };

  const handleDelete = (id: number) => {
    deleteMutation.mutate({ id });
  };

  const handlePin = (id: number, isPinned: boolean) => {
    pinMutation.mutate({ id, data: { isPinned } });
  };

  const handleBlock = (targetUsername: string) => {
    if (confirm(`Block ${targetUsername}?`)) {
      blockMutation.mutate({ data: { username: targetUsername, blockedBy: username } });
    }
  };

  return (
    <div className="flex flex-col h-[600px] lg:h-full max-h-[800px] glass-panel rounded-2xl overflow-hidden">
      <div className="p-4 border-b border-white/5 bg-black/20 flex items-center justify-between">
        <h3 className="font-bold text-white flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          Live Chat Global
        </h3>
        <Badge variant="outline" className="text-xs text-muted-foreground">{chatState?.messages?.length || 0} msgs</Badge>
      </div>

      {/* Pinned Messages */}
      {chatState?.pinnedMessages && chatState.pinnedMessages.length > 0 && (
        <div className="bg-primary/10 border-b border-primary/20 p-3 space-y-2">
          {chatState.pinnedMessages.map(msg => (
            <div key={`pin-${msg.id}`} className="flex items-start gap-2 text-sm">
              <Pin className="w-4 h-4 text-primary shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold text-primary mr-2">{msg.username}</span>
                <span className="text-white break-words">{msg.message}</span>
              </div>
              {isModOrAdmin && (
                <button onClick={() => handlePin(msg.id, false)} className="ml-auto text-muted-foreground hover:text-white">
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Chat Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4">
        {isLoading ? (
          <div className="text-center text-muted-foreground text-sm py-10">Loading chat...</div>
        ) : chatState?.messages?.length === 0 ? (
          <div className="text-center text-muted-foreground text-sm py-10">Be the first to chat!</div>
        ) : (
          chatState?.messages?.map(msg => (
            <div key={msg.id} className="group relative pr-12">
              <div className="flex items-baseline gap-2">
                <span className="text-[10px] text-muted-foreground mt-1 shrink-0">{formatTimeOnly(msg.createdAt)}</span>
                <div className="text-sm">
                  <span className="font-bold text-white mr-2">{msg.username}</span>
                  <span className="text-gray-300 break-words">{msg.message}</span>
                </div>
              </div>
              
              {/* Mod Actions */}
              {isModOrAdmin && (
                <div className="absolute right-0 top-0 opacity-0 group-hover:opacity-100 flex gap-1 bg-black/50 rounded-md p-1 backdrop-blur-sm transition-opacity">
                  <button title="Pin" onClick={() => handlePin(msg.id, true)} className="p-1 text-muted-foreground hover:text-primary"><Pin className="w-3 h-3"/></button>
                  <button title="Delete" onClick={() => handleDelete(msg.id)} className="p-1 text-muted-foreground hover:text-destructive"><Trash2 className="w-3 h-3"/></button>
                  <button title="Block User" onClick={() => handleBlock(msg.username)} className="p-1 text-muted-foreground hover:text-orange-500"><ShieldBan className="w-3 h-3"/></button>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Input Area */}
      <div className="p-4 border-t border-white/5 bg-black/20">
        <form onSubmit={handleSend} className="flex gap-2">
          <Input 
            value={message} 
            onChange={e => setMessage(e.target.value)} 
            placeholder="Send a message..." 
            className="flex-1 bg-black/50"
            disabled={sendMutation.isPending}
            maxLength={200}
          />
          <Button type="submit" size="icon" disabled={!message.trim() || sendMutation.isPending}>
            <Send className="w-4 h-4" />
          </Button>
        </form>
      </div>
    </div>
  );
}

// Need to import X for the pin removal
import { X } from "lucide-react";
