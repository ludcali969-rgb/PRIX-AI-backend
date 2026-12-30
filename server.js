
const express = require("express");
const OpenAI = require("openai");
const cors = require("cors");
const multer = require("multer");

const app = express();

app.use(cors());
app.use(express.json());

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 20 * 1024 * 1024
  }
});

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

// HOME
app.get("/", (req, res) => {
  res.send("PRIX AI Backend is running!");
});

// CHAT
app.post("/chat", async (req, res) => {
  try {
    const { message } = req.body;

    if (!message) {
      return res.status(400).json({
        error: "Please enter a message."
      });
    }

    const response = await client.responses.create({
      model: "gpt-6.3-astra",
      instructions:
        "You are PRIX AI, a helpful and intelligent AI assistant.",
      input: message
    });

    res.json({
      reply: response.output_text
    });

  } catch (error) {
    console.error("Chat error:", error);

    res.status(500).json({
      error: "PRIX AI could not respond."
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
