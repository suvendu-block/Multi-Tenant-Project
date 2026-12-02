import { Mention, type IMention } from "../model/mention.model.js";
import User from "../model/user.model.js";
import { Comment } from "../model/comment.model.js";

interface CreateMentionsInput {
  commentId: string;
  organizationId: string;
  mentionedUsernames: string[];
}

export class MentionService {
  async createMentions(data: CreateMentionsInput) {
    const users = await User.find({ name: { $in: data.mentionedUsernames } }).select("_id").exec();
    const userIds = users.map((u: any) => u._id.toString());

    const mentions = userIds.map(userId => ({
      user: userId,
      comment: data.commentId,
      organization: data.organizationId,
    }));

    if (mentions.length > 0) {
      await Mention.insertMany(mentions);
    }
    return userIds;
  }

  async getMentionsForUser(userId: string, organizationId: string, unreadOnly = false) {
    const query: any = { user: userId, organization: organizationId };
    if (unreadOnly) query.read = false;
    return await Mention.find(query)
      .sort({ createdAt: -1 })
      .populate("comment")
      .populate("user", "name email")
      .exec();
  }

  async markAsRead(mentionIds: string[], userId: string) {
    return await Mention.updateMany(
      { _id: { $in: mentionIds }, user: userId },
      { $set: { read: true } }
    ).exec();
  }

  async getUnreadCount(userId: string, organizationId: string) {
    return await Mention.countDocuments({ user: userId, organization: organizationId, read: false });
  }
}