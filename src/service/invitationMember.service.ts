import { AppError } from "../utils/AppError.js";
import { Organization } from "../model/orgarnation.model.js";
import { OrganationMember } from "../model/organation-member.model.js";

// Get all members of an organization
export const getOrganizationMembers = async (
  organizationId: string,
  userId: string
) => {

  // Check whether organization exists
  const organization = await Organization.findById(organizationId);

  if (!organization) {
    throw new AppError("Organization not found", 404);
  }

  // Check whether requester belongs to this organization
  const requester = await OrganationMember.findOne({
    organation: organizationId,
    user: userId,
  });

  if (!requester) {
    throw new AppError("You are not a member of this organization", 403);
  }

  // Fetch organization members
  const members = await OrganationMember.find({
    organation: organizationId,
  })
    .populate({
      path: "user",
      select: "name email avatar",
    })
    .sort({ joinedAt: 1 });

  return members;
};
