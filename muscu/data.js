'use strict';
/* ---------- Muscles et exercices ---------- */
const MUSCLES = ['Pecs', 'Dos', 'Épaules', 'Biceps', 'Triceps', 'Jambes', 'Abdos'];
const TYPES = {
  machine: { nom: 'Machine', aide: 'Note le poids affiché sur la pile.' },
  poulie: { nom: 'Poulie', aide: 'Note le poids affiché sur la pile.' },
  halteres: { nom: 'Haltères', aide: 'Note le poids d’un seul haltère.' },
  barre: { nom: 'Barre', aide: 'Note le total, barre comprise.' },
  smith: { nom: 'Barre guidée', aide: 'Note seulement les disques ajoutés.' },
  corps: { nom: 'Poids du corps', aide: 'Note le lest ajouté, ou 0.' },
};
// id | nom | muscle | type | pas en kg | répétitions min | max | repos en s | conseil
const EXOS = Object.fromEntries(`
chest|Développé assis (chest press)|Pecs|machine|5|8|12|120|Omoplates serrées contre le dossier. Poignées à hauteur du milieu des pecs.
chestinc|Développé incliné machine|Pecs|machine|5|8|12|120|Pousse vers le haut sans décoller les épaules du dossier.
dci|Développé incliné haltères|Pecs|halteres|2|8|12|120|Banc à 30°. Descends lentement, coudes un peu rentrés.
dch|Développé couché haltères|Pecs|halteres|2|8|12|120|Pieds au sol. À l’échec, pose les haltères sur les cuisses puis au sol.
dc|Développé couché barre|Pecs|barre|2.5|6|10|150|Ne va pas à l’échec sans quelqu’un pour te parer. Seul, prends la barre guidée.
dcs|Développé couché barre guidée|Pecs|smith|2.5|8|12|120|Règle les butées de sécurité juste au-dessus de la poitrine.
butterfly|Butterfly (pec deck)|Pecs|machine|5|10|15|90|Garde les coudes souples. Marque une seconde bras fermés.
vis|Écarté à la poulie vis-à-vis|Pecs|poulie|2.5|12|15|75|Un pas en avant, buste fixe. Ramène les mains comme pour serrer un arbre.
pompes|Pompes|Pecs|corps|2.5|8|20|90|Utile si toutes les machines sont prises.
tirv|Tirage vertical, prise large|Dos|poulie|5|8|12|120|Tire avec les coudes, jusqu’au haut de la poitrine. En remontant, garde les épaules basses. Ce poste a sa propre machine, ce n’est pas la poulie où tout le monde attend.
tirn|Tirage vertical, prise neutre|Dos|poulie|5|8|12|120|Poignée en V. Buste presque droit.
tirh|Tirage horizontal assis|Dos|poulie|5|8|12|120|Garde le dos droit et serre les omoplates à la fin.
rowm|Rowing machine, poitrine en appui|Dos|machine|5|8|12|120|La poitrine reste collée au coussin.
rowh|Rowing haltère à un bras|Dos|halteres|2|8|12|90|Un genou sur le banc. Tire vers la hanche.
pullo|Pull-over à la poulie haute|Dos|poulie|2.5|12|15|75|Bras presque tendus, descends la barre vers les cuisses.
tract|Tractions|Dos|corps|2.5|4|10|150|Descends jusqu’aux bras tendus.
epm|Développé épaules machine|Épaules|machine|5|8|12|120|Dos plaqué. Ne verrouille pas les coudes en haut.
eph|Développé épaules haltères|Épaules|halteres|2|8|12|120|Dossier presque droit. Ne creuse pas le bas du dos.
latm|Élévations latérales machine|Épaules|machine|2.5|12|20|75|Monte les coudes, pas les mains. Épaules loin des oreilles, arrête juste sous la hauteur d’épaule.
lath|Élévations latérales haltères|Épaules|halteres|1|12|20|75|Prends léger. Bras un peu en avant du corps. Arrête juste sous la hauteur d’épaule.
latp|Élévation latérale à la poulie|Épaules|poulie|1.25|12|20|60|Un bras à la fois, un peu en avant du corps. Épaule loin de l’oreille, arrête juste sous la hauteur d’épaule.
oism|Oiseau machine (reverse fly)|Épaules|machine|5|12|20|75|Poitrine contre le dossier, ouvre les bras en arc.
oish|Oiseau haltères, buste penché|Épaules|halteres|1|12|20|75|Buste presque à l’horizontale.
face|Face pull à la corde|Épaules|poulie|2.5|12|20|75|Tire la corde vers le visage, coudes hauts.
curlh|Curl haltères|Biceps|halteres|1|8|12|75|Coudes fixes, le long du corps.
curli|Curl incliné haltères|Biceps|halteres|1|8|12|75|Banc à 60°. Bras qui pendent en arrière.
curlm|Curl au pupitre machine|Biceps|machine|2.5|10|15|75|Aisselles calées sur le pupitre.
curlp|Curl à la poulie basse|Biceps|poulie|2.5|10|15|75|Tension continue, ne laisse pas la pile se poser.
curlb|Curl barre EZ|Biceps|barre|2.5|8|12|90|Ne balance pas le dos.
marteau|Curl marteau|Biceps|halteres|1|10|15|75|Pouces vers le haut.
tric|Triceps à la corde, poulie haute|Triceps|poulie|2.5|10|15|75|Coudes collés au corps. Écarte la corde en bas.
trib|Triceps à la barre, poulie haute|Triceps|poulie|2.5|10|15|75|Seuls les avant-bras bougent.
trio|Extension au-dessus de la tête|Triceps|poulie|2.5|10|15|75|Dos à la poulie, coudes près de la tête.
trim|Extension triceps machine|Triceps|machine|5|10|15|75|Règle le siège pour poser tout le bras sur le coussin.
barfront|Barre au front (EZ)|Triceps|barre|2.5|8|12|90|Descends vers le haut du front, lentement.
dips|Dips|Triceps|corps|2.5|6|12|120|Arrête la descente quand les bras sont à l’horizontale.
presse|Presse à cuisses|Jambes|machine|10|10|15|150|Le bas du dos reste collé. Ne verrouille pas les genoux.
legext|Leg extension|Jambes|machine|5|10|15|90|Axe de la machine aligné avec le genou.
legcurl|Leg curl assis|Jambes|machine|5|10|15|90|Contrôle la remontée.
hack|Hack squat|Jambes|machine|10|8|12|150|Mets les sécurités avant de charger.
fente|Fentes haltères|Jambes|halteres|2|10|12|120|Grand pas. Le genou arrière frôle le sol.
hip|Hip thrust|Jambes|machine|10|8|12|120|Menton rentré, serre les fessiers en haut.
mollet|Mollets à la machine|Jambes|machine|5|12|20|60|Descends bien le talon.
crunch|Crunch à la poulie|Abdos|poulie|2.5|12|20|60|Enroule le dos, ne tire pas avec les bras.
abdom|Abdos machine|Abdos|machine|5|12|20|60|Souffle en montant.
releve|Relevés de jambes|Abdos|corps|2.5|8|15|75|Monte le bassin, pas seulement les genoux.
`.trim().split('\n').map(l => {
  const [id, nom, muscle, type, pas, min, max, repos, conseil] = l.split('|');
  return [id, { id, nom, muscle, type, pas: +pas, min: +min, max: +max, repos: Math.max(90, +repos), conseil }];
}));
// Le geste de chaque exercice : id | je m'installe | je fais le mouvement | je reviens
const GESTES = Object.fromEntries(`
chest|Règle le siège : les poignées arrivent au milieu des pecs.|Pousse devant toi en soufflant.|Reviens lentement, jusqu’à sentir les pecs s’étirer.
chestinc|Règle le siège : les poignées arrivent en haut des pecs.|Pousse vers le haut et l’avant.|Reviens lentement, coudes sous les poignées.
dci|Incline le banc à 30°. Assieds-toi, haltères sur les cuisses, puis allonge-toi.|Pousse les haltères au-dessus des pecs.|Descends en 2 à 3 secondes, jusqu’au niveau de la poitrine.
dch|Assieds-toi, haltères sur les cuisses, puis allonge-toi.|Pousse les haltères au-dessus des pecs.|Descends en 2 à 3 secondes, coudes à mi-hauteur.
dc|Allonge-toi, les yeux sous la barre. Mains un peu plus larges que les épaules.|Sors la barre, puis pousse-la au-dessus des pecs.|Descends jusqu’à toucher le milieu de la poitrine.
dcs|Mets le banc sous la barre, elle doit tomber sur le milieu des pecs.|Tourne la barre pour la décrocher, puis pousse.|Descends lentement jusqu’à la poitrine.
butterfly|Règle le siège : les mains arrivent à hauteur de poitrine.|Rapproche les bras devant toi.|Ouvre lentement, sans dépasser la ligne des épaules.
vis|Règle les poulies en haut. Prends une poignée dans chaque main, avance d’un pas.|Ramène les mains l’une vers l’autre, devant le bas des pecs.|Ouvre lentement, coudes un peu pliés.
pompes|Mains un peu plus larges que les épaules, corps droit.|Pousse le sol pour remonter.|Descends jusqu’à frôler le sol avec la poitrine.
tirv|Cale tes cuisses sous le coussin. Prends la barre plus large que les épaules.|Tire la barre vers le haut de la poitrine.|Remonte lentement, bras presque tendus.
tirn|Mets la poignée en V. Cale tes cuisses sous le coussin.|Tire la poignée vers le haut de la poitrine.|Remonte lentement, bras presque tendus.
tirh|Assieds-toi, pieds sur les appuis, genoux un peu pliés.|Tire la poignée vers le ventre.|Laisse repartir les bras, dos toujours droit.
rowm|Règle le siège et le coussin : bras tendus, tu touches juste les poignées.|Tire les coudes vers l’arrière.|Laisse repartir les bras lentement.
rowh|Pose un genou et une main sur le banc, dos plat.|Tire l’haltère vers la hanche.|Descends lentement, bras tendu.
pullo|Règle la poulie en haut. Recule d’un pas, buste un peu penché.|Descends la barre jusqu’aux cuisses, bras presque tendus.|Remonte lentement à hauteur des yeux.
tract|Prends la barre un peu plus large que les épaules.|Monte jusqu’à passer le menton.|Descends lentement, bras tendus.
epm|Règle le siège : les poignées arrivent à hauteur des épaules.|Pousse vers le haut.|Descends lentement jusqu’aux épaules.
eph|Dossier presque droit. Monte les haltères aux épaules en t’aidant des cuisses.|Pousse au-dessus de la tête.|Descends lentement jusqu’aux oreilles.
latm|Règle le siège : tes épaules sont en face de l’axe de la machine.|Monte les coudes sur les côtés, jusqu’aux épaules.|Descends lentement, sans poser la charge.
lath|Debout, un haltère dans chaque main, coudes un peu pliés.|Monte les bras sur les côtés, jusqu’aux épaules.|Descends en 2 à 3 secondes.
latp|Règle la poulie en bas. Mets-toi de côté, prends la poignée avec la main la plus loin.|Monte le bras sur le côté, jusqu’à l’épaule.|Descends lentement. Change de bras après la série.
oism|Assieds-toi face au dossier, poitrine contre le coussin.|Ouvre les bras vers l’arrière.|Reviens lentement devant toi.
oish|Penche le buste, front contre un banc si tu veux.|Ouvre les bras sur les côtés.|Descends lentement.
face|Règle la poulie à hauteur du visage, avec la corde. Recule d’un pas.|Tire la corde vers ton visage, en écartant les mains.|Tends les bras lentement.
curlh|Debout, un haltère dans chaque main, paumes devant.|Plie les bras jusqu’aux épaules.|Descends en 2 à 3 secondes, bras tendus.
curli|Banc à 60°. Assieds-toi au fond, bras qui pendent.|Plie les bras sans avancer les coudes.|Descends lentement, bras tendus.
curlm|Règle le siège : le bras entier repose sur le coussin.|Plie les bras.|Descends lentement, sans lâcher en bas.
curlp|Règle la poulie en bas, avec la barre.|Plie les bras jusqu’aux épaules.|Descends lentement.
curlb|Debout, barre contre les cuisses, coudes au corps.|Monte la barre jusqu’aux épaules.|Descends en 2 à 3 secondes.
marteau|Debout, paumes l’une face à l’autre.|Plie les bras sans tourner les mains.|Descends lentement.
tric|Règle la poulie en haut, avec la corde. Coudes collés au corps.|Pousse vers le bas et écarte la corde.|Remonte jusqu’à l’angle droit.
trib|Règle la poulie en haut, avec la barre. Coudes collés au corps.|Pousse la barre jusqu’aux cuisses.|Remonte jusqu’à l’angle droit.
trio|Règle la poulie en bas, avec la corde. Dos à la poulie, mains derrière la tête.|Tends les bras vers le haut.|Plie lentement, jusqu’à sentir l’étirement.
trim|Règle le siège : les coudes sont en face de l’axe de la machine.|Tends les bras.|Reviens lentement.
barfront|Allonge-toi, barre au-dessus du front, coudes pliés.|Tends les bras. Les coudes ne bougent pas.|Descends lentement vers le haut du front.
dips|Monte sur les barres, bras tendus, puis descends.|Pousse pour tendre les bras.|Descends jusqu’à avoir les bras à l’horizontale.
presse|Pieds au milieu du plateau, largeur des épaules. Pousse un peu et enlève les sécurités.|Pousse avec tout le pied.|Reviens lentement jusqu’à l’angle droit.
legext|Règle le dossier : le genou est en face de l’axe. Le boudin est sur la cheville.|Tends les jambes.|Descends lentement.
legcurl|Règle le dossier : le genou est en face de l’axe. Bloque les cuisses.|Plie les jambes sous toi.|Remonte lentement.
hack|Dos collé au dossier, épaules sous les coussins.|Pousse pour tendre les jambes.|Descends jusqu’à avoir les cuisses à l’horizontale.
fente|Debout, un haltère dans chaque main.|Fais un grand pas et descends droit.|Pousse sur le pied avant pour revenir.
hip|Haut du dos sur le banc, charge sur les hanches, avec un coussin.|Monte les hanches jusqu’à avoir le corps plat.|Descends lentement.
mollet|Pointes de pied sur la marche, talons dans le vide.|Monte le plus haut possible.|Descends lentement les talons sous la marche.
crunch|Mets la corde en haut. Tiens-la près de la tête.|Enroule le dos vers le bas.|Remonte lentement.
abdom|Règle le siège, prends les poignées.|Enroule le buste vers les cuisses.|Remonte lentement.
releve|Allonge-toi, ou suspends-toi à la barre.|Monte les jambes, puis le bassin.|Descends sans creuser le dos.
`.trim().split('\n').map(l => { const [id, ...g] = l.split('|'); return [id, g]; }));
// Muscles qui travaillent aussi : une série leur compte pour une demie (méthode « fractionnée », Pelland et al.)
const AUSSI = { chest: ['Triceps', 'Épaules'], chestinc: ['Triceps', 'Épaules'], dci: ['Triceps', 'Épaules'], dch: ['Triceps', 'Épaules'], dc: ['Triceps', 'Épaules'], dcs: ['Triceps', 'Épaules'], pompes: ['Triceps', 'Épaules'], dips: ['Pecs', 'Épaules'], tirv: ['Biceps'], tirn: ['Biceps'], tirh: ['Biceps'], rowm: ['Biceps'], rowh: ['Biceps'], tract: ['Biceps'], epm: ['Triceps'], eph: ['Triceps'], face: ['Dos'] };
const ZONE = [11, 18]; // séries fractionnées par muscle et par semaine
const POURQUOI = {
  trio: 'Bras au-dessus de la tête, la longue portion du triceps est étirée : le triceps grossit plus qu’avec les coudes le long du corps.',
  curli: 'Travaille surtout le haut du biceps.',
  curlm: 'Travaille surtout le bas du biceps. Le curl incliné fait le haut.',
  latp: 'Poulie ou haltères donnent le même résultat : prends ce qui est libre.',
  lath: 'Haltères ou poulie donnent le même résultat : prends ce qui est libre.',
};

