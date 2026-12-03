import { type Request, type Response, type NextFunction } from "express";
import { AnalyticsService } from "../service/analytics.service.js";

const analyticsService = new AnalyticsService();

export const getOrganizationAnalytics = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { organizationId } = req.params as any;
    const { period = "weekly" } = req.query;

    const result = await analyticsService.getOrganizationAnalytics(organizationId, period as "daily" | "weekly" | "monthly");
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

export const getUserProductivity = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { organizationId } = req.params as any;
    const { period = "weekly" } = req.query;
    
    const { start, end } = getTimeRange(period as "daily" | "weekly" | "monthly");
    const productivity = await analyticsService.getUserProductivity(organizationId, start, end);
    res.status(200).json({ success: true, data: productivity });
  } catch (error) {
    next(error);
  }
};

export const getProjectProgress = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { organizationId } = req.params as any;
    const progress = await analyticsService.getProjectProgress(organizationId);
    res.status(200).json({ success: true, data: progress });
  } catch (error) {
    next(error);
  }
};

export const getDashboardSummary = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { organizationId } = req.params as any;
    const summary = await analyticsService.getDashboardSummary(organizationId);
    res.status(200).json({ success: true, data: summary });
  } catch (error) {
    next(error);
  }
};

function getTimeRange(period: "daily" | "weekly" | "monthly"): { start: Date; end: Date } {
  const end = new Date();
  end.setHours(23, 59, 59, 999);
  
  const start = new Date();
  if (period === "daily") {
    start.setHours(0, 0, 0, 0);
  } else if (period === "weekly") {
    start.setDate(start.getDate() - start.getDay());
    start.setHours(0, 0, 0, 0);
  } else if (period === "monthly") {
    start.setDate(1);
    start.setHours(0, 0, 0, 0);
  }
  
  return { start, end };
}