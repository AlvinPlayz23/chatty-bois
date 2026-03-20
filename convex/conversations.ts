import { getAuthUserId } from "@convex-dev/auth/server";
import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

export const getMyConversations = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];

    const memberships = await ctx.db
      .query("conversationMembers")
      .withIndex("by_userId", (q) => q.eq("userId", userId))
      .collect();

    const conversations = await Promise.all(
      memberships.map(async (m) => {
        const conv = await ctx.db.get(m.conversationId);
        if (!conv) return null;

        const otherMembers = await ctx.db
          .query("conversationMembers")
          .withIndex("by_conversationId", (q) => q.eq("conversationId", m.conversationId))
          .collect();

        const otherUserIds = otherMembers
          .map((om) => om.userId)
          .filter((uid) => uid !== userId);

        const otherProfiles = await Promise.all(
          otherUserIds.map(async (uid) => {
            const p = await ctx.db
              .query("userProfiles")
              .withIndex("by_userId", (q) => q.eq("userId", uid))
              .unique();
            return p;
          })
        );

        return {
          ...conv,
          otherProfiles: otherProfiles.filter(Boolean),
        };
      })
    );

    return conversations
      .filter(Boolean)
      .sort((a, b) => (b!.lastMessageTime ?? 0) - (a!.lastMessageTime ?? 0));
  },
});

export const getOrCreateConversation = mutation({
  args: { otherUserId: v.id("users") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const myMemberships = await ctx.db
      .query("conversationMembers")
      .withIndex("by_userId", (q) => q.eq("userId", userId))
      .collect();

    for (const m of myMemberships) {
      const otherMember = await ctx.db
        .query("conversationMembers")
        .withIndex("by_conversationId_and_userId", (q) =>
          q.eq("conversationId", m.conversationId).eq("userId", args.otherUserId)
        )
        .unique();
      if (otherMember) return m.conversationId;
    }

    const convId = await ctx.db.insert("conversations", {
      participantIds: [userId, args.otherUserId],
      lastMessageTime: Date.now(),
    });

    await ctx.db.insert("conversationMembers", {
      conversationId: convId,
      userId,
    });
    await ctx.db.insert("conversationMembers", {
      conversationId: convId,
      userId: args.otherUserId,
    });

    return convId;
  },
});
