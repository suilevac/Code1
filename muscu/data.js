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
tirv|Tirage vertical, prise large|Dos|poulie|5|8|12|120|Tire avec les coudes, jusqu’au haut de la poitrine.
tirn|Tirage vertical, prise neutre|Dos|poulie|5|8|12|120|Poignée en V. Buste presque droit.
tirh|Tirage horizontal assis|Dos|poulie|5|8|12|120|Garde le dos droit et serre les omoplates à la fin.
rowm|Rowing machine, poitrine en appui|Dos|machine|5|8|12|120|La poitrine reste collée au coussin.
rowh|Rowing haltère à un bras|Dos|halteres|2|8|12|90|Un genou sur le banc. Tire vers la hanche.
pullo|Pull-over à la poulie haute|Dos|poulie|2.5|12|15|75|Bras presque tendus, descends la barre vers les cuisses.
tract|Tractions|Dos|corps|2.5|4|10|150|Descends jusqu’aux bras tendus.
epm|Développé épaules machine|Épaules|machine|5|8|12|120|Dos plaqué. Ne verrouille pas les coudes en haut.
eph|Développé épaules haltères|Épaules|halteres|2|8|12|120|Dossier presque droit. Ne creuse pas le bas du dos.
latm|Élévations latérales machine|Épaules|machine|2.5|12|20|75|Monte les coudes, pas les mains.
lath|Élévations latérales haltères|Épaules|halteres|1|12|20|75|Prends léger. Arrête à hauteur d’épaule.
latp|Élévation latérale à la poulie|Épaules|poulie|1.25|12|20|60|Un bras à la fois, câble derrière le corps.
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
// Muscles qui travaillent aussi : une série leur compte pour une demie (méthode « fractionnée », Pelland et al.)
const AUSSI = { chest: ['Triceps', 'Épaules'], chestinc: ['Triceps', 'Épaules'], dci: ['Triceps', 'Épaules'], dch: ['Triceps', 'Épaules'], dc: ['Triceps', 'Épaules'], dcs: ['Triceps', 'Épaules'], pompes: ['Triceps', 'Épaules'], dips: ['Pecs', 'Épaules'], tirv: ['Biceps'], tirn: ['Biceps'], tirh: ['Biceps'], rowm: ['Biceps'], rowh: ['Biceps'], tract: ['Biceps'], epm: ['Triceps'], eph: ['Triceps'], face: ['Dos'] };
const ZONE = [11, 18]; // séries fractionnées par muscle et par semaine
const POURQUOI = {
  trio: 'Bras au-dessus de la tête, la longue portion du triceps est étirée : le triceps grossit plus qu’avec les coudes le long du corps.',
  curli: 'Travaille surtout le haut du biceps. Le pupitre fait le bas : garde les deux.',
  curlm: 'Travaille surtout le bas du biceps. Le curl incliné fait le haut : garde les deux.',
  latp: 'Poulie ou haltères donnent le même résultat : prends ce qui est libre.',
  lath: 'Haltères ou poulie donnent le même résultat : prends ce qui est libre.',
};

/* ---------- Les séances. Trois par semaine donnent 12 à 17 séries par muscle du haut, jamais plus de 11 par muscle dans une séance. ---------- */
const SEANCES = {
  A: { nom: 'Pecs et triceps', court: 'PECS TRICEPS', liste: [['dci', 3], ['chest', 3], ['vis', 3], ['trio', 3], ['tric', 2], ['latp', 3]] },
  B: { nom: 'Dos et biceps', court: 'DOS BICEPS', liste: [['tirv', 3], ['rowm', 3], ['tirh', 3], ['curli', 3], ['curlm', 3], ['oism', 3]] },
  C: { nom: 'Épaules et rappel', court: 'ÉPAULES', liste: [['epm', 3], ['tirn', 3], ['chestinc', 3], ['lath', 3], ['marteau', 2], ['trio', 2]] },
  D: { nom: 'Jambes et abdos', court: 'JAMBES ABDOS', liste: [['presse', 3], ['legcurl', 3], ['legext', 3], ['mollet', 3], ['crunch', 3]] },
};
// Un peu de jambes à la fin de chaque séance du haut, quand l'option est cochée
const JAMBES = { A: [['presse', 3], ['legcurl', 3]], B: [['legext', 3], ['mollet', 3]], C: [['hip', 3], ['legcurl', 3]], D: [] };

