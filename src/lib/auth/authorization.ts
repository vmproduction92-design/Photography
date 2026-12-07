import "server-only";
import { isValidObjectId } from "mongoose";
import { auth } from "./auth";
import { connectMongoDB } from "../db/mongodb";
import { Admin } from "../../models/Admin";

export async function getActiveAdmin() {
  const session = await auth();
  const id = session?.user?.id;
  if (!id || !isValidObjectId(id)) return null;
  await connectMongoDB();
  const admin = await Admin.findOne({ _id: id, isActive: true, role: "admin" }).select("email role").lean().exec();
  if (!admin) return null;
  return { id: admin._id.toString(), email: admin.email, role: admin.role };
}
