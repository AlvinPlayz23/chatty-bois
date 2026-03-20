import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import { Id } from "../convex/_generated/dataModel";
import { format } from "date-fns";
import { Send, Paperclip, X, FileText, Download, Image as ImageIcon } from "lucide-react";
import { Avatar } from "./Avatar";
import { toast } from "sonner";

interface ChatWindowProps {
  conversationId: Id<"conversations">;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / (1024 * 1024)).toFixed(1) + " MB";
}

export function ChatWindow({ conversationId }: ChatWindowProps) {
  const messages = useQuery(api.messages.getMessages, { conversationId }) ?? [];
  const conversations = useQuery(api.conversations.getMyConversations) ?? [];
  const sendText = useMutation(api.messages.sendTextMessage);
  const generateUploadUrl = useMutation(api.messages.generateUploadUrl);
  const sendFile = useMutation(api.messages.sendFileMessage);

  const [text, setText] = useState("");
  const [uploading, setUploading] = useState(false);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const conv = conversations.find((c) => c != null && c._id === conversationId);
  const otherProfile = (conv as any)?.otherProfiles?.[0];

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  const handleSend = async () => {
    const trimmed = text.trim();
    if (!trimmed && !pendingFile) return;

    if (pendingFile) {
      await handleFileSend(pendingFile);
      setPendingFile(null);
    }

    if (trimmed) {
      setText("");
      await sendText({ conversationId, text: trimmed });
    }
  };

  const handleFileSend = async (file: File) => {
    setUploading(true);
    try {
      const uploadUrl = await generateUploadUrl();
      const result = await fetch(uploadUrl, {
        method: "POST",
        headers: { "Content-Type": file.type },
        body: file,
      });
      const { storageId } = await result.json();
      await sendFile({
        conversationId,
        fileId: storageId,
        fileName: file.name,
        fileSize: file.size,
        fileType: file.type,
      });
    } catch {
      toast.error("Failed to upload file");
    } finally {
      setUploading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) {
      toast.error("File too large (max 20MB)");
      return;
    }
    setPendingFile(file);
    e.target.value = "";
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // Group messages by date
  const groupedMessages: { date: string; msgs: typeof messages }[] = [];
  messages.forEach((msg) => {
    const dateStr = format(new Date(msg._creationTime), "MMMM d, yyyy");
    const last = groupedMessages[groupedMessages.length - 1];
    if (last && last.date === dateStr) {
      last.msgs.push(msg);
    } else {
      groupedMessages.push({ date: dateStr, msgs: [msg] });
    }
  });

  return (
    <div className="flex flex-col h-full chat-bg">
      {/* Header */}
      <div
        className="flex items-center gap-3 px-5 py-3 flex-shrink-0"
        style={{
          background: "var(--bg-surface)",
          borderBottom: "1px solid var(--border-subtle)",
        }}
      >
        {otherProfile && (
          <Avatar name={otherProfile.displayName} color={otherProfile.avatarColor} size={40} />
        )}
        <div>
          <p className="font-semibold text-sm" style={{ color: "var(--text-primary)" }}>
            {otherProfile?.displayName ?? "Chat"}
          </p>
          <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
            {otherProfile?.status ?? "online"}
          </p>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-1">
        {groupedMessages.map(({ date, msgs }) => (
          <div key={date}>
            <div className="flex justify-center my-4">
              <span
                className="text-xs px-3 py-1 rounded-full"
                style={{
                  background: "var(--bg-elevated)",
                  color: "var(--text-muted)",
                  border: "1px solid var(--border-subtle)",
                }}
              >
                {date}
              </span>
            </div>
            {msgs.map((msg, i) => (
              <MessageBubble key={msg._id} msg={msg} prevMsg={msgs[i - 1]} />
            ))}
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Pending file preview */}
      {pendingFile && (
        <div
          className="mx-4 mb-2 px-4 py-3 rounded-xl flex items-center gap-3"
          style={{
            background: "var(--bg-elevated)",
            border: "1px solid var(--border-medium)",
          }}
        >
          {pendingFile.type.startsWith("image/") ? (
            <ImageIcon size={18} style={{ color: "var(--accent-green)" }} />
          ) : (
            <FileText size={18} style={{ color: "var(--accent-green)" }} />
          )}
          <div className="flex-1 min-w-0">
            <p className="text-sm truncate" style={{ color: "var(--text-primary)" }}>
              {pendingFile.name}
            </p>
            <p className="text-xs" style={{ color: "var(--text-muted)" }}>
              {formatFileSize(pendingFile.size)}
            </p>
          </div>
          <button
            onClick={() => setPendingFile(null)}
            className="p-1 rounded-lg transition-colors"
            style={{ color: "var(--text-muted)" }}
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Input */}
      <div
        className="px-4 py-3 flex items-end gap-2 flex-shrink-0"
        style={{
          background: "var(--bg-surface)",
          borderTop: "1px solid var(--border-subtle)",
        }}
      >
        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          onChange={handleFileChange}
          accept="image/*,.pdf,.doc,.docx,.txt,.zip,.mp4,.mp3"
        />
        <button
          onClick={() => fileInputRef.current?.click()}
          className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 transition-all duration-150"
          style={{ color: "var(--text-secondary)", background: "var(--bg-elevated)" }}
          onMouseEnter={(e) => {
            (e.currentTarget as HTMLElement).style.color = "var(--accent-green)";
            (e.currentTarget as HTMLElement).style.background = "var(--accent-green-glow)";
          }}
          onMouseLeave={(e) => {
            (e.currentTarget as HTMLElement).style.color = "var(--text-secondary)";
            (e.currentTarget as HTMLElement).style.background = "var(--bg-elevated)";
          }}
          disabled={uploading}
        >
          <Paperclip size={18} />
        </button>

        <div
          className="flex-1 rounded-2xl px-4 py-2.5 flex items-end gap-2"
          style={{
            background: "var(--bg-elevated)",
            border: "1px solid var(--border-medium)",
          }}
        >
          <textarea
            ref={textareaRef}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type a message"
            rows={1}
            className="flex-1 bg-transparent outline-none resize-none text-sm leading-relaxed"
            style={{
              color: "var(--text-primary)",
              fontFamily: "'DM Sans', sans-serif",
              maxHeight: "120px",
              overflowY: "auto",
            }}
          />
        </div>

        <button
          onClick={handleSend}
          disabled={(!text.trim() && !pendingFile) || uploading}
          className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 transition-all duration-150 disabled:opacity-40"
          style={{
            background: "var(--accent-green)",
            color: "#0a0a0f",
          }}
          onMouseEnter={(e) => {
            if (!(e.currentTarget as HTMLButtonElement).disabled) {
              (e.currentTarget as HTMLElement).style.boxShadow = "0 0 16px var(--accent-green-glow)";
              (e.currentTarget as HTMLElement).style.transform = "scale(1.05)";
            }
          }}
          onMouseLeave={(e) => {
            (e.currentTarget as HTMLElement).style.boxShadow = "none";
            (e.currentTarget as HTMLElement).style.transform = "scale(1)";
          }}
        >
          {uploading ? (
            <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
          ) : (
            <Send size={16} />
          )}
        </button>
      </div>
    </div>
  );
}

function MessageBubble({ msg, prevMsg }: { msg: any; prevMsg?: any }) {
  const isMe = msg.isMe;
  const showAvatar = !isMe && (!prevMsg || prevMsg.senderId !== msg.senderId);

  return (
    <div
      className={`flex items-end gap-2 mb-1 msg-enter ${isMe ? "justify-end" : "justify-start"}`}
    >
      {!isMe && (
        <div className="w-7 flex-shrink-0">
          {showAvatar && msg.senderProfile && (
            <Avatar
              name={msg.senderProfile.displayName}
              color={msg.senderProfile.avatarColor}
              size={28}
            />
          )}
        </div>
      )}

      <div
        className={`max-w-xs lg:max-w-md xl:max-w-lg rounded-2xl px-4 py-2.5 ${
          isMe ? "rounded-br-sm" : "rounded-bl-sm"
        }`}
        style={{
          background: isMe ? "var(--bubble-out)" : "var(--bubble-in)",
          border: isMe
            ? "1px solid var(--bubble-out-border)"
            : "1px solid var(--bubble-in-border)",
        }}
      >
        {msg.type === "text" && (
          <p
            className="text-sm leading-relaxed whitespace-pre-wrap break-words"
            style={{ color: "var(--text-primary)" }}
          >
            {msg.text}
          </p>
        )}

        {msg.type === "image" && msg.fileUrl && (
          <div>
            <img
              src={msg.fileUrl}
              alt={msg.fileName}
              className="rounded-xl max-w-full"
              style={{ maxHeight: "300px", objectFit: "cover" }}
            />
            {msg.fileName && (
              <p className="text-xs mt-1" style={{ color: "var(--text-muted)" }}>
                {msg.fileName}
              </p>
            )}
          </div>
        )}

        {msg.type === "file" && (
          <a
            href={msg.fileUrl ?? "#"}
            download={msg.fileName}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3 group"
          >
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
              style={{ background: "rgba(0,217,126,0.1)" }}
            >
              <FileText size={18} style={{ color: "var(--accent-green)" }} />
            </div>
            <div className="flex-1 min-w-0">
              <p
                className="text-sm font-medium truncate"
                style={{ color: "var(--text-primary)" }}
              >
                {msg.fileName}
              </p>
              <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                {msg.fileSize ? formatFileSize(msg.fileSize) : "File"}
              </p>
            </div>
            <Download
              size={16}
              className="flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity"
              style={{ color: "var(--accent-green)" }}
            />
          </a>
        )}

        <p
          className="text-right mt-1"
          style={{ fontSize: "10px", color: "var(--text-muted)" }}
        >
          {format(new Date(msg._creationTime), "HH:mm")}
          {isMe && (
            <span className="ml-1" style={{ color: "var(--accent-green)" }}>
              ✓✓
            </span>
          )}
        </p>
      </div>
    </div>
  );
}