/* ---------- Les séances. Trois par semaine donnent 12 à 15 séries par muscle du haut, jamais plus de 11 par muscle dans une séance. ---------- */
const SEANCES = {
  A: { nom: 'Pecs et triceps', court: 'PECS TRICEPS', liste: [['dci', 3], ['chest', 3], ['butterfly', 3], ['tric', 4], ['latp', 3]] },
  B: { nom: 'Dos et biceps', court: 'DOS BICEPS', liste: [['tirv', 3], ['rowm', 3], ['rowh', 3], ['curli', 3], ['curlp', 3], ['oism', 3]] },
  C: { nom: 'Épaules et rappel', court: 'ÉPAULES', liste: [['latm', 4], ['chestinc', 3], ['rowm', 3], ['trim', 3], ['marteau', 2]] },
  D: { nom: 'Jambes et abdos', court: 'JAMBES ABDOS', liste: [['presse', 3], ['legcurl', 3], ['legext', 3], ['mollet', 3], ['crunch', 3]] },
};
// Un peu de jambes à la fin de chaque séance du haut, quand l'option est cochée
const JAMBES = { A: [['presse', 3], ['legcurl', 3]], B: [['legext', 3], ['mollet', 3]], C: [['hip', 3], ['legcurl', 3]], D: [] };

