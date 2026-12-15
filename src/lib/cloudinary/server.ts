import "server-only";

import { v2 as cloudinary } from "cloudinary";

export type CloudinaryEnvironment = {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
};

export type CloudinaryResourceType = "image" | "video";

function requiredServerEnvironmentVariable(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Missing required server environment variable: ${name}`);
  }
  return value;
}

export function getCloudinaryEnvironment(): CloudinaryEnvironment {
  return {
    cloudName: requiredServerEnvironmentVariable("CLOUDINARY_CLOUD_NAME"),
    apiKey: requiredServerEnvironmentVariable("CLOUDINARY_API_KEY"),
    apiSecret: requiredServerEnvironmentVariable("CLOUDINARY_API_SECRET"),
  };
}

function configureCloudinary() {
  const config = getCloudinaryEnvironment();
  cloudinary.config({
    cloud_name: config.cloudName,
    api_key: config.apiKey,
    api_secret: config.apiSecret,
    secure: true,
  });
  return config;
}

export function createMediaUploadSignature(
  timestamp: number,
  resourceType: CloudinaryResourceType,
) {
  const config = configureCloudinary();

  const params = {
    allowed_formats: resourceType === "image" ? "jpg,jpeg,png,webp" : "mp4,mov,webm",
    folder: "rd-construction",
    overwrite: false,
    timestamp,
  };

  return {
    ...params,
    api_key: config.apiKey,
    cloud_name: config.cloudName,
    signature: cloudinary.utils.api_sign_request(params, config.apiSecret),
    upload_url: `https://api.cloudinary.com/v1_1/${config.cloudName}/${resourceType}/upload`,
  };
}

export async function deleteCloudinaryAsset(
  assetUrl: string,
  resourceType: CloudinaryResourceType,
): Promise<void> {
  const parsedUrl = new URL(assetUrl);
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  if (parsedUrl.protocol !== "https:" || parsedUrl.hostname !== "res.cloudinary.com") {
    return;
  }
  if (!cloudName) {
    throw new Error("Cloudinary is not configured for deleting uploaded assets");
  }

  const segments = parsedUrl.pathname.split("/").filter(Boolean);
  if (
    segments.length < 5 ||
    segments[0] !== cloudName ||
    segments[1] !== resourceType ||
    segments[2] !== "upload"
  ) {
    return;
  }

  const publicIdSegments = segments.slice(3);
  if (/^v\d+$/.test(publicIdSegments[0] ?? "")) {
    publicIdSegments.shift();
  }
  const filename = publicIdSegments.pop();
  if (!filename || publicIdSegments[0] !== "rd-construction") {
    return;
  }

  const decodedSegments = [...publicIdSegments, filename].map((segment) =>
    decodeURIComponent(segment),
  );
  if (
    decodedSegments.some((segment) =>
      segment === "." ||
      segment === ".." ||
      segment.includes("/") ||
      segment.includes("\\") ||
      /[\u0000-\u001f]/.test(segment),
    ) ||
    decodedSegments[0] !== "rd-construction"
  ) {
    return;
  }
  const lastSegment = decodedSegments.pop();
  if (!lastSegment) {
    return;
  }
  const publicId = [...decodedSegments, lastSegment.replace(/\.[^.]+$/, "")].join("/");
  configureCloudinary();
  const result = await cloudinary.uploader.destroy(publicId, {
    resource_type: resourceType,
    invalidate: true,
  });
  if (result.result !== "ok" && result.result !== "not found") {
    throw new Error("Cloudinary did not confirm asset deletion");
  }
}
