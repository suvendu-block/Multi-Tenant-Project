import crypto from "node:crypto";
import { AppError } from "../utils/AppError.js";

import { Organization } from "../model/orgarnation.model.js";
import { OrganationMember } from "../model/organation-member.model.js";
import { Invitation } from "../model/invetation.model.js";
import User from "../model/user.model.js";

interface CreateInvitationInput {
  organizationId: string;
  userId: string;
  email: string;
  role: "owner" | "admin" | "manager" | "member";
}

export const createInvitation = async ({
  organizationId,
  userId,
  email,
  role,
}: CreateInvitationInput): Promise<{ invitation: any; token: string }> => {

  // Check organization
  const organization = await Organization.findById(organizationId);

  if (!organization) {
    throw new AppError("Organization not found", 404);
  }

  // Check requester membership and role
  const requester = await OrganationMember.findOne({
    organation: organizationId,
    user: userId,
  });

  if (!requester || !["OWNER", "ADMIN"].includes(requester.role)) {
    throw new AppError("You are not allowed to invite members", 403);
  }

  // Normalize email
  const normalizedEmail = email.trim().toLowerCase();

  // Check if invited user already exists
  const invitedUser = await User.findOne({
    email: normalizedEmail,
  });

  // Check existing membership
  if (invitedUser) {
    const existingMember = await OrganationMember.findOne({
      organation: organizationId,
      user: invitedUser._id,
    });

    if (existingMember) {
      throw new AppError("User is already an organization member", 400);
    }
  }

  // Check existing pending invitation
  const existingInvitation = await Invitation.findOne({
    organizationId,
    email: normalizedEmail,
    expiresAt: { $gt: new Date() },
  });

  if (existingInvitation) {
    throw new AppError("Invitation already exists", 400);
  }

  // Generate secure invitation token
  const token = crypto.randomBytes(32).toString("hex");

  // Hash token before storing
  const tokenHash = crypto
    .createHash("sha256")
    .update(token)
    .digest("hex");

  // Set expiration (48 hours)
  const expiresAt = new Date(
    Date.now() + 48 * 60 * 60 * 1000
  );

  // Create invitation
  const invitation = await Invitation.create({
    organizationId,
    email: normalizedEmail,
    role: role.toLowerCase() as "owner" | "admin" | "manager" | "member",
    tokenHash,
    invitedBy: userId,
    expiresAt,
  });

  // Return token only for email delivery, never store it in DB
  return {
    invitation,
    token,
  };
};
