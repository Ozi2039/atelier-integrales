export {};

interface AtelierAndroidBridge {
  verifierMiseAJour: () => void;
  etatNotifications?: () => string;
  demanderAutorisationNotifications?: () => void;
  enregistrerRappel?: (actif: boolean, heure: string) => void;
  enregistrerHistorique?: (json: string) => void;
  ouvrirReglagesNotifications?: () => void;
}

interface AtelierNotificationsHook {
  onPermission?: (etat: string) => void;
  onResume?: () => void;
}

declare global {
  interface Window {
    /** Pont JavaScript fourni par l'application Android (absent dans le navigateur). */
    AtelierAndroid?: AtelierAndroidBridge;
    /** Rappels natifs Android : reponses renvoyees par l'application a la page. */
    AtelierNotifications?: AtelierNotificationsHook;
  }
}