/* ---------- La méthode et ses sources ---------- */
// Exercices où les bras montent au-dessus des épaules : signalés quand le trapèze est sensible
const LEVE = ['tirv', 'tirn', 'tract', 'epm', 'eph', 'trio', 'pullo', 'face'];
// Échauffement avant chaque séance du haut, une dizaine de minutes : titre | comment faire | minutes de minuteur
const ECHAUFFEMENT = [
  ['Vélo ou elliptique, 5 minutes', 'Doucement. Tu dois pouvoir parler. Évite le rameur, il fait travailler le trapèze.', 5],
  ['Roule les épaules vers l’arrière, 15 fois', 'Grands cercles lents, bras relâchés.'],
  ['Lève les bras devant toi, 10 fois', 'Sans poids, et seulement jusqu’où ça ne pique pas.'],
  ['Pousse le mur, 12 fois', 'Mains au mur, bras tendus. Avance puis recule le buste en faisant glisser les omoplates, sans plier les coudes.'],
  ['Ouvre les avant-bras, 2 fois 12', 'Coudes collés au corps, pliés à angle droit. Avec un élastique léger, ou sans rien. Épaules basses.'],
  ['Premier exercice : 3 séries légères', '12 répétitions à 40 % de ta charge, 8 à 60 %, 4 à 80 %. L’application te calcule les kilos dès que tu as noté une charge.'],
];
const METHODE = [
  ['11 à 18 séries par muscle et par semaine', 'Plus de séries donne plus de muscle, mais chaque série ajoutée rapporte de moins en moins. 4 suffisent pour un effet visible. Tes trois séances donnent 12 à 15 séries par muscle du haut. Un exercice qui aide un muscle sans le viser compte pour une demi-série.', 'Solide', 'Pelland et al., Sports Medicine', 'https://link.springer.com/article/10.1007/s40279-025-02344-w'],
  ['Pas plus de 11 séries par muscle dans une séance', 'Au-delà, le gain ne se voit plus. C’est pour ça que pecs, dos, triceps et biceps reviennent dans la séance épaules.', 'Probable', 'Remmert et al., Sports Medicine', 'https://link.springer.com/article/10.1007/s40279-026-02590-6'],
  ['Près de l’échec, sans y aller à chaque série', 'Plus tu t’approches de l’échec, plus le muscle grossit. La zone utile va de 0 à 5 répétitions de l’échec. Tu vas donc à l’échec sur la dernière série, et tu gardes 1 répétition sur les autres pour rester fort jusqu’au bout.', 'Probable', 'Robinson et al., 2024', 'https://www.fau.edu/newsdesk/articles/muscle-growth-strength-study'],
  ['90 secondes à 2 minutes de repos', 'Moins de 60 secondes fait un peu moins de muscle. Au-delà de 90 secondes, pas de différence visible. Le chronomètre est réglé là-dessus.', 'Probable', 'Singer et al., 2024', 'https://www.frontiersin.org/journals/sports-and-active-living/articles/10.3389/fspor.2024.1429789/full'],
  ['Charge légère ou lourde, au choix', 'Le muscle grossit autant, si la série est difficile. L’important est d’ajouter une répétition ou du poids avec le temps : l’application te dit quand.', 'Solide', 'Schoenfeld et al., 2017', 'https://pubmed.ncbi.nlm.nih.gov/28834797/'],
  ['Aucun exercice au-dessus de la tête', 'Les triceps grossissent plus quand on les travaille bras levés. Mais ce geste charge aussi le trapèze. Le programme choisit donc les triceps coudes au corps, et laisse de côté le développé épaules. Tu peux les remettre avec « Modifier la liste ».', 'À confirmer', 'Maeo et al., 2022', 'https://pubmed.ncbi.nlm.nih.gov/35819335/'],
  ['Un trapèze sensible se renforce, doucement', 'Dans un essai sur 48 femmes au travail, dix semaines de renforcement ciblé, à vitesse lente ou modérée, ont nettement réduit la douleur du trapèze. Ce n’était pas une blessure de musculation : pour ton cas, l’avis d’un kiné compte plus.', 'À confirmer', 'Andersen et al., 2008', 'https://pubmed.ncbi.nlm.nih.gov/18163419/'],
  ['Un petit surplus de calories', '10 % au-dessus de tes besoins, pour prendre 0,25 à 0,5 % de ton poids par semaine. Manger beaucoup plus ajoute surtout du gras. L’application corrige à chaque pesée.', 'Probable', 'Iraki et al., 2019 ; Helms et al., 2023', 'https://www.mdpi.com/2075-4663/7/7/154'],
  ['1,8 g de protéines par kilo et par jour', 'Le gain plafonne vers 1,6 g par kilo en moyenne. 1,8 laisse une marge. Vise au moins 0,4 g par kilo à chaque repas, sur quatre repas.', 'Solide', 'Morton et al., 2018', 'https://pubmed.ncbi.nlm.nih.gov/28698222/'],
  ['Créatine, 3 g par jour, si tu veux', 'C’est le complément le mieux étudié pour la force et la masse maigre. Il n’est pas obligatoire. Demande à ton médecin si tu as un souci aux reins ou un traitement. Coche-la dans les réglages pour la suivre.', 'Solide', 'ISSN, 2017', 'https://jissn.biomedcentral.com/articles/10.1186/s12970-017-0173-z'],
  ['Dormir au moins 7 heures', 'Une nuit blanche a fait baisser la fabrication de muscle de 18 % chez 13 jeunes adultes. L’effet d’une nuit courte est moins connu.', 'À confirmer', 'Lamon et al., 2021', 'https://pubmed.ncbi.nlm.nih.gov/33400856/'],
  ['Ton ancien niveau revient vite', 'Dans une étude, 5 semaines ont suffi pour retrouver le niveau d’avant une pause de 10 semaines. Ta pause est plus longue, donc compte un peu plus.', 'Probable', 'Halonen et al., 2024', 'https://pubmed.ncbi.nlm.nih.gov/39364857/'],
];

/* ---------- Clubs de Metz : adresses et horaires du site basic-fit.com ---------- */
const CLUBS = {
  serpenoise: 'Rue Serpenoise 15, centre-ville',
  plantes: '1 rue des Plantes, Sablon',
  woippy: '70 route de Woippy',
  cora: '92 boulevard de la Solidarité, centre Cora',
};
const TRANCHES = [6, 8, 10, 12, 14, 16, 18, 20];
// Habitudes générales des salles de sport, 1 calme, 2 moyen, 3 chargé. Ce ne sont pas des mesures.
const REPERE = {
  semaine: { 6: 1, 8: 1, 10: 1, 12: 2, 14: 1, 16: 2, 18: 3, 20: 2 },
  weekend: { 8: 1, 10: 3, 12: 2, 14: 2, 16: 2, 18: 1 },
};
const VACANCES = [['2026-12-19', '2027-01-03'], ['2027-02-20', '2027-03-07'], ['2027-04-17', '2027-05-02'], ['2027-07-03', '2027-08-31']];

/* ---------- Aliments : valeurs moyennes arrondies pour 100 g ---------- */
const CATS = { v: 'Viande, poisson, œufs', f: 'Féculents et légumes secs', l: 'Légumes', d: 'Produits laitiers', r: 'Fruits', m: 'Gras et extras', x: 'Plats et boissons' };
// id | nom | kcal | protéines | glucides | lipides | catégorie | poids d'une unité | nom de l'unité
const ALIMENTS = Object.fromEntries(`
poulet|Filet de poulet, cru|110|23|0|1.8|v|150|filet
cuisse|Haut de cuisse de poulet sans peau, cru|121|19.5|0|4.7|v|110|pièce
dinde|Escalope de dinde, crue|109|24|0|1.3|v|130|escalope
steak5|Steak haché 5 %, cru|129|21|0|5|v|125|steak
steak15|Steak haché 15 %, cru|214|18.5|0|15.5|v|100|steak
boeuf|Bœuf à griller (rumsteck), cru|126|22|0|4.2|v|150|pavé
porc|Filet mignon de porc, cru|114|21.5|0|3.1|v|150|part
agneau|Gigot d’agneau, cru|161|20|0|9|v|150|part
merguez|Merguez, crue|293|16|1|25|v|55|pièce
jambon|Jambon blanc|115|20.5|1|3.2|v|40|tranche
blancdinde|Blanc de dinde en tranches|100|21|1.5|1.1|v|40|tranche
oeuf|Œuf|140|12.5|0.7|9.7|v|55|œuf
saumon|Saumon, cru|201|20|0|13.5|v|130|pavé
cabillaud|Cabillaud, cru|78|18|0|0.7|v|150|dos
thon|Thon au naturel, égoutté|112|26|0|0.9|v|110|boîte
crevettes|Crevettes, cuites|95|21|0.5|1|v|100|part
sardines|Sardines à l’huile, égouttées|213|24|0|13|v|90|boîte
tofu|Tofu nature|140|14|2|8.5|v|125|part
riz|Riz basmati, cru|353|8|78|1|f|80|part
rizcuit|Riz, cuit|126|2.7|28|0.3|f|200|part
pates|Pâtes, crues|352|12.5|71|1.7|f|90|part
patescuites|Pâtes, cuites|149|5.5|30|0.8|f|220|part
patescomp|Pâtes complètes, crues|335|13|64|2.5|f|90|part
semoule|Semoule, crue|352|12|72|1.6|f|70|part
quinoa|Quinoa, cru|354|14|60|6|f|70|part
pdt|Pomme de terre, crue|80|2|17|0.1|f|130|pièce
patate|Patate douce, crue|84|1.6|18.5|0.1|f|250|pièce
paincomp|Pain complet|238|9|43|2.5|f|40|tranche
baguette|Baguette|274|9|56|1.3|f|60|morceau
avoine|Flocons d’avoine|363|13|59|7|f|50|bol
tortilla|Galette de blé (wrap)|304|8|50|7.5|f|60|galette
lentilles|Lentilles, cuites|115|9|17|0.5|f|200|part
poischiches|Pois chiches en boîte|126|7|17|2.6|f|130|part
hrouges|Haricots rouges en boîte|104|7.5|15|0.6|f|130|part
hblancs|Haricots blancs en boîte|97|7|14|0.6|f|130|part
brocoli|Brocoli|37|2.8|4|0.4|l|200|part
hverts|Haricots verts|33|1.9|4.5|0.2|l|200|part
champi|Champignons de Paris|24|2.7|1.5|0.4|l|150|part
courgette|Courgette|18|1.2|2.2|0.3|l|200|pièce
tomate|Tomate|19|0.9|3|0.2|l|120|pièce
carotte|Carotte|38|0.8|7.5|0.3|l|100|pièce
poivron|Poivron|28|1|4.7|0.3|l|150|pièce
epinards|Épinards|26|2.9|1.5|0.4|l|200|part
choufleur|Chou-fleur|26|2|3|0.3|l|200|part
aubergine|Aubergine|24|1|3.5|0.2|l|250|pièce
oignon|Oignon|38|1.2|7.5|0.2|l|80|pièce
salade|Salade verte|15|1.3|1.5|0.2|l|50|part
concombre|Concombre|13|0.7|2|0.1|l|150|part
petitspois|Petits pois|78|5.5|10|0.7|l|150|part
mais|Maïs en boîte|97|3|17|1.7|l|70|part
avocat|Avocat|165|1.8|1.5|16|l|120|pièce
skyr|Skyr nature|61|10.5|4|0.2|d|150|pot
fblanc|Fromage blanc 0 %|48|7.5|4|0.2|d|200|bol
yaourt|Yaourt nature|61|4|5|2.8|d|125|pot
lait|Lait demi-écrémé|46|3.3|4.8|1.5|d|250|verre
cottage|Cottage cheese|96|11.5|3|4.2|d|150|part
mozza|Mozzarella|240|18|1.5|18|d|125|boule
emmental|Emmental râpé|374|28|0.5|29|d|20|poignée
feta|Feta|264|15.5|1|22|d|50|part
parmesan|Parmesan|403|35|0.5|29|d|15|part
creme|Crème légère 15 %|164|2.7|4.5|15|d|50|part
banane|Banane|88|1.1|20|0.3|r|120|pièce
pomme|Pomme|52|0.3|12|0.2|r|150|pièce
orange|Orange|45|0.9|9.5|0.1|r|150|pièce
clementine|Clémentine|45|0.8|9.5|0.2|r|60|pièce
kiwi|Kiwi|58|1.1|11|0.6|r|80|pièce
frouges|Fruits rouges surgelés|42|0.9|8|0.4|r|100|part
mangue|Mangue|61|0.6|14|0.3|r|150|part
raisin|Raisin|70|0.6|16|0.3|r|120|part
huile|Huile d’olive|900|0|0|100|m|10|cuillère à soupe
beurre|Beurre|744|0.7|0.7|82|m|10|noisette
pcacahuete|Beurre de cacahuète|606|25|14|50|m|15|cuillère
amandes|Amandes|603|21|9|53|m|20|poignée
noix|Noix|685|15|7|66|m|20|poignée
houmous|Houmous|290|7.5|11|23.5|m|40|part
choco|Chocolat noir 70 %|568|8|35|44|m|10|carré
miel|Miel|322|0.4|80|0|m|10|cuillère à café
stomate|Sauce tomate|43|1.5|6.5|1.2|m|100|part
soja|Sauce soja|56|8|6|0|m|10|cuillère à soupe
moutarde|Moutarde|138|7|5|10|m|10|cuillère à café
ketchup|Ketchup|104|1.2|24|0.2|m|15|cuillère
whey|Whey (protéine en poudre)|394|78|7|6|m|30|dose
pizza|Pizza au fromage|254|11|30|10|x|350|pizza
burger|Burger|250|13|25|11|x|200|pièce
frites|Frites|288|3.5|37|14|x|120|part
kebab|Kebab en sandwich|214|11|20|10|x|350|pièce
sushi|Sushis|150|6|27|2|x|30|pièce
soda|Soda|42|0|10.5|0|x|330|canette
biere|Bière|43|0.4|3.5|0|x|250|verre
cafe|Café sans sucre|2|0.1|0.3|0|x|100|tasse
vblanche|Viande blanche, cuite|160|29|0|4.9|x|120|part
vrouge|Viande rouge, cuite|195|27|0|9.7|x|120|part
poissoncuit|Poisson, cuit|115|22|0|3|x|130|part
platsauce|Viande en sauce|170|17|5|9|x|180|part
puree|Purée de pommes de terre|95|2|14|3.4|x|200|part
legumescuits|Légumes cuits assaisonnés|50|2|5|2.4|x|150|part
crudites|Crudités avec vinaigrette|75|1|4|6|x|100|part
fromage|Fromage|350|23|1|28|x|30|part
dessert|Dessert sucré|250|4|38|9|x|100|part
`.trim().split('\n').map(l => {
  const [id, nom, k, p, g, l2, cat, u, un] = l.split('|');
  return [id, { id, nom, k: +k, p: +p, g: +g, l: +l2, cat, u: +u, un }];
}));

