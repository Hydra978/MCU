// Calcule la hauteur (Y) de la ligne principale pour une position X donnée
function hauteurDuFlux(x, hauteurCanvas) {
  const milieu = hauteurCanvas * 0.53;
  const grandeVague = Math.sin(x / 130) * 24;
  const petiteVague = Math.sin(x / 55) * 8;
  return milieu + grandeVague + petiteVague;
}

// Adapte la résolution du canvas à la taille réelle affichée à l'écran
function ajusterCanvas(canvas) {
  const largeur = canvas.clientWidth;
  const hauteur = canvas.clientHeight;
  const ratio = window.devicePixelRatio || 1;

  if (canvas.width !== Math.round(largeur * ratio) || canvas.height !== Math.round(hauteur * ratio)) {
    canvas.width = Math.round(largeur * ratio);
    canvas.height = Math.round(hauteur * ratio);
  }

  const ctx = canvas.getContext('2d');
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  return { ctx, largeur, hauteur };
}

function dessinerFlux(canvas, decalageScroll, temps, branches) {
  const { ctx, largeur, hauteur } = ajusterCanvas(canvas);
  if (!largeur || !hauteur) return;

  ctx.clearRect(0, 0, largeur, hauteur);

  // 1. Halo principal (traits superposés du plus large au plus fin)
  const couchesHalo = [
    { epaisseur: 50, couleur: 'rgba(151, 54, 18, 0.08)' },
    { epaisseur: 24, couleur: 'rgba(210, 80, 20, 0.15)' },
    { epaisseur: 8, couleur: 'rgba(251, 114, 27, 0.35)' },
    { epaisseur: 2, couleur: '#ffe1a1' }
  ];

  couchesHalo.forEach(couche => {
    ctx.beginPath();
    for (let x = -10; x <= largeur + 10; x += 8) {
      const y = hauteurDuFlux(x + decalageScroll, hauteur);
      ctx.lineTo(x, y);
    }
    ctx.strokeStyle = couche.couleur;
    ctx.lineWidth = couche.epaisseur;
    ctx.stroke();
  });

  // 2. Filaments secondaires qui ondulent autour de la ligne principale
  const nombreFilaments = 16;
  for (let i = 0; i < nombreFilaments; i++) {
    const ecartCentre = (i - nombreFilaments / 2) * 4;
    const vitesse = (0.4 + (i % 4) * 0.2) * temps;

    ctx.beginPath();
    for (let x = -10; x <= largeur + 10; x += 8) {
      const posX = x + decalageScroll;
      const ondulation = Math.sin(posX / (80 + i * 5) - vitesse) * ecartCentre;
      const y = hauteurDuFlux(posX, hauteur) + ondulation;
      ctx.lineTo(x, y);
    }

    ctx.strokeStyle = i % 2 === 0 ? 'rgba(255, 140, 50, 0.25)' : 'rgba(255, 190, 110, 0.18)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // 3. Branches vertes pour les séries/films hors du temps principal
  branches.forEach(positionBranche => {
    const x = positionBranche - decalageScroll;
    if (x < -180 || x > largeur + 180) return;

    const ySommet = hauteurDuFlux(positionBranche, hauteur) - 48;
    const yDepart = hauteurDuFlux(positionBranche - 130, hauteur);
    const yArrivee = hauteurDuFlux(positionBranche + 130, hauteur);

    const stylesBranche = [
      { epaisseur: 14, couleur: 'rgba(109, 213, 164, 0.12)' },
      { epaisseur: 5, couleur: 'rgba(109, 213, 164, 0.28)' },
      { epaisseur: 1.5, couleur: '#a0ebc2' }
    ];

    stylesBranche.forEach(style => {
      ctx.beginPath();
      ctx.moveTo(x - 130, yDepart);
      ctx.quadraticCurveTo(x - 65, ySommet, x, ySommet);
      ctx.quadraticCurveTo(x + 65, ySommet, x + 130, yArrivee);

      ctx.lineWidth = style.epaisseur;
      ctx.strokeStyle = style.couleur;
      ctx.stroke();
    });
  });

  // 4. Petites étincelles lumineuses qui défilent de gauche à droite
  const nombreEtincelles = 40;
  for (let i = 0; i < nombreEtincelles; i++) {
    const vitesse = 30 + (i % 5) * 15;
    const cycle = largeur + 60;
    const x = ((temps * vitesse + i * 47) % cycle) - 30;
    const decalageY = ((i % 7) - 3) * 14;
    const y = hauteurDuFlux(x + decalageScroll, hauteur) + decalageY;

    ctx.fillStyle = i % 3 === 0 ? '#ffe4a2' : '#f98333';
    ctx.fillRect(x, y, 4, 1.5);
  }
}
