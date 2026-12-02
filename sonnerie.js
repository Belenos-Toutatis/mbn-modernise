// MBN modernisé — document invisible qui joue la sonnerie du minuteur.
// Créé à la demande par minuteur-arriere-plan.js (chrome.offscreen) : c'est le
// seul endroit où l'extension peut jouer un son sans geste de l'utilisateur.

chrome.runtime.onMessage.addListener((message, _expediteur, repondre) => {
  if (!message || message.cible !== 'sonnerie') return false;
  const sonneries = globalThis.mbnSonneries;
  if (message.mbn === 'sonnerie-jouer') {
    sonneries.reglerPeriodes(message.periodes || null);
    repondre(sonneries.jouer({ type: message.type, volume: message.volume, cible: message.duree, apercu: !!message.apercu }));
  } else if (message.mbn === 'sonnerie-arreter') {
    sonneries.arreter();
    repondre(true);
  }
  return false;
});
