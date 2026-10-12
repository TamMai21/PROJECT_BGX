import { v2 as cloudinary } from "cloudinary";

require("dotenv").config();

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
});

const assertCloudinaryConfigured = () => {
    const { cloud_name, api_key, api_secret } = cloudinary.config();
    if (!cloud_name || !api_key || !api_secret) {
        throw new Error("Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET.");
    }
};

const uploadImage = (buffer, options = {}) => {
    assertCloudinaryConfigured();

    return new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
            { resource_type: "image", ...options },
            (error, result) => {
                if (error) return reject(error);
                if (!result) return reject(new Error("Cloudinary returned no upload result."));
                resolve(result);
            }
        );
        stream.end(buffer);
    });
};

const getImageUrl = (publicId) => {
    assertCloudinaryConfigured();
    if (!publicId) throw new Error("Cloudinary public ID is required.");
    return cloudinary.url(publicId, { resource_type: "image", secure: true });
};

export { uploadImage, getImageUrl };
