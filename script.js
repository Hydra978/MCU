const champRecherche = document.getElementById('search');
const boutonsFiltres = document.querySelectorAll('[data-filter]');
const cadreCarte = document.getElementById('map-frame');
const viewport = document.getElementById('viewport');
const piste = document.getElementById('track');
const barreProgression = document.getElementById('progress');
const btnPrecedent = document.getElementById('previous');
const btnSuivant = document.getElementById('next');
const panneauDossier = document.getElementById('dossier');
const modaleDossier = document.getElementById('file-dialog');
const btnFermerModale = document.getElementById('close-dialog');
const btnAnimation = document.getElementById('motion');
const canvas = document.getElementById('current');

const espacementPoints = 126;
const margeCarte = 70;

let filtreActif = 'all';
let dossiersVisibles = [];
let elementsPoints = [];
let positionsBranches = [];
let dossierSelectionne = dossiers.find(d => d.id === 'avengers');

const prefReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let estAnime = !prefReducedMotion.matches;
let idAnimation = 0;
let tempsAnimation = 0;
let dernierFrame = 0;
let enGlissement = false;
let aGlisse = false;
let departSourisX = 0;
let departScrollX = 0;

function normaliserTexte(texte) {
  return texte
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

function getNumeroDossier(dossier) {
  const index = dossiers.indexOf(dossier) + 1;
  return String(index).padStart(2, '0');
}

function afficherPersonnages(listeUl, dossier) {
  listeUl.innerHTML = '';
  dossier.characters.forEach(perso => {
    const li = document.createElement('li');
    li.textContent = perso;
    listeUl.appendChild(li);
  });
}

function creerPointCarte(dossier, index) {
  const estBranche = dossier.group === 'branch';
  const positionVerticale = (estBranche || index % 2 === 0) ? 'above' : 'below';

  const bouton = document.createElement('button');
  bouton.type = 'button';
  bouton.className = `point ${positionVerticale}`;
  if (estBranche) bouton.dataset.branch = 'true';

  const rond = document.createElement('span');
  rond.className = 'point-mark';

  const etiquette = document.createElement('span');
  etiquette.className = 'point-sign';

  const dateSpan = document.createElement('span');
  dateSpan.className = 'point-date';
  dateSpan.textContent = dossier.date;

  const titreStrong = document.createElement('strong');
  titreStrong.textContent = dossier.short;

  etiquette.appendChild(dateSpan);
  etiquette.appendChild(titreStrong);
  bouton.appendChild(rond);
  bouton.appendChild(etiquette);

  bouton.addEventListener('click', () => {
    selectionnerDossier(dossier, true);
  });

  return bouton;
}

function creerEntreeArchive(dossier) {
  const bouton = document.createElement('button');
  bouton.type = 'button';
  bouton.className = 'archive-entry';
  if (dossier.group === 'branch') bouton.dataset.branch = 'true';

  const num = document.createElement('span');
  num.className = 'archive-number';
  num.textContent = getNumeroDossier(dossier);

  const infos = document.createElement('span');
  const titre = document.createElement('strong');
  titre.textContent = dossier.title;
  const date = document.createElement('small');
  date.textContent = dossier.date;
  infos.appendChild(titre);
  infos.appendChild(date);

  const fleche = document.createElement('span');
  fleche.className = 'archive-arrow';
  fleche.textContent = '↗';

  bouton.appendChild(num);
  bouton.appendChild(infos);
  bouton.appendChild(fleche);

  bouton.addEventListener('click', () => {
    selectionnerDossier(dossier, false);
    ouvrirModaleDossier(dossier);
  });

  return bouton;
}

function placerPoints() {
  const hauteur = cadreCarte.clientHeight;
  const largeurContenu = (elementsPoints.length - 1) * espacementPoints + margeCarte * 2;
  const espaceVide = Math.max(0, viewport.clientWidth - largeurContenu);

  positionsBranches = [];

  elementsPoints.forEach((point, index) => {
    const x = margeCarte + index * espacementPoints + espaceVide / 2;
    const estBranche = point.dataset.branch === 'true';

    if (estBranche) {
      positionsBranches.push(x);
    }

    point.style.left = `${x}px`;
    point.style.top = `${hauteurDuFlux(x, hauteur) - (estBranche ? 48 : 0)}px`;
  });
}

function dessiner() {
  dessinerFlux(canvas, viewport.scrollLeft, tempsAnimation, positionsBranches);
}

function boucleAnimation(maintenant) {
  if (dernierFrame) {
    tempsAnimation += Math.min((maintenant - dernierFrame) / 1000, 0.05);
  }
  dernierFrame = maintenant;
  dessiner();
  idAnimation = requestAnimationFrame(boucleAnimation);
}

function basculerAnimation(activer) {
  estAnime = activer;
  document.documentElement.dataset.motion = activer ? 'on' : 'off';
  btnAnimation.setAttribute('aria-pressed', String(activer));
  document.getElementById('motion-label').textContent = activer ? 'Flux animé' : 'Flux en pause';
  btnAnimation.querySelector('.motion-glyph').textContent = activer ? 'Ⅱ' : '▷';

  cancelAnimationFrame(idAnimation);
  dernierFrame = 0;

  if (activer) {
    idAnimation = requestAnimationFrame(boucleAnimation);
  } else {
    dessiner();
  }
}

function getScrollMax() {
  return Math.max(0, viewport.scrollWidth - viewport.clientWidth);
}

function majProgression() {
  const max = getScrollMax();
  const ratio = max > 0 ? viewport.scrollLeft / max : 0;

  barreProgression.value = Math.round(ratio * 1000);
  barreProgression.style.setProperty('--progress', `${ratio * 100}%`);
  barreProgression.disabled = max === 0;

  if (!estAnime) dessiner();
}

function centrerSurPoint(index, fluide) {
  const point = elementsPoints[index];
  if (!point) return;

  const x = point.offsetLeft;
  const estVisible = x - 57 >= viewport.scrollLeft && x + 57 <= viewport.scrollLeft + viewport.clientWidth;

  if (!estVisible) {
    viewport.scrollTo({
      left: x - viewport.clientWidth / 2,
      behavior: (fluide && estAnime) ? 'smooth' : 'instant'
    });
  }
}
function majApercuDossier() {
  const aUneSelection = Boolean(dossierSelectionne);
  document.getElementById('dossier-body').hidden = !aUneSelection;
  document.getElementById('dossier-empty').hidden = aUneSelection;

  if (!aUneSelection) {
    panneauDossier.dataset.branch = 'false';
    document.getElementById('dossier-title').textContent = 'Dossier';
    document.getElementById('dossier-id').textContent = '';
    document.getElementById('dossier-group').textContent = '';
    document.getElementById('dossier-date').textContent = '';
    return;
  }

  panneauDossier.dataset.branch = dossierSelectionne.group === 'branch' ? 'true' : 'false';
  document.getElementById('dossier-id').textContent = `Dossier ${getNumeroDossier(dossierSelectionne)}`;
  document.getElementById('dossier-group').textContent = groupes[dossierSelectionne.group];
  document.getElementById('dossier-date').textContent = dossierSelectionne.date;
  document.getElementById('dossier-title').textContent = dossierSelectionne.title;
  document.getElementById('dossier-meta').textContent = `${dossierSelectionne.type} · Sortie ${dossierSelectionne.release}`;
  document.getElementById('dossier-summary').textContent = dossierSelectionne.summary;

  afficherPersonnages(document.getElementById('dossier-characters'), dossierSelectionne);
}

function selectionnerDossier(dossier, scrollMobile = false, fluide = true) {
  dossierSelectionne = dossier;
  const index = dossiersVisibles.indexOf(dossier);

  elementsPoints.forEach((pt, i) => {
    pt.classList.toggle('active', i === index);
    pt.setAttribute('aria-pressed', String(i === index));
  });

  btnPrecedent.disabled = index <= 0;
  btnSuivant.disabled = index < 0 || index >= dossiersVisibles.length - 1;

  majApercuDossier();
  centrerSurPoint(index, fluide);

  if (scrollMobile && window.innerWidth <= 760) {
    panneauDossier.scrollIntoView({ behavior: estAnime ? 'smooth' : 'instant', block: 'nearest' });
  }
}

function afficherTout() {
  const recherche = normaliserTexte(champRecherche.value);

  dossiersVisibles = dossiers.filter(d => {
    const correspondGroupe = (filtreActif === 'all' || filtreActif === d.group);
    const texteComplet = normaliserTexte(`${d.title} ${d.short} ${d.date} ${d.type} ${d.characters.join(' ')}`);
    const correspondRecherche = texteComplet.includes(recherche);

    return correspondGroupe && correspondRecherche;
  });

  const estVide = dossiersVisibles.length === 0;
  viewport.hidden = estVide;
  document.getElementById('empty-map').hidden = !estVide;
  document.getElementById('archive-empty').hidden = !estVide;

  piste.innerHTML = '';
  elementsPoints = [];
  dossiersVisibles.forEach((dossier, index) => {
    const pt = creerPointCarte(dossier, index);
    elementsPoints.push(pt);
    piste.appendChild(pt);
  });

  piste.style.width = `${Math.max(0, (elementsPoints.length - 1) * espacementPoints + margeCarte * 2)}px`;
  viewport.scrollLeft = 0;
  placerPoints();

  const nb = dossiersVisibles.length;
  document.getElementById('count').textContent = `${nb} dossier${nb > 1 ? 's' : ''}`;

  const listeArchives = document.getElementById('archive-list');
  listeArchives.innerHTML = '';
  dossiersVisibles.forEach(dossier => {
    listeArchives.appendChild(creerEntreeArchive(dossier));
  });

  const nouvelleSelection = dossiersVisibles.includes(dossierSelectionne)
    ? dossierSelectionne
    : (dossiersVisibles[0] || null);

  selectionnerDossier(nouvelleSelection, false, false);
  majProgression();
}

function ouvrirModaleDossier(dossier) {
  if (!dossier) return;

  document.getElementById('file-id').textContent = `Dossier ${getNumeroDossier(dossier)} / ${groupes[dossier.group]}`;
  document.getElementById('file-title').textContent = dossier.title;
  document.getElementById('file-meta').textContent = `${dossier.date} · ${dossier.type} · Sortie ${dossier.release}`;
  document.getElementById('file-summary').textContent = dossier.summary;
  document.getElementById('file-impact').textContent = dossier.impact;
  document.getElementById('file-spoilers').open = false;

  afficherPersonnages(document.getElementById('file-characters'), dossier);

  modaleDossier.showModal();
  modaleDossier.scrollTop = 0;
}

boutonsFiltres.forEach(btn => {
  btn.addEventListener('click', () => {
    filtreActif = btn.dataset.filter;
    boutonsFiltres.forEach(b => b.classList.toggle('active', b === btn));
    afficherTout();
  });
});

champRecherche.addEventListener('input', afficherTout);

document.getElementById('reset').addEventListener('click', () => {
  champRecherche.value = '';
  filtreActif = 'all';
  boutonsFiltres.forEach(b => b.classList.toggle('active', b.dataset.filter === 'all'));
  afficherTout();
  champRecherche.focus();
});

document.getElementById('open-file').addEventListener('click', () => {
  ouvrirModaleDossier(dossierSelectionne);
});

btnFermerModale.addEventListener('click', () => {
  modaleDossier.close();
});

modaleDossier.addEventListener('click', e => {
  if (e.target === modaleDossier) {
    modaleDossier.close();
  }
});

btnPrecedent.addEventListener('click', () => {
  const index = dossiersVisibles.indexOf(dossierSelectionne);
  if (index > 0) selectionnerDossier(dossiersVisibles[index - 1]);
});

btnSuivant.addEventListener('click', () => {
  const index = dossiersVisibles.indexOf(dossierSelectionne);
  if (index < dossiersVisibles.length - 1) selectionnerDossier(dossiersVisibles[index + 1]);
});

barreProgression.addEventListener('input', () => {
  viewport.scrollLeft = getScrollMax() * (Number(barreProgression.value) / 1000);
});

viewport.addEventListener('scroll', majProgression);

viewport.addEventListener('mousedown', e => {
  if (e.button !== 0 || getScrollMax() === 0) return;
  enGlissement = true;
  aGlisse = false;
  departSourisX = e.clientX;
  departScrollX = viewport.scrollLeft;
});

window.addEventListener('mousemove', e => {
  if (!enGlissement) return;
  const distance = e.clientX - departSourisX;
  if (Math.abs(distance) > 5) {
    aGlisse = true;
    viewport.classList.add('dragging');
  }
  if (aGlisse) {
    viewport.scrollLeft = departScrollX - distance;
  }
});

window.addEventListener('mouseup', () => {
  enGlissement = false;
  viewport.classList.remove('dragging');
});

viewport.addEventListener('click', e => {
  if (aGlisse) {
    e.stopPropagation();
    e.preventDefault();
    aGlisse = false;
  }
}, true);

document.addEventListener('keydown', e => {
  if (e.key === '/' && !modaleDossier.open && document.activeElement !== champRecherche) {
    e.preventDefault();
    champRecherche.focus();
  }

  if (!modaleDossier.open && document.activeElement !== champRecherche) {
    const index = dossiersVisibles.indexOf(dossierSelectionne);
    if (e.key === 'ArrowRight' && index < dossiersVisibles.length - 1) {
      e.preventDefault();
      selectionnerDossier(dossiersVisibles[index + 1]);
    } else if (e.key === 'ArrowLeft' && index > 0) {
      e.preventDefault();
      selectionnerDossier(dossiersVisibles[index - 1]);
    }
  }
});

const liensMenu = document.querySelectorAll('.nav-link');
function majMenu() {
  const surArchives = window.location.hash === '#archives';
  liensMenu.forEach(lien => {
    const actif = surArchives ? lien.getAttribute('href') === '#archives' : lien.getAttribute('href') === '#flux';
    lien.classList.toggle('active', actif);
  });
}

window.addEventListener('hashchange', majMenu);
btnAnimation.addEventListener('click', () => basculerAnimation(!estAnime));

window.addEventListener('resize', () => {
  placerPoints();
  majProgression();
});

afficherTout();
majMenu();
basculerAnimation(estAnime);
