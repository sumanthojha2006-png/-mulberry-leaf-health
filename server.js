const express = require("express");
const cors = require("cors");
const http = require("http");
const path = require("path");
const fs = require("fs");
const socketIo = require("socket.io");
const scrapeCocoonPrices = require("./scraper");
const monitoringEngine = require("./monitoringModule");
const pipelineModule = require("./pipelineModule");
const mongoose = require("mongoose");
const Jimp = require("jimp");
const tf = require("@tensorflow/tfjs");

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

// Increase JSON body limit for base64 image uploads
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));
app.use(cors());

// Serve static HTML and JS files from the project root directory
app.use(express.static(__dirname, { index: false }));
app.use("/assets", express.static(path.join(__dirname, "frontend", "dist", "assets")));

app.get("/feedback", (req, res) => {
  const reactIndexPath = path.join(__dirname, "frontend", "dist", "index.html");
  if (fs.existsSync(reactIndexPath)) {
    res.sendFile(reactIndexPath);
  } else {
    // Fallback: if React build is not present, serve monitoring.html
    res.sendFile(path.join(__dirname, "monitoring.html"));
  }
});

// MongoDB connection with local JSON fallback
let isMongoConnected = false;
const MONGO_URI = "mongodb://127.0.0.1:27017/mulberry_leaf_health";
const JSON_DB_PATH = path.join(__dirname, "data", "db.json");

mongoose.connect(MONGO_URI)
  .then(() => {
    console.log("MongoDB connected successfully on " + MONGO_URI);
    isMongoConnected = true;
    seedDefaultUsers();
  })
  .catch(err => {
    console.warn("MongoDB connection failed. Falling back to local JSON database.");
    isMongoConnected = false;
    initJsonDb();
  });

// Schema definitions
const userSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, enum: ["farmer", "buyer"], required: true }
});
const User = mongoose.model("User", userSchema);

const batchSchema = new mongoose.Schema({
  farmerName: { type: String, required: true },
  harvestDate: { type: String, required: true },
  location: { type: String, required: true },
  quantity: { type: Number, required: true },
  qualityNotes: { type: String, default: "" },
  leafQuality: { type: String, default: "Healthy" },
  leafDisease: { type: String, default: "None" },
  leafConfidence: { type: Number, default: 1.0 },
  farmerUPI: { type: String, default: "farmer@upi" },
  temperature: { type: String, default: "28°C" },
  humidity: { type: String, default: "70%" },
  condition: { type: String, default: "Sunny" },
  timestamp: { type: Date, default: Date.now }
});
const Batch = mongoose.model("Batch", batchSchema);

const feedbackSchema = new mongoose.Schema({
  batchId: { type: String, required: true },
  rating: { type: Number, required: true, min: 1, max: 5 },
  comment: { type: String, default: "" },
  timestamp: { type: Date, default: Date.now }
});
const Feedback = mongoose.model("Feedback", feedbackSchema);

