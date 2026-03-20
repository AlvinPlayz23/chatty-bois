import { getAuthUserId } from "@convex-dev/auth/server";
import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

const AVATAR_COLORS = [
  "#10b981", "#3b82f6", "#f59e0b", "#ef4444",
  "#8b5cf6", "#ec4899", "#06b6d4", "#84cc16",
];

function generateUsername(base: string): string {
  const clean = base.toLowerCase().replace(/[^a-z0-9]/g, "");
  const suffix = Math.floor(1000 + Math.random() * 9000);
  return (clean.slice(0, 12) || "user") + suffix;
}

export const ensureProfile = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const existing = await ctx.db
      .query("userProfiles")
      .withIndex("by_userId", (q) => q.eq("userId", userId))
      .unique();

    if (!existing) {
      const user = await ctx.db.get(userId);
      const color = AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];
      const baseName = user?.name ?? user?.email?.split("@")[0] ?? "user";
      const username = generateUsername(baseName);
      await ctx.db.insert("userProfiles", {
        userId,
        displayName: user?.name ?? user?.email?.split("@")[0] ?? "User",
        username,
        avatarColor: color,
        status: "Hey there! I am using WhatsApp.",
        lastSeen: Date.now(),
      });
    } else {
      // Backfill username if missing
      if (!existing.username) {
        const user = await ctx.db.get(userId);
        const baseName = user?.name ?? user?.email?.split("@")[0] ?? "user";
        await ctx.db.patch(existing._id, {
          username: generateUsername(baseName),
          lastSeen: Date.now(),
        });
      } else {
        await ctx.db.patch(existing._id, { lastSeen: Date.now() });
      }
    }
  },
});

export const getMyProfile = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;
    const profile = await ctx.db
      .query("userProfiles")
      .withIndex("by_userId", (q) => q.eq("userId", userId))
      .unique();
    const user = await ctx.db.get(userId);
    return profile ? { ...profile, email: user?.email } : null;
  },
});

export const updateProfile = mutation({
  args: {
    displayName: v.string(),
    username: v.string(),
    status: v.string(),
    avatarColor: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const trimmedUsername = args.username.trim().toLowerCase().replace(/[^a-z0-9_]/g, "");
    if (!trimmedUsername) throw new Error("Invalid username");
    if (!args.displayName.trim()) throw new Error("Display name cannot be empty");

    // Check username uniqueness (excluding self)
    const existing = await ctx.db
      .query("userProfiles")
      .withIndex("by_username", (q) => q.eq("username", trimmedUsername))
      .unique();

    const myProfile = await ctx.db
      .query("userProfiles")
      .withIndex("by_userId", (q) => q.eq("userId", userId))
      .unique();

    if (!myProfile) throw new Error("Profile not found");

    if (existing && existing._id !== myProfile._id) {
      throw new Error("Username already taken");
    }

    await ctx.db.patch(myProfile._id, {
      displayName: args.displayName.trim(),
      username: trimmedUsername,
      status: args.status.trim(),
      avatarColor: args.avatarColor,
    });
  },
});

export const getAllUsers = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    const profiles = await ctx.db.query("userProfiles").collect();
    return profiles.filter((p) => p.userId !== userId);
  },
});

export const getProfiles = query({
  args: { userIds: v.array(v.id("users")) },
  handler: async (ctx, args) => {
    const profiles = await Promise.all(
      args.userIds.map(async (uid) => {
        const p = await ctx.db
          .query("userProfiles")
          .withIndex("by_userId", (q) => q.eq("userId", uid))
          .unique();
        const user = await ctx.db.get(uid);
        return p ? { ...p, email: user?.email } : null;
      })
    );
    return profiles.filter(Boolean);
  },
});
