import mongoose from "mongoose";


import { OrganationMember } from "../model/organation-member.model.js";
import { Organization, type IOragation } from "../model/orgarnation.model.js";





/// organation service 
export const createOrganization = async ({
  userId,
  name,
  description,
}: {
  userId: mongoose.Types.ObjectId | string;
  name: string;
  description?: string;
}) => {
  const session = await mongoose.startSession();

  // Assigned inside the transaction callback, so it needs an explicit type:
  // without one TypeScript only ever sees the initial `undefined`.
  let organization: mongoose.HydratedDocument<IOragation> | undefined;



  try {
    await session.withTransaction(async () => {
      // 1. Generate a slug
      const slug = name
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");



      // 2. Create organization
      organization = new Organization({
        name,
        slug,
        description,
        owner: userId,
      });
      await organization.save({ session });



      // 3. Automatically make creator the owner
      const member = new OrganationMember({
        organation: organization._id,
        user: userId,
        role: "OWNER",
      });
      await member.save({ session });
    });

    return organization;
  } finally {
    await session.endSession();
  }
};