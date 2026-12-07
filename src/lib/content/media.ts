import "server-only";
import { randomUUID } from "node:crypto";
import { v2 as cloudinary } from "cloudinary";
import { connectMongoDB } from "@/lib/db/mongodb";
import { Media } from "@/models/Media";

const MAX_BYTES = 90 * 1024 * 1024;
const MAX_DURATION = 120;

function configureCloudinary() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret) throw new Error("Cloudinary is not configured.");
  cloudinary.config({ cloud_name: cloudName, api_key: apiKey, api_secret: apiSecret, secure: true });
  return { cloudName, apiKey, apiSecret };
}

export async function prepareHeroUpload(type: "image" | "video", adminId: string) {
  const { cloudName, apiKey, apiSecret } = configureCloudinary();
  await connectMongoDB();
  const publicId = `meraj/hero/${randomUUID()}`;
  const timestamp = Math.floor(Date.now() / 1000);
  const params: Record<string, string | number> = { timestamp, public_id: publicId, overwrite: "false" };
  if (type === "video") params.eager = "vc_h264,f_mp4|so_0,f_jpg";
  const signature = cloudinary.utils.api_sign_request(params, apiSecret);
  const media = await Media.create({ cloudinaryPublicId: publicId, secureUrl: `https://res.cloudinary.com/${cloudName}/${type}/upload/${publicId}`, assetType: type, processingStatus: "pending", uploadedBy: adminId });
  return { id: media._id.toString(), cloudName, apiKey, params, signature, type, maxBytes: MAX_BYTES };
}

export async function finishHeroUpload(id: string, adminId: string) {
  configureCloudinary();
  await connectMongoDB();
  const media = await Media.findOne({ _id: id, uploadedBy: adminId });
  if (!media) throw new Error("Upload not found.");
  if (media.processingStatus === "ready") return { id: media._id.toString(), type: media.assetType, url: media.deliveryUrl, poster: media.posterUrl, width: media.width, height: media.height, bytes: media.fileSize, duration: media.duration, rotation: 0 };
  if (media.processingStatus !== "pending") throw new Error("Upload could not be processed.");
  const asset = await cloudinary.api.resource(media.cloudinaryPublicId, { resource_type: media.assetType, derived: true, media_metadata: true });
  const formats = media.assetType === "video" ? ["mp4", "mov", "webm"] : ["jpg", "jpeg", "png", "webp"];
  if (!formats.includes(asset.format) || asset.bytes > MAX_BYTES || (media.assetType === "video" && (!asset.duration || asset.duration > MAX_DURATION))) {
    media.processingStatus = "failed";
    await media.save();
    throw new Error("Unsupported file or the video exceeds two minutes or 90 MB.");
  }
  const derived: Array<{ secure_url?: string; transformation?: string }> = asset.derived ?? [];
  const video = derived.find((item) => item.transformation?.includes("vc_h264") && item.secure_url?.endsWith(".mp4"));
  const poster = derived.find((item) => item.transformation?.includes("so_0") && item.secure_url?.endsWith(".jpg"));
  if (media.assetType === "video" && (!video?.secure_url || !poster?.secure_url)) throw new Error("Video processing is not complete. Try again shortly.");
  media.secureUrl = asset.secure_url;
  media.originalFormat = asset.format;
  media.fileSize = asset.bytes;
  media.width = asset.width;
  media.height = asset.height;
  media.duration = asset.duration;
  media.deliveryUrl = video?.secure_url ?? asset.secure_url;
  media.posterUrl = poster?.secure_url;
  media.deliveryFormat = media.assetType === "video" ? "mp4" : asset.format;
  media.videoCodec = media.assetType === "video" ? "h264" : undefined;
  media.processingStatus = "ready";
  await media.save();
  return { id: media._id.toString(), type: media.assetType, url: media.deliveryUrl, poster: media.posterUrl, width: media.width, height: media.height, bytes: media.fileSize, duration: media.duration, rotation: 0 };
}

export async function rotateHeroVideo(id: string, rotation: 0 | 90 | 180 | 270, adminId: string) {
  configureCloudinary();
  await connectMongoDB();
  const media = await Media.findOne({ _id: id, uploadedBy: adminId, assetType: "video", processingStatus: "ready" });
  if (!media) throw new Error("Upload not found.");
  let url = media.deliveryUrl;
  let poster = media.posterUrl;
  if (rotation !== 0) {
    let variant = media.variants?.find((item) => item.rotation === rotation);
    if (!variant) {
      const result = await cloudinary.uploader.explicit(media.cloudinaryPublicId, { type: "upload", resource_type: "video", eager: [{ angle: rotation, video_codec: "h264", fetch_format: "mp4" }, { angle: rotation, start_offset: 0, fetch_format: "jpg" }] });
      const video = result.eager?.find((item: { format?: string }) => item.format === "mp4");
      const image = result.eager?.find((item: { format?: string }) => item.format === "jpg");
      if (!video?.secure_url || !image?.secure_url) throw new Error("Video processing is not complete. Try again shortly.");
      variant = { rotation, url: video.secure_url, poster: image.secure_url };
      await Media.updateOne({ _id: media._id, "variants.rotation": { $ne: rotation } }, { $push: { variants: variant } });
    }
    url = variant.url; poster = variant.poster;
  }
  if (!url || !poster) throw new Error("Video processing is not complete. Try again shortly.");
  return { id: media._id.toString(), type: "video", url, poster, width: media.width, height: media.height, bytes: media.fileSize, duration: media.duration, rotation };
}

export async function generateHeroPoster(id: string, rotation: 0 | 90 | 180 | 270, offset: number, adminId: string) {
  configureCloudinary();
  await connectMongoDB();
  const media = await Media.findOne({ _id: id, uploadedBy: adminId, assetType: "video", processingStatus: "ready" });
  if (!media || !media.duration || offset >= media.duration) throw new Error("Choose a frame within the video.");
  if (rotation && !media.variants?.some((variant) => variant.rotation === rotation)) throw new Error("Process the video rotation first.");
  const cached = media.posters?.find((poster) => poster.rotation === rotation && poster.offset === offset);
  if (cached) return { poster: cached.url };
  const transformation = { ...(rotation ? { angle: rotation } : {}), start_offset: offset, fetch_format: "jpg" };
  const result = await cloudinary.uploader.explicit(media.cloudinaryPublicId, { type: "upload", resource_type: "video", eager: [transformation] });
  const poster = result.eager?.find((item: { format?: string }) => item.format === "jpg")?.secure_url;
  if (!poster) throw new Error("Video processing is not complete. Try again shortly.");
  await Media.updateOne({ _id: media._id, posters: { $not: { $elemMatch: { rotation, offset } } } }, { $push: { posters: { rotation, offset, url: poster } } });
  return { poster };
}