/* ---------- Recettes pour une personne ---------- */
const CRENEAUX = { petit: 'Petit-déjeuner', dej: 'Déjeuner', col: 'Collation', diner: 'Dîner' };
// Repas pris au travail : on compose l'assiette sans balance. [aliment, petite, normale, grande portion en g]
const ASSIETTE = [
  ['Viande ou poisson', [['vblanche', 'Blanche'], ['vrouge', 'Rouge'], ['poissoncuit', 'Poisson'], ['platsauce', 'Sauce'], ['oeuf', 'Œufs']], [80, 120, 180], 2],
  ['Féculents', [['rizcuit', 'Riz'], ['patescuites', 'Pâtes'], ['puree', 'Purée'], ['frites', 'Frites'], ['lentilles', 'Lentilles']], [100, 180, 280], 2],
  ['Légumes', [['legumescuits', 'Cuits'], ['crudites', 'Crudités']], [80, 150, 250], 2],
  ['Pain', [['baguette', 'Baguette'], ['paincomp', 'Complet']], [30, 50, 80], 0],
  ['Fin de repas', [['skyr', 'Skyr'], ['yaourt', 'Yaourt'], ['pomme', 'Fruit'], ['fromage', 'Fromage'], ['dessert', 'Dessert']], [30, 125, 180], 0],
];
const SAC = ['bananeskyr', 'sandwich', 'oeufsdurs', 'smoothie', 'shake']; // collations qui se transportent
const PARTS = { petit: 0.23, dej: 0.32, col: 0.13, diner: 0.32 };
const R = (id, nom, cr, min, outil, ing, etapes, note, source) => ({ id, nom, cr, min, outil, ing, etapes, note, source }); // source : compte TikTok|vidéo
const RECETTES = Object.fromEntries([
  R('porridge', 'Porridge banane et cacahuète', ['petit'], 6, '', [['avoine', 50], ['lait', 200], ['banane', 100], ['pcacahuete', 15], ['skyr', 100]], ['Chauffe les flocons dans le lait 4 à 5 minutes en remuant.', 'Verse dans un bol, ajoute le skyr.', 'Pose la banane en rondelles et le beurre de cacahuète.']),
  R('smoothie', 'Smoothie banane, avoine et fruits rouges', ['petit', 'col'], 4, 'Mixeur', [['lait', 250], ['banane', 120], ['avoine', 40], ['skyr', 150], ['frouges', 80]], ['Mets les flocons et le lait dans le mixeur, mixe 20 secondes.', 'Ajoute le reste et mixe jusqu’à ce que ce soit lisse.'], 'Se boit dans le train.'),
  R('omelettepetit', 'Omelette aux champignons et pain complet', ['petit'], 10, '', [['oeuf', 165], ['champi', 100], ['paincomp', 80], ['huile', 5]], ['Fais dorer les champignons émincés 4 minutes à la poêle.', 'Verse les œufs battus, salés et poivrés.', 'Plie l’omelette quand elle est prise. Sers avec le pain.']),
  R('bowl', 'Skyr, fruits rouges et amandes', ['petit', 'col'], 3, '', [['skyr', 250], ['frouges', 100], ['avoine', 40], ['amandes', 15], ['miel', 10]], ['Mélange le skyr et les flocons.', 'Ajoute les fruits, les amandes et le miel.'], 'Se prépare la veille au frigo.'),
  R('pancakes', 'Pancakes banane et avoine', ['petit'], 12, 'Mixeur', [['banane', 100], ['avoine', 60], ['oeuf', 110], ['fblanc', 100]], ['Mixe la banane, les flocons et les œufs.', 'Cuis des petites louches 2 minutes par face, à feu moyen.', 'Sers avec le fromage blanc.']),
  R('tartines', 'Tartines jambon et œuf', ['petit'], 8, '', [['paincomp', 80], ['jambon', 80], ['oeuf', 55], ['tomate', 120]], ['Grille le pain.', 'Cuis l’œuf 3 minutes à la poêle.', 'Pose le jambon, l’œuf et la tomate en tranches.']),

  R('pouletbroc', 'Poulet, brocoli et riz', ['dej', 'diner'], 25, 'Air fryer', [['poulet', 160], ['brocoli', 250], ['riz', 75], ['huile', 10]], ['Fais bouillir de l’eau salée. Cuis le riz 11 minutes, puis égoutte-le. Fais la suite pendant ce temps.', 'Coupe le poulet en gros cubes, mélange avec la moitié de l’huile, paprika, ail et sel.', 'Air fryer à 190 °C : 8 minutes pour le poulet seul.', 'Ajoute le brocoli huilé et cuis 8 minutes de plus. Le poulet doit être blanc à cœur.'], 'Fais-en double : c’est aussi le déjeuner du lendemain.'),
  R('steakhv', 'Steak haché, haricots verts et pommes de terre', ['dej', 'diner'], 28, 'Air fryer', [['steak5', 150], ['hverts', 250], ['pdt', 300], ['huile', 10]], ['Coupe les pommes de terre en cubes, huile, sale.', 'Air fryer à 200 °C pendant 20 minutes, en secouant deux fois.', 'Cuis les haricots verts à l’eau ou à la vapeur 8 à 10 minutes.', 'Saisis le steak à la poêle, cuit à cœur.']),
  R('wok', 'Wok de bœuf, brocoli et champignons', ['dej', 'diner'], 20, '', [['boeuf', 160], ['brocoli', 200], ['champi', 150], ['riz', 70], ['soja', 20], ['huile', 10]], ['Fais bouillir de l’eau salée. Cuis le riz 11 minutes, puis égoutte-le. Fais la suite pendant ce temps.', 'Coupe le bœuf en lamelles, saisis-le 2 minutes à feu très vif, réserve.', 'Fais sauter le brocoli 5 minutes avec un fond d’eau, puis les champignons 3 minutes.', 'Remets le bœuf, ajoute la sauce soja.']),
  R('saumon', 'Saumon, haricots verts et patate douce', ['dej', 'diner'], 28, 'Air fryer', [['saumon', 130], ['hverts', 200], ['patate', 250], ['huile', 5]], ['Coupe la patate douce en frites, huile légèrement.', 'Air fryer à 190 °C pendant 12 minutes.', 'Pousse les frites, pose le saumon et cuis 9 minutes.', 'Pendant ce temps, cuis les haricots verts 8 minutes à l’eau bouillante salée.', 'Sers avec du citron.']),
  R('chili', 'Chili rapide', ['dej', 'diner'], 25, '', [['steak5', 140], ['hrouges', 130], ['stomate', 150], ['poivron', 100], ['oignon', 50], ['riz', 50], ['huile', 5]], ['Fais revenir l’oignon et le poivron 5 minutes.', 'Ajoute la viande et émiette-la jusqu’à ce qu’elle soit cuite.', 'Verse la sauce tomate, les haricots rincés, cumin et paprika. Laisse 10 minutes.', 'Pendant ce temps, cuis le riz 11 minutes à l’eau bouillante salée, puis égoutte-le.', 'Sers le chili sur le riz.'], 'Se garde 3 jours au frigo et se congèle bien.'),
  R('mignon', 'Filet mignon aux champignons et pâtes', ['dej', 'diner'], 25, '', [['porc', 160], ['champi', 200], ['creme', 40], ['pates', 70], ['huile', 5]], ['Fais bouillir de l’eau salée. Cuis les pâtes le temps écrit sur le paquet, puis égoutte-les. Fais la suite pendant ce temps.', 'Coupe le filet en médaillons, saisis-les 3 minutes par face.', 'Ajoute les champignons, cuis 6 minutes.', 'Verse la crème et une cuillère de moutarde, laisse épaissir.']),
  R('dindepuree', 'Escalope de dinde, purée de brocoli', ['dej', 'diner'], 25, 'Mixeur', [['dinde', 160], ['brocoli', 250], ['pdt', 250], ['lait', 50], ['huile', 10]], ['Cuis les pommes de terre et le brocoli 15 minutes à l’eau.', 'Mixe-les très brièvement avec le lait, sinon la purée colle.', 'Cuis l’escalope 4 minutes par face à la poêle.']),
  R('boulettes', 'Boulettes de bœuf, courgettes et semoule', ['dej', 'diner'], 25, 'Air fryer', [['steak5', 150], ['courgette', 250], ['stomate', 100], ['semoule', 65], ['huile', 10]], ['Mélange la viande avec cumin, ail et persil. Forme 6 boulettes.', 'Air fryer à 190 °C : boulettes et courgettes en rondelles huilées, 12 minutes.', 'Fais gonfler la semoule 5 minutes à l’eau bouillante.', 'Sers avec la sauce tomate chaude.']),
  R('wraps', 'Wraps au poulet et crudités', ['dej'], 12, 'Air fryer', [['tortilla', 120], ['poulet', 140], ['salade', 40], ['tomate', 100], ['fblanc', 60], ['moutarde', 10]], ['Cuis le poulet en lamelles à l’air fryer, 190 °C, 10 minutes.', 'Mélange fromage blanc et moutarde pour la sauce.', 'Garnis les galettes et roule serré.'], 'Se mange froid au travail.'),
  R('cabillaud', 'Cabillaud, brocoli et riz citronné', ['dej', 'diner'], 20, 'Air fryer', [['cabillaud', 180], ['brocoli', 250], ['riz', 80], ['huile', 12]], ['Fais bouillir de l’eau salée. Cuis le riz 11 minutes, puis égoutte-le. Fais la suite pendant ce temps.', 'Air fryer à 180 °C : brocoli huilé, 5 minutes.', 'Ajoute le cabillaud huilé, cuis encore 9 minutes.', 'Citron et poivre à la fin.']),
  R('omelette', 'Omelette champignons et fromage, salade', ['diner'], 12, '', [['oeuf', 165], ['champi', 200], ['emmental', 25], ['salade', 60], ['paincomp', 80], ['huile', 8]], ['Fais dorer les champignons 5 minutes.', 'Verse les œufs battus, ajoute le fromage.', 'Plie et sers avec la salade et le pain.'], 'Le repas des soirs où tu rentres tard.'),
  R('saladethon', 'Salade de pâtes au thon', ['dej'], 15, '', [['pates', 75], ['thon', 110], ['mais', 60], ['tomate', 150], ['concombre', 100], ['huile', 10]], ['Cuis les pâtes dans l’eau bouillante salée, le temps écrit sur le paquet. Rince-les à l’eau froide.', 'Ajoute le thon, les légumes, l’huile et du vinaigre.'], 'Se mange froid au travail.'),
  R('lentilles', 'Lentilles à la dinde et carottes', ['dej', 'diner'], 20, '', [['lentilles', 220], ['dinde', 130], ['carotte', 120], ['oignon', 50], ['huile', 10]], ['Fais revenir l’oignon et les carottes en petits dés 8 minutes avec un fond d’eau.', 'Ajoute la dinde en morceaux, cuis 6 minutes.', 'Ajoute les lentilles et une cuillère de moutarde, réchauffe.'], 'Se réchauffe très bien le lendemain.'),
  R('veloute', 'Velouté de brocoli, tartines jambon et œuf', ['diner'], 20, 'Mixeur', [['brocoli', 300], ['pdt', 150], ['creme', 30], ['paincomp', 80], ['jambon', 80], ['oeuf', 110]], ['Cuis le brocoli et la pomme de terre 15 minutes, eau à hauteur.', 'Laisse tiédir 5 minutes, mixe avec la crème.', 'Pendant ce temps, cuis les œufs 6 minutes dans l’eau bouillante, puis passe-les sous l’eau froide.', 'Sers avec les tartines au jambon et les œufs.']),
  R('cuisses', 'Poulet croustillant, pommes de terre et champignons', ['dej', 'diner'], 30, 'Air fryer', [['cuisse', 180], ['pdt', 300], ['champi', 200], ['huile', 8]], ['Air fryer à 200 °C : pommes de terre en cubes huilées, 10 minutes.', 'Ajoute le poulet assaisonné, cuis 12 minutes.', 'Ajoute les champignons entiers, encore 6 minutes. Le jus du poulet doit être clair.']),
  R('poischiches', 'Pois chiches croustillants, mozzarella et semoule', ['dej', 'diner'], 20, 'Air fryer', [['poischiches', 180], ['mozza', 60], ['skyr', 100], ['concombre', 150], ['tomate', 120], ['semoule', 40], ['huile', 5]], ['Sèche les pois chiches, huile, paprika, sel.', 'Air fryer à 200 °C pendant 12 minutes, en secouant.', 'Couvre la semoule d’eau bouillante, laisse gonfler 5 minutes. Coupe les légumes.', 'Assemble avec la mozzarella et une sauce au skyr citronné.'], 'Le repas sans viande de la semaine.'),
  R('gratin', 'Gratin de brocoli au jambon', ['diner'], 25, 'Air fryer', [['brocoli', 300], ['jambon', 120], ['pdt', 200], ['emmental', 30], ['creme', 30]], ['Précuis le brocoli et les pommes de terre en rondelles 10 minutes à l’eau.', 'Mets tout dans un plat qui entre dans l’air fryer, avec le jambon et la crème.', 'Fromage dessus, 10 minutes à 180 °C.']),

  R('bolo', 'Pâtes bolognaise', ['dej', 'diner'], 20, '', [['steak5', 135], ['pates', 85], ['stomate', 170], ['oignon', 50], ['carotte', 80], ['huile', 5]], ['Coupe l’oignon et la carotte en petits dés. Cuis-les 5 minutes à la poêle avec l’huile.', 'Ajoute la viande et émiette-la jusqu’à ce qu’elle soit cuite.', 'Verse la sauce tomate, laisse cuire 10 minutes à feu doux.', 'Pendant ce temps, cuis les pâtes le temps écrit sur le paquet, puis égoutte-les et mélange.'], 'Se garde 2 jours au frigo.'),
  R('rizoeuf', 'Riz sauté aux œufs et petits pois', ['dej', 'diner'], 18, '', [['oeuf', 165], ['riz', 80], ['petitspois', 150], ['oignon', 40], ['huile', 8]], ['Fais bouillir de l’eau salée. Cuis le riz 11 minutes, puis égoutte-le. Fais la suite pendant ce temps.', 'Cuis l’oignon et les petits pois 6 minutes à la poêle avec l’huile.', 'Pousse-les sur le côté, casse les œufs dans la poêle et remue 2 minutes.', 'Ajoute le riz et mélange tout.']),
  R('pouletharicots', 'Poulet, haricots verts et pommes de terre', ['dej', 'diner'], 28, 'Air fryer', [['poulet', 165], ['hverts', 200], ['pdt', 320], ['huile', 12]], ['Coupe les pommes de terre en cubes, ajoute l’huile et le sel.', 'Air fryer à 200 °C pendant 10 minutes.', 'Ajoute le poulet en gros cubes, cuis encore 12 minutes. Il doit être blanc à cœur.', 'Pendant ce temps, cuis les haricots verts 8 minutes à l’eau bouillante salée.']),
  R('tkcurry', 'Poulet au curry, tomate et skyr', ['dej', 'diner'], 20, '', [['poulet', 160], ['riz', 80], ['poivron', 100], ['stomate', 130], ['skyr', 60], ['oignon', 40], ['huile', 6]], ['Fais bouillir de l’eau salée. Cuis le riz 11 minutes, puis égoutte-le. Fais la suite pendant ce temps.', 'Cuis l’oignon et le poivron en lamelles 4 minutes à la poêle avec l’huile.', 'Ajoute le poulet en cubes et du curry, cuis 8 minutes. Il doit être blanc à cœur.', 'Verse la sauce tomate, chauffe 3 minutes. Coupe le feu, puis mélange le skyr.'], '', '@bourr_|video/7370047989433552161'),
  R('tkorange', 'Poulet soja, miel et orange, œuf et concombre', ['dej', 'diner'], 20, '', [['poulet', 150], ['oeuf', 55], ['riz', 80], ['carotte', 70], ['concombre', 80], ['orange', 75], ['soja', 20], ['miel', 8], ['huile', 6]], ['Fais bouillir de l’eau salée. Cuis le riz 11 minutes avec l’œuf entier dans la même casserole, puis égoutte.', 'Cuis le poulet en cubes 8 minutes à la poêle avec l’huile. Il doit être blanc à cœur.', 'Presse l’orange dans la poêle, ajoute la sauce soja et le miel, laisse épaissir 3 minutes.', 'Sers avec la carotte râpée, le concombre en rondelles et l’œuf épluché.'], 'Lave l’œuf avant de le mettre avec le riz.', '@bourr_|video/7497309568444239126'),
  R('tkimperial', 'Poulet impérial aux poivrons et aux noix', ['dej', 'diner'], 20, '', [['poulet', 150], ['oeuf', 55], ['riz', 75], ['poivron', 120], ['noix', 12], ['soja', 20], ['huile', 5]], ['Fais bouillir de l’eau salée. Cuis le riz 11 minutes, puis égoutte-le. Fais la suite pendant ce temps.', 'Cuis le poulet en cubes 6 minutes à la poêle avec l’huile.', 'Ajoute le poivron en morceaux, cuis 6 minutes. Le poulet doit être blanc à cœur.', 'Ajoute l’œuf et la sauce soja, remue 2 minutes, puis les noix. Sers sur le riz.'], 'La recette d’origine met des noix de cajou et de la sauce huître.', '@bourr_|video/7505099961713888534'),
  R('tknouilles', 'Nouilles sautées au poulet, façon ramen', ['dej', 'diner'], 20, '', [['poulet', 150], ['pates', 85], ['carotte', 80], ['poivron', 80], ['oeuf', 55], ['soja', 25], ['huile', 5]], ['Fais bouillir de l’eau salée. Cuis les pâtes le temps écrit sur le paquet, puis égoutte-les. Fais la suite pendant ce temps.', 'Cuis le poulet en lamelles 6 minutes à la poêle avec l’huile.', 'Ajoute la carotte et le poivron en fines lamelles, cuis 6 minutes. Le poulet doit être blanc à cœur.', 'Ajoute l’œuf, remue 1 minute, puis les pâtes et la sauce soja.'], 'Prends des spaghettis ou des nouilles ramen.', '@bourr_|video/7291751457810910496'),
  R('tkpates', 'Pâtes au bœuf haché, épinards et parmesan', ['dej', 'diner'], 20, '', [['steak5', 145], ['pates', 80], ['epinards', 100], ['stomate', 120], ['skyr', 60], ['parmesan', 12], ['oignon', 30], ['huile', 4]], ['Fais bouillir de l’eau salée. Cuis les pâtes le temps écrit sur le paquet, puis égoutte-les. Fais la suite pendant ce temps.', 'Cuis l’oignon et la viande 6 minutes à la poêle avec l’huile, en l’émiettant.', 'Ajoute les épinards et la sauce tomate, cuis 7 minutes.', 'Coupe le feu. Mélange le skyr, le parmesan et les pâtes.'], '', '@bourr_|video/7492120329297366294'),
  R('tkchili', 'Chili con carne, riz et maïs', ['dej', 'diner'], 20, '', [['steak5', 140], ['riz', 55], ['hrouges', 85], ['stomate', 130], ['mais', 60], ['oignon', 40], ['huile', 5]], ['Fais bouillir de l’eau salée. Cuis le riz 11 minutes, puis égoutte-le. Fais la suite pendant ce temps.', 'Cuis l’oignon et la viande 6 minutes à la poêle avec l’huile, en l’émiettant.', 'Ajoute les haricots et le maïs égouttés, la sauce tomate, du paprika et de l’ail en poudre.', 'Laisse cuire 8 minutes à feu doux, et sers avec le riz.'], '', '@bourr_|video/7187847139886664966'),
  R('tkperdu', 'Pain perdu protéiné', ['petit'], 10, '', [['paincomp', 80], ['oeuf', 110], ['whey', 25], ['skyr', 100], ['lait', 100], ['pcacahuete', 15]], ['Bats les œufs, le lait et la protéine dans une assiette creuse.', 'Trempe le pain des deux côtés.', 'Cuis 5 minutes à la poêle, en retournant une fois.', 'Ajoute le skyr et le beurre de cacahuète.'], '', '@bourr_|video/7344823892508200225'),
  R('tkshaker', 'Shaker prise de masse aux fruits rouges', ['petit', 'col'], 5, 'Mixeur', [['whey', 30], ['lait', 175], ['skyr', 100], ['frouges', 120], ['avoine', 60], ['pcacahuete', 20]], ['Mets le lait et les flocons dans le mixeur, mixe 20 secondes.', 'Ajoute le reste et mixe jusqu’à ce que ce soit lisse.'], 'Se boit dans le train.', '@bourr_|video/7617178860664130838'),
  R('tkteri', 'Riz sauté au poulet teriyaki', ['dej', 'diner'], 20, '', [['poulet', 155], ['riz', 80], ['carotte', 100], ['oignon', 40], ['soja', 25], ['miel', 10], ['huile', 8]], ['Fais bouillir de l’eau salée. Cuis le riz 11 minutes, puis égoutte-le. Fais la suite pendant ce temps.', 'Cuis le poulet en petits cubes 6 minutes à la poêle avec l’huile.', 'Ajoute la carotte et l’oignon en fines lamelles, cuis 6 minutes. Le poulet doit être blanc à cœur.', 'Ajoute la sauce soja, le miel et le riz, remue 2 minutes à feu vif.'], 'La recette d’origine ajoute du chou et des pousses de soja.', '@alex_pyx2|video/7469429337348001046'),
  R('tkmed', 'Poulet de Méditerranée et riz', ['dej', 'diner'], 20, '', [['poulet', 175], ['riz', 85], ['tomate', 120], ['oignon', 50], ['stomate', 50], ['huile', 8]], ['Fais bouillir de l’eau salée. Cuis le riz 11 minutes, puis égoutte-le. Fais la suite pendant ce temps.', 'Cuis l’oignon et le poulet en cubes 8 minutes à la poêle avec l’huile, du paprika, du cumin et de l’ail en poudre. Il doit être blanc à cœur.', 'Ajoute la sauce tomate et un peu d’eau, cuis 3 minutes.', 'Sers avec le riz, la tomate en dés et un filet de citron.'], '', '@alex_pyx2|'),
  R('tkpatate', 'Patate douce, bœuf haché et mozzarella', ['dej', 'diner'], 20, 'Air fryer', [['patate', 330], ['steak5', 160], ['mozza', 25], ['tomate', 100], ['oignon', 20], ['stomate', 50], ['huile', 6]], ['Coupe la patate douce en petits cubes, ajoute la moitié de l’huile et du sel.', 'Air fryer à 190 °C pendant 15 minutes, en secouant une fois.', 'Pendant ce temps, cuis la viande et l’oignon 6 minutes à la poêle, avec du paprika et la sauce tomate.', 'Pose la viande, la tomate en dés et la mozzarella sur la patate douce.'], 'Pensé pour l’après-séance.', '@alex_pyx2|'),
  R('tksalade', 'Salade poulet, concombre et avocat', ['dej'], 15, '', [['poulet', 150], ['concombre', 150], ['salade', 50], ['avocat', 60], ['mozza', 30], ['paincomp', 90], ['huile', 5]], ['Cuis le poulet en cubes 8 minutes à la poêle avec l’huile. Il doit être blanc à cœur.', 'Coupe le concombre, l’avocat et la mozzarella.', 'Mélange tout avec la salade, du citron, du sel et du poivre. Mange avec le pain.'], 'La mozzarella remplace la feta.', '@alex_pyx2|video/7466469455384644886'),
  R('tktira', 'Tiramisu du matin, avoine, café et cacao', ['petit'], 5, '', [['avoine', 60], ['fblanc', 250], ['lait', 90], ['miel', 8]], ['La veille, mélange les flocons, le lait, le miel et deux cuillères de café froid dans un bol.', 'Étale le fromage blanc dessus.', 'Saupoudre une cuillère de cacao et mets au frigo pour la nuit.'], 'La recette d’origine ajoute 30 g de protéine dans le fromage blanc : fais-le quand tu auras la tienne.', '@alex_pyx2|video/7462779932368932098'),
  R('tkclaf', 'Clafoutis au skyr et aux fruits rouges', ['col'], 15, 'Air fryer', [['oeuf', 55], ['skyr', 100], ['paincomp', 50], ['frouges', 100], ['miel', 8]], ['Bats l’œuf, le skyr, le miel et de la cannelle.', 'Mets le pain en morceaux et les fruits dans un petit plat, verse le mélange.', 'Air fryer à 180 °C pendant 10 minutes. L’œuf doit être bien pris.'], '', '@alex_pyx2|video/7562953833480047894'),
  R('tkcookie', 'Cookie aux flocons d’avoine', ['col'], 20, 'Air fryer', [['avoine', 50], ['oeuf', 55], ['lait', 50], ['miel', 5], ['choco', 8]], ['Mélange les flocons, l’œuf, le lait, le miel et une pincée de levure.', 'Verse dans un petit plat, ajoute le chocolat en morceaux.', 'Air fryer à 170 °C pendant 15 minutes.'], 'Tient dans le sac.', '@alex_pyx2|video/7488003682714406166'),
  R('fajitas', 'Riz au poulet façon fajitas', ['dej', 'diner'], 20, '', [['poulet', 160], ['poivron', 150], ['oignon', 60], ['riz', 80], ['huile', 8]], ['Fais bouillir de l’eau salée. Cuis le riz 11 minutes, puis égoutte-le. Fais la suite pendant ce temps.', 'Coupe le poulet, le poivron et l’oignon en lamelles. Ajoute l’huile, du paprika, du cumin et du sel.', 'Cuis le tout 12 minutes à la poêle, à feu vif. Le poulet doit être blanc à cœur.', 'Mélange avec le riz.'], 'Inspiré de recettes de musculation vues sur TikTok.'),
  R('bolskyr', 'Bol poulet et riz, sauce au skyr', ['dej', 'diner'], 18, '', [['poulet', 160], ['riz', 80], ['carotte', 100], ['concombre', 120], ['skyr', 80], ['moutarde', 5], ['huile', 8]], ['Fais bouillir de l’eau salée. Cuis le riz 11 minutes, puis égoutte-le. Fais la suite pendant ce temps.', 'Coupe le poulet en cubes, cuis-le 8 minutes à la poêle avec l’huile et du paprika. Il doit être blanc à cœur.', 'Mélange le skyr, la moutarde, du sel et de l’ail en poudre.', 'Râpe la carotte, coupe le concombre, et mets tout dans un bol. La sauce se met au moment de manger.'], 'Inspiré de recettes de musculation vues sur TikTok.'),
  R('teriyaki', 'Poulet teriyaki, riz et brocoli', ['dej', 'diner'], 18, '', [['poulet', 160], ['brocoli', 200], ['riz', 80], ['soja', 25], ['miel', 12], ['huile', 8]], ['Fais bouillir de l’eau salée. Cuis le riz 11 minutes, puis égoutte-le. Fais la suite pendant ce temps.', 'Coupe le poulet en cubes. Cuis-le 8 minutes à la poêle avec l’huile. Il doit être blanc à cœur.', 'Verse la sauce soja et le miel, remue 2 minutes : la sauce devient brillante.', 'Cuis le brocoli 5 minutes à l’eau bouillante, puis pose tout sur le riz.'], 'Plat d’inspiration japonaise.'),
  R('oyakodon', 'Oyakodon, bol de riz au poulet et à l’œuf', ['dej', 'diner'], 20, '', [['poulet', 120], ['oeuf', 110], ['oignon', 80], ['riz', 85], ['soja', 25], ['miel', 8], ['huile', 5]], ['Fais bouillir de l’eau salée. Cuis le riz 11 minutes, puis égoutte-le. Fais la suite pendant ce temps.', 'Cuis l’oignon en lamelles 4 minutes à la poêle avec l’huile. Ajoute le poulet en petits cubes, 6 minutes.', 'Ajoute la sauce soja, le miel et un demi-verre d’eau.', 'Verse les œufs battus, couvre 3 minutes jusqu’à ce qu’ils soient bien pris. Pose sur le riz.'], 'Plat japonais. Tout se fait dans une seule poêle.'),
  R('soboro', 'Soboro, bol de riz au bœuf haché et petits pois', ['dej', 'diner'], 15, '', [['steak5', 135], ['oeuf', 55], ['petitspois', 120], ['riz', 80], ['soja', 25], ['miel', 10], ['huile', 5]], ['Fais bouillir de l’eau salée. Cuis le riz 11 minutes, puis égoutte-le. Fais la suite pendant ce temps.', 'Cuis la viande à la poêle avec l’huile, en l’émiettant, 5 minutes.', 'Ajoute les petits pois, la sauce soja et le miel, cuis 5 minutes.', 'Casse l’œuf dans la poêle, remue 1 minute, et pose tout sur le riz.'], 'Plat d’inspiration japonaise.'),
  R('yakisoba', 'Nouilles sautées façon yakisoba', ['dej', 'diner'], 18, '', [['dinde', 150], ['pates', 85], ['carotte', 120], ['oignon', 60], ['soja', 25], ['huile', 10]], ['Fais bouillir de l’eau salée. Cuis les pâtes le temps écrit sur le paquet, puis égoutte-les. Fais la suite pendant ce temps.', 'Cuis la carotte et l’oignon en lamelles 5 minutes à la poêle avec l’huile.', 'Ajoute la dinde en lamelles, cuis 6 minutes. Elle doit être blanche à cœur.', 'Ajoute les pâtes et la sauce soja, remue 2 minutes à feu vif.'], 'Prends des spaghettis. Plat d’inspiration japonaise.'),
  R('tofudon', 'Tofu doré soja et miel, riz et haricots verts', ['dej', 'diner'], 18, '', [['tofu', 200], ['hverts', 200], ['riz', 75], ['soja', 25], ['miel', 10], ['huile', 10]], ['Fais bouillir de l’eau salée. Cuis le riz 11 minutes, puis égoutte-le. Fais la suite pendant ce temps.', 'Sèche le tofu, coupe-le en cubes. Fais-le dorer 8 minutes à la poêle avec l’huile.', 'Verse la sauce soja et le miel, remue 1 minute.', 'Cuis les haricots verts 8 minutes à l’eau bouillante, puis pose tout sur le riz.'], 'Plat d’inspiration japonaise.'),
  R('bolquinoa', 'Bol quinoa, poulet et avocat', ['dej', 'diner'], 18, '', [['quinoa', 75], ['poulet', 150], ['avocat', 60], ['carotte', 80], ['soja', 20], ['huile', 5]], ['Rince le quinoa. Cuis-le 12 minutes à l’eau bouillante, puis égoutte-le.', 'Cuis le poulet en cubes 8 minutes à la poêle avec l’huile. Il doit être blanc à cœur.', 'Râpe la carotte. Mets tout dans un bol avec la sauce soja.', 'Ajoute l’avocat en tranches au moment de manger.'], 'Pour deux repas : garde le reste de l’avocat avec du jus de citron, et ajoute-le le lendemain. Achète les avocats fermes.'),
  R('skyrbanane', 'Skyr, banane et flocons d’avoine', ['petit', 'col'], 2, '', [['skyr', 250], ['banane', 120], ['avoine', 45]], ['Mets le skyr et les flocons dans un bol.', 'Ajoute la banane en rondelles.'], 'Se prépare la veille au frigo.'),
  R('crevettes', 'Crevettes, petits pois et riz', ['dej', 'diner'], 18, '', [['crevettes', 200], ['petitspois', 150], ['riz', 80], ['soja', 15], ['huile', 12]], ['Fais bouillir de l’eau salée. Cuis le riz 11 minutes, puis égoutte-le. Fais la suite pendant ce temps.', 'Fais chauffer les petits pois 6 minutes à la poêle, avec l’huile.', 'Ajoute les crevettes et la sauce soja, réchauffe 3 minutes.', 'Mélange avec le riz.']),
  R('epinards', 'Poulet, épinards à la crème et pâtes', ['dej', 'diner'], 20, '', [['poulet', 160], ['epinards', 250], ['creme', 40], ['pates', 75], ['huile', 8]], ['Fais bouillir de l’eau salée. Cuis les pâtes le temps écrit sur le paquet, puis égoutte-les. Fais la suite pendant ce temps.', 'Coupe le poulet en cubes. Cuis-le 8 minutes à la poêle avec l’huile. Il doit être blanc à cœur.', 'Ajoute les épinards, cuis 4 minutes.', 'Verse la crème, sel et poivre, puis mélange avec les pâtes.'], 'Se réchauffe bien le lendemain.'),
  R('aubergine', 'Aubergine, bœuf haché et mozzarella', ['dej', 'diner'], 28, 'Air fryer', [['steak5', 150], ['aubergine', 250], ['stomate', 120], ['mozza', 50], ['semoule', 60], ['huile', 10]], ['Coupe l’aubergine en cubes, ajoute l’huile et le sel.', 'Air fryer à 190 °C pendant 15 minutes, en secouant une fois.', 'Cuis la viande 6 minutes à la poêle, puis ajoute la sauce tomate et l’aubergine.', 'Couvre la semoule d’eau bouillante, laisse gonfler 5 minutes.', 'Pose la mozzarella sur le plat chaud et sers.']),
  R('choufleur', 'Dinde, chou-fleur rôti et quinoa', ['dej', 'diner'], 25, 'Air fryer', [['dinde', 170], ['choufleur', 250], ['quinoa', 80], ['huile', 12]], ['Rince le quinoa. Cuis-le 12 minutes à l’eau bouillante salée, puis égoutte-le.', 'Coupe le chou-fleur en petits morceaux, ajoute l’huile, le sel et du paprika.', 'Air fryer à 190 °C pendant 14 minutes, en secouant une fois.', 'Cuis l’escalope 4 minutes par face à la poêle.']),
  R('avocat', 'Tartines avocat et œufs', ['petit'], 8, '', [['paincomp', 80], ['avocat', 70], ['oeuf', 110], ['tomate', 80]], ['Grille le pain.', 'Cuis les œufs 3 minutes à la poêle.', 'Écrase l’avocat sur le pain, sel et poivre.', 'Pose les œufs et la tomate dessus.']),
  R('skyrpomme', 'Skyr, pomme et cannelle', ['petit', 'col'], 3, '', [['skyr', 250], ['pomme', 150], ['avoine', 35], ['miel', 10]], ['Mets le skyr et les flocons dans un bol.', 'Coupe la pomme en dés, ajoute-la avec le miel et la cannelle.'], 'Se prépare la veille au frigo.'),
  R('shake', 'Shake protéiné à la banane', ['petit', 'col'], 3, 'Mixeur', [['whey', 30], ['lait', 250], ['banane', 120], ['avoine', 40]], ['Mets le lait et les flocons dans le mixeur, mixe 20 secondes.', 'Ajoute la banane et la protéine, mixe encore 10 secondes.'], 'Se boit dans le train. Mets la protéine en dernier, sinon ça mousse.'),
  R('skyrwhey', 'Skyr protéiné et fruits rouges', ['petit', 'col'], 2, '', [['skyr', 200], ['whey', 20], ['frouges', 100], ['avoine', 30]], ['Mélange la protéine avec le skyr, à la cuillère, jusqu’à ne plus voir de poudre.', 'Ajoute les flocons et les fruits.'], 'Se prépare la veille au frigo.'),
  R('porridgewhey', 'Porridge protéiné', ['petit'], 7, '', [['avoine', 60], ['lait', 250], ['whey', 25], ['banane', 100]], ['Chauffe les flocons dans le lait 5 minutes en remuant.', 'Coupe le feu et attends 1 minute.', 'Mélange la protéine, puis pose la banane en rondelles.'], 'La protéine se met hors du feu, sinon elle fait des grumeaux.'),
  R('bananeskyr', 'Banane et skyr', ['col'], 1, '', [['banane', 120], ['skyr', 150]], ['Mange-la une heure avant la salle.'], 'Tient dans le sac.'),
  R('fbpomme', 'Fromage blanc, pomme et amandes', ['col'], 2, '', [['fblanc', 200], ['pomme', 150], ['amandes', 15]], ['Coupe la pomme dans le fromage blanc, ajoute les amandes.']),
  R('sandwich', 'Petit sandwich à la dinde', ['col'], 3, '', [['paincomp', 80], ['blancdinde', 80], ['moutarde', 5]], ['Tartine le pain de moutarde, ajoute la dinde.'], 'Tient dans le sac.'),
  R('oeufsdurs', 'Œufs durs et clémentines', ['col'], 10, '', [['oeuf', 110], ['clementine', 120]], ['Cuis les œufs 9 minutes, passe-les sous l’eau froide.'], 'Cuis-en six le dimanche.'),
  R('cottagepain', 'Cottage cheese sur pain complet', ['col'], 2, '', [['cottage', 150], ['paincomp', 40], ['tomate', 60]], ['Étale le cottage, ajoute la tomate et du poivre.']),
].map(r => [r.id, r]));

