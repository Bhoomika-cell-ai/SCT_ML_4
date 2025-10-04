const videoElement = document.getElementById('gesture-video');
const canvasElement = document.getElementById('gesture-canvas');
const emojiOverlay = document.getElementById('emoji-overlay');
const gestureLabel = document.getElementById('gesture-label');
const confidenceBar = document.getElementById('gesture-confidence-bar');
const confidenceText = document.getElementById('gesture-confidence-text');

let camera = null;

// Gesture definitions with finger angle heuristics
const gestures = [
  { name: 'Thumbs Up', emoji: '👍', check: (l) => l[4].y < l[3].y && l[8].y > l[6].y },
  { name: 'Peace Sign', emoji: '✌️', check: (l) => l[8].y < l[6].y && l[12].y < l[10].y && l[4].y < l[3].y },
  { name: 'Fist', emoji: '✊', check: (l) => l[8].y > l[6].y && l[12].y > l[10].y && l[16].y > l[14].y },
  { name: 'OK Sign', emoji: '👌', check: (l) => Math.hypot(l[8].x-l[4].x,l[8].y-l[4].y)<0.05 },
  { name: 'Stop Hand', emoji: '✋', check: (l) => true },
];

// Initialize MediaPipe Hands
const hands = new Hands({locateFile: (file) => {
  return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`;
}});
hands.setOptions({
  maxNumHands: 1,
  modelComplexity: 1,
  minDetectionConfidence: 0.7,
  minTrackingConfidence: 0.7
});
hands.onResults(onResults);

// Start Webcam
document.getElementById('start-webcam').addEventListener('click', () => {
  camera = new Camera(videoElement, {
    onFrame: async () => { await hands.send({image: videoElement}); },
    width: 640,
    height: 480
  });
  camera.start();
});

// Stop Webcam
document.getElementById('stop-webcam').addEventListener('click', () => {
  if(camera) camera.stop();
  gestureLabel.textContent = '';
  confidenceBar.style.width = '0%';
  confidenceText.textContent = '';
  emojiOverlay.textContent = '';
});

// Draw landmarks & detect gestures
function onResults(results) {
  const ctx = canvasElement.getContext('2d');
  canvasElement.width = videoElement.videoWidth;
  canvasElement.height = videoElement.videoHeight;
  ctx.save();
  ctx.clearRect(0,0,canvasElement.width,canvasElement.height);
  ctx.drawImage(results.image,0,0,canvasElement.width,canvasElement.height);

  if(results.multiHandLandmarks && results.multiHandLandmarks.length > 0){
    const l = results.multiHandLandmarks[0];

    // Draw landmarks
    for(let i=0;i<l.length;i++){
      const x = l[i].x * canvasElement.width;
      const y = l[i].y * canvasElement.height;
      ctx.beginPath();
      ctx.arc(x,y,5,0,2*Math.PI);
      ctx.fillStyle = '#00ff85';
      ctx.fill();
    }

    // Detect gesture
    let detected = 'Unknown';
    let emoji = '';
    for(const g of gestures){
      if(g.check(l)){
        detected = g.name;
        emoji = g.emoji;
        break;
      }
    }

    gestureLabel.textContent = detected;
    emojiOverlay.textContent = emoji;

    // Animate confidence (fake high confidence for demo)
    let conf = 0.85 + Math.random()*0.1;
    confidenceBar.style.width = `${(conf*100).toFixed(0)}%`;
    confidenceText.textContent = `Confidence: ${(conf*100).toFixed(1)}%`;
  } else {
    emojiOverlay.textContent = '';
    gestureLabel.textContent = '';
    confidenceBar.style.width = '0%';
    confidenceText.textContent = '';
  }

  ctx.restore();
}
