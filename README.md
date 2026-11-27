# Zawa Travel – Site vitrine Hajj 2027

Site statique (HTML/CSS/JS, sans build) : offres Hajj 2027, inscription, espace apporteurs d'affaires, contact.

## Formulaires → Google Sheets
1. Ouvrir le Google Sheet de gestion, puis Extensions > Apps Script.
2. Coller le contenu de `google-apps-script.gs` et enregistrer.
3. Déployer > Nouveau déploiement > Application Web (exécuter en tant que : moi, accès : tout le monde).
4. Copier l'URL `/exec` dans `index.html` : `const FORM_ENDPOINT = "...";`

Tant que `FORM_ENDPOINT` est vide, les formulaires ouvrent un message WhatsApp pré-rempli.

## Déploiement
Vercel : importer le dépôt, framework « Other », aucun build. Le dossier racine est publié tel quel.