/* ---------- Courses ---------- */
const MAGASINS = { lidl: { nom: 'Lidl, Allemagne', court: 'Lidl', de: true }, inter: { nom: 'Intermarché', court: 'Intermarché' }, aldi: { nom: 'Aldi', court: 'Aldi' } };
// Dans l'ordre où on les croise le plus souvent : le froid à la fin
const RAYONS = { l: ['Fruits et légumes', 'Obst und Gemüse'], p: ['Pain', 'Brot'], s: ['Épicerie', 'Lebensmittel'], v: ['Viande et poisson', 'Fleisch und Fisch'], d: ['Frais et œufs', 'Milchprodukte und Eier'], c: ['Surgelés', 'Tiefkühl'] };
// id | nom en magasin | nom allemand | rayon | paquet courant en g (Allemagne/France), 0 = à la pièce | contenant
const ACHATS = Object.fromEntries(`
poulet|Filets de poulet|Hähnchenbrustfilet|v|600/500|barquette
cuisse|Hauts de cuisse de poulet|Hähnchen-Oberschenkel|v|500|barquette
dinde|Escalopes de dinde|Putenschnitzel|v|500/400|barquette
steak5|Steak haché 5 %|Rinderhack light, ou Tatar|v|400/500|barquette
steak15|Steak haché 15 %|Rinderhackfleisch|v|500|barquette
boeuf|Rumsteck|Rinder-Hüftsteak|v|300|barquette
porc|Filet mignon de porc|Schweinefilet|v|500|pièce
agneau|Gigot d’agneau|Lammkeule|v|600|pièce
merguez|Merguez|Merguez|v|330|barquette
jambon|Jambon blanc|Kochschinken|v|200/160|paquet
blancdinde|Blanc de dinde en tranches|Putenbrust, geschnitten|v|150|paquet
oeuf|Œufs|Eier|d|550/660|boîte
saumon|Pavés de saumon|Lachsfilet|v|250|paquet
cabillaud|Dos de cabillaud|Kabeljaufilet|c|400|paquet
thon|Thon au naturel|Thunfisch in eigenem Saft|s|110|boîte
crevettes|Crevettes cuites|Garnelen, gekocht|v|200|paquet
sardines|Sardines à l’huile|Sardinen in Öl|s|90|boîte
tofu|Tofu nature|Tofu natur|d|400/250|paquet
riz|Riz basmati|Basmatireis|s|1000|paquet
pates|Pâtes|Nudeln|s|500|paquet
patescomp|Pâtes complètes|Vollkornnudeln|s|500|paquet
semoule|Semoule|Couscous|s|500|paquet
quinoa|Quinoa|Quinoa|s|500|paquet
pdt|Pommes de terre|Kartoffeln|l|1500|filet
patate|Patates douces|Süßkartoffeln|l|0|
paincomp|Pain complet|Vollkornbrot|p|500|pain
baguette|Baguette|Baguette|p|250|baguette
avoine|Flocons d’avoine|Haferflocken|s|500|paquet
tortilla|Wraps|Weizen-Wraps|p|360|paquet
lentilles|Lentilles en boîte|Linsen, Dose|s|250|boîte
poischiches|Pois chiches en boîte|Kichererbsen, Dose|s|250|boîte
hrouges|Haricots rouges en boîte|Kidneybohnen, Dose|s|250|boîte
hblancs|Haricots blancs en boîte|Weiße Bohnen, Dose|s|250|boîte
brocoli|Brocoli surgelé|Brokkoli|c|750|sachet
hverts|Haricots verts|Grüne Bohnen|c|750|sachet
champi|Champignons de Paris|Champignons|l|400/250|barquette
courgette|Courgettes|Zucchini|l|0|
tomate|Tomates|Tomaten|l|0|
carotte|Carottes|Karotten, ou Möhren|l|1000|sachet
poivron|Poivrons|Paprika|l|0|
epinards|Épinards en branches|Blattspinat|c|500|sachet
choufleur|Chou-fleur|Blumenkohl|l|800|pièce
aubergine|Aubergines|Auberginen|l|0|
oignon|Oignons|Zwiebeln|l|1000|filet
salade|Salade verte|Kopfsalat|l|250|pièce
concombre|Concombre|Salatgurke|l|400|pièce
petitspois|Petits pois|Erbsen|c|750|sachet
mais|Maïs en boîte|Mais, Dose|s|285|boîte
avocat|Avocats|Avocado|l|0|
skyr|Skyr nature|Skyr natur|d|500|pot
fblanc|Fromage blanc 0 %|Speisequark, Magerstufe|d|500|pot
yaourt|Yaourt nature|Naturjoghurt|d|500|pot
lait|Lait demi-écrémé|Fettarme Milch|d|1000|brique
cottage|Cottage cheese|Körniger Frischkäse|d|200|pot
mozza|Mozzarella|Mozzarella|d|125|boule
emmental|Emmental râpé|Geriebener Emmentaler|d|200|sachet
feta|Feta|Feta|d|200|paquet
parmesan|Parmesan|Parmesan|d|150|paquet
creme|Crème légère 15 %|Kochsahne 15 %|d|200|brique
banane|Bananes|Bananen|l|0|
pomme|Pommes|Äpfel|l|0|
orange|Oranges|Orangen|l|0|
clementine|Clémentines|Clementinen|l|1000|filet
kiwi|Kiwis|Kiwis|l|0|
frouges|Fruits rouges surgelés|Beerenmischung|c|500|sachet
mangue|Mangue|Mango|l|350|pièce
raisin|Raisin|Trauben|l|500|barquette
huile|Huile d’olive|Olivenöl|s|500|bouteille
beurre|Beurre|Butter|d|250|plaquette
pcacahuete|Beurre de cacahuète|Erdnussbutter|s|350|pot
amandes|Amandes|Mandeln|s|200|sachet
noix|Noix|Walnüsse|s|200|sachet
houmous|Houmous|Hummus|d|200|pot
choco|Chocolat noir 70 %|Zartbitterschokolade 70 %|s|100|tablette
miel|Miel|Honig|s|500|pot
stomate|Sauce tomate|Passierte Tomaten|s|500|brique
soja|Sauce soja|Sojasauce|s|150|bouteille
moutarde|Moutarde|Senf|s|200|pot
ketchup|Ketchup|Ketchup|s|500|bouteille
whey|Protéine en poudre|Proteinpulver, ou Whey|s|500|sachet
`.trim().split('\n').map(l => { const [id, fr, de, rayon, p, boite] = l.split('|'), [a, b] = p.split('/'); return [id, { fr, de, rayon, pde: +a, pfr: +(b ?? a), boite }]; }));
const CONSEIL_DE = { steak5: 'Le « Rinderhackfleisch » normal a jusqu’à 20 % de gras. Prends le « light » pour en avoir moins, ou le « Tatar », à 6 % au plus.', fblanc: 'Le « Magerquark » remplace le fromage blanc. Il est plus épais : ajoute un peu de lait.', creme: 'Cherche « Kochsahne » avec 15 % Fett. La « Schlagsahne » en a 30.', semoule: 'En Allemagne, la semoule de couscous s’appelle « Couscous ». Le « Grieß » est autre chose.' };
// Achetés une fois, ils durent longtemps
const FONDS = { curry: ['Curry en poudre', 'Currypulver'], cacao: ['Cacao non sucré', 'Backkakao'], levure: ['Levure chimique', 'Backpulver'], café: ['Café', 'Kaffee'], paprika: ['Paprika en poudre', 'Paprika edelsüß'], cumin: ['Cumin', 'Kreuzkümmel'], ail: ['Ail en poudre', 'Knoblauchpulver'], cannelle: ['Cannelle', 'Zimt'], vinaigre: ['Vinaigre', 'Essig'], citron: ['Jus de citron', 'Zitronensaft'] };

