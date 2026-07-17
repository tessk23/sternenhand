// Kuratierte Sternbilder: normalisierte Koordinaten (0..1, y nach unten),
// Verbindungslinien als Index-Paare, Namen + Deutungen in DE/EN.
const CONSTELLATIONS = [
  {
    id: 'ursa-major',
    name: { de: 'Großer Wagen', en: 'Big Dipper' },
    stars: [[0.05, 0.42], [0.22, 0.33], [0.38, 0.34], [0.52, 0.42], [0.58, 0.68], [0.82, 0.72], [0.95, 0.48]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]],
    meaning: {
      de: 'Der Große Wagen weist Reisenden seit Jahrtausenden den Weg. Deine Linien verraten: Du bist ein verlässlicher Kompass für andere – und findest selbst immer nach Hause.',
      en: 'The Big Dipper has guided travellers for millennia. Your lines reveal: you are a reliable compass for others – and always find your own way home.'
    }
  },
  {
    id: 'orion',
    name: { de: 'Orion', en: 'Orion' },
    stars: [[0.32, 0.12], [0.68, 0.16], [0.44, 0.46], [0.51, 0.50], [0.58, 0.54], [0.28, 0.88], [0.72, 0.84]],
    lines: [[0, 1], [0, 2], [1, 4], [2, 3], [3, 4], [2, 5], [4, 6]],
    meaning: {
      de: 'Orion, der Himmelsjäger, steht für Tatkraft und Mut. Deine Handlinien zeichnen das Bild eines Menschen, der große Ziele nicht nur träumt, sondern jagt.',
      en: 'Orion the hunter stands for drive and courage. Your palm lines sketch someone who doesn’t just dream big goals – they hunt them down.'
    }
  },
  {
    id: 'cassiopeia',
    name: { de: 'Kassiopeia', en: 'Cassiopeia' },
    stars: [[0.05, 0.55], [0.27, 0.25], [0.50, 0.55], [0.73, 0.20], [0.95, 0.45]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4]],
    meaning: {
      de: 'Das strahlende Himmels-W der eitlen Königin. Deine Linien verraten Selbstbewusstsein und Glanz – du darfst ruhig öfter im Mittelpunkt stehen.',
      en: 'The radiant celestial W of the vain queen. Your lines reveal confidence and sparkle – it’s okay to take centre stage more often.'
    }
  },
  {
    id: 'cygnus',
    name: { de: 'Schwan', en: 'Cygnus (Swan)' },
    stars: [[0.50, 0.08], [0.50, 0.40], [0.10, 0.55], [0.90, 0.30], [0.50, 0.72], [0.47, 0.95]],
    lines: [[0, 1], [1, 2], [1, 3], [1, 4], [4, 5]],
    meaning: {
      de: 'Der Schwan gleitet mit ausgebreiteten Schwingen über die Milchstraße. Anmut und innere Ruhe prägen deinen Weg – du wirkst oft mühelos, wo andere strampeln.',
      en: 'The swan glides across the Milky Way with wings outstretched. Grace and inner calm shape your path – you often appear effortless where others struggle.'
    }
  },
  {
    id: 'leo',
    name: { de: 'Löwe', en: 'Leo' },
    stars: [[0.82, 0.20], [0.68, 0.10], [0.55, 0.18], [0.58, 0.38], [0.72, 0.45], [0.30, 0.50], [0.08, 0.78], [0.45, 0.82]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0], [3, 5], [5, 6], [6, 7], [7, 4]],
    meaning: {
      de: 'Der Löwe steht für Herz, Stolz und Großzügigkeit. Deine Linien brüllen förmlich: In dir steckt eine natürliche Führungskraft mit warmem Kern.',
      en: 'Leo stands for heart, pride and generosity. Your lines practically roar: there is a natural leader in you – with a warm core.'
    }
  },
  {
    id: 'scorpius',
    name: { de: 'Skorpion', en: 'Scorpius' },
    stars: [[0.90, 0.10], [0.78, 0.22], [0.70, 0.38], [0.60, 0.55], [0.45, 0.70], [0.28, 0.80], [0.12, 0.75], [0.05, 0.58], [0.15, 0.48]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8]],
    meaning: {
      de: 'Der Skorpion mit seinem geschwungenen Stachel steht für Leidenschaft und Tiefe. Du gehst Dingen auf den Grund – halbe Sachen sind nicht dein Sternenstoff.',
      en: 'Scorpius with its curved sting stands for passion and depth. You get to the bottom of things – half measures are not your stardust.'
    }
  },
  {
    id: 'taurus',
    name: { de: 'Stier', en: 'Taurus' },
    stars: [[0.10, 0.10], [0.90, 0.05], [0.35, 0.35], [0.65, 0.32], [0.50, 0.55], [0.42, 0.90]],
    lines: [[0, 2], [1, 3], [2, 4], [3, 4], [4, 5]],
    meaning: {
      de: 'Der Stier mit dem glühenden Auge Aldebaran: Beständigkeit, Genuss und Erdung. Deine Linien zeigen – was du anpackst, hat Hand und Fuß.',
      en: 'Taurus with its glowing eye Aldebaran: steadiness, pleasure and groundedness. Your lines show that whatever you tackle stands on solid ground.'
    }
  },
  {
    id: 'gemini',
    name: { de: 'Zwillinge', en: 'Gemini' },
    stars: [[0.30, 0.08], [0.62, 0.10], [0.25, 0.35], [0.60, 0.38], [0.20, 0.65], [0.58, 0.68], [0.12, 0.92], [0.55, 0.95]],
    lines: [[0, 2], [2, 4], [4, 6], [1, 3], [3, 5], [5, 7], [2, 3], [4, 5]],
    meaning: {
      de: 'Die Zwillinge Kastor und Pollux: Neugier, Austausch und zwei Seelen in einer Brust. Deine Linien verraten Vielseitigkeit – Langeweile hat bei dir keine Chance.',
      en: 'The twins Castor and Pollux: curiosity, exchange, two souls in one chest. Your lines reveal versatility – boredom doesn’t stand a chance with you.'
    }
  },
  {
    id: 'lyra',
    name: { de: 'Leier', en: 'Lyra' },
    stars: [[0.50, 0.08], [0.38, 0.30], [0.62, 0.32], [0.32, 0.72], [0.58, 0.75]],
    lines: [[0, 1], [0, 2], [1, 2], [1, 3], [2, 4], [3, 4]],
    meaning: {
      de: 'Die Leier des Orpheus, deren Klang selbst Steine erweichte. In deinen Linien schwingt Kreativität – deine Worte und Ideen berühren Menschen.',
      en: 'The lyre of Orpheus, whose sound softened even stones. Creativity resonates in your lines – your words and ideas truly touch people.'
    }
  },
  {
    id: 'aquila',
    name: { de: 'Adler', en: 'Aquila (Eagle)' },
    stars: [[0.50, 0.10], [0.50, 0.35], [0.10, 0.50], [0.90, 0.48], [0.48, 0.65], [0.40, 0.92]],
    lines: [[0, 1], [1, 2], [1, 3], [1, 4], [4, 5]],
    meaning: {
      de: 'Der Adler trug die Blitze des Zeus. Weitblick und Unabhängigkeit zeichnen dich aus – du siehst das große Ganze, wo andere nur Details erkennen.',
      en: 'The eagle carried the lightning bolts of Zeus. Vision and independence define you – you see the big picture where others only see details.'
    }
  },
  {
    id: 'pegasus',
    name: { de: 'Pegasus', en: 'Pegasus' },
    stars: [[0.35, 0.25], [0.75, 0.22], [0.78, 0.62], [0.38, 0.65], [0.18, 0.45], [0.05, 0.28]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 0], [0, 4], [4, 5]],
    meaning: {
      de: 'Das geflügelte Pferd der Dichter und Träumer. Deine Linien tragen Flügel: Fantasie ist deine Superkraft – lass sie öfter frei galoppieren.',
      en: 'The winged horse of poets and dreamers. Your lines carry wings: imagination is your superpower – let it gallop free more often.'
    }
  },
  {
    id: 'andromeda',
    name: { de: 'Andromeda', en: 'Andromeda' },
    stars: [[0.08, 0.85], [0.30, 0.65], [0.52, 0.45], [0.75, 0.28], [0.92, 0.10], [0.60, 0.72]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4], [1, 5]],
    meaning: {
      de: 'Die gerettete Prinzessin, neben ihr die fernste Galaxie, die man mit bloßem Auge sieht. Deine Linien flüstern: Auch nach Ketten kommt Freiheit – und Weite.',
      en: 'The rescued princess, beside her the most distant galaxy visible to the naked eye. Your lines whisper: after chains comes freedom – and vastness.'
    }
  },
  {
    id: 'perseus',
    name: { de: 'Perseus', en: 'Perseus' },
    stars: [[0.55, 0.05], [0.48, 0.28], [0.42, 0.52], [0.25, 0.72], [0.10, 0.90], [0.62, 0.68], [0.75, 0.88]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4], [2, 5], [5, 6]],
    meaning: {
      de: 'Der Held, der Medusa bezwang und Andromeda befreite. Deine Linien zeigen Entschlossenheit in stürmischen Momenten – du handelst, wenn andere zögern.',
      en: 'The hero who defeated Medusa and freed Andromeda. Your lines show resolve in stormy moments – you act while others hesitate.'
    }
  },
  {
    id: 'canis-major',
    name: { de: 'Großer Hund', en: 'Canis Major' },
    stars: [[0.45, 0.15], [0.60, 0.32], [0.30, 0.38], [0.55, 0.58], [0.35, 0.78], [0.70, 0.85], [0.85, 0.60]],
    lines: [[0, 1], [1, 2], [1, 3], [3, 4], [3, 6], [4, 5]],
    meaning: {
      de: 'Der Große Hund trägt Sirius, den hellsten Stern des Himmels. Treue und Loyalität leuchten aus deinen Linien – wer dich als Freund hat, hat einen Fixstern.',
      en: 'Canis Major carries Sirius, the brightest star in the sky. Loyalty shines from your lines – whoever has you as a friend has a fixed star.'
    }
  },
  {
    id: 'ursa-minor',
    name: { de: 'Kleiner Wagen', en: 'Little Dipper' },
    stars: [[0.10, 0.10], [0.28, 0.25], [0.45, 0.40], [0.60, 0.55], [0.85, 0.60], [0.90, 0.85], [0.65, 0.82]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]],
    meaning: {
      de: 'An seiner Deichsel hängt der Polarstern, der ruhende Pol des Himmels. Deine Linien verraten: Du bist der Fels, um den sich vieles dreht.',
      en: 'At its handle hangs Polaris, the still point of the sky. Your lines reveal: you are the rock around which much revolves.'
    }
  },
  {
    id: 'draco',
    name: { de: 'Drache', en: 'Draco' },
    stars: [[0.90, 0.15], [0.75, 0.28], [0.60, 0.18], [0.45, 0.32], [0.35, 0.50], [0.45, 0.68], [0.30, 0.85], [0.10, 0.90]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7]],
    meaning: {
      de: 'Der Drache windet sich zwischen den Bären hindurch – Hüter goldener Äpfel. Deine Linien zeigen Ausdauer und einen wachen Geist, der Schätze bewacht.',
      en: 'The dragon winds between the bears – guardian of golden apples. Your lines show endurance and a watchful mind that guards treasures.'
    }
  },
  {
    id: 'bootes',
    name: { de: 'Bärenhüter', en: 'Boötes' },
    stars: [[0.50, 0.92], [0.35, 0.55], [0.65, 0.50], [0.42, 0.20], [0.60, 0.15], [0.50, 0.38]],
    lines: [[0, 1], [0, 2], [1, 3], [2, 4], [3, 5], [4, 5]],
    meaning: {
      de: 'Der Bärenhüter mit dem orangefarbenen Arktur, dem Frühlingsboten. Deine Linien künden von Fürsorge – du behältst die im Blick, die dir anvertraut sind.',
      en: 'The herdsman with orange Arcturus, herald of spring. Your lines speak of care – you watch over those entrusted to you.'
    }
  },
  {
    id: 'corona-borealis',
    name: { de: 'Nördliche Krone', en: 'Corona Borealis' },
    stars: [[0.08, 0.35], [0.25, 0.60], [0.45, 0.70], [0.65, 0.65], [0.82, 0.48], [0.92, 0.25]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]],
    meaning: {
      de: 'Die Krone der Ariadne, als Dank an den Himmel gesetzt. Deine Linien formen einen Bogen des Glücks – Anerkennung kommt zu dir, ohne dass du sie fordern musst.',
      en: 'Ariadne’s crown, set into the sky in gratitude. Your lines form an arc of fortune – recognition finds you without being demanded.'
    }
  },
  {
    id: 'crux',
    name: { de: 'Kreuz des Südens', en: 'Southern Cross' },
    stars: [[0.50, 0.08], [0.50, 0.90], [0.12, 0.55], [0.88, 0.45]],
    lines: [[0, 1], [2, 3]],
    meaning: {
      de: 'Das Kreuz des Südens – Wegweiser der Seefahrer auf der anderen Seite der Welt. Deine Linien zeigen Fernweh: Dein Glück liegt manchmal jenseits des Horizonts.',
      en: 'The Southern Cross – guide of sailors on the other side of the world. Your lines show wanderlust: sometimes your fortune lies beyond the horizon.'
    }
  },
  {
    id: 'delphinus',
    name: { de: 'Delfin', en: 'Delphinus' },
    stars: [[0.35, 0.25], [0.55, 0.15], [0.70, 0.32], [0.50, 0.42], [0.20, 0.85]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 0], [0, 4]],
    meaning: {
      de: 'Der Delfin, der einen Sänger vor dem Ertrinken rettete. Deine Linien springen verspielt: Hilfsbereitschaft und Leichtigkeit sind dein Element.',
      en: 'The dolphin that saved a singer from drowning. Your lines leap playfully: helpfulness and lightness are your element.'
    }
  },
  {
    id: 'sagittarius',
    name: { de: 'Schütze', en: 'Sagittarius' },
    stars: [[0.15, 0.40], [0.35, 0.30], [0.50, 0.40], [0.45, 0.62], [0.25, 0.65], [0.65, 0.25], [0.80, 0.45], [0.90, 0.70]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0], [2, 5], [5, 6], [6, 7], [6, 2]],
    meaning: {
      de: 'Der Schütze zielt mit gespanntem Bogen ins Herz der Milchstraße. Optimismus zieht sich durch deine Linien – du triffst deine Ziele mit Zuversicht.',
      en: 'The archer aims his drawn bow at the heart of the Milky Way. Optimism runs through your lines – you hit your targets with confidence.'
    }
  },
  {
    id: 'pisces',
    name: { de: 'Fische', en: 'Pisces' },
    stars: [[0.10, 0.20], [0.25, 0.32], [0.20, 0.10], [0.55, 0.55], [0.80, 0.75], [0.92, 0.90], [0.95, 0.65]],
    lines: [[0, 1], [1, 2], [2, 0], [1, 3], [3, 4], [4, 5], [5, 6], [6, 4]],
    meaning: {
      de: 'Zwei Fische, durch ein Band verbunden, schwimmen in verschiedene Richtungen. Deine Linien zeigen Empathie und Intuition – du spürst, was andere nur denken.',
      en: 'Two fish, tied by a ribbon, swimming in different directions. Your lines show empathy and intuition – you sense what others merely think.'
    }
  }
];