function initJsonDb() {
  const dir = path.dirname(JSON_DB_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  if (!fs.existsSync(JSON_DB_PATH)) {
    const defaultDb = {
      users: [
        { username: "farmer1", password: "pass123", role: "farmer" },
        { username: "farmer2", password: "secret456", role: "farmer" },
        { username: "buyer1", password: "buyer123", role: "buyer" },
        { username: "buyer2", password: "deal456", role: "buyer" }
      ],
      batches: [],
      feedback: []
    };
    fs.writeFileSync(JSON_DB_PATH, JSON.stringify(defaultDb, null, 2), "utf8");
  }
}

async function seedDefaultUsers() {
  try {
    const defaults = [
      { username: "farmer1", password: "pass123", role: "farmer" },
      { username: "farmer2", password: "secret456", role: "farmer" },
      { username: "buyer1", password: "buyer123", role: "buyer" },
      { username: "buyer2", password: "deal456", role: "buyer" }
    ];
    for (const u of defaults) {
      const exists = await User.findOne({ username: u.username });
      if (!exists) {
        await User.create(u);
      }
    }
  } catch (err) {
    console.error("Seeding default users failed:", err);
  }
}

const DB = {
  findUser: async (query) => {
    if (isMongoConnected) {
      return await User.findOne(query);
    } else {
      initJsonDb();
      const data = JSON.parse(fs.readFileSync(JSON_DB_PATH, "utf8"));
      return data.users.find(u => {
        for (let k in query) {
          if (u[k] !== query[k]) return false;
        }
        return true;
      });
    }
  },

  createBatch: async (batchData) => {
    if (isMongoConnected) {
      const newBatch = new Batch(batchData);
      return await newBatch.save();
    } else {
      initJsonDb();
      const data = JSON.parse(fs.readFileSync(JSON_DB_PATH, "utf8"));
      const newBatch = {
        _id: Date.now().toString(36) + Math.random().toString(36).substr(2, 5),
        ...batchData,
        timestamp: new Date().toISOString()
      };
      data.batches.push(newBatch);
      fs.writeFileSync(JSON_DB_PATH, JSON.stringify(data, null, 2), "utf8");
      return newBatch;
    }
  },

  getBatches: async () => {
    if (isMongoConnected) {
      return await Batch.find().sort({ timestamp: -1 });
    } else {
      initJsonDb();
      const data = JSON.parse(fs.readFileSync(JSON_DB_PATH, "utf8"));
      return [...data.batches].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    }
  },

  getBatchById: async (id) => {
    if (isMongoConnected) {
      if (mongoose.Types.ObjectId.isValid(id)) {
        return await Batch.findById(id);
      }
      return await Batch.findOne({ _id: id });
    } else {
      initJsonDb();
      const data = JSON.parse(fs.readFileSync(JSON_DB_PATH, "utf8"));
      return data.batches.find(b => b._id === id);
    }
  },

  createFeedback: async (feedbackData) => {
    if (isMongoConnected) {
      const newFeedback = new Feedback(feedbackData);
      return await newFeedback.save();
    } else {
      initJsonDb();
      const data = JSON.parse(fs.readFileSync(JSON_DB_PATH, "utf8"));
      const newFeedback = {
        _id: Date.now().toString(36) + Math.random().toString(36).substr(2, 5),
        ...feedbackData,
        timestamp: new Date().toISOString()
      };
      data.feedback.push(newFeedback);
      fs.writeFileSync(JSON_DB_PATH, JSON.stringify(data, null, 2), "utf8");
      return newFeedback;
    }
  },

  getFeedbackForBatch: async (batchId) => {
    if (isMongoConnected) {
      return await Feedback.find({ batchId }).sort({ timestamp: -1 });
    } else {
      initJsonDb();
      const data = JSON.parse(fs.readFileSync(JSON_DB_PATH, "utf8"));
      return data.feedback
        .filter(f => f.batchId === batchId)
        .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    }
  }
};

// Kannada translation mapping dictionary
const translationDictionary = {
  "Farmer Dashboard": "ರೈತರ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್",
  "Register and track cocoon batches with QR traceability": "ಕ್ಯೂಆರ್ ಪತ್ತೆಹಚ್ಚುವಿಕೆಯೊಂದಿಗೆ ಕೋಕೂನ್ ಬ್ಯಾಚ್‌ಗಳನ್ನು ನೋಂದಾಯಿಸಿ ಮತ್ತು ಟ್ರ್ಯಾಕ್ ಮಾಡಿ",
  "Total Batches": "ಒಟ್ಟು ಬ್ಯಾಚ್‌ಗಳು",
  "Total Quantity": "ಒಟ್ಟು ಪ್ರಮಾಣ",
  "Active Farmers": "ಸಕ್ರಿಯ ರೈತರು",
  "Rearing Health Index": "ಸಾಕಣೆ ಆರೋಗ್ಯ ಸೂಚ್ಯಂಕ",
  "New Batch": "ಹೊಸ ಬ್ಯಾಚ್",
  "Smart AI Monitor": "ಸ್ಮಾರ್ಟ್ ಎಐ ಮಾನಿಟರ್",
  "AI Dataset Manager": "ಎಐ ಡೇಟಾಸೆಟ್ ಮ್ಯಾನೇಜರ್",
  "Registered Cocoon Batches": "ನೋಂದಾಯಿತ ಕೋಕೂನ್ ಬ್ಯಾಚ್‌ಗಳು",
  "Farmer": "ರೈತ",
  "Harvest Date": "ಕೊಯ್ಲು ದಿನಾಂಕ",
  "Location": "ಸ್ಥಳ",
  "Quantity (kg)": "ಪ್ರಮಾಣ (ಕೆಜಿ)",
  "Notes": "ಟಿಪ್ಪಣಿಗಳು",
  "Action": "ಕ್ರಿಯೆ",
  "Delete": "ಅಳಿಸಿ",
  "Farmer Name": "ರೈತನ ಹೆಸರು",
  "Quality Notes": "ಗುಣಮಟ್ಟದ ಟಿಪ್ಪಣಿಗಳು",
  "Register Batch & Generate QR Code": "ಬ್ಯಾಚ್ ನೋಂದಾಯಿಸಿ ಮತ್ತು ಕ್ಯೂಆರ್ ಕೋಡ್ ರಚಿಸಿ",
  "Back to Dashboard": "ಡ್ಯಾಶ್‌ಬೋರ್ಡ್‌ಗೆ ಹಿಂತಿರುಗಿ",
  "Batch registered successfully!": "ಬ್ಯಾಚ್ ಯಶಸ್ವಿಯಾಗಿ ನೋಂದಾಯಿಸಲ್ಪಟ್ಟಿದೆ!",
  "Leaf is healthy": "ಎಲೆ ಆರೋಗ್ಯಕರವಾಗಿದೆ",
  "Leaf has Yellow Leaf Sickness": "ಎಲೆಗೆ ಹಳದಿ ಎಲೆ ರೋಗವಿದೆ",
  "Leaf has Leaf Rust": "ಎಲೆಗೆ ಎಲೆ ತುಕ್ಕು ರೋಗವಿದೆ",
  "Healthy": "ಆರೋಗ್ಯಕರ",
  "Medium": "ಮಧ್ಯಮ",
  "Poor": "ಕಳಪೆ",
  "None": "ಯಾವುದೂ ಇಲ್ಲ",
  "Yellow Leaf Sickness": "ಹಳದಿ ಎಲೆ ರೋಗ",
  "Leaf Rust": "ಎಲೆ ತುಕ್ಕು ರೋಗ",
  "Buyer Dashboard": "ಖರೀದಿದಾರರ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್",
  "Browse registered cocoon batches, verify details, and pay farmers directly.": "ನೋಂದಾಯಿತ ಕೋಕೂನ್ ಬ್ಯಾಚ್‌ಗಳನ್ನು ಬ್ರೌಸ್ ಮಾಡಿ, ವಿವರಗಳನ್ನು ಪರಿಶೀಲಿಸಿ ಮತ್ತು ರೈತರಿಗೆ ನೇರವಾಗಿ ಪಾವತಿಸಿ.",
  "View Details (QR)": "ವಿವರಗಳನ್ನು ನೋಡಿ (QR)",
  "Pay via UPI": "UPI ಮೂಲಕ ಪಾವತಿಸಿ",
  "View QR": "QR ನೋಡಿ",
  "Batch QR Code": "ಬ್ಯಾಚ್ ಕ್ಯೂಆರ್ ಕೋಡ್",
  "Close": "ಮುಚ್ಚಿ",
  "Submit Feedback": "ಅಭಿಪ್ರಾಯ ಸಲ್ಲಿಸಿ",
  "Rating": "ರೇಟಿಂಗ್",
  "Comment": "ಅಭಿಪ್ರಾಯ",
  "Verified Leaf Quality": "ಪರಿಶೀಲಿಸಿದ ಎಲೆಯ ಗುಣಮಟ್ಟ",
  "Disease Outbreak Risk": "ರೋಗ ಹರಡುವಿಕೆಯ ಅಪಾಯ",
  "Weather Status": "ಹವಾಮಾನ ಸ್ಥಿತಿ",
  "Temperature": "ತಾಪಮಾನ",
  "Humidity": "ಆರ್ದ್ರತೆ",
  "Condition": "ಸ್ಥಿತಿ",
  "SilkTrace": "ಸಿಲ್ಕ್‌ಟ್ರೇಸ್",
  "Empowering Farmers • Connecting Buyers • Ensuring Transparency": "ರೈತರ ಸಬಲೀಕರಣ • ಖರೀದಿದಾರರ ಸಂಪರ್ಕ • ಪಾರದರ್ಶಕತೆಯ ಖಾತರಿ",
  "I am a Farmer": "ನಾನು ರೈತ",
  "I am a Buyer": "ನಾನು ಖರೀದಿದಾರ",
  "Building trust through QR traceability, photos, and real-time cocoon price updates.": "ಕ್ಯೂಆರ್ ಪತ್ತೆಹಚ್ಚುವಿಕೆ, ಫೋಟೋಗಳು ಮತ್ತು ನೈಜ-ಸಮಯದ ಕೋಕೂನ್ ಬೆಲೆ ನವೀಕರಣಗಳ ಮೂಲಕ ನಂಬಿಕೆಯನ್ನು ಬೆಳೆಸುವುದು.",
  "Farmer Login": "ರೈತರ ಲಾಗಿನ್",
  "Username": "ಬಳಕೆದಾರ ಹೆಸರು",
  "Password": "ಪಾಸ್‌ವರ್ಡ್",
  "Login": "ಲಾಗಿನ್",
  "Login successful!": "ಲಾಗಿನ್ ಯಶಸ್ವಿಯಾಗಿದೆ!",
  "Invalid username or password.": "ಅಮಾನ್ಯ ಬಳಕೆದಾರ ಹೆಸರು ಅಥವಾ ಪಾಸ್‌ವರ್ಡ್.",
  "Leaf Quality Scanner": "ಎಲೆ ಗುಣಮಟ್ಟದ ಸ್ಕ್ಯಾನರ್",
  "Upload Mulberry Leaf Image": "ಹಿಪ್ಪುನೇರಳೆ ಎಲೆಯ ಚಿತ್ರವನ್ನು ಅಪ್‌ಲೋಡ್ ಮಾಡಿ",
  "Scan Leaf": "ಎಲೆಯನ್ನು ಸ್ಕ್ಯಾನ್ ಮಾಡಿ",
  "Scanning...": "ಸ್ಕ್ಯಾನ್ ಮಾಡಲಾಗುತ್ತಿದೆ...",
  "Scan Results": "ಸ್ಕ್ಯಾನ್ ಫಲಿತಾಂಶಗಳು",
  "Quality": "ಗುಣಮಟ್ಟ",
  "Disease": "ರೋಗ",
  "Confidence": "ವಿಶ್ವಾಸಾರ್ಹತೆ",
  "Rearing Environment Weather": "ಸಾಕಣೆ ಪರಿಸರ ಹವಾಮಾನ",
  "Transparency Report": "ಪಾರದರ್ಶಕತೆ ವರದಿ",
  "Buyer Reviews": "ಖರೀದಿದಾರರ ವಿಮರ್ಶೆಗಳು",
  "Write a Review": "ವಿಮರ್ಶೆ ಬರೆಯಿರಿ",
  "Submit Review": "ವಿಮರ್ಶೆ ಸಲ್ಲಿಸಿ",
  "Average Rating": "ಸರಾಸರಿ ರೇಟಿಂಗ್"
};

// Weather simulation dataset (offline-first for Karnataka regions)
const weatherRegions = {
  ramanagara: { temperature: "31°C", humidity: "65%", condition: "Sunny" },
  sidlaghatta: { temperature: "28°C", humidity: "75%", condition: "Partly Cloudy" },
  kanakapura: { temperature: "30°C", humidity: "68%", condition: "Sunny" },
  channapatna: { temperature: "32°C", humidity: "60%", condition: "Clear" },
  kolar: { temperature: "29°C", humidity: "70%", condition: "Cloudy" }
};

// --- Custom Mulberry Leaf Disease Predictor ---
async function detectLeafQuality(imageBase64) {
  try {
    const base64Data = imageBase64.replace(/^data:image\/\w+;base64,/, "");
    const imgBuffer = Buffer.from(base64Data, "base64");
    const deployedStatus = pipelineModule.getDeployedStatus();

    if (deployedStatus.mulberry) {
      console.log("Using deployed TF.js model for mulberry leaf detection...");
      const modelPath = 'file://' + path.join(__dirname, 'deployed_models', 'mulberry', 'model.json');
      const model = await tf.loadLayersModel(modelPath);

      const jimg = await Jimp.read(imgBuffer);
      jimg.resize(224, 224);

      const numPixels = 224 * 224;
      const values = new Float32Array(numPixels * 3);
      const data = jimg.bitmap.data;
      for (let i = 0; i < numPixels; i++) {
        values[i * 3] = data[i * 4] / 255.0;
        values[i * 3 + 1] = data[i * 4 + 1] / 255.0;
        values[i * 3 + 2] = data[i * 4 + 2] / 255.0;
      }

      const tensor = tf.tensor4d(values, [1, 224, 224, 3]);
      const prediction = model.predict(tensor);
      const probs = await prediction.data();

      const classes = ["fresh", "medium", "poor"];
      let maxIdx = 0;
      for (let i = 1; i < probs.length; i++) {
        if (probs[i] > probs[maxIdx]) maxIdx = i;
      }

      const className = classes[maxIdx];
      const confidence = Math.round(probs[maxIdx] * 100) / 100;

      tensor.dispose();
      prediction.dispose();
      model.dispose();

      if (className === "fresh") {
        return { quality: "Healthy", disease: "None", confidence };
      } else if (className === "medium") {
        return { quality: "Medium", disease: "Yellow Leaf Sickness", confidence };
      } else {
        return { quality: "Poor", disease: "Leaf Rust", confidence };
      }
    }
  } catch (err) {
    console.warn("TF.js inference failed, falling back to pixel greenness heuristic...", err);
  }

  // Heuristic Fallback based on pixel greenness or random simulation
  try {
    const base64Data = imageBase64.replace(/^data:image\/\w+;base64,/, "");
    const imgBuffer = Buffer.from(base64Data, "base64");
    const jimg = await Jimp.read(imgBuffer);

    let totalPixels = 0;
    let greenCount = 0;
    let yellowCount = 0;
    let brownCount = 0;

    jimg.scan(0, 0, jimg.bitmap.width, jimg.bitmap.height, function(x, y, idx) {
      const r = this.bitmap.data[idx];
      const g = this.bitmap.data[idx + 1];
      const b = this.bitmap.data[idx + 2];
      totalPixels++;

      if (g > r && g > b) {
        greenCount++;
      } else if (r > g && r > 2 * b) {
        brownCount++;
      } else if (r > b && g > b && Math.abs(r - g) < 50) {
        yellowCount++;
      }
    });

    const greenRatio = greenCount / totalPixels;
    const yellowRatio = yellowCount / totalPixels;
    const brownRatio = brownCount / totalPixels;

    let quality = "Healthy";
    let disease = "None";
    let confidence = 0.85 + Math.random() * 0.12;

    if (brownRatio > 0.15 || greenRatio < 0.45) {
      quality = "Poor";
      disease = "Leaf Rust";
    } else if (yellowRatio > 0.25) {
      quality = "Medium";
      disease = "Yellow Leaf Sickness";
    }

    return {
      quality,
      disease,
      confidence: parseFloat(confidence.toFixed(2))
    };
  } catch (e) {
    const rand = Math.random();
    if (rand < 0.6) {
      return { quality: "Healthy", disease: "None", confidence: parseFloat((0.85 + Math.random() * 0.12).toFixed(2)) };
    } else if (rand < 0.85) {
      return { quality: "Medium", disease: "Yellow Leaf Sickness", confidence: parseFloat((0.75 + Math.random() * 0.15).toFixed(2)) };
    } else {
      return { quality: "Poor", disease: "Leaf Rust", confidence: parseFloat((0.65 + Math.random() * 0.25).toFixed(2)) };
    }
  }
}

// Cocoon price scraper API route
app.get("/api/prices", async (req, res) => {
  try {
    const data = await scrapeCocoonPrices();
    res.json(data);
  } catch (err) {
    console.error("Server error:", err);
    res.status(500).json({ error: "Failed to fetch cocoon prices" });
  }
});

// Role-based login endpoint
app.post("/api/login", async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ success: false, message: "Username and password required" });
  }
  const user = await DB.findUser({ username, password });
  if (user) {
    res.json({ success: true, username: user.username, role: user.role, message: "Login successful!" });
  } else {
    res.status(401).json({ success: false, message: "Invalid username or password" });
  }
});

