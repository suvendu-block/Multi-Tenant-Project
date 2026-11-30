import mongoose ,{ Schema , Document} from "mongoose";
import { string } from "zod";



export type OrganationRole = "OWNER" | "ADMIN" | "MANAGER" | "MEMBER";


// type interface

export interface IOraganationMember extends Document {
    user: mongoose.Types.ObjectId;
    organation: mongoose.Types.ObjectId;
    role: OrganationRole;
    joinedAt: Date;
}




/////// organation schema 

const  organationMemberSchema = new Schema<IOraganationMember> ({
    user: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true,

    },
    organation: {
        type: Schema.Types.ObjectId,
        ref: "Organation",
        required: true
    },
    role: {
        type: String,
        enum: ["OWNER", "ADMIN", "MANAGER", "MEMBER"],
        default: "MEMBER",
    },
    joinedAt: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true
})


// prevent dublicate membership
organationMemberSchema.index(
    {user: 1,organation: 1},
    {unique: true}
)



export const OrganationMember = mongoose.model<IOraganationMember>(
    "OrganationMember",
    organationMemberSchema
)
