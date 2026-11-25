import User from "../model/user.model.js";




/// interface data

interface CreateUserData {
    name: string;
    email: string;
    password: string;
}



// user create
export const CreateUser = async (data: CreateUserData) => {


    // find existing user
    const existingUser = await User.findOne({
        email: data.email
    })



    // if user exist
    if (existingUser) {
        throw new Error("User Already Exist");
    }



    // if not then create user
    const user = await User.create(data);
    return user;

};





// get user Id
export const getUserById = async (userId: string) => {
  const user = await User.findById(userId);

  if (!user) {
    throw new Error("User not found");
  }

  return user;
};


// getall user

export const getAllUsers = async () => {
  return await User.find();
};