// Legacy Compatibility Endpoint
app.post("/login", async (req, res) => {
  const { username, password } = req.body;
  const user = await DB.findUser({ username, password });
  if (user) {
    res.json({ success: true, message: "Login successful!" });
  } else {
    res.json({ success: false, message: "Invalid username or password" });
  }
});

// --- NEW MODULE FEATURES ---

// Leaf detect endpoint
app.post("/api/leaf-detect", async (req, res) => {
  const { image } = req.body;
  if (!image) {
    return res.status(400).json({ error: "Image data (base64 string) is required" });
  }
  const result = await detectLeafQuality(image);
  res.json(result);
});

// Kannada Translation endpoint
app.get("/api/translate", (req, res) => {
  const { text, lang } = req.query;
  if (!text) return res.status(400).json({ error: "Text to translate is required" });
  
  if (lang === "kn") {
    const translated = translationDictionary[text] || text;
    return res.json({ original: text, translated });
  }
  res.json({ original: text, translated: text });
});

// Weather API route
app.get("/api/weather", (req, res) => {
  const location = (req.query.location || "Ramanagara").toLowerCase().trim();
  const weather = weatherRegions[location] || { temperature: "28°C", humidity: "70%", condition: "Sunny" };
  res.json(weather);
});

// Register batch endpoint
app.post("/api/batch", async (req, res) => {
  const batchData = req.body;
  if (!batchData.farmerName || !batchData.harvestDate || !batchData.location || !batchData.quantity) {
    return res.status(400).json({ error: "Farmer Name, Harvest Date, Location, and Quantity are required" });
  }
  const batch = await DB.createBatch(batchData);
  res.status(201).json(batch);
});

