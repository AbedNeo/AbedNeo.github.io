// === PENERJEMAH BAHASA ISYARAT SIBI (FINAL + TEXT INPUT TEST) ===

const URL = "./my_model/";
let model, webcam, labelContainer, maxPredictions;
let sentence = "";
let currentWord = "";
let lastPrediction = "";
let lastChangeTime = 0;
let lastGestureTime = Date.now();

const confirmDelay = 1000;
const wordPauseDelay = 1500;
const cooldownDelay = 1200;

// --- Inisialisasi utama ---
async function init() {
  const modelURL = URL + "model.json";
  const metadataURL = URL + "metadata.json";

  model = await tmImage.load(modelURL, metadataURL);
  maxPredictions = model.getTotalClasses();

  const flip = true;
  webcam = new tmImage.Webcam(320, 240, flip);
  await webcam.setup();
  await webcam.play();
  window.requestAnimationFrame(loop);

  document.getElementById("webcam-container").appendChild(webcam.canvas);
  labelContainer = document.getElementById("label-container");
  for (let i = 0; i < maxPredictions; i++) {
    labelContainer.appendChild(document.createElement("div"));
  }
}

// --- Loop prediksi berkelanjutan ---
async function loop() {
  webcam.update();
  await predict();
  window.requestAnimationFrame(loop);
}

// --- Prediksi gestur tangan ---
async function predict() {
  const prediction = await model.predict(webcam.canvas);
  const best = prediction.reduce((a, b) =>
    a.probability > b.probability ? a : b
  );

  if (best.probability > 0.85) {
    const currentLabel = best.className;

    if (currentLabel !== lastPrediction) {
      lastPrediction = currentLabel;
      lastChangeTime = Date.now();
    } else if (Date.now() - lastChangeTime > confirmDelay) {
      handleGesture(currentLabel);
      lastChangeTime = Date.now() + cooldownDelay;
      lastGestureTime = Date.now();
    }

    labelContainer.childNodes[0].innerHTML =
      "Deteksi: " + currentLabel + " (" + best.probability.toFixed(2) + ")";
  }

  if (Date.now() - lastGestureTime > wordPauseDelay && currentWord.length > 0) {
    sentence += currentWord.trim().toLowerCase() + " ";
    currentWord = "";
    document.getElementById("textResult").innerText = sentence.trim();
  }
}

// --- Tangani logika setiap gestur ---
function handleGesture(label) {
  if (label === "SPASI") {
    if (currentWord.length > 0) {
      sentence += currentWord.toLowerCase() + " ";
      currentWord = "";
      document.getElementById("textResult").innerText = sentence.trim();
    }
  } else if (label === "HAPUS") {
    currentWord = currentWord.slice(0, -1);
    document.getElementById("textResult").innerText = (sentence + currentWord).trim();
  } else {
    if (currentWord.slice(-1) !== label) {
      currentWord += label;
      document.getElementById("textResult").innerText = (sentence + currentWord).trim();
    }
  }
}

// --- Tombol "Baca Teks" dari hasil kamera ---
function speakText() {
  let text = (sentence + currentWord).trim();
  if (!text) return;
  speakNow(text);
}

// --- Fitur test input manual ---
function testSpeak() {
  const inputText = document.getElementById("testInput").value.trim();
  if (!inputText) return;
  speakNow(inputText);
}

// --- Fungsi umum untuk bicara ---
function speakNow(text) {
  text = text.toLowerCase();
  if (!text.endsWith(".")) text += ".";
  const msg = new SpeechSynthesisUtterance(text);
  msg.lang = "id-ID";
  msg.rate = 1;
  msg.pitch = 1;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(msg);
}

// --- Tombol "Reset" ---
function resetText() {
  sentence = "";
  currentWord = "";
  document.getElementById("textResult").innerText = "...";
  document.getElementById("testInput").value = "";
  window.speechSynthesis.cancel();
}

init();