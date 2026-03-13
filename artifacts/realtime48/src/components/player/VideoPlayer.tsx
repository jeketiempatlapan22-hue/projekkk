import React from "react";
import ReactPlayer from "react-player";
import { PlayCircle } from "lucide-react";
import type { StreamLink } from "@workspace/api-client-react";

interface VideoPlayerProps {
  link: StreamLink | null;
}

export function VideoPlayer({ link }: VideoPlayerProps) {
  if (!link) {
    return (
      <div className="aspect-video w-full rounded-2xl border border-white/10 bg-black/60 backdrop-blur-md flex flex-col items-center justify-center text-muted-foreground shadow-2xl relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-t from-primary/5 to-transparent pointer-events-none" />
        <PlayCircle className="w-16 h-16 mb-4 opacity-50" />
        <p className="text-lg font-medium">Select a stream to start watching</p>
      </div>
    );
  }

  return (
    <div className="aspect-video w-full rounded-2xl overflow-hidden bg-black shadow-[0_0_40px_rgba(0,0,0,0.5)] border border-white/5 relative group">
      {/* Cinematic glow effect behind player */}
      <div className="absolute -inset-4 bg-primary/20 opacity-0 group-hover:opacity-100 blur-3xl transition-opacity duration-1000 -z-10" />
      
      {link.linkType === "cloudflare" || link.linkType === "slug" ? (
        <iframe
          src={link.url}
          className="w-full h-full border-0"
          allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture;"
          allowFullScreen
        />
      ) : (
        <ReactPlayer
          url={link.url}
          width="100%"
          height="100%"
          controls
          playing
          config={{
            file: {
              attributes: {
                style: { width: "100%", height: "100%", objectFit: "contain" }
              }
            }
          }}
        />
      )}
    </div>
  );
}
