
const express = require("express");
const OpenAI = require("openai");
const cors = require("cors");
const multer = require("multer");

const app = express();

app.use(cors());
app.use(express.json({ limit: "10mb" }));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 20 * 1024 * 1024,
    files: 5
  }
});

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

// ACCEPT IMAGE UPLOADS
const receiveImages = (req, res, next) => {
  upload.array("images", 5)(req, res, (error) => {
    if (error) {
      console.error("Upload error:", error);

      return res.status(400).json({
        error:
          error.code === "LIMIT_FILE_SIZE"
            ? "Each image must be 20MB or smaller."
            : error.code === "LIMIT_FILE_COUNT"
            ? "You can upload a maximum of 5 images."
            : "There was a problem uploading your images."
      });
    }

    next();
  });
};

// HOME
app.get("/", (req, res) => {
  res.send("PRIX AI Backend is running!");
});

// CHAT WITH TEXT AND IMAGES
app.post("/chat", receiveImages, async (req, res) => {
  try {
    const message = req.body.message || "";
    const images = req.files || [];

    if (!message.trim() && images.length === 0) {
      return res.status(400).json({
        error: "Please enter a message or upload an image."
      });
    }

    // Prepare the message content
    const content = [];

    if (message.trim()) {
      content.push({
        type: "input_text",
        text: message
      });
    }

    // Validate and attach uploaded images
    for (const image of images) {
      const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/webp",
        "image/gif"
      ];

      if (!allowedTypes.includes(image.mimetype)) {
        return res.status(400).json({
          error: "Only JPEG, PNG, WEBP, and GIF images are supported."
        });
      }

      const base64Image = image.buffer.toString("base64");

      const imageDataUrl =
        `data:${image.mimetype};base64,${base64Image}`;

      content.push({
        type: "input_image",
        image_url: imageDataUrl
      });
    }

    const response = await client.responses.create({
      model: "gpt-6.3-astra",
      instructions:
        "You are PRIX AI, a helpful and intelligent AI assistant. When a user uploads an image, carefully examine the image and answer questions about it.",
      input: [
        {
          role: "user",
          content: content
        }
      ]
    });

    res.json({
      reply: response.output_text
    });

  } catch (error) {
    console.error("Chat error:", error);

    res.status(500).json({
      error: "PRIX AI could not respond. Please try again."
    });
  }
});

// VOICE TRANSCRIPTION
app.post(
  "/transcribe",
  upload.single("audio"),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          error: "Please upload a voice recording."
        });
      }

      const transcription =
        await client.audio.transcriptions.create({
          file: await OpenAI.toFile(
            req.file.buffer,
            req.file.originalname,
            { type: req.file.mimetype }
          ),
          model: "whisper-1"
        });

      res.json({
        text: transcription.text
      });

    } catch (error) {
      console.error("Transcription error:", error);

      res.status(500).json({
        error: "PRIX AI could not transcribe the recording."
      });
    }
  }
);

// START SERVER
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`PRIX AI running on port ${PORT}`);
});
