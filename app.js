const MODEL_BASE_URL = "./my_model/";
const MODEL_CACHE_BUSTER = Date.now();
const BAR_COLORS = ["#315bdc", "#0f766e", "#b45309", "#7c3aed", "#be123c", "#047857"];

const elements = {
  status: document.getElementById("status"),
  fileInput: document.getElementById("file-input"),
  dropZone: document.getElementById("drop-zone"),
  preview: document.getElementById("preview"),
  emptyPreview: document.getElementById("empty-preview"),
  processedCanvas: document.getElementById("processed-canvas"),
  digit: document.getElementById("digit"),
  confidence: document.getElementById("confidence"),
  probabilities: document.getElementById("probabilities"),
};

let model = null;
let labels = [];
let previewUrl = null;

function setStatus(text) {
  elements.status.textContent = text;
}

function withCacheBuster(url) {
  return `${url}?v=${MODEL_CACHE_BUSTER}`;
}

function normalizeLabel(className) {
  return String(className).trim();
}

function resetResult(message) {
  elements.digit.textContent = "-";
  elements.confidence.textContent = message;
  renderProbabilityRows(labels.map((label) => ({ className: label, probability: 0 })));
}

function renderProbabilityRows(predictions) {
  elements.probabilities.replaceChildren(
    ...predictions.map((prediction, index) => {
      const label = normalizeLabel(prediction.className);
      const percent = Math.round(prediction.probability * 100);
      const row = document.createElement("div");
      row.className = "probability-row";
      row.style.setProperty("--bar-color", BAR_COLORS[index % BAR_COLORS.length]);

      const head = document.createElement("div");
      head.className = "probability-head";

      const labelNode = document.createElement("span");
      labelNode.textContent = label;

      const percentNode = document.createElement("span");
      percentNode.textContent = `${percent}%`;

      const bar = document.createElement("div");
      bar.className = "bar";

      const fill = document.createElement("span");
      fill.style.width = `${percent}%`;

      head.append(labelNode, percentNode);
      bar.append(fill);
      row.append(head, bar);
      return row;
    })
  );
}

async function loadLabels(metadataURL) {
  const response = await fetch(metadataURL, { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`Не удалось загрузить ${metadataURL}`);
  }
  const metadata = await response.json();
  return Array.isArray(metadata.labels) ? metadata.labels.map(normalizeLabel) : [];
}

async function loadModel() {
  const modelURL = withCacheBuster(MODEL_BASE_URL + "model.json");
  const metadataURL = withCacheBuster(MODEL_BASE_URL + "metadata.json");

  if (!window.tmImage) {
    throw new Error("Библиотека Teachable Machine не загрузилась. Проверьте интернет-соединение.");
  }

  labels = await loadLabels(metadataURL);
  model = await tmImage.load(modelURL, metadataURL);

  if (!labels.length && typeof model.getClassLabels === "function") {
    labels = model.getClassLabels().map(normalizeLabel);
  }

  renderProbabilityRows(labels.map((label) => ({ className: label, probability: 0 })));
  setStatus(`Модель Teachable Machine загружена. Классы: ${labels.join(", ")}.`);
}

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => resolve({ image, url });
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Не удалось открыть изображение"));
    };
    image.src = url;
  });
}

function drawModelInputPreview(image) {
  const size = 224;
  const canvas = elements.processedCanvas;
  canvas.width = size;
  canvas.height = size;

  const context = canvas.getContext("2d");
  context.clearRect(0, 0, size, size);
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, size, size);

  const scale = Math.max(size / image.width, size / image.height);
  const width = image.width * scale;
  const height = image.height * scale;
  const left = (size - width) / 2;
  const top = (size - height) / 2;
  context.drawImage(image, left, top, width, height);
  return canvas;
}

async function predictImage(source) {
  const predictions = await model.predict(source, false);
  const topPrediction = predictions.reduce((best, item) =>
    item.probability > best.probability ? item : best
  );
  const topLabel = normalizeLabel(topPrediction.className);
  const confidence = topPrediction.probability;

  elements.digit.textContent = topLabel;
  elements.confidence.textContent = `${Math.round(confidence * 1000) / 10}% уверенности`;
  renderProbabilityRows(predictions);
}

async function handleFile(file) {
  if (!model) {
    resetResult("Модель еще загружается");
    return;
  }

  if (!file || !file.type.startsWith("image/")) {
    resetResult("Выберите файл изображения");
    return;
  }

  try {
    setStatus("Распознаю через Teachable Machine...");
    const { image, url } = await loadImage(file);

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    previewUrl = url;

    elements.preview.src = url;
    elements.preview.style.display = "block";
    elements.emptyPreview.style.display = "none";

    drawModelInputPreview(image);
    await predictImage(image);
    setStatus(`Готово: ${file.name}`);
  } catch (error) {
    resetResult("Не удалось распознать фото");
    setStatus(error.message);
  }
}

elements.fileInput.addEventListener("change", (event) => {
  handleFile(event.target.files[0]);
});

elements.dropZone.addEventListener("dragover", (event) => {
  event.preventDefault();
  elements.dropZone.classList.add("is-dragging");
});

elements.dropZone.addEventListener("dragleave", () => {
  elements.dropZone.classList.remove("is-dragging");
});

elements.dropZone.addEventListener("drop", (event) => {
  event.preventDefault();
  elements.dropZone.classList.remove("is-dragging");
  handleFile(event.dataTransfer.files[0]);
});

window.addEventListener("paste", (event) => {
  const imageItem = [...event.clipboardData.items].find((item) => item.type.startsWith("image/"));
  if (imageItem) {
    handleFile(imageItem.getAsFile());
  }
});

loadModel().catch((error) => {
  resetResult("Модель не найдена");
  setStatus(`${error.message} Положите экспорт TensorFlow.js из Teachable Machine в папку my_model.`);
});
