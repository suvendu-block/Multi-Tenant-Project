import { type Request, type Response, type NextFunction } from "express";
import { getOrganizationMembers } from "../service/invitationMember.service.js";

// Get all members of an organization
export const getOrganizationMembersController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { organizationId } = req.params;
    const userId = req.user?.userId;

    if (typeof organizationId !== "string") {
      return res.status(400).json({
        success: false,
        message: "Invalid organization ID",
      });
    }

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    const members = await getOrganizationMembers(organizationId, userId);

    return res.status(200).json({
      success: true,
      data: members,
    });
  } catch (error) {
    next(error);
  }};
