import mongoose from "mongoose";

export async function connectDB(uri){
  if(!uri) throw new Error("Missing MONGODB_URI");
  mongoose.set("strictQuery", true);
  await mongoose.connect(uri, { dbName: "ne_admin" });
  console.log("[db] connected:", mongoose.connection.name);
}
