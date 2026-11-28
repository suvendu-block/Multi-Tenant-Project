import * as organizationService from "../service/organation.service.js";
import logger from "../config/logger.js";

import { type Request, type Response, type NextFunction } from "express";






// create organization
export const createOrganization = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    logger.info({ userId: req.user?.userId }, 'Organization creation request received');

    const userId = req.user?.userId;


    // no userId
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }


    // organation created sucessfully
    const organization = await organizationService.createOrganization({
      userId,
      name: req.body.name,
      description: req.body.description,
    });



    // createOrganization assigns inside a transaction callback, so it can
    // legitimately hand back undefined if the transaction never ran.
    if (!organization) {
      return res.status(500).json({
        success: false,
        message: "Failed to create organization",
      });
    }

    logger.info({ organizationId: organization._id, userId: req.user?.userId }, 'Organization created successfully');

    return res.status(201).json({
      success: true,
      message: "Organization created successfully",
      data: organization,
    });

  } catch (error) {
    logger.error({ error: error instanceof Error ? error.message : String(error), userId: req.user?.userId }, 'Organization creation failed');
    next(error);
  }
};
