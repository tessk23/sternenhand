# Sternenhand ✦ Starry Palm

Deine Handlinien, geschrieben in Sternen — eine kleine Web-App, die die Handfläche
per Kamera oder Foto-Upload scannt, die Handlinien nachzeichnet und das
ähnlichste Sternbild darüberlegt.

**Live:** https://tessk23.github.io/sternenhand/

## So funktioniert's

1. **Hand finden** – MediaPipe HandLandmarker erkennt die Hand und ihre 21 Landmarken;
   daraus wird ein Handflächen-Polygon gebaut (Fallback: Hautfarben-Segmentierung).
2. **Linien erkennen** – OpenCV.js (CLAHE + adaptives Thresholding) extrahiert die
   Handlinien, ausschließlich innerhalb der Handfläche.
3. **Sternbild matchen** – Aus den Linien werden markante Punkte gewonnen und per
   Shape-Matching (Rotationen × Spiegelung, Chamfer-Distanz) mit 22 kuratierten
   Sternbildern verglichen. Das Best-Match wird mit leuchtenden Sternen über das
   Foto gelegt – samt augenzwinkernder Deutung (DE/EN).

Alles läuft clientseitig im Browser – kein Server, kein Foto verlässt das Gerät.

## Lokal starten

```bash
python3 -m http.server 8767
# dann http://localhost:8767 öffnen
```

Die Kamera funktioniert nur über `localhost` oder HTTPS.

*Nur zur Unterhaltung – die Sterne nehmen es mit einem Augenzwinkern.* ✨