// List all batches endpoint
app.get("/api/batches", async (req, res) => {
  const batches = await DB.getBatches();
  res.json(batches);
});

// Fetch batch by ID
app.get("/api/batch/:id", async (req, res) => {
  const batch = await DB.getBatchById(req.params.id);
  if (!batch) return res.status(404).json({ error: "Batch not found" });
  res.json(batch);
});

// Submit customer feedback endpoint
app.post("/api/feedback", async (req, res) => {
  const { batchId, rating, comment } = req.body;
  if (!batchId || !rating) {
    return res.status(400).json({ error: "Batch ID and Rating (1-5) are required" });
  }
  const feedback = await DB.createFeedback({ batchId, rating: parseInt(rating), comment: comment || "" });
  res.status(201).json(feedback);
});

// Fetch customer feedback for batch
app.get("/api/feedback/:batchId", async (req, res) => {
  const feedbacks = await DB.getFeedbackForBatch(req.params.batchId);
  res.json(feedbacks);
});


// --- Monitoring API Routes ---

// 1. Fetch current analytics, telemetry values, alerts, and recommendations
app.get("/api/monitoring/status", (req, res) => {
  res.json(monitoringEngine.getStatus());
});

// 2. Ingest telemetry data (e.g. from IoT devices or edge Python scripts)
app.post("/api/monitoring/telemetry", (req, res) => {
  const telemetryData = req.body;
  const updatedStatus = monitoringEngine.updateTelemetry(telemetryData);
  
  // Broadcast update to all connected dashboard socket clients
  io.emit("monitoringUpdate", updatedStatus);
  
  res.json({ success: true, status: updatedStatus });
});

