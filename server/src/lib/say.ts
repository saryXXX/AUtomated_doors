// The API's messages in French. They are written in English in the code; when a request comes
// from the dashboard in French (header x-gaap-lang: fr) or from a French page of the site
// (body locale: "fr"), the error texts in the answer are swapped for these. A message missing
// here stays in English; test/say.test.ts fails on any message the code can send that is missing.

const NB = "\u00a0"; // before :
const NNB = "\u202f"; // before ? ! ;

/** Exact English message → French. */
export const FR: Record<string, string> = {
  // Requests from the site
  "Enter your name.": "Indiquez votre nom.",
  "Enter the installation location.": "Indiquez le lieu de l’installation.",
  "Choose a product category.": "Choisissez une catégorie de produits.",
  "Describe the opening or project.": "Décrivez la baie ou le projet.",
  "Write your message.": "Écrivez votre message.",
  "Send the form from the GAAP site.": "Envoyez le formulaire depuis le site de GAAP.",
  "Some fields are not valid.": "Certains champs ne sont pas valides.",
  "Something went wrong on the server. It has been logged.": "Une erreur s’est produite sur le serveur. Elle a été enregistrée.",
  "Not found.": "Introuvable.",
  "Too Many Requests": "Trop de requêtes. Réessayez dans une minute.",

  // Signing in and accounts
  "Blocked: not sent from the admin app.": `Bloqué${NB}: la requête ne vient pas du tableau de bord.`,
  "Sign in first.": "Connectez-vous d’abord.",
  "Not signed in.": "Vous n’êtes pas connecté.",
  "Your role does not allow this.": "Votre rôle ne le permet pas.",
  "Finish setting up your account first.": "Terminez d’abord la configuration de votre compte.",
  "Wrong email or password.": "E-mail ou mot de passe incorrect.",
  "Wrong password.": "Mot de passe incorrect.",
  "This is not your current password.": "Ce n’est pas votre mot de passe actuel.",
  "Choose a new password.": "Choisissez un nouveau mot de passe.",
  "Use at least 12 characters.": "Utilisez au moins 12 caractères.",
  "Use at most 200 characters.": "Utilisez au plus 200 caractères.",
  "Do not include your email name.": "N’y mettez pas le nom de votre adresse e-mail.",
  "Use more different characters.": "Utilisez des caractères plus variés.",
  "That code is not right. Use the current code from your app.": "Ce code n’est pas le bon. Utilisez le code actuel de votre application.",
  "That code is not right. Check the time on your phone and try the current code.": "Ce code n’est pas le bon. Vérifiez l’heure de votre téléphone et essayez le code actuel.",
  "Too many wrong codes. Sign in again.": "Trop de codes erronés. Reconnectez-vous.",
  "Two-factor sign-in is required for admins.": "La double authentification est obligatoire pour les administrateurs.",
  "An account with this email already exists.": "Un compte existe déjà avec cet e-mail.",
  "No such account.": "Ce compte n’existe pas.",
  "You cannot lock yourself out. Ask another admin.": "Vous ne pouvez pas vous bloquer vous-même. Demandez à un autre administrateur.",
  "This is the last admin. Make someone else admin first.": "C’est le dernier administrateur. Nommez d’abord quelqu’un d’autre administrateur.",

  // Requests in the dashboard
  "This request does not exist, or was deleted.": "Cette demande n’existe pas ou a été supprimée.",
  "Requests can be given to editors and admins only.": "Une demande ne peut être confiée qu’à un éditeur ou un administrateur.",
  "Write the note.": "Écrivez la note.",
  "Write the reply.": "Écrivez la réponse.",
  "This request is marked as spam. Change its status before replying.": "Cette demande est marquée comme indésirable. Changez son statut avant de répondre.",
  "Sending email is not set up yet. Answer from your own email or by phone, then use Mark as answered.":
    "L’envoi d’e-mails n’est pas encore configuré. Répondez depuis votre propre messagerie ou par téléphone, puis utilisez « Marquer comme répondue ».".replace(/« | »/g, (m) => (m === "« " ? `«${NNB}` : `${NNB}»`)),
  "Sending email is not set up.": "L’envoi d’e-mails n’est pas configuré.",
  "Email sending is not set up (SMTP_URL and MAIL_FROM).": "L’envoi d’e-mails n’est pas configuré (SMTP_URL et MAIL_FROM).",
  "There is no failed email to send again.": "Aucun e-mail en échec à renvoyer.",
  "Choose a range of at most 800 days.": "Choisissez une période de 800 jours au plus.",
  "This is not an address.": "Ce n’est pas une adresse IP.",
  "Nothing is kept for this address: it never visited, or it was cleared after 90 days.": "Rien n’est conservé pour cette adresse : elle n’a jamais visité le site, ou elle a été effacée après 90 jours.",

  // Products
  "Required.": "Obligatoire.",
  "Lowercase letters, digits and single hyphens, e.g. bi-parting-door.": "Lettres minuscules, chiffres et tirets simples, par ex. porte-deux-vantaux.",
  "Choose a category.": "Choisissez une catégorie.",
  "Choose a drawing.": "Choisissez un dessin.",
  "Choose how it is sold.": "Choisissez le mode de vente.",
  "Enter the price.": "Indiquez le prix.",
  "Up to 20 specifications.": "20 caractéristiques au plus.",
  "Up to 12 photos.": "12 photos au plus.",
  "This photo is not a processed upload.": "Cette photo n’est pas un envoi traité.",
  "This clip is not a finished render.": "Ce clip n’est pas un rendu terminé.",
  "This spin is not a processed upload.": "Cette vue à 360° n’est pas un envoi traité.",
  "This film is not a finished render.": "Ce film n’est pas un rendu terminé.",
  "Choose the door type.": "Choisissez le type de porte.",
  "Choose the frame finish.": "Choisissez la finition du cadre.",
  "Choose the glass.": "Choisissez le vitrage.",
  "Between 800 and 8000 mm.": "Entre 800 et 8000 mm.",
  "Between 1800 and 6000 mm.": "Entre 1800 et 6000 mm.",
  "A product with this address already exists.": "Un produit existe déjà à cette adresse.",
  "No such product.": "Ce produit n’existe pas.",
  "The catalogue needs at least one product.": "Le catalogue doit contenir au moins un produit.",

  // Photos and uploads
  "No photo received.": "Aucune photo reçue.",
  "No such upload.": "Cet envoi n’existe pas.",
  "The upload did not complete. Try again.": "L’envoi n’a pas abouti. Réessayez.",
  "Too many photos: at most 120.": `Trop de photos${NB}: 120 au plus.`,
  "A turntable needs at least 8 photos, ideally 36 to 72.": "Une vue à 360° demande au moins 8 photos, idéalement de 36 à 72.",
  "A turntable needs at least 8 photos.": "Une vue à 360° demande au moins 8 photos.",
  "All photos of a turntable must have the same shape (all landscape or all portrait).": "Toutes les photos d’une vue à 360° doivent avoir le même format (toutes en paysage ou toutes en portrait).",
  "The photos move too much between shots to steady. Use a tripod or a fixed spot.": "Les photos bougent trop d’une prise à l’autre pour être stabilisées. Utilisez un trépied ou un point fixe.",
  "A product still uses this. Remove it from the product and save first.": "Un produit l’utilise encore. Retirez-le du produit et enregistrez d’abord.",

  // Renders
  "Set up the 3D door first (type, size, finish, glass) and save.": "Configurez d’abord la porte 3D (type, dimensions, finition, vitrage) et enregistrez.",
  "Save the photo to the product first.": "Enregistrez d’abord la photo dans le produit.",
  "This render is already queued.": "Ce rendu est déjà en file d’attente.",
  "This render is not running.": "Ce rendu n’est pas en cours.",
  "No such agent.": "Cet agent n’existe pas.",
  "Unknown or disabled render agent.": "Agent de rendu inconnu ou désactivé.",
  "Not your job.": "Cette tâche n’est pas la vôtre.",
  "Not your clip job.": "Cette tâche de clip n’est pas la vôtre.",
  "This job is not yours or no longer running.": "Cette tâche n’est pas la vôtre ou n’est plus en cours.",
  "Unexpected photo path.": "Chemin de photo inattendu.",
  "The photo file is gone.": "Le fichier photo n’existe plus.",
  "Missing or wrong meta (seconds, width, height).": "Métadonnées absentes ou erronées (secondes, largeur, hauteur).",
  "The product was deleted while rendering.": "Le produit a été supprimé pendant le rendu.",
  "The drag frames are incomplete.": "Les images de la vue à 360° sont incomplètes.",
  "The photo was removed from the product while rendering.": "La photo a été retirée du produit pendant le rendu.",
  "The render agent stopped responding three times.": "L’agent de rendu a cessé de répondre trois fois.",

  // Publishing
  "A publish is already under way.": "Une publication est déjà en cours.",
  "Interrupted: the publisher restarted.": `Interrompue${NB}: le service de publication a redémarré.`,
};

