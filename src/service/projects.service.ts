import Project, { type IProject } from "../model/project.model.js";



/** Mirrors the `status` enum declared on the project schema. */
type ProjectStatus = IProject["status"];



interface CreateProjectInput {
  title: string;
  description?: string;
  status?: ProjectStatus;
}


interface UpdateProjectInput {
  title?: string;
  description?: string;
  status?: ProjectStatus;
}


export class ProjectService {


  // GET ALL PROJECTS
  async getAllProjects() {
    return await Project.find().sort({ createdAt: -1 });
  }


  // GET PROJECT BY ID
  async getProjectById(id: string) {
    return await Project.findById(id);
  }



  // CREATE PROJECT
  async createProject(data: CreateProjectInput) {
    // `description` is optional and `exactOptionalPropertyTypes` is on, so an
    // explicit `undefined` is not assignable — only spread it when present.
    return await Project.create({
      title: data.title,
      ...(data.description === undefined
        ? {}
        : { description: data.description }),
      status: data.status ?? "pending",
    });
  }


  // UPDATE PROJECT
  async updateProject(
    id: string,
    data: UpdateProjectInput
  ) {
    return await Project.findByIdAndUpdate(
      id,
      { $set: data },
      {
        new: true,
        runValidators: true,
      }
    );
  }

  // DELETE PROJECT
  async deleteProject(id: string): Promise<boolean> {
    const deletedProject = await Project.findByIdAndDelete(id);

    return deletedProject !== null;
  }
}