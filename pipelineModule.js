const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const https = require("https");
const AdmZip = require("adm-zip");
const Jimp = require("jimp");
const tf = require("@tensorflow/tfjs");

// Paths configuration
const BASE_DIR = path.resolve(__dirname);
const CONFIG_PATH = path.join(BASE_DIR, "config", "kaggle.json");
const DATASET_DIR = path.join(BASE_DIR, "dataset");
const MODELS_DIR = path.join(BASE_DIR, "models");
const TEMP_DIR = path.join(BASE_DIR, "temp");

// Categories structure
const PIPELINE_CATEGORIES = {
  silkworm: ["healthy", "diseased", "stressed"],
  mulberry: ["fresh", "medium", "poor"]
};

// State tracker for execution progress streaming
let activeLogStream = null;
let currentProgress = {
  status: "idle",
  step: "",
  percent: 0,
  logs: []
};

// Initialize folder structure
function initFolders() {
  const dirs = [
    path.join(BASE_DIR, "config"),
    TEMP_DIR,
    DATASET_DIR,
    MODELS_DIR,
    path.join(MODELS_DIR, "silkworm"),
    path.join(MODELS_DIR, "mulberry")
  ];
  
  // Create dataset splits
  ["train", "validation", "test"].forEach(split => {
    dirs.push(path.join(DATASET_DIR, split));
    Object.keys(PIPELINE_CATEGORIES).forEach(categoryType => {
      dirs.push(path.join(DATASET_DIR, split, categoryType));
      PIPELINE_CATEGORIES[categoryType].forEach(label => {
        dirs.push(path.join(DATASET_DIR, split, categoryType, label));
      });
    });
  });

  dirs.forEach(dir => {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  });
}

// Log streaming utility
function logMessage(msg) {
  const timestamp = new Date().toLocaleTimeString();
  const formatted = `[${timestamp}] ${msg}`;
  currentProgress.logs.push(formatted);
  console.log(formatted);
  if (activeLogStream) {
    activeLogStream.write(`data: ${JSON.stringify({ log: formatted, percent: currentProgress.percent, step: currentProgress.step })}\n\n`);
  }
}

function updateProgress(step, percent, msg = "") {
  currentProgress.step = step;
  currentProgress.percent = percent;
  if (msg) logMessage(msg);
}

// Get/Set Kaggle credentials
function loadKaggleConfig() {
  if (fs.existsSync(CONFIG_PATH)) {
    try {
      return JSON.parse(fs.readFileSync(CONFIG_PATH, "utf8"));
    } catch (e) {
      return { username: "", key: "" };
    }
  }
  return { username: "", key: "" };
}

