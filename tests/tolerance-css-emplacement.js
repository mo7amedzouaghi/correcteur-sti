// Tests des tolérances de correction : CSS −0,25 par élément faux, CSS fourni ignoré,
// attribut / appel au mauvais emplacement −0,25, nom de fichier raccourci.
const assert = require('assert');
const { evaluerRegle, evaluerCritere, fichiersCorrespondants, declarationsFournies } = require('../src/core/regles');

const ctx = { casse: true, souple: true, tolerantNomsFichiers: true, arrondiSuperieur: true, pas: 0.25 };
const avec = (fichiers, plus = {}) => ({ ...ctx, ...plus, fichiers });
const crit = (points, regles) => ({ points, regles });

// 1) CSS : sélecteur faux, propriété et valeur justes → −0,25
{
  const c = avec([{ rel: 'design.css', texte: 'iframe { color: #d2691e; }' }]);
  const r = evaluerCritere(crit(1, [{ type: 'css', fichier: 'design.css', propriete: 'color', valeur: '#d2691e', selecteurs: [':visited'] }]), c);
  assert.strictEqual(r.points, 0.75, 'sélecteur faux : ' + r.points);
}
// 2) CSS : propriété fausse (border au lieu de border-radius) → −0,25
{
  const c = avec([{ rel: 'design.css', texte: 'input[type=text] { border: 10px; }' }]);
  const r = evaluerCritere(crit(1, [{ type: 'css', fichier: 'design.css', propriete: 'border-radius', valeur: '^\\s*10px\\s*$', selecteurs: ['input'] }]), c);
  assert.strictEqual(r.points, 0.75, 'propriété fausse : ' + r.points);
}
// 3) CSS : sélecteur + propriété faux, valeur caractéristique juste → −0,5
{
  const c = avec([{ rel: 'design.css', texte: 'ul { color: #ffe4b5; }' }]);
  const r = evaluerCritere(crit(1, [{ type: 'css', fichier: 'design.css', propriete: 'background(-color)?', valeur: '#ffe4b5', selecteurs: ['#premier'] }]), c);
  assert.strictEqual(r.points, 0.5, 'deux erreurs : ' + r.points);
}
// 4) CSS : règle absente → 0 ; option désactivée → 0
{
  const vide = avec([{ rel: 'design.css', texte: 'p { margin: 0; }' }]);
  const R = { type: 'css', fichier: 'design.css', propriete: 'box-shadow', valeur: '5px', selecteurs: [':focus'] };
  assert.strictEqual(evaluerCritere(crit(0.5, [R]), vide).points, 0, 'règle absente : 0');
  const off = avec([{ rel: 'design.css', texte: 'iframe { color: #d2691e; }' }], { cssParErreur: false });
  assert.strictEqual(evaluerCritere(crit(1, [{ type: 'css', fichier: 'design.css', propriete: 'color', valeur: '#d2691e', selecteurs: [':visited'] }]), off).points, 0, 'désactivée : 0');
}
// 5) CSS fourni avec le sujet : jamais compté comme tentative de l'élève
{
  const fourni = 'legend { font-family: Georgia, serif; }';
  const c = avec([{ rel: 'design.css', texte: fourni }], { cssFourni: declarationsFournies(fourni) });
  const r = evaluerCritere(crit(1, [{ type: 'css', fichier: 'design.css', propriete: 'font-family', valeur: 'georgia', selecteurs: ['\\*'] }]), c);
  assert.strictEqual(r.points, 0, 'CSS fourni ignoré : ' + r.points);
}
// 6) Attribut au mauvais emplacement : checked sur le label → −0,25
{
  const html = '<input type="radio" name="t" value="couple"><label checked>Couple</label>';
  const c = avec([{ rel: 'reservation.html', texte: html }]);
  const r = evaluerCritere(crit(0.5, [{ type: 'html', fichier: 'reservation.html', selecteur: 'input[type="radio"][checked]', ailleurs: '[checked]' }]), c);
  assert.strictEqual(r.points, 0.25, 'checked déplacé : ' + r.points);
}
// 7) Appel au mauvais emplacement / événement : onblur sur un autre champ → −0,25
{
  const html = '<textarea id="m"></textarea><input type="reset" onblur="Compter()">';
  const c = avec([{ rel: 'reservation.html', texte: html }]);
  const r = evaluerCritere(crit(0.5, [{ type: 'html', fichier: 'reservation.html', selecteur: 'textarea[oninput]', motif: 'compter\\s*\\(', ailleurs: '*' }]), c);
  assert.strictEqual(r.points, 0.25, 'appel déplacé : ' + r.points);
}
// 8) onsubmit sans return → −0,25 ; avec return → tous les points ; absent partout → 0
{
  const R = { type: 'html', fichier: 'r.html', selecteur: 'form[onsubmit]', motif: 'valider\\s*\\(', exige: 'return\\s+valider', ailleurs: '*' };
  assert.strictEqual(evaluerCritere(crit(0.5, [R]), avec([{ rel: 'r.html', texte: '<form onsubmit="Valider()"></form>' }])).points, 0.25, 'sans return');
  assert.strictEqual(evaluerCritere(crit(0.5, [R]), avec([{ rel: 'r.html', texte: '<form onsubmit="return Valider()"></form>' }])).points, 0.5, 'avec return');
  assert.strictEqual(evaluerCritere(crit(0.5, [R]), avec([{ rel: 'r.html', texte: '<form></form>' }])).points, 0, 'absent');
}
// 9) Nom de fichier raccourci : reserve.html retrouvé pour reservation.html
{
  const c = avec([{ rel: 'reserve.html', texte: '' }, { rel: 'index.html', texte: '' }]);
  assert.strictEqual(fichiersCorrespondants(c, 'reservation.html')[0].rel, 'reserve.html', 'nom raccourci accepté');
}
console.log('tests/tolerance-css-emplacement.js : OK (9 vérifications)');
