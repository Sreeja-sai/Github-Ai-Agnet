const fs = require("fs");
const path = require("path");
const { log, info, success, error } = require("./colors");
const CONFIG = require("../../config");

const TEMP_AUDIO_FILE = path.join(__dirname, "../../temp_recording.wav");

// Records audio from microphone for specified duration
const recordAudio = (durationSeconds) => {
  return new Promise((resolve, reject) => {
    let record;
    try {
      record = require("node-record-lpcm16");
    } catch (err) {
      reject(new Error("node-record-lpcm16 not installed. Run: npm install"));
      return;
    }

    const fileStream = fs.createWriteStream(TEMP_AUDIO_FILE, { encoding: "binary" });

    log(info(`Recording for ${durationSeconds} seconds... Speak now!`));

    const recording = record.record({
      sampleRate: 16000,
      channels: 1,
      audioType: "wav",
      recorder: "sox",
    });

    const stream = recording.stream();
    stream.pipe(fileStream);

    const timeout = setTimeout(() => {
      recording.stop();
      log(success("Recording complete."));
      resolve(TEMP_AUDIO_FILE);
    }, durationSeconds * 1000);

    stream.on("error", (err) => {
      clearTimeout(timeout);
      reject(new Error(`Recording error: ${err.message}`));
    });

    fileStream.on("error", (err) => {
      clearTimeout(timeout);
      recording.stop();
      reject(new Error(`File write error: ${err.message}`));
    });
  });
};

// Transcribes audio file using Groq Whisper API
const transcribeAudio = async (groqClient, filePath) => {
  const transcription = await groqClient.audio.transcriptions.create({
    file: fs.createReadStream(filePath),
    model: CONFIG.voice.model,
    response_format: "text",
  });
  return transcription;
};

// Records and transcribes in one step
const voiceToText = async (groqClient, durationSeconds) => {
  const duration = durationSeconds || CONFIG.voice.defaultDuration;
  const audioFile = await recordAudio(duration);

  log(info("Transcribing..."));
  const text = await transcribeAudio(groqClient, audioFile);

  // Clean up temp file
  cleanup();

  return text.trim();
};

// Cleanup function to remove temp file
const cleanup = () => {
  try {
    if (fs.existsSync(TEMP_AUDIO_FILE)) {
      fs.unlinkSync(TEMP_AUDIO_FILE);
    }
  } catch (e) {
    // Ignore cleanup errors
  }
};

module.exports = {
  recordAudio,
  transcribeAudio,
  voiceToText,
  cleanup,
};
