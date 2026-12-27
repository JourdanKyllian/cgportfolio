/**
 * Catalogue centralisé des erreurs de l'application CG Audiovisuel.
 * Permet d'afficher un message clair, sobre et cohérent à l'utilisateur
 * sans jamais exposer de détails techniques sensibles.
 */

export type AppErrorCode =
  // Erreurs HTTP standard
  | "HTTP_400"
  | "HTTP_401"
  | "HTTP_403"
  | "HTTP_404"
  | "HTTP_408"
  | "HTTP_409"
  | "HTTP_422"
  | "HTTP_429"
  | "HTTP_500"
  | "HTTP_502"
  | "HTTP_503"
  | "HTTP_504"
  // Authentification & accès
  | "AUTH_REQUIRED_FIELDS"
  | "AUTH_EMAIL_REQUIRED"
  | "AUTH_EMAIL_INVALID"
  | "AUTH_PASSWORD_REQUIRED"
  | "AUTH_CURRENT_PASSWORD_INVALID"
  | "AUTH_PASSWORD_TOO_SHORT"
  | "AUTH_PASSWORD_WEAK"
  | "AUTH_PASSWORD_SAME"
  | "AUTH_PASSWORD_MISMATCH"
  | "AUTH_INVALID_CREDENTIALS"
  | "AUTH_ACCOUNT_DISABLED"
  | "AUTH_SESSION_EXPIRED"
  | "AUTH_FORBIDDEN"
  | "AUTH_NOT_CONFIGURED"
  | "AUTH_RESET_FAILED"
  // Formulaire & anti-spam
  | "FORM_INVALID_INPUT"
  | "FORM_RATE_LIMITED"
  | "FORM_CAPTCHA_FAILED"
  // Médias & Cloudflare R2
  | "UPLOAD_INVALID_TYPE"
  | "UPLOAD_TOO_LARGE"
  | "UPLOAD_QUOTA_EXCEEDED"
  | "UPLOAD_FAILED"
  // Réseau / générique
  | "NETWORK_ERROR"
  | "UNKNOWN_ERROR";

export const ERROR_MESSAGES: Readonly<Record<AppErrorCode, string>> = {
  // HTTP
  HTTP_400: "La requête est invalide. Vérifiez les informations saisies.",
  HTTP_401: "Authentification requise. Veuillez vous reconnecter.",
  HTTP_403: "Accès refusé. Vous n'avez pas les droits nécessaires.",
  HTTP_404: "La ressource demandée est introuvable.",
  HTTP_408: "La requête a pris trop de temps. Veuillez réessayer.",
  HTTP_409: "Cet élément existe déjà ou entre en conflit avec un autre.",
  HTTP_422: "Certaines données saisies ne sont pas valides.",
  HTTP_429: "Trop de tentatives. Veuillez patienter quelques instants.",
  HTTP_500: "Une erreur interne est survenue. Veuillez réessayer.",
  HTTP_502: "Le service distant ne répond pas correctement. Réessayez plus tard.",
  HTTP_503: "Le service est momentanément indisponible. Réessayez bientôt.",
  HTTP_504: "Délai de réponse du serveur dépassé. Veuillez réessayer.",

  // Auth
  AUTH_REQUIRED_FIELDS: "Veuillez saisir votre e-mail et votre mot de passe.",
  AUTH_EMAIL_REQUIRED: "Veuillez saisir votre adresse e-mail.",
  AUTH_EMAIL_INVALID: "Veuillez saisir une adresse e-mail valide.",
  AUTH_PASSWORD_REQUIRED: "Veuillez saisir votre mot de passe.",
  AUTH_CURRENT_PASSWORD_INVALID: "Le mot de passe actuel est incorrect.",
  AUTH_PASSWORD_TOO_SHORT:
    "Le mot de passe doit contenir au moins 12 caractères (recommandation CNIL).",
  AUTH_PASSWORD_WEAK:
    "Mot de passe non conforme CNIL : 12 caractères min., majuscule, minuscule, chiffre, caractère spécial et sans répétition évidente.",
  AUTH_PASSWORD_SAME: "Le nouveau mot de passe doit être différent de l'actuel.",
  AUTH_PASSWORD_MISMATCH: "La confirmation ne correspond pas au nouveau mot de passe.",
  AUTH_INVALID_CREDENTIALS:
    "L'adresse e-mail ou le mot de passe est incorrect.",
  AUTH_ACCOUNT_DISABLED: "Ce compte est désactivé. Contactez le propriétaire du studio.",
  AUTH_SESSION_EXPIRED: "Votre session a expiré. Veuillez vous reconnecter.",
  AUTH_FORBIDDEN: "Vous n'avez pas l'autorisation d'accéder à cette section.",
  AUTH_NOT_CONFIGURED:
    "Authentification non configurée sur cet environnement.",
  AUTH_RESET_FAILED:
    "Impossible d'envoyer le lien de réinitialisation pour le moment.",

  // Formulaire
  FORM_INVALID_INPUT: "Merci de vérifier les champs signalés en rouge.",
  FORM_RATE_LIMITED: "Limite d'envois atteinte. Veuillez réessayer plus tard.",
  FORM_CAPTCHA_FAILED: "Vérification anti-robot échouée. Veuillez réessayer.",

  // Upload & R2
  UPLOAD_INVALID_TYPE:
    "Format non autorisé : seules les photos (WebP, JPEG, PNG, AVIF, HEIC) sont acceptées (vidéos via YouTube).",
  UPLOAD_TOO_LARGE: "Le fichier est trop volumineux.",
  UPLOAD_QUOTA_EXCEEDED:
    "Quota de stockage Cloudflare R2 atteint. Transfert annulé.",
  UPLOAD_FAILED: "Échec de l'envoi du fichier. Veuillez réessayer.",

  // Réseau / fallback
  NETWORK_ERROR: "Connexion interrompue. Vérifiez votre réseau et réessayez.",
  UNKNOWN_ERROR: "Une erreur inattendue est survenue.",
};

export function getErrorByCode(code: AppErrorCode): string {
  return ERROR_MESSAGES[code] ?? ERROR_MESSAGES.UNKNOWN_ERROR;
}

export function getErrorByHttpStatus(status: number): string {
  switch (status) {
    case 400:
      return ERROR_MESSAGES.HTTP_400;
    case 401:
      return ERROR_MESSAGES.HTTP_401;
    case 403:
      return ERROR_MESSAGES.HTTP_403;
    case 404:
      return ERROR_MESSAGES.HTTP_404;
    case 408:
      return ERROR_MESSAGES.HTTP_408;
    case 409:
      return ERROR_MESSAGES.HTTP_409;
    case 422:
      return ERROR_MESSAGES.HTTP_422;
    case 429:
      return ERROR_MESSAGES.HTTP_429;
    case 500:
      return ERROR_MESSAGES.HTTP_500;
    case 502:
      return ERROR_MESSAGES.HTTP_502;
    case 503:
      return ERROR_MESSAGES.HTTP_503;
    case 504:
      return ERROR_MESSAGES.HTTP_504;
    default:
      if (status >= 500) return ERROR_MESSAGES.HTTP_500;
      if (status >= 400) return ERROR_MESSAGES.HTTP_400;
      return ERROR_MESSAGES.UNKNOWN_ERROR;
  }
}

export function isValidEmailFormat(email: string): boolean {
  const trimmed = email.trim();
  if (!trimmed || trimmed.length > 254) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed);
}
