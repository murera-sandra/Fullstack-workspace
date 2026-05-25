import mongoose  from "mongoose";
 

export const connectDB = async () => {
    try{
        const conn = await mongoose.connect(process.env.MONGO_URI)
        console.log("mongodb connected successfully");
    }catch(error){
        console.error("mongodb connection failed",error);
        process.exit(1);

    } 
    }