function saveKaggleConfig(config) {
  const dir = path.dirname(CONFIG_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  fs.writeFileSync(CONFIG_PATH, JSON.stringify(config, null, 2), "utf8");
}

// Main download helper following redirects
function downloadKaggleDataset(owner, dataset, username, key) {
  return new Promise((resolve, reject) => {
    const auth = Buffer.from(`${username}:${key}`).toString("base64");
    const downloadUrl = `https://www.kaggle.com/api/v1/datasets/download/${owner}/${dataset}`;
    
    logMessage(`Requesting dataset download from Kaggle: ${owner}/${dataset}`);

    const options = {
      headers: {
        "Authorization": `Basic ${auth}`
      }
    };

    const makeRequest = (url) => {
      https.get(url, options, (res) => {
        // Handle redirect
        if (res.statusCode === 302 || res.statusCode === 301) {
          const redirectUrl = res.headers.location;
          logMessage(`Redirecting to source package...`);
          // GCS URLs do NOT need Kaggle auth header, request directly
          https.get(redirectUrl, (redirectRes) => {
            if (redirectRes.statusCode !== 200) {
              return reject(new Error(`Failed to download from redirect URL: Status ${redirectRes.statusCode}`));
            }
            saveStream(redirectRes);
          }).on("error", reject);
          return;
        }

        if (res.statusCode !== 200) {
          return reject(new Error(`Kaggle API returned Status Code ${res.statusCode}`));
        }

        saveStream(res);
      }).on("error", reject);
    };

    const saveStream = (responseStream) => {
      const zipPath = path.join(TEMP_DIR, "dataset.zip");
      const fileStream = fs.createWriteStream(zipPath);
      const totalBytes = parseInt(responseStream.headers["content-length"], 10) || 0;
      let downloadedBytes = 0;

      responseStream.pipe(fileStream);

      responseStream.on("data", (chunk) => {
        downloadedBytes += chunk.length;
        if (totalBytes > 0) {
          const pct = Math.round((downloadedBytes / totalBytes) * 100);
          if (pct % 20 === 0) {
            updateProgress("Downloading", Math.round(pct * 0.15), `Downloading zip: ${pct}% (${(downloadedBytes / 1024 / 1024).toFixed(1)} MB / ${(totalBytes / 1024 / 1024).toFixed(1)} MB)`);
          }
        }
      });

      fileStream.on("finish", () => {
        fileStream.close();
        logMessage(`Download complete. Saved to ${zipPath}`);
        resolve(zipPath);
      });

      fileStream.on("error", (err) => {
        fs.unlinkSync(zipPath);
        reject(err);
      });
    };

    makeRequest(downloadUrl);
  });
}

// Extract Zip file
function extractDataset(zipPath) {
  return new Promise((resolve, reject) => {
    logMessage("Extracting dataset archive...");
    const dest = path.join(TEMP_DIR, "extracted");
    
    // Clear previous extraction
    if (fs.existsSync(dest)) {
      fs.rmSync(dest, { recursive: true, force: true });
    }
    fs.mkdirSync(dest, { recursive: true });

    try {
      const zip = new AdmZip(zipPath);
      zip.extractAllTo(dest, true);
      logMessage(`Extraction complete. Files extracted to: ${dest}`);
      resolve(dest);
    } catch (e) {
      reject(new Error(`Failed to extract zip file: ${e.message}`));
    }
  });
}

// Generate demo template dataset for offline development
async function generateDemoDataset() {
  logMessage("DEMO MODE: Starting mock dataset generation...");
  const dest = path.join(TEMP_DIR, "extracted");
  
  if (fs.existsSync(dest)) {
    fs.rmSync(dest, { recursive: true, force: true });
  }
  fs.mkdirSync(dest, { recursive: true });

  const categories = {
    "silkworm_healthy": { type: "silkworm", label: "healthy", color: 0x81c784ff }, // Greenish
    "silkworm_diseased": { type: "silkworm", label: "diseased", color: 0xe57373ff }, // Reddish
    "silkworm_stressed": { type: "silkworm", label: "stressed", color: 0xffb74dff }, // Orange-ish
    "mulberry_fresh": { type: "mulberry", label: "fresh", color: 0x4caf50ff }, // Deep green
    "mulberry_medium": { type: "mulberry", label: "medium", color: 0xcddc39ff }, // Lime
    "mulberry_poor": { type: "mulberry", label: "poor", color: 0x795548ff } // Brownish
  };

  const imagesPerClass = 15;
  let imgCount = 0;
  const totalImgs = Object.keys(categories).length * imagesPerClass;

  for (const [folderName, info] of Object.entries(categories)) {
    const classFolder = path.join(dest, folderName);
    fs.mkdirSync(classFolder, { recursive: true });

    for (let i = 0; i < imagesPerClass; i++) {
      const width = 200 + Math.floor(Math.random() * 100);
      const height = 200 + Math.floor(Math.random() * 100);
      
      // Create a solid color image with some noise pattern
      const image = new Jimp(width, height, info.color);
      
      // Add random circles/squares to represent leaf patterns or silkworm shapes
      for (let n = 0; n < 5; n++) {
        const cx = Math.floor(Math.random() * width);
        const cy = Math.floor(Math.random() * height);
        const size = 10 + Math.floor(Math.random() * 30);
        // Blend in some noise color
        const noiseColor = info.color - (Math.floor(Math.random() * 0x33) << 8);
        
        // Draw noise dots
        image.scan(cx, cy, size, size, function(x, y, idx) {
          this.bitmap.data[idx] = (this.bitmap.data[idx] + 20) % 255;
          this.bitmap.data[idx+1] = (this.bitmap.data[idx+1] - 10) % 255;
        });
      }

      // Add a couple of exact duplicates to test duplicates checker
      if (i === 1) {
        // Save duplicate image file in same directory
        const dupName = `image_${i}_duplicate.jpg`;
        await image.writeAsync(path.join(classFolder, dupName));
      }

      // Save a corrupt image to test corrupt filter
      if (i === 2) {
        const corruptPath = path.join(classFolder, `image_${i}_corrupt.jpg`);
        fs.writeFileSync(corruptPath, "this_is_not_an_image_file_content_corrupted_data");
        continue;
      }

      const imgName = `image_${i}.jpg`;
      await image.writeAsync(path.join(classFolder, imgName));
      imgCount++;
    }
  }

  logMessage(`DEMO MODE: Synthetic dataset of ${imgCount} images generated.`);
  return dest;
}

// Clean and Organize files
async function cleanAndOrganize(extractedDir) {
  logMessage("Scanning extracted files and cleaning...");
  
  // Recursively get all files
  const getFiles = (dir) => {
    let results = [];
    const list = fs.readdirSync(dir);
    list.forEach(file => {
      const filePath = path.join(dir, file);
      const stat = fs.statSync(filePath);
      if (stat && stat.isDirectory()) {
        results = results.concat(getFiles(filePath));
      } else {
        results.push(filePath);
      }
    });
    return results;
  };

  const allFiles = getFiles(extractedDir);
  logMessage(`Found ${allFiles.length} total files. Checking image integrity & duplicates...`);

  // Clear existing dataset directories
  initFolders();

  const fileHashes = new Set();
  const sortedFiles = {
    silkworm: { healthy: [], diseased: [], stressed: [] },
    mulberry: { fresh: [], medium: [], poor: [] }
  };

  let corruptCount = 0;
  let dupCount = 0;
  let processedCount = 0;

  for (const filePath of allFiles) {
    const ext = path.extname(filePath).toLowerCase();
    if (![".jpg", ".jpeg", ".png", ".bmp"].includes(ext)) {
      // Ignore non-image files
      continue;
    }

    try {
      // 1. Detect corrupted images
      const imgBuffer = fs.readFileSync(filePath);
      let jimpImage;
      try {
        jimpImage = await Jimp.read(imgBuffer);
      } catch (e) {
        logMessage(`Corrupted image skipped: ${path.basename(filePath)}`);
        corruptCount++;
        continue;
      }

      // 2. Remove duplicates using hashing
      const hash = crypto.createHash("md5").update(imgBuffer).digest("hex");
      if (fileHashes.has(hash)) {
        logMessage(`Duplicate image removed: ${path.basename(filePath)}`);
        dupCount++;
        continue;
      }
      fileHashes.add(hash);

      // Determine Category and Label by parsing folder/file names
      let categoryType = null;
      let label = null;
      const lowerPath = filePath.toLowerCase();

      // Simple heuristic classifier based on path tokens
      if (lowerPath.includes("silkworm")) {
        categoryType = "silkworm";
      } else if (lowerPath.includes("mulberry") || lowerPath.includes("leaf")) {
        categoryType = "mulberry";
      } else {
        // Fallback guess
        categoryType = lowerPath.includes("fresh") || lowerPath.includes("medium") || lowerPath.includes("poor") ? "mulberry" : "silkworm";
      }

      // Determine label
      for (const possibleLabel of PIPELINE_CATEGORIES[categoryType]) {
        if (lowerPath.includes(possibleLabel)) {
          label = possibleLabel;
          break;
        }
      }

      // If label not explicitly found in path, distribute randomly or default
      if (!label) {
        const labelsList = PIPELINE_CATEGORIES[categoryType];
        label = labelsList[Math.floor(Math.random() * labelsList.length)];
      }

      sortedFiles[categoryType][label].push({
        filePath,
        jimpImage
      });

      processedCount++;
    } catch (err) {
      logMessage(`Error cleaning file ${path.basename(filePath)}: ${err.message}`);
    }
  }

  logMessage(`Data Cleaning Summary:`);
  logMessage(`- Clean files processed: ${processedCount}`);
  logMessage(`- Corrupted files filtered: ${corruptCount}`);
  logMessage(`- Duplicate files removed: ${dupCount}`);

  // Now, split into train (70%), validation (15%), test (15%) and save
  updateProgress("Splitting", 30, "Splitting dataset into train (70%), validation (15%), test (15%) splits...");

  for (const [categoryType, labelGroups] of Object.entries(sortedFiles)) {
    for (const [label, items] of Object.entries(labelGroups)) {
      if (items.length === 0) {
        logMessage(`WARNING: No images found for category "${categoryType}" -> label "${label}"`);
        continue;
      }

      // Shuffle array
      const shuffled = items.sort(() => 0.5 - Math.random());
      
      const totalCount = shuffled.length;
      const trainEnd = Math.floor(totalCount * 0.70);
      const valEnd = trainEnd + Math.ceil(totalCount * 0.15);

      logMessage(`Category [${categoryType}] Label [${label}] count: ${totalCount} (Train: ${trainEnd}, Val: ${valEnd - trainEnd}, Test: ${totalCount - valEnd})`);

      for (let idx = 0; idx < totalCount; idx++) {
        const { filePath, jimpImage } = shuffled[idx];
        let split = "train";
        if (idx >= trainEnd && idx < valEnd) {
          split = "validation";
        } else if (idx >= valEnd) {
          split = "test";
        }

        // Save normal image (normalized to 224x224)
        jimpImage.resize(224, 224);
        const fileName = `img_${idx}_${path.basename(filePath)}`;
        const destPath = path.join(DATASET_DIR, split, categoryType, label, fileName);
        await jimpImage.writeAsync(destPath);

        // Perform augmentation ONLY on the training dataset
        if (split === "train") {
          // 1. Rotation (90 degrees)
          const rot90 = jimpImage.clone().rotate(90);
          await rot90.writeAsync(path.join(DATASET_DIR, split, categoryType, label, `aug_rot90_${fileName}`));

          // 2. Horizontal Flip
          const flipH = jimpImage.clone().flip(true, false);
          await flipH.writeAsync(path.join(DATASET_DIR, split, categoryType, label, `aug_fliph_${fileName}`));

          // 3. Brightness Adjustment (+20%)
          const brightened = jimpImage.clone().brightness(0.2);
          await brightened.writeAsync(path.join(DATASET_DIR, split, categoryType, label, `aug_bright_${fileName}`));
        }
      }
    }
  }

  logMessage("Dataset split, normalization (224x224), and training augmentations successfully completed.");
}

// Get image statistics for UI
function getDatasetStats() {
  const stats = {
    train: { silkworm: {}, mulberry: {}, total: 0 },
    validation: { silkworm: {}, mulberry: {}, total: 0 },
    test: { silkworm: {}, mulberry: {}, total: 0 }
  };

  if (!fs.existsSync(DATASET_DIR)) return stats;

  ["train", "validation", "test"].forEach(split => {
    Object.keys(PIPELINE_CATEGORIES).forEach(categoryType => {
      PIPELINE_CATEGORIES[categoryType].forEach(label => {
        const folder = path.join(DATASET_DIR, split, categoryType, label);
        if (fs.existsSync(folder)) {
          const files = fs.readdirSync(folder).filter(f => {
            const ext = path.extname(f).toLowerCase();
            return [".jpg", ".jpeg", ".png", ".bmp"].includes(ext);
          });
          stats[split][categoryType][label] = files.length;
          stats[split].total += files.length;
        } else {
          stats[split][categoryType][label] = 0;
        }
      });
    });
  });

  return stats;
}

// Load dataset splits as TensorFlow Tensors
async function loadTensorDataset(categoryType, split) {
  const labels = PIPELINE_CATEGORIES[categoryType];
  const images = [];
  const oneHotLabels = [];

  for (let labelIdx = 0; labelIdx < labels.length; labelIdx++) {
    const label = labels[labelIdx];
    const folder = path.join(DATASET_DIR, split, categoryType, label);
    if (!fs.existsSync(folder)) continue;

    const files = fs.readdirSync(folder).filter(f => {
      const ext = path.extname(f).toLowerCase();
      return [".jpg", ".jpeg", ".png", ".bmp"].includes(ext);
    });

    for (const file of files) {
      const filePath = path.join(folder, file);
      try {
        const jimg = await Jimp.read(filePath);
        // Normalize coordinates to 224x224 just in case
        jimg.resize(224, 224);

        // Convert Jimp image to RGB Float32 tensor input
        const numPixels = 224 * 224;
        const values = new Float32Array(numPixels * 3);
        const data = jimg.bitmap.data;
        
        for (let i = 0; i < numPixels; i++) {
          values[i * 3] = data[i * 4] / 255.0;     // R
          values[i * 3 + 1] = data[i * 4 + 1] / 255.0; // G
          values[i * 3 + 2] = data[i * 4 + 2] / 255.0; // B
        }

        images.push(values);

        // One-hot label vector
        const labelVec = [0, 0, 0];
        labelVec[labelIdx] = 1;
        oneHotLabels.push(labelVec);
      } catch (err) {
        // Skip bad loads
      }
    }
  }

  if (images.length === 0) {
    return { xs: null, ys: null };
  }

  const xs = tf.tensor4d(Float32Array.from(images.flat()), [images.length, 224, 224, 3]);
  const ys = tf.tensor2d(oneHotLabels, [oneHotLabels.length, 3]);
  return { xs, ys };
}

// Build and train a lightweight CNN model using TF.js
async function trainCNN(categoryType) {
  logMessage(`Starting neural network training for category: ${categoryType}`);
  
  updateProgress("Training", 50, `Loading training and validation Tensors for ${categoryType}...`);
  const trainData = await loadTensorDataset(categoryType, "train");
  const valData = await loadTensorDataset(categoryType, "validation");

  if (!trainData.xs) {
    throw new Error(`Insufficient training dataset images under dataset/train/${categoryType}`);
  }

  logMessage(`Loaded Tensors: Training size = ${trainData.xs.shape[0]}, Validation size = ${valData.xs ? valData.xs.shape[0] : 0}`);

  // Create lightweight sequential model
  const model = tf.sequential();
  
  // Convolutional layers
  model.add(tf.layers.conv2d({
    inputShape: [224, 224, 3],
    filters: 8,
    kernelSize: 3,
    activation: 'relu'
  }));
  model.add(tf.layers.maxPooling2d({ poolSize: [2, 2] }));

  model.add(tf.layers.conv2d({
    filters: 16,
    kernelSize: 3,
    activation: 'relu'
  }));
  model.add(tf.layers.maxPooling2d({ poolSize: [2, 2] }));

  model.add(tf.layers.flatten());
  model.add(tf.layers.dense({ units: 32, activation: 'relu' }));
  model.add(tf.layers.dense({ units: 3, activation: 'softmax' })); // 3 output classes

  // Optimizer & compiler
  model.compile({
    optimizer: tf.train.adam(0.001),
    loss: 'categoricalCrossentropy',
    metrics: ['accuracy']
  });

  const savePath = `file://${path.join(MODELS_DIR, categoryType)}`;
  
  logMessage("Compiling model and starting epoch cycles (pure CPU)...");
  
  await model.fit(trainData.xs, trainData.ys, {
    epochs: 5,
    batchSize: 4,
    validationData: valData.xs ? [valData.xs, valData.ys] : undefined,
    callbacks: {
      onEpochEnd: (epoch, logs) => {
        const valInfo = logs.val_acc ? ` - Val Loss: ${logs.val_loss.toFixed(4)} - Val Acc: ${(logs.val_acc * 100).toFixed(1)}%` : "";
        logMessage(`Epoch ${epoch + 1}/5 - Loss: ${logs.loss.toFixed(4)} - Acc: ${(logs.acc * 100).toFixed(1)}%${valInfo}`);
        
        // Progress sliding scale (50% -> 90%)
        const percentage = 50 + Math.round((epoch + 1) / 5 * 40);
        updateProgress("Training", percentage);
      }
    }
  });

  logMessage(`Training completed for ${categoryType}. Saving model to: ${savePath}`);
  await model.save(savePath);
  logMessage(`Model exported successfully.`);

  // Cleanup Tensors
  trainData.xs.dispose();
  trainData.ys.dispose();
  if (valData.xs) {
    valData.xs.dispose();
    valData.ys.dispose();
  }
  model.dispose();
}

// Deploy trained models to production directory
function deployModel(categoryType) {
  const sourceDir = path.join(MODELS_DIR, categoryType);
  const destDir = path.join(BASE_DIR, "deployed_models", categoryType);

  if (!fs.existsSync(sourceDir) || !fs.existsSync(path.join(sourceDir, "model.json"))) {
    throw new Error(`Trained model for ${categoryType} does not exist. Train it first.`);
  }

  if (!fs.existsSync(destDir)) {
    fs.mkdirSync(destDir, { recursive: true });
  }

  // Copy model.json
  fs.copyFileSync(
    path.join(sourceDir, "model.json"),
    path.join(destDir, "model.json")
  );

  // Copy weights bin files
  const files = fs.readdirSync(sourceDir);
  files.forEach(file => {
    if (file.endsWith(".bin")) {
      fs.copyFileSync(
        path.join(sourceDir, file),
        path.join(destDir, file)
      );
    }
  });

  logMessage(`Model deployed successfully to ${destDir}`);
  return true;
}

// Check active deployed model status
function getDeployedStatus() {
  const status = {
    silkworm: false,
    mulberry: false
  };

  ["silkworm", "mulberry"].forEach(type => {
    const destJson = path.join(BASE_DIR, "deployed_models", type, "model.json");
    if (fs.existsSync(destJson)) {
      status[type] = true;
    }
  });

  return status;
}

// Run Ingestion & Training Pipeline
async function runPipeline(datasetInput, isDemo = false, sseStream = null) {
  activeLogStream = sseStream;
  currentProgress = {
    status: "running",
    step: "Initiating",
    percent: 0,
    logs: []
  };

  try {
    initFolders();
    updateProgress("Initiating", 5, "Initializing local directories...");

    let extractedDir = "";

    if (isDemo) {
      // Generate synthetic local data
      extractedDir = await generateDemoDataset();
      updateProgress("Extracting", 20, "Synthesizing test image data in memory...");
    } else {
      // Kaggle download mode
      const { username, key } = loadKaggleConfig();
      if (!username || !key) {
        throw new Error("Kaggle credentials not found. Please input username and API Key in the settings.");
      }

      // Parse dataset ID (e.g. username/dataset-name or URL)
      let owner = "";
      let dataset = "";

      if (datasetInput.includes("kaggle.com/datasets/")) {
        const parts = datasetInput.split("kaggle.com/datasets/")[1].split("/");
        owner = parts[0];
        dataset = parts[1];
      } else if (datasetInput.includes("/")) {
        const parts = datasetInput.split("/");
        owner = parts[0];
        dataset = parts[1];
      } else {
        throw new Error("Invalid Kaggle dataset ID/URL format. Use 'username/dataset-name'.");
      }

      // Download
      const zipPath = await downloadKaggleDataset(owner, dataset, username, key);
      
      // Extract
      extractedDir = await extractDataset(zipPath);
      
      // Delete temporary zip
      fs.unlinkSync(zipPath);
    }

    // Clean & Split (progress 30% -> 50%)
    await cleanAndOrganize(extractedDir);
    updateProgress("Organizing", 50, "Cleaning and folder splits completed.");

    // Train Silkworm model (progress 50% -> 70%)
    await trainCNN("silkworm");

    // Train Mulberry model (progress 70% -> 90%)
    await trainCNN("mulberry");

    // Finished
    updateProgress("Complete", 100, "Offline training pipeline executed successfully! Models exported.");
    currentProgress.status = "complete";
  } catch (err) {
    logMessage(`PIPELINE ERROR: ${err.message}`);
    currentProgress.status = "failed";
    currentProgress.step = "Failed";
    updateProgress("Failed", 100, `Pipeline aborted: ${err.message}`);
  } finally {
    // Clear temp directory
    const extractedDir = path.join(TEMP_DIR, "extracted");
    if (fs.existsSync(extractedDir)) {
      fs.rmSync(extractedDir, { recursive: true, force: true });
    }
    
    activeLogStream = null;
  }
}

module.exports = {
  loadKaggleConfig,
  saveKaggleConfig,
  getDatasetStats,
  runPipeline,
  deployModel,
  getDeployedStatus,
  currentProgress: () => currentProgress
};
