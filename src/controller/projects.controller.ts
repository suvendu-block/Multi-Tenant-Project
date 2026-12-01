import { type Request, type Response, type NextFunction } from "express";
import { Project } from "../model/project.model.js";
import { OrganationMember } from "../model/organation-member.model.js";



/// get all role member role
async function getMemberRole(organizationId: string, userId: string): Promise<string | null> {
  // find role of the user in the organization
  const m = await OrganationMember.findOne({ organation: organizationId, user: userId });
  return m ? m.role : null;
}

const MANAGE_ROLES = ["OWNER", "ADMIN", "MANAGER"];
const CREATE_ROLES = ["OWNER", "ADMIN"];




/// create project 
export const createProject = async (req: Request, res: Response, next: NextFunction) => {

  try {

    const { organizationId } = req.params as any;
    const userId = (req as any).user?.userId;
    const role = await getMemberRole(organizationId, userId);

    // Check if the user has permission to create a project
    if (!role || !CREATE_ROLES.includes(role)) {
      return res.status(403).json({ success: false, message: "Permission denied" });
    }


    const { title, description, status } = req.body;
    const project = await Project.create({
      title,
      description,
      status: status || "pending",
      organization: organizationId,
      createdBy: (req as any).user?.userId,
    });


    res.status(201).json({ success: true, data: project });
  } catch (error) {
    next(error);
  }
};




//// get projects by organization
export const getOrganizationProjects = async (req: Request, res: Response, next: NextFunction) => {


  try {

    const { organizationId } = req.params as any;

    const projects = await Project.find({ organization: organizationId }).sort({ createdAt: -1 });

    res.status(200).json({ success: true, data: projects });

  } catch (error) {
    next(error);
  }
};




//// get all projects
export const getProjectById = async (req: Request, res: Response, next: NextFunction) => {

  try {

    const { organizationId, projectId } = req.params as any;
    
    const project = await Project.findOne({ _id: projectId, organization: organizationId });

    if (!project) return res.status(404).json({ success: false, message: "Project not found" });
    res.status(200).json({ success: true, data: project });
  } catch (error) {
    next(error);
  }
};



//// update project
export const updateProject = async (req: Request, res: Response, next: NextFunction) => {

  try {

    const { organizationId, projectId } = req.params as any;
    const userId = (req as any).user?.userId;
    const role = await getMemberRole(organizationId, userId);

    if (!role || !MANAGE_ROLES.includes(role)) {
      return res.status(403).json({ success: false, message: "Permission denied" });
    }

    const { title, description, status } = req.body;

    const project = await Project.findOneAndUpdate(
      { _id: projectId, organization: organizationId },
      { title, description, status },
      { new: true }
    );


    if (!project) return res.status(404).json({ success: false, message: "Project not found" });

    res.status(200).json({ success: true, data: project });
  } catch (error) {
    next(error);
  }
};




//// delete project 
export const deleteProject = async (req: Request, res: Response, next: NextFunction) => {

  try {

    const { organizationId, projectId } = req.params as any;
    const userId = (req as any).user?.userId;
    const role = await getMemberRole(organizationId, userId);

    /// no permission to delete project
    if (!role || !MANAGE_ROLES.includes(role)) {
      return res.status(403).json({ success: false, message: "Permission denied" });
    }

    
    const project = await Project.findOneAndDelete({ _id: projectId, organization: organizationId });


    if (!project) return res.status(404).json({ success: false, message: "Project not found" });
    
    res.status(200).json({ success: true, message: "Project deleted" });

  } catch (error) {
    next(error);
  }
};
