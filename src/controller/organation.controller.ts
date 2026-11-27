import * as organizationService from "../service/organation.service.js";

import { type Request, type Response, type NextFunction } from "express";






// create organization
export const createOrganization = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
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



    return res.status(201).json({
      success: true,
      message: "Organization created successfully",
      data: organization,
    });
  } catch (error) {
    next(error);
  }
};
