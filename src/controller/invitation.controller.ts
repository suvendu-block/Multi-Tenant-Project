
import type { Request, Response, NextFunction } from "express";
import { createInvitation } from "../service/invation.service.js";
import logger from "../config/logger.js";



/// invitation controller
export const createInvitationController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  logger.info({ organizationId: req.params.organizationId, userId: req.user?.userId }, 'Invitation creation request received');
  try {

    const { organizationId } = req.params;
    const { email, role } = req.body;


    if (typeof organizationId !== "string") {
      return res.status(400).json({
        success: false,
        message: "Invalid organization ID",
      });
    }



    const userId = req.user?.userId;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }


    /// result 
    const result = await createInvitation({
      organizationId,
      userId,
      email,
      role,
    });

    logger.info({ invitationId: result.invitation._id, organizationId: req.params.organizationId, email: result.invitation.email }, 'Invitation created successfully');

    return res.status(201).json({
      success: true,
      message: "Invitation created successfully",
      data: {
        invitation: {
          id: result.invitation._id,
          email: result.invitation.email,
          role: result.invitation.role,
          expiresAt: result.invitation.expiresAt,
        },
      },
    });

  } catch (error) {
    logger.error({ error: error instanceof Error ? error.message : String(error), organizationId: req.params.organizationId }, 'Invitation creation failed');
    next(error);
  }
};