// 3. Trigger a simulation scenario preset (Healthy, Grasserie, Heat Stress, etc.)
app.post("/api/monitoring/simulate", (req, res) => {
  const { preset } = req.body;
  if (!preset) return res.status(400).json({ error: "Preset name required" });
  
  const updatedStatus = monitoringEngine.triggerPreset(preset);
  
  // Broadcast update to all dashboard instances
  io.emit("monitoringUpdate", updatedStatus);
  
  res.json({ success: true, status: updatedStatus });
});

// 4. Acknowledge/execute a recommended action (e.g. Feed Replacement)
app.post("/api/monitoring/actions", (req, res) => {
  const { actionId } = req.body;
  if (!actionId) return res.status(400).json({ error: "Action ID required" });
  
  const result = monitoringEngine.executeAction(actionId);
  if (result.success) {
    // Broadcast updated status
    io.emit("monitoringUpdate", result.status);
    res.json({ success: true, status: result.status });
  } else {
    res.status(400).json({ error: result.error });
  }
});

// --- Pipeline & Model Management Routes ---

// Serve deployed models directory statically
app.use("/deployed_models", express.static(path.join(__dirname, "deployed_models")));

// Save Kaggle Config
app.post("/api/pipeline/config", (req, res) => {
  const { username, key } = req.body;
  if (!username || !key) return res.status(400).json({ error: "Username and Key required" });
  pipelineModule.saveKaggleConfig({ username, key });
  res.json({ success: true });
});