/** Messages with a changing part: English pattern → French. */
const PATTERNS: [RegExp, (...m: string[]) => string][] = [
  [/^At least (\d+) characters\.$/, (n) => `Au moins ${n} caractères.`],
  [/^At most (\d+) characters\.$/, (n) => `Au plus ${n} caractères.`],
  [/^Missing (.+)\.$/, (x) => `Il manque ${x}.`],
  [/^Unexpected file (.+)\.$/, (x) => `Fichier inattendu ${x}.`],
  [/^Rate limit exceeded/, () => "Trop de requêtes. Réessayez dans une minute."],
  [/^Too many attempts\. Try again after (\d\d:\d\d) UTC\.$/, (h) => `Trop de tentatives. Réessayez après ${h} UTC.`],
];

export function toFrench(msg: string): string {
  if (FR[msg]) return FR[msg];
  for (const [re, fr] of PATTERNS) {
    const m = msg.match(re);
    if (m) return fr(...m.slice(1));
  }
  return msg;
}

/** Swaps the messages in an answer, in place: `error` strings at any depth and the `errors` field map. */
export function frenchMessages(v: unknown): void {
  if (Array.isArray(v)) return v.forEach(frenchMessages);
  if (!v || typeof v !== "object") return;
  const o = v as Record<string, unknown>;
  for (const [k, x] of Object.entries(o)) {
    if (k === "error" && typeof x === "string") o[k] = toFrench(x);
    else if (k === "errors" && x && typeof x === "object" && !Array.isArray(x)) {
      for (const [f, m] of Object.entries(x)) if (typeof m === "string") (x as Record<string, string>)[f] = toFrench(m);
    } else if (typeof x === "object") frenchMessages(x);
  }
}
