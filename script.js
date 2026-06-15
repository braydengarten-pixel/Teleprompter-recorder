const preview = document.getElementById("preview");
const scriptInput = document.getElementById("scriptInput");
const promptText = document.getElementById("promptText");
const speed = document.getElementById("speed");
const fontSize = document.getElementById("fontSize");

const loadScriptBtn = document.getElementById("loadScript");
const startPromptBtn = document.getElementById("startPrompt");
const pausePromptBtn = document.getElementById("pausePrompt");
const resetPromptBtn = document.getElementById("resetPrompt");

const startRecordingBtn = document.getElementById("startRecording");
const stopRecordingBtn = document.getElementById("stopRecording");

const downloadArea = document.getElementById("downloadArea");
const playback = document.getElementById("playback");
const downloadLink = document.getElementById("downloadLink");

let stream;
let recorder;
let chunks = [];
let animationId;
let yPosition = 0;
let lastTime = null;
let scrolling = false;

async function startCamera() {
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "user" },
      audio: true
    });
    preview.srcObject = stream;
  } catch (error) {
    alert("Camera or microphone access was blocked. Please allow permissions and reload the page.");
    console.error(error);
  }
}

function loadScript() {
  promptText.textContent = scriptInput.value.trim() || "Paste a script first.";
  promptText.style.fontSize = `${fontSize.value}px`;
  resetPrompt();
}

function applyPromptPosition() {
  promptText.style.transform = `translate(-50%, ${yPosition}px)`;
}

function resetPrompt() {
  scrolling = false;
  cancelAnimationFrame(animationId);
  lastTime = null;

  const prompterHeight = document.querySelector(".prompter").clientHeight;
  yPosition = prompterHeight;

  applyPromptPosition();
}

function scrollPrompt(timestamp) {
  if (!scrolling) return;

  if (!lastTime) lastTime = timestamp;
  const elapsed = timestamp - lastTime;
  lastTime = timestamp;

  yPosition -= (Number(speed.value) * elapsed) / 1000;
  applyPromptPosition();

  const textHeight = promptText.scrollHeight;
  if (yPosition < -textHeight - 80) {
    scrolling = false;
    cancelAnimationFrame(animationId);
    return;
  }

  animationId = requestAnimationFrame(scrollPrompt);
}

function startPrompt() {
  scrolling = true;
  lastTime = null;
  cancelAnimationFrame(animationId);
  animationId = requestAnimationFrame(scrollPrompt);
}

function pausePrompt() {
  scrolling = false;
  cancelAnimationFrame(animationId);
}

function getSupportedMimeType() {
  const types = [
    "video/webm;codecs=vp9,opus",
    "video/webm;codecs=vp8,opus",
    "video/webm",
    "video/mp4"
  ];

  return types.find(type => MediaRecorder.isTypeSupported(type)) || "";
}

function startRecording() {
  if (!stream) {
    alert("Camera is not ready yet.");
    return;
  }

  chunks = [];
  const mimeType = getSupportedMimeType();
  recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);

  recorder.ondataavailable = event => {
    if (event.data.size > 0) chunks.push(event.data);
  };

  recorder.onstop = () => {
    const blob = new Blob(chunks, { type: recorder.mimeType || "video/webm" });
    const url = URL.createObjectURL(blob);

    playback.src = url;
    downloadLink.href = url;
    downloadLink.download = recorder.mimeType.includes("mp4")
      ? "teleprompter-recording.mp4"
      : "teleprompter-recording.webm";

    downloadArea.classList.remove("hidden");
  };

  recorder.start();
  startRecordingBtn.disabled = true;
  stopRecordingBtn.disabled = false;
}

function stopRecording() {
  if (recorder && recorder.state !== "inactive") {
    recorder.stop();
  }

  startRecordingBtn.disabled = false;
  stopRecordingBtn.disabled = true;
}

loadScriptBtn.addEventListener("click", loadScript);
startPromptBtn.addEventListener("click", startPrompt);
pausePromptBtn.addEventListener("click", pausePrompt);
resetPromptBtn.addEventListener("click", resetPrompt);
startRecordingBtn.addEventListener("click", startRecording);
stopRecordingBtn.addEventListener("click", stopRecording);

fontSize.addEventListener("input", () => {
  promptText.style.fontSize = `${fontSize.value}px`;
  resetPrompt();
});

window.addEventListener("resize", resetPrompt);

loadScript();
startCamera();