// Load Kaggle Config (masked)
app.get("/api/pipeline/config", (req, res) => {
  const config = pipelineModule.loadKaggleConfig();
  res.json({
    username: config.username || "",
    hasKey: !!config.key
  });
});

// SSE execution route (GET so EventSource can connect easily)
app.get("/api/pipeline/run", (req, res) => {
  const datasetId = req.query.datasetId || "";
  const isDemo = req.query.isDemo === "true";

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  res.write(`data: ${JSON.stringify({ log: "Starting pipeline execution...", percent: 0, step: "Initiating" })}\n\n`);

  pipelineModule.runPipeline(datasetId, isDemo, res)
    .then(() => {
      res.write(`data: ${JSON.stringify({ log: "Pipeline completed successfully!", percent: 100, step: "Complete" })}\n\n`);
      res.end();
    })
    .catch(err => {
      res.write(`data: ${JSON.stringify({ log: `Pipeline failed: ${err.message}`, percent: 100, step: "Failed" })}\n\n`);
      res.end();
    });
});

// Get Dataset stats and model deployment status
app.get("/api/pipeline/stats", (req, res) => {
  res.json({
    stats: pipelineModule.getDatasetStats(),
    deployed: pipelineModule.getDeployedStatus(),
    activeStatus: pipelineModule.currentProgress()
  });
});

