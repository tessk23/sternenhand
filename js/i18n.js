// Einfache DE/EN-Übersetzungen; aktive Sprache wird in localStorage gemerkt.
const I18N = {
  de: {
    title: 'Sternenhand',
    tagline: 'Deine Handlinien, geschrieben in Sternen',
    intro: 'Fotografiere deine Handfläche – wir zeichnen deine Handlinien nach und finden das Sternbild, das in deiner Hand verborgen liegt.',
    startCamera: '📷 Kamera starten',
    uploadPhoto: '🖼️ Foto hochladen',
    cameraHint: 'Halte deine Handfläche flach, gut beleuchtet und füllend ins Bild.',
    capture: 'Auslösen',
    back: 'Zurück',
    flipCamera: 'Kamera wechseln',
    cameraError: 'Kamera konnte nicht gestartet werden. Bitte erlaube den Kamerazugriff oder lade stattdessen ein Foto hoch.',
    loadingCV: 'Sternenteleskop wird kalibriert … (Bibliothek lädt)',
    processingHand: 'Deine Hand wird gesucht …',
    processing1: 'Handlinien werden nachgezeichnet …',
    processing2: 'Die Sterne werden befragt …',
    processing3: 'Sternbilder werden verglichen …',
    processing4: 'Dein Himmelszeichen wird gedeutet …',
    resultTitle: 'Dein Sternbild',
    matchLabel: 'Sternen-Übereinstimmung',
    noLines: 'Wir konnten kaum Handlinien erkennen. Versuche es mit mehr Licht und der offenen Handfläche nah an der Kamera.',
    noHand: 'Wir konnten keine Hand im Bild erkennen. Halte die offene Handfläche gut beleuchtet und füllend vor die Kamera.',
    retry: '↺ Noch einmal',
    download: '⬇ Bild speichern',
    footer: 'Nur zur Unterhaltung – die Sterne nehmen es mit einem Augenzwinkern.',
    yourHand: 'Deine Hand',
    detected: 'erkannte Linienpunkte'
  },
  en: {
    title: 'Starry Palm',
    tagline: 'Your palm lines, written in stars',
    intro: 'Take a photo of your palm – we trace your palm lines and find the constellation hidden in your hand.',
    startCamera: '📷 Start camera',
    uploadPhoto: '🖼️ Upload photo',
    cameraHint: 'Hold your palm flat, well lit, filling the frame.',
    capture: 'Capture',
    back: 'Back',
    flipCamera: 'Flip camera',
    cameraError: 'Could not start the camera. Please allow camera access or upload a photo instead.',
    loadingCV: 'Calibrating the star telescope … (library loading)',
    processingHand: 'Looking for your hand …',
    processing1: 'Tracing your palm lines …',
    processing2: 'Consulting the stars …',
    processing3: 'Comparing constellations …',
    processing4: 'Interpreting your celestial sign …',
    resultTitle: 'Your constellation',
    matchLabel: 'Star alignment',
    noLines: 'We could barely detect any palm lines. Try more light and your open palm closer to the camera.',
    noHand: 'We couldn’t find a hand in the picture. Hold your open palm well lit and filling the frame.',
    retry: '↺ Try again',
    download: '⬇ Save image',
    footer: 'For entertainment only – the stars say so with a wink.',
    yourHand: 'Your hand',
    detected: 'detected line points'
  }
};

let currentLang = localStorage.getItem('sternenhand-lang') || 'de';

function t(key) {
  return (I18N[currentLang] && I18N[currentLang][key]) || I18N.de[key] || key;
}

function setLang(lang) {
  currentLang = lang;
  localStorage.setItem('sternenhand-lang', lang);
  applyTranslations();
}

function applyTranslations() {
  document.documentElement.lang = currentLang;
  document.querySelectorAll('[data-i18n]').forEach(el => {
    el.textContent = t(el.dataset.i18n);
  });
  document.querySelectorAll('.lang-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.lang === currentLang);
  });
  // Ergebnis ggf. in neuer Sprache neu rendern
  if (window.app && window.app.rerenderResult) window.app.rerenderResult();
}