// Prix estimés d'un paquet en euros. Ils servent à choisir les plats, et à donner un ordre de grandeur.
const PRIX = { poulet: 8.3, cuisse: 4, dinde: 5.5, steak5: 6, steak15: 6.2, boeuf: 7.5, porc: 6, agneau: 12, merguez: 4, jambon: 2.2, blancdinde: 1.9, oeuf: 2.6, saumon: 5, cabillaud: 6, thon: 1.3, crevettes: 4.5, sardines: 1.3, tofu: 2, riz: 2.5, pates: .8, patescomp: 1, semoule: 1.2, quinoa: 2.5, pdt: 1.9, patate: .6, paincomp: 1.3, baguette: .8, avoine: .8, tortilla: 1.5, lentilles: .9, poischiches: .9, hrouges: .8, hblancs: .8, brocoli: 2, hverts: 1.8, champi: 1.9, courgette: .5, tomate: .35, carotte: 1.1, poivron: .7, epinards: 1.4, choufleur: 2, aubergine: 1, oignon: 1.2, salade: 1.2, concombre: .8, petitspois: 1.8, mais: .9, avocat: 1, skyr: 1.3, fblanc: 1, yaourt: .9, lait: 1.15, cottage: 1.1, mozza: .9, emmental: 1.7, feta: 1.7, parmesan: 3, creme: .7, banane: .2, pomme: .35, orange: .4, clementine: 2.3, kiwi: .3, frouges: 2.7, mangue: 1.5, raisin: 2, huile: 4.5, beurre: 1.5, pcacahuete: 2.2, amandes: 2.4, noix: 2.6, houmous: 1.3, choco: 1.4, miel: 3, stomate: .8, soja: 1.3, moutarde: .7, ketchup: 1.2, whey: 0 };
const CHER = ['boeuf', 'agneau', 'saumon', 'cabillaud', 'crevettes', 'raisin']; // jamais choisis d'office
// Jours pendant lesquels un produit frais reste bon. Absent d'ici : se garde longtemps ou se congèle.
const VIE = { champi: 5, salade: 4, concombre: 6, tomate: 6, courgette: 6, poivron: 7, aubergine: 5, avocat: 7, choufleur: 6, banane: 6, jambon: 7, blancdinde: 7, creme: 12, mozza: 12, skyr: 14, fblanc: 12, emmental: 14, raisin: 5 };
const SEUL = ['omelette', 'wraps', 'tksalade']; // se mangent tout de suite, pas en deux fois
const JAPON = ['teriyaki', 'oyakodon', 'soboro', 'yakisoba', 'tofudon', 'bolquinoa', 'rizoeuf', 'tkteri', 'tkorange', 'tknouilles']; // plats japonais ou proches, mis en avant
