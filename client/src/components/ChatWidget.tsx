import { useState, useRef, useEffect, useCallback } from "react";
import { MessageCircle, X, Send, Bot, Loader2, Mic, MicOff, Volume2, VolumeX } from "lucide-react";
import { useChat, PaywallError } from "@/hooks/use-chat";
import { usePaywall } from "@/hooks/use-paywall";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AnimatePresence, motion } from "framer-motion";

// Initialize speech recognition immediately at module level for fastest startup
const SpeechRecognitionAPI =
  typeof window !== "undefined"
    ? (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    : null;

export function ChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<{ role: "user" | "ai"; content: string }[]>([
    {
      role: "ai",
      content:
        "Hi! I'm AroMi, your AI Health & Wellness Coach. Tell me about any health issues or wellness goals — or tap the 🎙️ mic to speak!",
    },
  ]);
  const [input, setInput] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const { mutate: sendMessage, isPending } = useChat();
  const { triggerPaywall } = usePaywall();
  const scrollRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Create recognition instance once — lazy init via ref
  const recognitionRef = useRef<any>(
    SpeechRecognitionAPI
      ? (() => {
          const r = new SpeechRecognitionAPI();
          r.continuous = false;
          r.interimResults = false;
          r.lang = "en-US";
          r.maxAlternatives = 1;
          return r;
        })()
      : null
  );

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const stopAudio = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
  }, []);

  const dispatchMessage = useCallback(
    (text: string) => {
      if (!text.trim() || isPending) return;
      const userMessage = text.trim();
      setInput("");
      stopAudio();
      setMessages((prev) => [...prev, { role: "user", content: userMessage }]);

      sendMessage(
        { message: userMessage },
        {
          onSuccess: (data) => {
            setMessages((prev) => [...prev, { role: "ai", content: data.reply }]);
            if (data.audioUrl && !isMuted) {
              if (!audioRef.current) audioRef.current = new Audio();
              audioRef.current.src = data.audioUrl;
              audioRef.current.play().catch(console.error);
            }
          },
          onError: (err: any) => {
            if (err instanceof PaywallError) {
              triggerPaywall(err.feature, err.used, () => dispatchMessage(userMessage));
              return;
            }
            setMessages((prev) => [
              ...prev,
              {
                role: "ai",
                content: "Sorry, I'm having trouble connecting right now. Please try again.",
              },
            ]);
          },
        }
      );
    },
    [isPending, isMuted, sendMessage, stopAudio, triggerPaywall]
  );

  // Wire up recognition handlers once
  useEffect(() => {
    const rec = recognitionRef.current;
    if (!rec) return;

    rec.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setIsListening(false);
      dispatchMessage(transcript);
    };
    rec.onerror = () => setIsListening(false);
    rec.onend = () => setIsListening(false);
  }, [dispatchMessage]);

  const toggleListening = () => {
    const rec = recognitionRef.current;
    if (!rec) return;
    if (isListening) {
      rec.stop();
    } else {
      try {
        rec.start();
        setIsListening(true);
      } catch {
        setIsListening(false);
      }
    }
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    dispatchMessage(input);
  };

  return (
    <>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="fixed bottom-24 right-4 sm:right-8 w-[350px] h-[500px] glass-card z-50 flex flex-col overflow-hidden border border-white/50 shadow-2xl"
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-primary to-secondary p-4 flex justify-between items-center text-white">
              <div className="flex items-center gap-2">
                <Bot className="w-6 h-6" />
                <span className="font-display font-semibold">AroMi AI Coach</span>
              </div>
              <div className="flex items-center gap-1">
                {/* Stop / Mute toggle */}
                <button
                  onClick={() => {
                    stopAudio();
                    setIsMuted((m) => !m);
                  }}
                  className="hover:bg-white/20 p-1.5 rounded-full transition-colors"
                  title={isMuted ? "Unmute voice" : "Mute & stop voice"}
                >
                  {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>
                <button
                  onClick={() => setIsOpen(false)}
                  className="hover:bg-white/20 p-1.5 rounded-full transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Messages */}
            <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4 bg-white/40">
              {messages.map((msg, i) => (
                <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                  <div
                    className={`max-w-[80%] rounded-2xl px-4 py-2 shadow-sm ${
                      msg.role === "user"
                        ? "bg-primary text-primary-foreground rounded-br-sm"
                        : "glass bg-white/80 text-foreground border border-white/60 rounded-bl-sm"
                    }`}
                  >
                    <p className="text-sm leading-relaxed">{msg.content}</p>
                  </div>
                </div>
              ))}
              {isPending && (
                <div className="flex justify-start">
                  <div className="glass bg-white/80 rounded-2xl rounded-bl-sm px-4 py-3 flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin text-primary" />
                    <span className="text-xs text-muted-foreground">AroMi is thinking...</span>
                  </div>
                </div>
              )}
            </div>

            {/* Input bar */}
            <form
              onSubmit={handleSend}
              className="p-3 bg-white/60 border-t border-white/40 backdrop-blur-md flex gap-2 items-center"
            >
              {/* Mic button */}
              {SpeechRecognitionAPI ? (
                <button
                  type="button"
                  onClick={toggleListening}
                  disabled={isPending}
                  title={isListening ? "Stop listening" : "Speak"}
                  className={`w-8 h-8 flex items-center justify-center rounded-full shrink-0 transition-all ${
                    isListening
                      ? "bg-red-500 text-white animate-pulse shadow-lg shadow-red-500/40"
                      : "bg-primary/10 text-primary hover:bg-primary/20"
                  }`}
                >
                  {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                </button>
              ) : null}

              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={isListening ? "Listening…" : "Ask me anything…"}
                className="bg-white/80 border-white/50 focus-visible:ring-primary rounded-full text-sm"
                disabled={isPending}
              />
              <Button
                type="submit"
                size="icon"
                className="rounded-full shrink-0"
                disabled={!input.trim() || isPending}
              >
                <Send className="w-4 h-4" />
              </Button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* FAB */}
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-6 right-4 sm:right-8 w-14 h-14 bg-gradient-to-br from-primary to-secondary text-white rounded-full shadow-xl shadow-primary/30 flex items-center justify-center z-50 hover-elevate"
      >
        {isOpen ? <X className="w-6 h-6" /> : <MessageCircle className="w-6 h-6" />}
      </motion.button>
    </>
  );
}
