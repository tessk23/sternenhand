// Sternenhand – Handlinien scannen und auf Sternbilder matchen.
// Ablauf: Bild (Kamera/Upload) → OpenCV.js-Linienerkennung → Keypoints →
// Shape-Matching gegen kuratierte Sternbilder → Overlay auf dem Handfoto.

(function () {
  'use strict';

  const PROCESS_WIDTH = 640;      // Bilder werden für die Analyse verkleinert
  const MAX_KEYPOINTS = 14;       // markante Punkte der Handlinien
  const OPENCV_URL = 'https://docs.opencv.org/4.x/opencv.js';
  const MEDIAPIPE_URL = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
  const HAND_MODEL_URL = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';

  const $ = sel => document.querySelector(sel);

  let cvReadyPromise = null;
  let stream = null;
  let facingMode = 'environment';
  let lastResult = null; // { constellation, score, photoCanvas, maskCanvas, keypoints, transform }

  // ---------- OpenCV laden ----------
  function loadOpenCV() {
    if (cvReadyPromise) return cvReadyPromise;
    cvReadyPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = OPENCV_URL;
      script.async = true;
      script.onload = async () => {
        try {
          if (window.cv instanceof Promise) window.cv = await window.cv;
          if (window.cv && window.cv.Mat) return resolve();
          window.cv.onRuntimeInitialized = () => resolve();
        } catch (e) { reject(e); }
      };
      script.onerror = () => reject(new Error('OpenCV.js konnte nicht geladen werden'));
      document.head.appendChild(script);
    });
    return cvReadyPromise;
  }

  // ---------- MediaPipe Hand-Erkennung ----------
  let handLandmarkerPromise = null;
  function loadHandLandmarker() {
    if (handLandmarkerPromise) return handLandmarkerPromise;
    handLandmarkerPromise = (async () => {
      const vision = await import(MEDIAPIPE_URL);
      const fileset = await vision.FilesetResolver.forVisionTasks(MEDIAPIPE_URL + '/wasm');
      return vision.HandLandmarker.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: HAND_MODEL_URL },
        runningMode: 'IMAGE',
        numHands: 1
      });
    })();
    return handLandmarkerPromise;
  }

  // Handflächen-Polygon aus den 21 Landmarken: Handgelenk + Daumenbasis +
  // Fingergrundgelenke, leicht zur Mitte geschrumpft (ohne Finger/Silhouette).
  async function detectHandPolygon(canvas) {
    const landmarker = await loadHandLandmarker();
    const res = landmarker.detect(canvas);
    if (!res || !res.landmarks || !res.landmarks.length) return null;
    const lm = res.landmarks[0];
    const idx = [0, 1, 2, 5, 9, 13, 17];
    const pts = idx.map(i => ({ x: lm[i].x * canvas.width, y: lm[i].y * canvas.height }));
    const cx = pts.reduce((s, p) => s + p.x, 0) / pts.length;
    const cy = pts.reduce((s, p) => s + p.y, 0) / pts.length;
    return pts.map(p => ({ x: cx + (p.x - cx) * 0.9, y: cy + (p.y - cy) * 0.9 }));
  }

  function polygonToMask(poly, w, h) {
    const mask = cv.Mat.zeros(h, w, cv.CV_8U);
    const flat = [];
    poly.forEach(p => { flat.push(Math.round(p.x), Math.round(p.y)); });
    const ptsMat = cv.matFromArray(poly.length, 1, cv.CV_32SC2, flat);
    const mv = new cv.MatVector();
    mv.push_back(ptsMat);
    cv.fillPoly(mask, mv, new cv.Scalar(255));
    ptsMat.delete(); mv.delete();
    return mask;
  }

  // Fallback ohne MediaPipe: Hautfarben-Segmentierung (YCrCb), größte Fläche,
  // stark erodiert, damit die Hand-Silhouette nicht als "Linie" durchgeht.
  function skinRoiMask(photoCanvas) {
    const w = photoCanvas.width, h = photoCanvas.height;
    const src = cv.imread(photoCanvas);
    const rgb = new cv.Mat(), ycrcb = new cv.Mat(), skin = new cv.Mat();
    try {
      cv.cvtColor(src, rgb, cv.COLOR_RGBA2RGB);
      cv.cvtColor(rgb, ycrcb, cv.COLOR_RGB2YCrCb);
      const low = new cv.Mat(h, w, ycrcb.type(), new cv.Scalar(0, 133, 77));
      const high = new cv.Mat(h, w, ycrcb.type(), new cv.Scalar(255, 173, 127));
      cv.inRange(ycrcb, low, high, skin);
      low.delete(); high.delete();

      const k = cv.Mat.ones(7, 7, cv.CV_8U);
      cv.morphologyEx(skin, skin, cv.MORPH_CLOSE, k);
      cv.morphologyEx(skin, skin, cv.MORPH_OPEN, k);
      k.delete();

      const labels = new cv.Mat(), stats = new cv.Mat(), centroids = new cv.Mat();
      const n = cv.connectedComponentsWithStats(skin, labels, stats, centroids, 8, cv.CV_32S);
      let bestI = 0, bestArea = 0;
      const sd = stats.data32S;
      for (let i = 1; i < n; i++) {
        const area = sd[i * 5 + 4];
        if (area > bestArea) { bestArea = area; bestI = i; }
      }
      const ok = bestArea >= w * h * 0.04;
      if (ok) {
        const ld = labels.data32S, md = skin.data;
        for (let p = 0; p < w * h; p++) md[p] = ld[p] === bestI ? 255 : 0;
      }
      labels.delete(); stats.delete(); centroids.delete();
      if (!ok) return null;

      const ek = cv.Mat.ones(15, 15, cv.CV_8U);
      cv.erode(skin, skin, ek);
      ek.delete();
      return skin.clone();
    } finally {
      src.delete(); rgb.delete(); ycrcb.delete(); skin.delete();
    }
  }

  // ---------- Screens ----------
  function showScreen(id) {
    document.querySelectorAll('.screen').forEach(s => s.classList.toggle('active', s.id === id));
  }

  // Nicht-blockierender Hinweis statt alert()
  let toastTimer = null;
  function showToast(msg) {
    const toast = $('#toast');
    toast.textContent = msg;
    toast.classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('visible'), 5000);
  }

  // ---------- Sternenhimmel-Hintergrund ----------
  function buildStarfield() {
    const field = $('#starfield');
    const n = 120;
    for (let i = 0; i < n; i++) {
      const star = document.createElement('div');
      star.className = 'bg-star';
      star.style.left = (Math.random() * 100) + '%';
      star.style.top = (Math.random() * 100) + '%';
      const size = Math.random() * 2.2 + 0.6;
      star.style.width = size + 'px';
      star.style.height = size + 'px';
      star.style.animationDuration = (2 + Math.random() * 4) + 's';
      star.style.animationDelay = (Math.random() * 4) + 's';
      field.appendChild(star);
    }
  }

  // ---------- Kamera ----------
  async function startCamera() {
    stopCamera();
    const video = $('#video');
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: facingMode, width: { ideal: 1280 }, height: { ideal: 1280 } },
        audio: false
      });
      video.srcObject = stream;
      await video.play();
      showScreen('screen-camera');
    } catch (err) {
      console.warn('Kamera-Fehler:', err);
      showToast(t('cameraError'));
    }
  }

  function stopCamera() {
    if (stream) {
      stream.getTracks().forEach(tr => tr.stop());
      stream = null;
    }
  }

  function captureFrame() {
    const video = $('#video');
    const canvas = document.createElement('canvas');
    const size = Math.min(video.videoWidth, video.videoHeight);
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    // quadratischer Mittelausschnitt
    ctx.drawImage(video,
      (video.videoWidth - size) / 2, (video.videoHeight - size) / 2, size, size,
      0, 0, size, size);
    stopCamera();
    return canvas;
  }

  // ---------- Bild vorbereiten ----------
  function toProcessCanvas(source, srcW, srcH) {
    const scale = PROCESS_WIDTH / srcW;
    const canvas = document.createElement('canvas');
    canvas.width = PROCESS_WIDTH;
    canvas.height = Math.round(srcH * scale);
    canvas.getContext('2d').drawImage(source, 0, 0, canvas.width, canvas.height);
    return canvas;
  }

  // ---------- Linienerkennung (OpenCV) ----------
  function detectPalmLines(photoCanvas, roiMat) {
    const w = photoCanvas.width, h = photoCanvas.height;
    const src = cv.imread(photoCanvas);
    const gray = new cv.Mat();
    const mask = new cv.Mat();
    try {
      cv.cvtColor(src, gray, cv.COLOR_RGBA2GRAY);

      // Kontrast anheben – Handlinien sind feine dunkle Furchen
      try {
        const clahe = new cv.CLAHE(3, new cv.Size(8, 8));
        clahe.apply(gray, gray);
        clahe.delete();
      } catch (e) {
        cv.equalizeHist(gray, gray);
      }

      cv.GaussianBlur(gray, gray, new cv.Size(5, 5), 0);
      cv.adaptiveThreshold(gray, mask, 255, cv.ADAPTIVE_THRESH_GAUSSIAN_C,
        cv.THRESH_BINARY_INV, 21, 6);

      // Rauschen entfernen
      const kernel = cv.Mat.ones(2, 2, cv.CV_8U);
      cv.morphologyEx(mask, mask, cv.MORPH_OPEN, kernel);
      kernel.delete();

      // Nur den erkannten Handflächen-Bereich behalten
      let roi = roiMat;
      if (!roi) {
        // Notfall-Fallback: zentrale Ellipse (Position des Kamera-Guides)
        roi = cv.Mat.zeros(h, w, cv.CV_8U);
        cv.ellipse(roi, new cv.Point(w / 2, h / 2), new cv.Size(w * 0.40, h * 0.44),
          0, 0, 360, new cv.Scalar(255), -1);
      }
      cv.bitwise_and(mask, roi, mask);
      roi.delete();

      // Kleine Fragmente entfernen
      try {
        const labels = new cv.Mat(), stats = new cv.Mat(), centroids = new cv.Mat();
        const n = cv.connectedComponentsWithStats(mask, labels, stats, centroids, 8, cv.CV_32S);
        const minArea = Math.max(40, (w * h) / 6000);
        const keep = new Uint8Array(n);
        const statsData = stats.data32S;
        for (let i = 1; i < n; i++) {
          const area = statsData[i * 5 + 4]; // CC_STAT_AREA
          keep[i] = area >= minArea ? 1 : 0;
        }
        const labelData = labels.data32S;
        const maskData = mask.data;
        for (let p = 0; p < w * h; p++) {
          if (maskData[p] && !keep[labelData[p]]) maskData[p] = 0;
        }
        labels.delete(); stats.delete(); centroids.delete();
      } catch (e) {
        console.warn('Komponentenfilter übersprungen:', e);
      }

      // Maske als Canvas exportieren
      const maskCanvas = document.createElement('canvas');
      maskCanvas.width = w; maskCanvas.height = h;
      const imgData = maskCanvas.getContext('2d').createImageData(w, h);
      const md = mask.data;
      for (let p = 0; p < w * h; p++) {
        imgData.data[p * 4] = md[p];
        imgData.data[p * 4 + 1] = md[p];
        imgData.data[p * 4 + 2] = md[p];
        imgData.data[p * 4 + 3] = md[p];
      }
      maskCanvas.getContext('2d').putImageData(imgData, 0, 0);
      return maskCanvas;
    } finally {
      src.delete(); gray.delete(); mask.delete();
    }
  }

  // ---------- Keypoints aus der Linienmaske ----------
  function extractKeypoints(maskCanvas) {
    const w = maskCanvas.width, h = maskCanvas.height;
    const data = maskCanvas.getContext('2d').getImageData(0, 0, w, h).data;

    // Rasterzellen: Schwerpunkt der Linienpixel je Zelle als Kandidat
    const GRID = 12;
    const cellW = w / GRID, cellH = h / GRID;
    const candidates = [];
    let minX = w, minY = h, maxX = 0, maxY = 0;
    for (let gy = 0; gy < GRID; gy++) {
      for (let gx = 0; gx < GRID; gx++) {
        let sx = 0, sy = 0, count = 0;
        const x0 = Math.floor(gx * cellW), x1 = Math.floor((gx + 1) * cellW);
        const y0 = Math.floor(gy * cellH), y1 = Math.floor((gy + 1) * cellH);
        for (let y = y0; y < y1; y += 2) {
          for (let x = x0; x < x1; x += 2) {
            if (data[(y * w + x) * 4] > 0) {
              sx += x; sy += y; count++;
              if (x < minX) minX = x; if (x > maxX) maxX = x;
              if (y < minY) minY = y; if (y > maxY) maxY = y;
            }
          }
        }
        if (count > 4) candidates.push({ x: sx / count, y: sy / count, weight: count });
      }
    }
    candidates.sort((a, b) => b.weight - a.weight);

    // Greedy-Auswahl mit Mindestabstand relativ zur Handflächen-Größe,
    // damit die Punkte über die ganze Handfläche verteilt sind
    const span = Math.max(maxX - minX, maxY - minY, 40);
    const minDist = span * 0.13;
    const points = [];
    for (const c of candidates) {
      if (points.length >= MAX_KEYPOINTS) break;
      if (points.every(p => Math.hypot(p.x - c.x, p.y - c.y) >= minDist)) {
        points.push({ x: c.x, y: c.y });
      }
    }
    return points;
  }

  // ---------- Shape-Matching ----------
  function normalizePoints(points) {
    const cx = points.reduce((s, p) => s + p.x, 0) / points.length;
    const cy = points.reduce((s, p) => s + p.y, 0) / points.length;
    let scale = points.reduce((s, p) => s + Math.hypot(p.x - cx, p.y - cy), 0) / points.length;
    if (scale < 1e-6) scale = 1;
    return {
      centroid: { x: cx, y: cy },
      scale,
      points: points.map(p => ({ x: (p.x - cx) / scale, y: (p.y - cy) / scale }))
    };
  }

  function chamferDistance(a, b) {
    // symmetrischer mittlerer Nächste-Nachbar-Abstand
    const dirDist = (from, to) => {
      let sum = 0;
      for (const p of from) {
        let best = Infinity;
        for (const q of to) {
          const d = (p.x - q.x) ** 2 + (p.y - q.y) ** 2;
          if (d < best) best = d;
        }
        sum += Math.sqrt(best);
      }
      return sum / from.length;
    };
    return (dirDist(a, b) + dirDist(b, a)) / 2;
  }

  function matchConstellation(keypoints) {
    const normK = normalizePoints(keypoints);
    let best = null;
    for (const con of CONSTELLATIONS) {
      const starPoints = con.stars.map(s => ({ x: s[0], y: s[1] }));
      const normC = normalizePoints(starPoints);
      for (const mirror of [1, -1]) {
        for (let step = 0; step < 24; step++) {
          const angle = (step * 15) * Math.PI / 180;
          const cos = Math.cos(angle), sin = Math.sin(angle);
          const transformed = normC.points.map(p => ({
            x: (p.x * mirror) * cos - p.y * sin,
            y: (p.x * mirror) * sin + p.y * cos
          }));
          const d = chamferDistance(transformed, normK.points);
          if (!best || d < best.distance) {
            best = { constellation: con, distance: d, angle, mirror, normK, normC };
          }
        }
      }
    }
    return best;
  }

  // Sternbild-Punkte in Bildkoordinaten bringen (+ sanftes Einrasten auf Keypoints)
  function projectConstellation(match, keypoints) {
    const { normK, normC, angle, mirror } = match;
    const cos = Math.cos(angle), sin = Math.sin(angle);
    const snapRadius = normK.scale * 0.45;
    return match.constellation.stars.map(s => {
      const nx = (s[0] - normC.centroid.x) / normC.scale;
      const ny = (s[1] - normC.centroid.y) / normC.scale;
      const rx = (nx * mirror) * cos - ny * sin;
      const ry = (nx * mirror) * sin + ny * cos;
      let x = normK.centroid.x + rx * normK.scale;
      let y = normK.centroid.y + ry * normK.scale;
      // auf den nächstgelegenen echten Linienpunkt ziehen
      let bestP = null, bestD = Infinity;
      for (const p of keypoints) {
        const d = Math.hypot(p.x - x, p.y - y);
        if (d < bestD) { bestD = d; bestP = p; }
      }
      if (bestP && bestD < snapRadius) {
        x = x + (bestP.x - x) * 0.65;
        y = y + (bestP.y - y) * 0.65;
      }
      return { x, y };
    });
  }

  function scorePercent(distance) {
    // spielerische Prozentzahl: kleiner Abstand → hohe Übereinstimmung
    const pct = Math.round(96 - distance * 55);
    return Math.max(52, Math.min(97, pct));
  }

  // ---------- Ergebnis zeichnen ----------
  function renderResult() {
    if (!lastResult) return;
    const { photoCanvas, maskCanvas, projected, constellation, score } = lastResult;
    const canvas = $('#result-canvas');
    const w = photoCanvas.width, h = photoCanvas.height;
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext('2d');

    // Foto abgedunkelt und leicht bläulich – Nachthimmel-Stimmung
    ctx.drawImage(photoCanvas, 0, 0);
    ctx.fillStyle = 'rgba(10, 12, 40, 0.55)';
    ctx.fillRect(0, 0, w, h);

    // Handlinien golden nachzeichnen
    const tinted = document.createElement('canvas');
    tinted.width = w; tinted.height = h;
    const tctx = tinted.getContext('2d');
    tctx.drawImage(maskCanvas, 0, 0);
    tctx.globalCompositeOperation = 'source-in';
    tctx.fillStyle = 'rgba(240, 201, 107, 0.85)';
    tctx.fillRect(0, 0, w, h);
    ctx.save();
    ctx.shadowColor = 'rgba(240, 201, 107, 0.9)';
    ctx.shadowBlur = 6;
    ctx.drawImage(tinted, 0, 0);
    ctx.restore();

    // Verbindungslinien des Sternbilds
    ctx.save();
    ctx.strokeStyle = 'rgba(196, 181, 253, 0.9)';
    ctx.lineWidth = Math.max(1.5, w / 320);
    ctx.shadowColor = 'rgba(196, 181, 253, 0.9)';
    ctx.shadowBlur = 8;
    for (const [i, j] of constellation.lines) {
      ctx.beginPath();
      ctx.moveTo(projected[i].x, projected[i].y);
      ctx.lineTo(projected[j].x, projected[j].y);
      ctx.stroke();
    }
    ctx.restore();

    // Sterne
    for (const p of projected) {
      const r = Math.max(3, w / 130);
      ctx.save();
      ctx.shadowColor = 'rgba(255, 255, 255, 1)';
      ctx.shadowBlur = 14;
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fill();
      // Kreuz-Funkeln
      ctx.strokeStyle = 'rgba(255,255,255,0.8)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(p.x - r * 2.4, p.y); ctx.lineTo(p.x + r * 2.4, p.y);
      ctx.moveTo(p.x, p.y - r * 2.4); ctx.lineTo(p.x, p.y + r * 2.4);
      ctx.stroke();
      ctx.restore();
    }

    // Name des Sternbilds aufs Bild (für den Download)
    ctx.save();
    ctx.font = `600 ${Math.round(w / 18)}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(0,0,0,0.8)';
    ctx.shadowBlur = 8;
    ctx.fillStyle = '#f0c96b';
    ctx.fillText('✦ ' + constellation.name[currentLang] + ' ✦', w / 2, h - w * 0.05);
    ctx.restore();

    // Textblöcke
    $('#result-name').textContent = constellation.name[currentLang];
    $('#result-meaning').textContent = constellation.meaning[currentLang];
    $('#result-score').textContent = t('matchLabel') + ': ' + score + ' %';
  }

  // ---------- Verarbeitungs-Pipeline ----------
  const processingKeys = ['processing1', 'processing2', 'processing3', 'processing4'];
  let processingTimer = null;

  function showProcessing() {
    let i = 0;
    $('#processing-text').textContent = t(processingKeys[0]);
    $('#processing').classList.add('visible');
    processingTimer = setInterval(() => {
      i = (i + 1) % processingKeys.length;
      $('#processing-text').textContent = t(processingKeys[i]);
    }, 1400);
  }

  function hideProcessing() {
    clearInterval(processingTimer);
    $('#processing').classList.remove('visible');
  }

  async function handleImage(source, srcW, srcH) {
    showProcessing();
    try {
      $('#processing-text').textContent = t('loadingCV');
      await loadOpenCV();
      $('#processing-text').textContent = t(processingKeys[0]);
      // kurze Pause, damit die Animation sichtbar ist
      await new Promise(r => setTimeout(r, 400));

      const photoCanvas = toProcessCanvas(source, srcW, srcH);

      // Schritt 1: Hand finden – MediaPipe-Landmarken, sonst Hautfarben-Fallback
      $('#processing-text').textContent = t('processingHand');
      let roiMat = null;
      try {
        const poly = await detectHandPolygon(photoCanvas);
        if (poly) roiMat = polygonToMask(poly, photoCanvas.width, photoCanvas.height);
      } catch (e) {
        console.warn('MediaPipe nicht verfügbar, nutze Hautfarben-Fallback:', e);
      }
      if (!roiMat) roiMat = skinRoiMask(photoCanvas);
      if (!roiMat) {
        hideProcessing();
        showToast(t('noHand'));
        showScreen('screen-start');
        return;
      }

      // Schritt 2: Linien nur innerhalb der Handfläche erkennen
      $('#processing-text').textContent = t(processingKeys[0]);
      const maskCanvas = detectPalmLines(photoCanvas, roiMat);
      const keypoints = extractKeypoints(maskCanvas);

      if (keypoints.length < 4) {
        hideProcessing();
        showToast(t('noLines'));
        showScreen('screen-start');
        return;
      }

      const match = matchConstellation(keypoints);
      const projected = projectConstellation(match, keypoints);
      lastResult = {
        photoCanvas, maskCanvas, keypoints, projected,
        constellation: match.constellation,
        score: scorePercent(match.distance)
      };
      renderResult();
      hideProcessing();
      showScreen('screen-result');
    } catch (err) {
      console.error(err);
      hideProcessing();
      showToast('Fehler: ' + err.message);
      showScreen('screen-start');
    }
  }

  // ---------- Download ----------
  function downloadResult() {
    const canvas = $('#result-canvas');
    const link = document.createElement('a');
    link.download = 'sternenhand-' + lastResult.constellation.id + '.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
  }

  // ---------- Events ----------
  function init() {
    buildStarfield();
    applyTranslations();
    loadOpenCV(); // im Hintergrund vorladen
    loadHandLandmarker().catch(e => console.warn('MediaPipe-Vorladen fehlgeschlagen:', e));

    document.querySelectorAll('.lang-btn').forEach(btn =>
      btn.addEventListener('click', () => setLang(btn.dataset.lang)));

    $('#btn-camera').addEventListener('click', startCamera);
    $('#btn-upload').addEventListener('click', () => $('#file-input').click());
    $('#file-input').addEventListener('change', e => {
      const file = e.target.files[0];
      if (!file) return;
      const img = new Image();
      img.onload = () => handleImage(img, img.naturalWidth, img.naturalHeight);
      img.src = URL.createObjectURL(file);
      e.target.value = '';
    });

    $('#btn-capture').addEventListener('click', () => {
      const frame = captureFrame();
      handleImage(frame, frame.width, frame.height);
    });
    $('#btn-back').addEventListener('click', () => { stopCamera(); showScreen('screen-start'); });
    $('#btn-flip').addEventListener('click', () => {
      facingMode = facingMode === 'environment' ? 'user' : 'environment';
      startCamera();
    });

    $('#btn-retry').addEventListener('click', () => { lastResult = null; showScreen('screen-start'); });
    $('#btn-download').addEventListener('click', downloadResult);
  }

  // für i18n-Rerender und Debugging von außen erreichbar
  window.app = {
    handleImage,
    rerenderResult: () => { if (lastResult) renderResult(); }
  };

  document.addEventListener('DOMContentLoaded', init);
})();