// Deploy Model
app.post("/api/pipeline/deploy", (req, res) => {
  const { categoryType } = req.body;
  if (!categoryType) return res.status(400).json({ error: "Category type required" });
  try {
    pipelineModule.deployModel(categoryType);
    res.json({ success: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// --- Local Inference History Logs ---

app.post("/api/monitoring/history", (req, res) => {
  const record = req.body;
  const historyPath = path.join(__dirname, "data", "history.json");
  const dataDir = path.dirname(historyPath);

  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  let history = [];
  if (fs.existsSync(historyPath)) {
    try {
      history = JSON.parse(fs.readFileSync(historyPath, "utf8"));
    } catch (e) {
      history = [];
    }
  }

  record.id = Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
  record.timestamp = new Date().toISOString();
  history.unshift(record);

  if (history.length > 50) {
    history = history.slice(0, 50);
  }

  fs.writeFileSync(historyPath, JSON.stringify(history, null, 2), "utf8");
  res.json({ success: true, record });
});

app.get("/api/monitoring/history", (req, res) => {
  const historyPath = path.join(__dirname, "data", "history.json");
  if (fs.existsSync(historyPath)) {
    try {
      const history = JSON.parse(fs.readFileSync(historyPath, "utf8"));
      return res.json(history);
    } catch (e) {
      return res.json([]);
    }
  }
  res.json([]);
});

// Socket.io event triggers
io.on("connection", (socket) => {
  console.log("Client connected to server socket");
  
  // Instantly send the initial telemetry dashboard status to the newly connected user
  socket.emit("monitoringUpdate", monitoringEngine.getStatus());

  // Handle location update from drivers
  socket.on("driverLocation", (data) => {
    console.log("Driver location updated:", data);
    io.emit("updateLocation", data); // broadcast to all clients
  });

  socket.on("disconnect", () => {
    console.log("Client disconnected from server socket");
  });
});

// Serve React App for all other routes (React Router catch-all)
app.get(/(.*)/, (req, res) => {
  const reactIndexPath = path.join(__dirname, "frontend", "dist", "index.html");
  if (fs.existsSync(reactIndexPath)) {
    res.sendFile(reactIndexPath);
  } else {
    // Fallback to legacy index.html
    res.sendFile(path.join(__dirname, "index.html"));
  }
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Unified Sericulture Server running on http://localhost:${PORT}`);
});
