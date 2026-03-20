import { getAuthUserId } from "@convex-dev/auth/server";
import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

export const getMessages = query({
  args: { conversationId: v.id("conversations") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];

    const messages = await ctx.db
      .query("messages")
      .withIndex("by_conversationId", (q) =>
        q.eq("conversationId", args.conversationId)
      )
      .order("asc")
      .collect();

    return await Promise.all(
      messages.map(async (msg) => {
        let fileUrl: string | null = null;
        if (msg.fileId) {
          fileUrl = await ctx.storage.getUrl(msg.fileId);
        }
        const senderProfile = await ctx.db
          .query("userProfiles")
          .withIndex("by_userId", (q) => q.eq("userId", msg.senderId))
          .unique();
        return {
          ...msg,
          fileUrl,
          senderProfile,
          isMe: msg.senderId === userId,
        };
      })
    );
  },
});

export const sendTextMessage = mutation({
  args: {
    conversationId: v.id("conversations"),
    text: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    await ctx.db.insert("messages", {
      conversationId: args.conversationId,
      senderId: userId,
      type: "text",
      text: args.text,
      read: false,
    });

    await ctx.db
      .query("conversations")
      .filter((q) => q.eq(q.field("_id"), args.conversationId))
      .unique()
      .then(async (conv) => {
        if (conv) {
          await ctx.db.patch(conv._id, {
            lastMessageTime: Date.now(),
            lastMessageText: args.text,
            lastMessageSenderId: userId,
          });
        }
      });
  },
});

export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");
    return await ctx.storage.generateUploadUrl();
  },
});

export const sendFileMessage = mutation({
  args: {
    conversationId: v.id("conversations"),
    fileId: v.id("_storage"),
    fileName: v.string(),
    fileSize: v.number(),
    fileType: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const isImage = args.fileType.startsWith("image/");

    await ctx.db.insert("messages", {
      conversationId: args.conversationId,
      senderId: userId,
      type: isImage ? "image" : "file",
      fileId: args.fileId,
      fileName: args.fileName,
      fileSize: args.fileSize,
      fileType: args.fileType,
      read: false,
    });

    await ctx.db
      .query("conversations")
      .filter((q) => q.eq(q.field("_id"), args.conversationId))
      .unique()
      .then(async (conv) => {
        if (conv) {
          await ctx.db.patch(conv._id, {
            lastMessageTime: Date.now(),
            lastMessageText: isImage ? "📷 Photo" : `📎 ${args.fileName}`,
            lastMessageSenderId: userId,
          });
        }
      });
  },
});
