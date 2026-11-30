"use client";

import { useMemo, useState } from "react";
import {
  Clock,
  ExternalLink,
  Film,
  Play,
  PlayCircle,
  Sparkles,
  X,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  TUTORIAL_CATEGORIES,
  TUTORIAL_VIDEOS,
  resolveTutorialMedia,
} from "@/constants/tutorials";

export default function TutorialSection({
  role = "all",
  videos = TUTORIAL_VIDEOS,
  title = "Tutorials",
}) {
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [activeVideoId, setActiveVideoId] = useState(null);

  const audienceVideos = useMemo(() => {
    return videos.filter((v) => {
      if (!String(v?.source || "").trim()) return false;
      if (role === "all" || v.audience === "all") return true;
      return v.audience === role;
    });
  }, [videos, role]);

  const availableCategories = useMemo(() => {
    const used = new Set(audienceVideos.map((v) => v.category));
    return TUTORIAL_CATEGORIES.filter((cat) => cat === "All" || used.has(cat));
  }, [audienceVideos]);

  const filteredVideos = useMemo(() => {
    if (selectedCategory === "All") return audienceVideos;
    return audienceVideos.filter((v) => v.category === selectedCategory);
  }, [audienceVideos, selectedCategory]);

  const activeVideo = filteredVideos.find((v) => v.id === activeVideoId) || null;
  const activeMedia = activeVideo ? resolveTutorialMedia(activeVideo) : null;

  if (audienceVideos.length === 0) return null;

  return (
    <section className="bg-white dark:bg-zinc-900 rounded-md border border-border/50 p-4 sm:p-5 space-y-3.5">
      {/* Compact Header + Filter Pills */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-center gap-2">
          <div className="size-8 rounded-md bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <PlayCircle className="size-4.5" />
          </div>
          <h2 className="text-sm sm:text-base font-bold text-foreground tracking-tight">
            {title}
          </h2>
        </div>

        {availableCategories.length > 2 && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 no-scrollbar">
            {availableCategories.map((category) => {
              const isActive = selectedCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => setSelectedCategory(category)}
                  className={cn(
                    "h-7.5 px-2.5 rounded-md text-[11px] font-semibold whitespace-nowrap transition-all cursor-pointer shrink-0 border",
                    isActive
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-slate-50/80 dark:bg-zinc-800/70 text-muted-foreground border-border/60 hover:text-foreground"
                  )}
                >
                  {category}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Horizontal Reel Strip (9:16 vertical cards) */}
      <div className="flex gap-3 overflow-x-auto snap-x snap-mandatory pb-1 -mx-1 px-1">
        {filteredVideos.map((video, idx) => {
          const media = resolveTutorialMedia(video);
          return (
            <button
              key={video.id}
              type="button"
              onClick={() => setActiveVideoId(video.id)}
              className="group relative text-left w-[142px] sm:w-[164px] aspect-[9/16] shrink-0 snap-start rounded-md border border-border/60 bg-gradient-to-br from-primary/90 via-primary to-orange-600 overflow-hidden cursor-pointer hover:border-primary transition-all shadow-2xs"
            >
              {media.thumbnailUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={media.thumbnailUrl}
                  alt={video.title}
                  loading="lazy"
                  className="size-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                />
              ) : (
                <div className="size-full flex flex-col items-center justify-center p-3 text-white/90">
                  <Film className="size-6 text-white/75 mb-1" />
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-white/80">
                    Reel 0{idx + 1}
                  </span>
                </div>
              )}

              {/* Bottom gradient + Title */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent flex flex-col justify-between p-2.5">
                <div className="flex justify-end">
                  {video.duration && (
                    <span className="px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-black/65 text-white flex items-center gap-1">
                      <Clock className="size-2.5" />
                      {video.duration}
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-center">
                  <div className="size-10 rounded-full bg-white/95 text-primary shadow-md flex items-center justify-center group-hover:scale-110 transition-transform">
                    <Play className="size-4.5 fill-primary ml-0.5" />
                  </div>
                </div>

                <p className="text-xs font-semibold text-white line-clamp-2 leading-snug">
                  {video.title}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Fullscreen Reel Player Modal */}
      <Dialog
        open={Boolean(activeVideo)}
        onOpenChange={(open) => {
          if (!open) setActiveVideoId(null);
        }}
      >
        <DialogContent
          showCloseButton={false}
          className={cn(
            "p-0 overflow-hidden bg-black border-0 ring-0 gap-0",
            activeMedia?.isReel
              ? "fixed inset-0 top-0 left-0 translate-x-0 translate-y-0 w-screen h-[100dvh] max-w-none rounded-none sm:inset-auto sm:top-1/2 sm:left-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2 sm:h-[92dvh] sm:w-auto sm:aspect-[9/16] sm:max-w-[460px] sm:rounded-xl"
              : "w-[94vw] sm:max-w-3xl rounded-md"
          )}
        >
          <DialogTitle className="sr-only">
            {activeVideo?.title || "Tutorial Video"}
          </DialogTitle>

          {/* Floating Close Pill */}
          <button
            type="button"
            onClick={() => setActiveVideoId(null)}
            aria-label="Close tutorial"
            className="absolute top-[calc(env(safe-area-inset-top,0px)+0.85rem)] left-1/2 -translate-x-1/2 sm:left-auto sm:translate-x-0 sm:right-3 z-50 h-8 px-3 sm:w-8 sm:px-0 rounded-full bg-black/55 hover:bg-black/80 text-white border border-white/20 backdrop-blur-md flex items-center justify-center gap-1 text-xs font-semibold cursor-pointer transition-colors"
          >
            <X className="size-4" />
            <span className="sm:hidden">Close</span>
          </button>

          {activeVideo && activeMedia && (
            <div
              className={cn(
                "relative w-full bg-black flex items-center justify-center",
                activeMedia.isReel ? "h-full w-full" : "aspect-video"
              )}
            >
              {activeMedia.hasMedia && activeMedia.provider === "youtube" ? (
                <iframe
                  src={activeMedia.embedUrl}
                  title={activeVideo.title}
                  className="size-full border-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                />
              ) : activeMedia.hasMedia && activeMedia.provider === "s3" ? (
                <video
                  key={activeMedia.videoUrl}
                  src={activeMedia.videoUrl}
                  poster={activeMedia.thumbnailUrl || undefined}
                  controls
                  autoPlay
                  playsInline
                  className="size-full object-contain bg-black"
                />
              ) : activeMedia.hasMedia && activeMedia.provider === "instagram" ? (
                <div className="text-center p-6 space-y-3 text-white">
                  <Sparkles className="size-8 mx-auto text-primary" />
                  <p className="text-xs font-semibold">Watch on Instagram</p>
                  <Button asChild size="sm" className="rounded-md gap-1.5">
                    <a
                      href={activeMedia.externalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <span>Open Reel</span>
                      <ExternalLink className="size-3.5" />
                    </a>
                  </Button>
                </div>
              ) : (
                <div className="text-center p-6 space-y-2 text-zinc-300">
                  <PlayCircle className="size-9 mx-auto text-primary" />
                  <p className="text-xs font-semibold text-white">Coming soon</p>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
