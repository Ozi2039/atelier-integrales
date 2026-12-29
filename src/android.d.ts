export {};

declare global {
  interface Window {
    /** Pont JavaScript fourni par l'application Android (absent dans le navigateur). */
    AtelierAndroid?: {
      verifierMiseAJour: () => void;
    };
  }
}
