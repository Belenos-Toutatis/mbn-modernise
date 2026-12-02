// MBN modernisé — minuteur de classe, côté arrière-plan.
//
// L'arrière-plan fait sonner la fin du compte à rebours et l'alarme, même si
// aucune page de MBN n'est au premier plan :
//  - un réveil de Chrome (chrome.alarms) est posé sur chaque échéance ; comme
//    Chrome peut le retarder de quelques secondes, toute page qui affiche le
//    minuteur prévient aussi dès qu'elle voit l'heure passée (« minuteur-verifier ») ;
//  - le son est joué par un document invisible (sonnerie.html), seul moyen
//    pour une extension de jouer un son sans geste de l'utilisateur ;
//  - il ouvre aussi la grande page, en plein écran ou dans une fenêtre à part.
// Chargé par arriere-plan.js, après minuteur-commun.js.

(() => {
  const M = globalThis.mbnMinuteur;
  const REVEIL_REBOURS = 'mbn-minuteur-fin';
  const REVEIL_ALARME = 'mbn-minuteur-alarme';
  const MARGE = 250;          // ms : une échéance à moins de cela est tenue pour atteinte
  const TROP_TARD = 120000;   // ms : au-delà (Chrome fermé, veille), on ne sonne plus

  // ---- Son ----
  const aUnDocument = async () => {
    if (chrome.offscreen.hasDocument) return chrome.offscreen.hasDocument();
    const contextes = await chrome.runtime.getContexts({ contextTypes: ['OFFSCREEN_DOCUMENT'] });
    return contextes.length > 0;
  };
  let creation = null;
  const assurerDocument = async () => {
    if (await aUnDocument()) return;
    creation = creation || chrome.offscreen.createDocument({
      url: 'sonnerie.html',
      reasons: ['AUDIO_PLAYBACK'],
      justification: 'Sonnerie de fin du minuteur de classe',
    }).finally(() => { creation = null; });
    await creation;
  };
  const versSonnerie = async (message) => {
    // Le document vient peut-être d'être créé : quelques essais.
    for (let essai = 0; essai < 4; essai += 1) {
      try { return await chrome.runtime.sendMessage({ ...message, cible: 'sonnerie' }); } catch {
        await new Promise((r) => setTimeout(r, 120));
      }
    }
    return null;
  };
  const sonner = async (apercu, type) => {
    const r = await M.lireReglages();
    if (!(r.volume > 0)) return 0;
    await assurerDocument();
    return versSonnerie({ mbn: 'sonnerie-jouer', type: type || r.sonnerie, volume: r.volume, duree: r.duree, periodes: r.periodes, apercu: !!apercu });
  };
  const silence = async () => { if (await aUnDocument()) await versSonnerie({ mbn: 'sonnerie-arreter' }); };

  // ---- Échéances ----
  const programmer = async () => {
    const e = await M.lire();
    const m = e.minuterie;
    if (m && m.type === 'rebours' && m.etat === 'marche') await chrome.alarms.create(REVEIL_REBOURS, { when: m.fin });
    else await chrome.alarms.clear(REVEIL_REBOURS);
    if (e.alarme && e.alarme.etat === 'prete') await chrome.alarms.create(REVEIL_ALARME, { when: e.alarme.quand });
    else await chrome.alarms.clear(REVEIL_ALARME);
    if (!M.sonne(e)) await silence();
  };
  // Une vérification à la fois : le réveil et les pages peuvent arriver ensemble.
  let file = Promise.resolve();
  const verifier = () => {
    file = file.then(async () => {
      const e = await M.lire();
      const maintenant = Date.now();
      let aSonner = false;
      let change = false;
      const m = e.minuterie;
      if (m && m.type === 'rebours' && m.etat === 'marche' && maintenant >= m.fin - MARGE) {
        change = true;
        if (maintenant - m.fin > TROP_TARD) e.minuterie = { type: 'rebours', etat: 'pause', duree: m.duree, restant: m.duree };
        else { e.minuterie = { type: 'rebours', etat: 'fini', duree: m.duree, finie: m.fin }; aSonner = true; }
      }
      const a = e.alarme;
      if (a && a.etat === 'prete' && maintenant >= a.quand - MARGE) {
        change = true;
        if (maintenant - a.quand > TROP_TARD) e.alarme = null;
        else { e.alarme = { ...a, etat: 'sonne' }; aSonner = true; }
      }
      if (change) await M.ecrire(e);
      if (aSonner) await sonner(false);
    }).catch(() => {});
    return file;
  };

  chrome.alarms.onAlarm.addListener((reveil) => {
    if (reveil.name === REVEIL_REBOURS || reveil.name === REVEIL_ALARME) verifier();
  });
  chrome.storage.onChanged.addListener((changements, zone) => {
    if (zone === 'local' && changements[M.CLE]) programmer().catch(() => {});
  });
  chrome.runtime.onStartup.addListener(() => { verifier().then(programmer).catch(() => {}); });
  chrome.runtime.onInstalled.addListener(() => { verifier().then(programmer).catch(() => {}); });

  // ---- Grande page : plein écran ou fenêtre à part ----
  const ouvrir = async (mode) => {
    const { minuteurFenetre } = await chrome.storage.session.get({ minuteurFenetre: null });
    const plein = mode === 'plein';
    if (minuteurFenetre) {
      try {
        await chrome.windows.update(minuteurFenetre, plein ? { focused: true, state: 'fullscreen' } : { focused: true, state: 'normal' });
        return;
      } catch { /* fenêtre refermée entre-temps */ }
    }
    const fenetre = await chrome.windows.create(plein
      ? { url: 'minuteur.html', type: 'popup', state: 'fullscreen' }
      : { url: 'minuteur.html', type: 'popup', width: 460, height: 300 });
    await chrome.storage.session.set({ minuteurFenetre: fenetre.id });
  };
  chrome.windows.onRemoved.addListener(async (id) => {
    const { minuteurFenetre } = await chrome.storage.session.get({ minuteurFenetre: null });
    if (minuteurFenetre === id) await chrome.storage.session.remove('minuteurFenetre');
  });

  chrome.runtime.onMessage.addListener((message, _expediteur, repondre) => {
    if (!message || typeof message.mbn !== 'string' || !message.mbn.startsWith('minuteur-')) return false;
    const fait = (p) => { p.then((r) => repondre(r === undefined ? true : r), () => repondre(false)); return true; };
    if (message.mbn === 'minuteur-verifier') return fait(verifier());
    if (message.mbn === 'minuteur-ecouter') return fait(sonner(true, typeof message.type === 'string' ? message.type : ''));
    if (message.mbn === 'minuteur-silence') return fait(silence());
    if (message.mbn === 'minuteur-ouvrir') return fait(ouvrir(message.mode === 'plein' ? 'plein' : 'fenetre'));
    return false;
  });
})();
