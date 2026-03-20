import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import { Id } from "../convex/_generated/dataModel";
import { X, Search } from "lucide-react";
import { Avatar } from "./Avatar";

interface NewChatModalProps {
  onClose: () => void;
  onSelectConv: (id: Id<"conversations">) => void;
}

export function NewChatModal({ onClose, onSelectConv }: NewChatModalProps) {
  const users = useQuery(api.users.getAllUsers) ?? [];
  const getOrCreate = useMutation(api.conversations.getOrCreateConversation);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState<string | null>(null);

  const filtered = users.filter((u) =>
    u.displayName.toLowerCase().includes(search.toLowerCase())
  );

  const handleSelect = async (userId: Id<"users">) => {
    setLoading(userId);
    try {
      const convId = await getOrCreate({ otherUserId: userId });
      onSelectConv(convId);
    } finally {
      setLoading(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(0,0,0,0.7)", backdropFilter: "blur(4px)" }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="w-full max-w-sm rounded-2xl overflow-hidden"
        style={{
          background: "var(--bg-surface)",
          border: "1px solid var(--border-medium)",
          boxShadow: "0 32px 80px rgba(0,0,0,0.8)",
          animation: "fadeSlideIn 0.2s ease forwards",
        }}
      >
        <div
          className="flex items-center justify-between px-5 py-4"
          style={{ borderBottom: "1px solid var(--border-subtle)" }}
        >
          <h3 className="syne font-semibold" style={{ color: "var(--text-primary)" }}>
            New Chat
          </h3>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center transition-colors"
            style={{ color: "var(--text-muted)" }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLElement).style.background = "var(--bg-hover)";
              (e.currentTarget as HTMLElement).style.color = "var(--text-primary)";
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLElement).style.background = "transparent";
              (e.currentTarget as HTMLElement).style.color = "var(--text-muted)";
            }}
          >
            <X size={16} />
          </button>
        </div>

        <div className="px-4 py-3">
          <div
            className="flex items-center gap-2 px-3 py-2 rounded-xl"
            style={{ background: "var(--bg-elevated)", border: "1px solid var(--border-subtle)" }}
          >
            <Search size={14} style={{ color: "var(--text-muted)" }} />
            <input
              type="text"
              placeholder="Search users..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              autoFocus
              className="flex-1 bg-transparent outline-none text-sm"
              style={{ color: "var(--text-primary)", fontFamily: "'DM Sans', sans-serif" }}
            />
          </div>
        </div>

        <div className="overflow-y-auto" style={{ maxHeight: "320px" }}>
          {filtered.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm" style={{ color: "var(--text-muted)" }}>
                {users.length === 0
                  ? "No other users yet. Invite someone!"
                  : "No users found"}
              </p>
            </div>
          ) : (
            filtered.map((user) => (
              <button
                key={user._id}
                onClick={() => handleSelect(user.userId)}
                disabled={loading === user.userId}
                className="w-full flex items-center gap-3 px-5 py-3 transition-all duration-150 text-left"
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLElement).style.background = "var(--bg-hover)";
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLElement).style.background = "transparent";
                }}
              >
                <Avatar name={user.displayName} color={user.avatarColor} size={40} />
                <div>
                  <p className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>
                    {user.displayName}
                  </p>
                  <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
                    {user.status ?? "Hey there!"}
                  </p>
                </div>
                {loading === user.userId && (
                  <div
                    className="ml-auto w-4 h-4 border-2 border-t-transparent rounded-full animate-spin"
                    style={{ borderColor: "var(--accent-green)", borderTopColor: "transparent" }}
                  />
                )}
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
