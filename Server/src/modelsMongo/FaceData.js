import mongoose from "mongoose";

const faceDataSchema = new mongoose.Schema({
    userId: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    registeredAt: { type: String, required: true },
    trainingImages: [
        {
            step: { type: String, required: true }, // center, left, right, up, down
            image: { type: String, required: true }, // base64 image data
            timestamp: { type: String, required: true }
        }
    ],
    faceEmbeddings: [
        {
            embedding: { type: [Number], required: true }, // Face embedding vector
            step: { type: String, required: true },
            confidence: { type: Number, default: 0 }
        }
    ],
    isActive: { type: Boolean, default: true },
    lastRecognizedAt: { type: String, default: null },
    recognitionCount: { type: Number, default: 0 }
}, {
    collection: "faceData",
    timestamps: true
});

// Index for faster queries
faceDataSchema.index({ userId: 1 });
faceDataSchema.index({ name: 1 });
faceDataSchema.index({ isActive: 1 });

const FaceData = mongoose.model("FaceData", faceDataSchema);

export { FaceData };