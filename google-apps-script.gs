/**
 * Zawa Travel – Réception des formulaires du site vers Google Sheets
 *
 * INSTALLATION (5 minutes) :
 * 1. Ouvrez votre Google Sheet "Zawa Travel – Inscriptions Hajj 2027 & Apporteurs d'affaires"
 * 2. Menu Extensions > Apps Script
 * 3. Supprimez le code existant, collez TOUT ce fichier, cliquez sur Enregistrer
 * 4. Cliquez sur Déployer > Nouveau déploiement
 *      - Type : Application Web
 *      - Exécuter en tant que : Moi
 *      - Qui a accès : Tout le monde
 * 5. Autorisez l'accès, puis copiez l'URL qui se termine par /exec
 * 6. Collez cette URL dans index.html, à la ligne : const FORM_ENDPOINT = "";
 *
 * Après chaque modification de ce script : Déployer > Gérer les déploiements > Modifier > Nouvelle version.
 */

const SPREADSHEET_ID = "18lnq8cf_HZ9T_9-MbPCv_HPl0XB3Wz1hmobodxoUzCM";
const NOTIFY_EMAIL = "oumarchamaba@gmail.com"; // laissez "" pour désactiver l'alerte e-mail

const NEW_CLIENT = "Pas encore contacté";
const NEW_MESSAGE = "À traiter";

// Chaque formulaire : onglet, valeurs écrites (colonne A à H) et colonne du message long
const TABS = {
  inscription: {
    sheet: "Clients Hajj",
    title: "Nouvelle inscription Hajj 2027",
    // A Date | B Nom | C Téléphone | D E-mail | E Ville | F Offre | G Personnes | H Statut
    row: (d) => [new Date(), d.nom, d.telephone, d.email, d.ville, d.offre, Math.max(1, parseInt(d.personnes, 10) || 1), NEW_CLIENT],
    numericCols: [7],
    messageCol: 15, // O : message du client
  },
  apporteur: {
    sheet: "Apporteurs",
    title: "Nouvelle demande d'apporteur d'affaires",
    // A Date | B Nom | C Téléphone | D E-mail | E Ville/Pays | F Profil | G Clients potentiels | H Statut
    row: (d) => [new Date(), d.nom, d.telephone, d.email, d.ville, d.profil, d.reseau, NEW_CLIENT],
    numericCols: [],
    messageCol: 15, // O : message
  },
  contact: {
    sheet: "Messages",
    title: "Nouveau message depuis le site",
    // A Date | B Nom | C Téléphone | D E-mail | E Sujet | F Message | G Statut
    row: (d) => [new Date(), d.nom, d.telephone, d.email, d.sujet, d.message, NEW_MESSAGE],
    numericCols: [],
    messageCol: 0,
  },
};

function clean(v) {
  return (v === undefined || v === null ? "" : String(v)).trim().slice(0, 2000);
}

// Première ligne libre (colonne B vide) : les formules des colonnes calculées restent intactes
function firstFreeRow(sheet) {
  const last = sheet.getMaxRows();
  const names = sheet.getRange(2, 2, last - 1, 1).getValues();
  for (let i = 0; i < names.length; i++) if (names[i][0] === "") return i + 2;
  sheet.insertRowAfter(last);
  return last + 1;
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    const raw = JSON.parse(e.postData.contents);
    if (raw.website) return out({ ok: true }); // champ piège anti-spam
    const cfg = TABS[raw.type];
    if (!cfg) return out({ ok: false, error: "type inconnu" });

    const d = {};
    Object.keys(raw).forEach((k) => (d[k] = clean(raw[k])));
    if (!d.nom || !d.telephone) return out({ ok: false, error: "nom et téléphone requis" });

    const sheet = SpreadsheetApp.openById(SPREADSHEET_ID).getSheetByName(cfg.sheet);
    const r = firstFreeRow(sheet);
    const values = cfg.row(d);

    // Texte brut partout (sauf date et nombres) : un "=" ou un "+221..." n'est jamais interprété comme formule
    for (let c = 2; c <= values.length; c++) {
      if (cfg.numericCols.indexOf(c) === -1) sheet.getRange(r, c).setNumberFormat("@");
    }
    sheet.getRange(r, 1).setNumberFormat("dd/mm/yyyy hh:mm");
    sheet.getRange(r, 1, 1, values.length).setValues([values]);

    if (cfg.messageCol && d.message) {
      sheet.getRange(r, cfg.messageCol).setNumberFormat("@").setValue(d.message);
    }

    SpreadsheetApp.flush();

    if (NOTIFY_EMAIL) {
      MailApp.sendEmail(
        NOTIFY_EMAIL,
        "Zawa Travel – " + cfg.title,
        Object.keys(d).filter((k) => k !== "website").map((k) => k + " : " + d[k]).join("\n")
      );
    }
    return out({ ok: true });
  } catch (err) {
    return out({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function doGet() {
  return out({ ok: true, service: "Zawa Travel forms" });
}

function out(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
