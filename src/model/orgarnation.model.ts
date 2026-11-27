import mongoose ,{ Schema , Document} from "mongoose";




/// organation
export interface IOragation extends Document {
    name: string,
    slug: string,
    owner: mongoose.Types.ObjectId,
    createAt: Date,
    updateAt: Date,
}





const organationSchema = new Schema<IOragation> ({
    name: {
        type: String,
        required: true,
        trim: true,
        Minlength: 7,
        Maxlength: 20,
    },
    slug: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        lowercase: true,
    },
    owner: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true,

    },

}, {
    timestamps: true,
})





/// export 
export const Organization = mongoose.model<IOragation>(
    "Organization",
    organationSchema
)