/* ---------- La méthode et ses sources ---------- */
const METHODE = [
  ['11 à 18 séries par muscle et par semaine', 'Plus de séries donne plus de muscle, mais chaque série ajoutée rapporte de moins en moins. 4 suffisent pour un effet visible. Tes trois séances donnent 12 à 17 séries par muscle du haut. Un exercice qui aide un muscle sans le viser compte pour une demi-série.', 'Solide', 'Pelland et al., Sports Medicine', 'https://link.springer.com/article/10.1007/s40279-025-02344-w'],
  ['Pas plus de 11 séries par muscle dans une séance', 'Au-delà, le gain ne se voit plus. C’est pour ça que pecs, dos et bras reviennent dans la séance épaules.', 'Probable', 'Remmert et al., Sports Medicine', 'https://link.springer.com/article/10.1007/s40279-026-02590-6'],
  ['Près de l’échec, sans y aller à chaque série', 'Plus tu t’approches de l’échec, plus le muscle grossit. La zone utile va de 0 à 5 répétitions de l’échec. Tu vas donc à l’échec sur la dernière série, et tu gardes 1 répétition sur les autres pour rester fort jusqu’au bout.', 'Probable', 'Robinson et al., 2024', 'https://www.fau.edu/newsdesk/articles/muscle-growth-strength-study'],
  ['90 secondes à 2 minutes de repos', 'Moins de 60 secondes fait un peu moins de muscle. Au-delà de 90 secondes, pas de différence visible. Le chronomètre est réglé là-dessus.', 'Probable', 'Singer et al., 2024', 'https://www.frontiersin.org/journals/sports-and-active-living/articles/10.3389/fspor.2024.1429789/full'],
  ['Charge légère ou lourde, au choix', 'Le muscle grossit autant, si la série est difficile. L’important est d’ajouter une répétition ou du poids avec le temps : l’application te dit quand.', 'Solide', 'Schoenfeld et al., 2017', 'https://pubmed.ncbi.nlm.nih.gov/28834797/'],
  ['Des exercices choisis pour le muscle étiré', 'Triceps au-dessus de la tête : plus de muscle que coudes en bas. Curl incliné et pupitre : chacun développe une partie du biceps. Ce sont des études isolées.', 'À confirmer', 'Maeo et al., 2022', 'https://pubmed.ncbi.nlm.nih.gov/35819335/'],
  ['Un petit surplus de calories', '10 % au-dessus de tes besoins, pour prendre 0,25 à 0,5 % de ton poids par semaine. Manger beaucoup plus ajoute surtout du gras. L’application compare avec tes pesées et propose de corriger.', 'Probable', 'Iraki et al., 2019 ; Helms et al., 2023', 'https://www.mdpi.com/2075-4663/7/7/154'],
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
  ['Fin de repas', [['yaourt', 'Yaourt'], ['pomme', 'Fruit'], ['fromage', 'Fromage'], ['dessert', 'Dessert']], [30, 125, 180], 0],
];
const SAC = ['bananeskyr', 'sandwich', 'oeufsdurs', 'smoothie']; // collations qui se transportent
const PARTS = { petit: 0.23, dej: 0.32, col: 0.13, diner: 0.32 };
const R = (id, nom, cr, min, outil, ing, etapes, note) => ({ id, nom, cr, min, outil, ing, etapes, note });
const RECETTES = Object.fromEntries([
  R('porridge', 'Porridge banane et cacahuète', ['petit'], 6, '', [['avoine', 50], ['lait', 200], ['banane', 100], ['pcacahuete', 15], ['skyr', 100]], ['Chauffe les flocons dans le lait 4 à 5 minutes en remuant.', 'Verse dans un bol, ajoute le skyr.', 'Pose la banane en rondelles et le beurre de cacahuète.']),
  R('smoothie', 'Smoothie banane, avoine et fruits rouges', ['petit', 'col'], 4, 'Mixeur', [['lait', 250], ['banane', 120], ['avoine', 40], ['skyr', 150], ['frouges', 80]], ['Mets les flocons et le lait dans le mixeur, mixe 20 secondes.', 'Ajoute le reste et mixe jusqu’à ce que ce soit lisse.'], 'Se boit dans le train.'),
  R('omelettepetit', 'Omelette aux champignons et pain complet', ['petit'], 10, '', [['oeuf', 165], ['champi', 100], ['paincomp', 80], ['huile', 5]], ['Fais dorer les champignons émincés 4 minutes à la poêle.', 'Verse les œufs battus, salés et poivrés.', 'Plie l’omelette quand elle est prise. Sers avec le pain.']),
  R('bowl', 'Skyr, fruits rouges et amandes', ['petit', 'col'], 3, '', [['skyr', 250], ['frouges', 100], ['avoine', 40], ['amandes', 15], ['miel', 10]], ['Mélange le skyr et les flocons.', 'Ajoute les fruits, les amandes et le miel.'], 'Se prépare la veille au frigo.'),
  R('pancakes', 'Pancakes banane et avoine', ['petit'], 12, 'Mixeur', [['banane', 100], ['avoine', 60], ['oeuf', 110], ['fblanc', 100]], ['Mixe la banane, les flocons et les œufs.', 'Cuis des petites louches 2 minutes par face, à feu moyen.', 'Sers avec le fromage blanc.']),
  R('tartines', 'Tartines jambon et œuf', ['petit'], 8, '', [['paincomp', 80], ['jambon', 80], ['oeuf', 55], ['tomate', 120]], ['Grille le pain.', 'Cuis l’œuf au plat ou mollet.', 'Pose le jambon, l’œuf et la tomate en tranches.']),

  R('pouletbroc', 'Poulet, brocoli et riz', ['dej', 'diner'], 25, 'Air fryer', [['poulet', 160], ['brocoli', 250], ['riz', 75], ['huile', 10]], ['Lance le riz.', 'Coupe le poulet en gros cubes, mélange avec la moitié de l’huile, paprika, ail et sel.', 'Air fryer à 190 °C : 8 minutes pour le poulet seul.', 'Ajoute le brocoli huilé et cuis 8 minutes de plus. Le poulet doit être blanc à cœur.'], 'Fais-en double : c’est aussi le déjeuner du lendemain.'),
  R('steakhv', 'Steak haché, haricots verts et pommes de terre', ['dej', 'diner'], 28, 'Air fryer', [['steak5', 150], ['hverts', 250], ['pdt', 300], ['huile', 10]], ['Coupe les pommes de terre en cubes, huile, sale.', 'Air fryer à 200 °C pendant 20 minutes, en secouant deux fois.', 'Cuis les haricots verts à l’eau ou à la vapeur 8 à 10 minutes.', 'Saisis le steak à la poêle, cuit à cœur.']),
  R('wok', 'Wok de bœuf, brocoli et champignons', ['dej', 'diner'], 20, '', [['boeuf', 160], ['brocoli', 200], ['champi', 150], ['riz', 70], ['soja', 20], ['huile', 10]], ['Lance le riz.', 'Coupe le bœuf en lamelles, saisis-le 2 minutes à feu très vif, réserve.', 'Fais sauter le brocoli 5 minutes avec un fond d’eau, puis les champignons 3 minutes.', 'Remets le bœuf, ajoute la sauce soja.']),
  R('saumon', 'Saumon, haricots verts et patate douce', ['dej', 'diner'], 28, 'Air fryer', [['saumon', 130], ['hverts', 200], ['patate', 250], ['huile', 5]], ['Coupe la patate douce en frites, huile légèrement.', 'Air fryer à 190 °C pendant 12 minutes.', 'Pousse les frites, pose le saumon et cuis 9 minutes.', 'Sers avec les haricots verts vapeur et du citron.']),
  R('chili', 'Chili rapide', ['dej', 'diner'], 25, '', [['steak5', 140], ['hrouges', 130], ['stomate', 150], ['poivron', 100], ['oignon', 50], ['riz', 50], ['huile', 5]], ['Fais revenir l’oignon et le poivron 5 minutes.', 'Ajoute la viande et émiette-la jusqu’à ce qu’elle soit cuite.', 'Verse la sauce tomate, les haricots rincés, cumin et paprika. Laisse 10 minutes.', 'Sers avec le riz.'], 'Se garde 3 jours au frigo et se congèle bien.'),
  R('mignon', 'Filet mignon aux champignons et pâtes', ['dej', 'diner'], 25, '', [['porc', 160], ['champi', 200], ['creme', 40], ['pates', 70], ['huile', 5]], ['Lance les pâtes.', 'Coupe le filet en médaillons, saisis-les 3 minutes par face.', 'Ajoute les champignons, cuis 6 minutes.', 'Verse la crème et une cuillère de moutarde, laisse épaissir.']),
  R('dindepuree', 'Escalope de dinde, purée de brocoli', ['dej', 'diner'], 25, 'Mixeur', [['dinde', 160], ['brocoli', 250], ['pdt', 250], ['lait', 50], ['huile', 10]], ['Cuis les pommes de terre et le brocoli 15 minutes à l’eau.', 'Mixe-les très brièvement avec le lait, sinon la purée colle.', 'Cuis l’escalope 4 minutes par face à la poêle.']),
  R('boulettes', 'Boulettes de bœuf, courgettes et semoule', ['dej', 'diner'], 25, 'Air fryer', [['steak5', 150], ['courgette', 250], ['stomate', 100], ['semoule', 65], ['huile', 10]], ['Mélange la viande avec cumin, ail et persil. Forme 6 boulettes.', 'Air fryer à 190 °C : boulettes et courgettes en rondelles huilées, 12 minutes.', 'Fais gonfler la semoule 5 minutes à l’eau bouillante.', 'Sers avec la sauce tomate chaude.']),
  R('wraps', 'Wraps au poulet et crudités', ['dej'], 12, 'Air fryer', [['tortilla', 120], ['poulet', 140], ['salade', 40], ['tomate', 100], ['fblanc', 60], ['moutarde', 10]], ['Cuis le poulet en lamelles à l’air fryer, 190 °C, 10 minutes.', 'Mélange fromage blanc et moutarde pour la sauce.', 'Garnis les galettes et roule serré.'], 'Se mange froid au travail.'),
  R('cabillaud', 'Cabillaud, brocoli et riz citronné', ['dej', 'diner'], 20, 'Air fryer', [['cabillaud', 180], ['brocoli', 250], ['riz', 80], ['huile', 12]], ['Lance le riz.', 'Air fryer à 180 °C : brocoli huilé, 5 minutes.', 'Ajoute le cabillaud huilé, cuis encore 9 minutes.', 'Citron et poivre à la fin.']),
  R('omelette', 'Omelette champignons et fromage, salade', ['diner'], 12, '', [['oeuf', 165], ['champi', 200], ['emmental', 25], ['salade', 60], ['paincomp', 80], ['huile', 8]], ['Fais dorer les champignons 5 minutes.', 'Verse les œufs battus, ajoute le fromage.', 'Plie et sers avec la salade et le pain.'], 'Le repas des soirs où tu rentres tard.'),
  R('saladethon', 'Salade de pâtes au thon', ['dej'], 15, '', [['pates', 75], ['thon', 110], ['mais', 60], ['tomate', 150], ['concombre', 100], ['huile', 10]], ['Cuis les pâtes, rince-les à l’eau froide.', 'Ajoute le thon, les légumes, l’huile et du vinaigre.'], 'Se mange froid au travail.'),
  R('lentilles', 'Lentilles à la dinde et carottes', ['dej', 'diner'], 20, '', [['lentilles', 220], ['dinde', 130], ['carotte', 120], ['oignon', 50], ['huile', 10]], ['Fais revenir l’oignon et les carottes en petits dés 8 minutes avec un fond d’eau.', 'Ajoute la dinde en morceaux, cuis 6 minutes.', 'Ajoute les lentilles et une cuillère de moutarde, réchauffe.'], 'Se réchauffe très bien le lendemain.'),
  R('veloute', 'Velouté de brocoli, tartines jambon et œuf', ['diner'], 20, 'Mixeur', [['brocoli', 300], ['pdt', 150], ['creme', 30], ['paincomp', 80], ['jambon', 80], ['oeuf', 110]], ['Cuis le brocoli et la pomme de terre 15 minutes, eau à hauteur.', 'Laisse tiédir 5 minutes, mixe avec la crème.', 'Sers avec les tartines au jambon et les œufs mollets.']),
  R('cuisses', 'Poulet croustillant, pommes de terre et champignons', ['dej', 'diner'], 30, 'Air fryer', [['cuisse', 180], ['pdt', 300], ['champi', 200], ['huile', 8]], ['Air fryer à 200 °C : pommes de terre en cubes huilées, 10 minutes.', 'Ajoute le poulet assaisonné, cuis 12 minutes.', 'Ajoute les champignons entiers, encore 6 minutes. Le jus du poulet doit être clair.']),
  R('poischiches', 'Pois chiches croustillants, feta et semoule', ['dej', 'diner'], 20, 'Air fryer', [['poischiches', 180], ['feta', 40], ['skyr', 100], ['concombre', 150], ['tomate', 120], ['semoule', 40], ['huile', 5]], ['Sèche les pois chiches, huile, paprika, sel.', 'Air fryer à 200 °C pendant 12 minutes, en secouant.', 'Prépare la semoule, coupe les légumes.', 'Assemble avec la feta et une sauce au skyr citronné.'], 'Le repas sans viande de la semaine.'),
  R('gratin', 'Gratin de brocoli au jambon', ['diner'], 25, 'Air fryer', [['brocoli', 300], ['jambon', 120], ['pdt', 200], ['emmental', 30], ['creme', 30]], ['Précuis le brocoli et les pommes de terre en rondelles 10 minutes à l’eau.', 'Mets tout dans un plat qui entre dans l’air fryer, avec le jambon et la crème.', 'Fromage dessus, 10 minutes à 180 °C.']),

  R('bananeskyr', 'Banane et skyr', ['col'], 1, '', [['banane', 120], ['skyr', 150]], ['Mange-la une heure avant la salle.'], 'Tient dans le sac.'),
  R('fbpomme', 'Fromage blanc, pomme et amandes', ['col'], 2, '', [['fblanc', 200], ['pomme', 150], ['amandes', 15]], ['Coupe la pomme dans le fromage blanc, ajoute les amandes.']),
  R('sandwich', 'Petit sandwich à la dinde', ['col'], 3, '', [['paincomp', 80], ['blancdinde', 80], ['moutarde', 5]], ['Tartine le pain de moutarde, ajoute la dinde.'], 'Tient dans le sac.'),
  R('oeufsdurs', 'Œufs durs et clémentines', ['col'], 10, '', [['oeuf', 110], ['clementine', 120]], ['Cuis les œufs 9 minutes, passe-les sous l’eau froide.'], 'Cuis-en six le dimanche.'),
  R('cottagepain', 'Cottage cheese sur pain complet', ['col'], 2, '', [['cottage', 150], ['paincomp', 40], ['tomate', 60]], ['Étale le cottage, ajoute la tomate et du poivre.']),
].map(r => [r.id, r]));
