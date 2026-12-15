import "server-only";

import { v2 as cloudinary } from "cloudinary";

export type CloudinaryEnvironment = {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
};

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

export function createImageUploadSignature(timestamp: number) {
  const config = getCloudinaryEnvironment();
  cloudinary.config({
    cloud_name: config.cloudName,
    api_key: config.apiKey,
    api_secret: config.apiSecret,
    secure: true,
  });

  const params = {
    allowed_formats: "jpg,png,webp",
    folder: "rd-construction",
    overwrite: false,
    timestamp,
  };

  return {
    ...params,
    api_key: config.apiKey,
    cloud_name: config.cloudName,
    signature: cloudinary.utils.api_sign_request(params, config.apiSecret),
    upload_url: `https://api.cloudinary.com/v1_1/${config.cloudName}/image/upload`,
  };
}
