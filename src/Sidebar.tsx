import { useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import { Id } from "../convex/_generated/dataModel";
import { formatDistanceToNow } from "date-fns";
import { MessageSquarePlus, Search, Settings } from "lucide-react";
import { useState } from "react";
import { Avatar } from "./Avatar";
import { ProfileSettingsModal } from "./ProfileSettingsModal";

interface SidebarProps {
  selectedConvId: Id<"conversations"> | null;
  onSelectConv: (id: Id<"conversations">) => void;
  onNewChat: () => void;
}

export function Sidebar({ selectedConvId, onSelectConv, onNewChat }: SidebarProps) {
  const conversations = useQuery(api.conversations.getMyConversations) ?? [];
  const myProfile = useQuery(api.users.getMyProfile);
  const [search, setSearch] = useState("");
  const [showSettings, setShowSettings] = useState(false);

  const filtered = conversations.filter((c) => {
    if (!c) return false;
    if (!search) return true;
    return (c as any).otherProfiles?.some((p: any) =>
      p?.displayName.toLowerCase().includes(search.toLowerCase())
    );
  }) as NonNullable<typeof conversations[0]>[];

  return (
    <div
      className="w-80 flex flex-col h-full flex-shrink-0"
      style={{
        background: "var(--bg-surface)",
        borderRight: "1px solid var(--border-subtle)",
      }}
    >
      {/* Header */}
      <div
        className="px-4 py-4 flex items-center justify-between"
        style={{ borderBottom: "1px solid var(--border-subtle)" }}
      >
        <button
          onClick={() => setShowSettings(true)}
          className="flex items-center gap-3 group"
          title="Profile settings"
        >
          {myProfile && (
            <div className="relative">
              <Avatar
                name={myProfile.displayName}
                color={myProfile.avatarColor}
                size={36}
              />
              <div
                className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 opacity-0 group-hover:opacity-100 transition-opacity"
                style={{
                  background: "var(--accent-green)",
                  borderColor: "var(--bg-surface)",
                }}
              />
            </div>
          )}
          <div className="text-left">
            <span className="syne font-semibold text-sm block" style={{ color: "var(--text-primary)" }}>
              {myProfile?.displayName ?? "WhatsApp"}
            </span>
            {myProfile?.username && (
              <span className="text-xs" style={{ color: "var(--text-muted)" }}>
                @{myProfile.username}
              </span>
            )}
          </div>
        </button>

        <div className="flex items-center gap-1">
          <button
            onClick={() => setShowSettings(true)}
            className="w-8 h-8 rounded-xl flex items-center justify-center transition-all duration-150"
            style={{ color: "var(--text-secondary)" }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLElement).style.background = "var(--bg-hover)";
              (e.currentTarget as HTMLElement).style.color = "var(--accent-green)";
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLElement).style.background = "transparent";
              (e.currentTarget as HTMLElement).style.color = "var(--text-secondary)";
            }}
            title="Settings"
          >
            <Settings size={16} />
          </button>
          <button
            onClick={onNewChat}
            className="w-8 h-8 rounded-xl flex items-center justify-center transition-all duration-150"
            style={{ color: "var(--text-secondary)" }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLElement).style.background = "var(--bg-hover)";
              (e.currentTarget as HTMLElement).style.color = "var(--accent-green)";
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLElement).style.background = "transparent";
              (e.currentTarget as HTMLElement).style.color = "var(--text-secondary)";
            }}
            title="New chat"
          >
            <MessageSquarePlus size={16} />
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="px-3 py-3">
        <div
          className="flex items-center gap-2 px-3 py-2 rounded-xl"
          style={{ background: "var(--bg-elevated)", border: "1px solid var(--border-subtle)" }}
        >
          <Search size={14} style={{ color: "var(--text-muted)" }} />
          <input
            type="text"
            placeholder="Search or start new chat"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex-1 bg-transparent outline-none text-sm"
            style={{ color: "var(--text-primary)", fontFamily: "'DM Sans', sans-serif" }}
          />
        </div>
      </div>

      {/* Conversations */}
      <div className="flex-1 overflow-y-auto">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-40 gap-2">
            <p className="text-sm" style={{ color: "var(--text-muted)" }}>
              {search ? "No results" : "No conversations yet"}
            </p>
            {!search && (
              <button
                onClick={onNewChat}
                className="text-xs font-medium transition-colors"
                style={{ color: "var(--accent-green)" }}
              >
                Start chatting →
              </button>
            )}
          </div>
        ) : (
          filtered.map((conv) => {
            const other = conv.otherProfiles?.[0];
            const isSelected = conv._id === selectedConvId;
            return (
              <button
                key={conv._id}
                onClick={() => onSelectConv(conv._id)}
                className="w-full flex items-center gap-3 px-4 py-3 transition-all duration-150 text-left"
                style={{
                  background: isSelected ? "var(--bg-active)" : "transparent",
                  borderLeft: isSelected
                    ? "2px solid var(--accent-green)"
                    : "2px solid transparent",
                }}
                onMouseEnter={(e) => {
                  if (!isSelected)
                    (e.currentTarget as HTMLElement).style.background = "var(--bg-hover)";
                }}
                onMouseLeave={(e) => {
                  if (!isSelected)
                    (e.currentTarget as HTMLElement).style.background = "transparent";
                }}
              >
                {other ? (
                  <Avatar name={other.displayName} color={other.avatarColor} size={44} />
                ) : (
                  <div
                    className="w-11 h-11 rounded-full flex-shrink-0"
                    style={{ background: "var(--bg-elevated)" }}
                  />
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-0.5">
                    <span
                      className="text-sm font-semibold truncate"
                      style={{ color: "var(--text-primary)" }}
                    >
                      {other?.displayName ?? "Unknown"}
                    </span>
                    {conv.lastMessageTime && (
                      <span className="text-xs flex-shrink-0 ml-2" style={{ color: "var(--text-muted)" }}>
                        {formatDistanceToNow(new Date(conv.lastMessageTime), { addSuffix: false })}
                      </span>
                    )}
                  </div>
                  <p className="text-xs truncate" style={{ color: "var(--text-secondary)" }}>
                    {conv.lastMessageText ?? "No messages yet"}
                  </p>
                </div>
              </button>
            );
          })
        )}
      </div>

      {showSettings && (
        <ProfileSettingsModal onClose={() => setShowSettings(false)} />
      )}
    </div>
  );
}
