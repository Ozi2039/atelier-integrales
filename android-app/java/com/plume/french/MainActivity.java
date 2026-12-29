package com.plume.french;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInstaller;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.text.InputType;
import android.view.View;
import android.view.inputmethod.EditorInfo;
import android.view.inputmethod.InputConnection;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

/**
 * L'Atelier du jour : enveloppe WebView autour du site statique embarque dans assets/www.
 *
 * Le clavier est configure sans prediction ni correction automatique.
 * Le champ utilise le type "mot de passe visible" (TYPE_TEXT_VARIATION_VISIBLE_PASSWORD) :
 * la plupart des claviers (Gboard, Samsung, SwiftKey) masquent alors la barre de
 * suggestions et desactivent l'autocorrection. La page HTML ajoute aussi
 * autocorrect="off", spellcheck="false", autocomplete="off".
 *
 * L'application garde l'identifiant com.plume.french et la cle de signature de
 * l'ancienne application Plume : elle s'installe comme mise a jour et retrouve le
 * stockage local de la WebView (origine virtuelle https://plume.local).
 *
 * Le bouton "Verifier les mises a jour" (visible seulement dans l'application) appelle
 * AtelierAndroid.verifierMiseAJour() : l'application lit version.json sur le site,
 * telecharge le nouvel APK et lance l'installation.
 *
 * Le rappel quotidien passe aussi par le pont AtelierAndroid : etatNotifications(),
 * demanderAutorisationNotifications(), enregistrerRappel(actif, heure),
 * enregistrerHistorique(json) et ouvrirReglagesNotifications(). Une alarme locale
 * (classe Rappel) affiche une vraie notification Android a l'heure choisie, meme
 * quand l'application est fermee ; la suggestion est calculee a ce moment-la a
 * partir de l'historique garde sur le telephone.
 */
public class MainActivity extends Activity {

    // Origine virtuelle conservee depuis l'ancienne application Plume pour garder
    // la cle API, l'objectif et les brouillons deja enregistres sur le telephone.
    private static final String ORIGINE = "https://plume.local";
    private static final String URL_VERSION = "https://ozi2039.github.io/atelier-integrales/version.json";
    private static final String URL_APK = "https://ozi2039.github.io/atelier-integrales/atelier-du-jour.apk";
    public static final String ACTION_STATUT_INSTALLATION = "com.plume.french.STATUT_INSTALLATION";
    private static final int REQ_NOTIFICATIONS = 42;

    private WebView webView;

    /** WebView qui demande au clavier d'ignorer les suggestions et l'autocorrection. */
    private static class SansSuggestionWebView extends WebView {
        SansSuggestionWebView(Context context) {
            super(context);
        }

        @Override
        public InputConnection onCreateInputConnection(EditorInfo outAttrs) {
            InputConnection ic = super.onCreateInputConnection(outAttrs);
            if (outAttrs != null) {
                // Garde le retour a la ligne (zone de texte) et la majuscule en debut de phrase.
                int drapeaux = outAttrs.inputType & (InputType.TYPE_TEXT_FLAG_MULTI_LINE
                        | InputType.TYPE_TEXT_FLAG_CAP_SENTENCES);
                // Type "mot de passe visible" : pas de masquage, mais les claviers
                // cachent la barre de suggestions et coupent l'autocorrection.
                outAttrs.inputType = InputType.TYPE_CLASS_TEXT
                        | InputType.TYPE_TEXT_VARIATION_VISIBLE_PASSWORD
                        | InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS
                        | drapeaux;
                outAttrs.imeOptions |= EditorInfo.IME_FLAG_NO_PERSONALIZED_LEARNING;
            }
            return ic;
        }
    }

    /** Objet expose a la page sous le nom window.AtelierAndroid. */
    private class PontAndroid {
        @JavascriptInterface
        public void verifierMiseAJour() {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    verifierMiseAJour();
                }
            });
        }

        @JavascriptInterface
        public String etatNotifications() {
            return etatNotificationsInterne();
        }

        @JavascriptInterface
        public void demanderAutorisationNotifications() {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    MainActivity.this.demanderAutorisationNotifications();
                }
            });
        }

        @JavascriptInterface
        public void enregistrerRappel(boolean actif, String heure) {
            Rappel.enregistrer(MainActivity.this, actif, heure);
        }

        @JavascriptInterface
        public void enregistrerHistorique(String json) {
            Rappel.enregistrerHistorique(MainActivity.this, json);
        }

        @JavascriptInterface
        public void ouvrirReglagesNotifications() {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    MainActivity.this.ouvrirReglagesNotifications();
                }
            });
        }
    }

    private static String typeMime(String nom) {
        String bas = nom.toLowerCase(Locale.ROOT);
        if (bas.endsWith(".html")) return "text/html";
        if (bas.endsWith(".css")) return "text/css";
        if (bas.endsWith(".js") || bas.endsWith(".mjs")) return "application/javascript";
        if (bas.endsWith(".json") || bas.endsWith(".map")) return "application/json";
        if (bas.endsWith(".svg")) return "image/svg+xml";
        if (bas.endsWith(".png")) return "image/png";
        if (bas.endsWith(".jpg") || bas.endsWith(".jpeg")) return "image/jpeg";
        if (bas.endsWith(".webp")) return "image/webp";
        if (bas.endsWith(".ico")) return "image/x-icon";
        if (bas.endsWith(".woff2")) return "font/woff2";
        if (bas.endsWith(".woff")) return "font/woff";
        if (bas.endsWith(".ttf")) return "font/ttf";
        if (bas.endsWith(".otf")) return "font/otf";
        if (bas.endsWith(".eot")) return "application/vnd.ms-fontobject";
        return "application/octet-stream";
    }

    @Override
    @SuppressLint("SetJavaScriptEnabled")
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        Rappel.creerCanal(this);
        if (Rappel.prefs(this).getBoolean(Rappel.CLE_ACTIF, false)) {
            Rappel.planifierProchaine(this);
        }

        webView = new SansSuggestionWebView(this);
        webView.setBackgroundColor(Color.rgb(243, 238, 227));
        // Empeche le service de remplissage automatique d'Android de proposer des mots.
        webView.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO);

        WebSettings reglages = webView.getSettings();
        reglages.setJavaScriptEnabled(true);
        reglages.setDomStorageEnabled(true);
        reglages.setDatabaseEnabled(true);
        reglages.setAllowFileAccess(false);
        reglages.setAllowContentAccess(false);
        // Toujours lire la version des fichiers embarquee dans l'APK, jamais une ancienne copie en cache.
        reglages.setCacheMode(WebSettings.LOAD_NO_CACHE);
        webView.clearCache(true);
        webView.addJavascriptInterface(new PontAndroid(), "AtelierAndroid");

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                String base = uri.getScheme() + "://" + uri.getHost();
                if (ORIGINE.equals(base)) {
                    String chemin = uri.getPath();
                    if (chemin == null || chemin.equals("/")) {
                        chemin = "/index.html";
                    }
                    String nom = chemin.substring(1);
                    if (nom.contains("..")) {
                        return reponseVide(404, "Not Found");
                    }
                    try {
                        InputStream flux = getAssets().open("www/" + nom);
                        Map<String, String> entetes = new HashMap<>();
                        entetes.put("Cache-Control", "no-store");
                        return new WebResourceResponse(typeMime(nom), "utf-8", 200, "OK", entetes, flux);
                    } catch (IOException e) {
                        return reponseVide(404, "Not Found");
                    }
                }
                return super.shouldInterceptRequest(view, request);
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                String base = uri.getScheme() + "://" + uri.getHost();
                if (ORIGINE.equals(base)) {
                    return false;
                }
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, uri));
                } catch (Exception ignore) {
                    // Aucun navigateur disponible : on reste dans l'application.
                }
                return true;
            }
        });

        setContentView(webView);
        webView.loadUrl(ORIGINE + "/index.html");
    }

    private static WebResourceResponse reponseVide(int code, String raison) {
        return new WebResourceResponse(
                "text/plain", "utf-8", code, raison, null, new ByteArrayInputStream(new byte[0]));
    }

    /* ---------- Mise a jour de l'application ---------- */

    private void toast(final String message) {
        runOnUiThread(new Runnable() {
            @Override
            public void run() {
                Toast.makeText(MainActivity.this, message, Toast.LENGTH_SHORT).show();
            }
        });
    }

    private int versionInstallee() {
        try {
            return getPackageManager().getPackageInfo(getPackageName(), 0).versionCode;
        } catch (Exception e) {
            return 0;
        }
    }

    private String nomVersionInstallee() {
        try {
            return String.valueOf(getPackageManager().getPackageInfo(getPackageName(), 0).versionName);
        } catch (Exception e) {
            return "?";
        }
    }

    private int lireVersionEnLigne() throws Exception {
        HttpURLConnection connexion = (HttpURLConnection) new URL(URL_VERSION).openConnection();
        connexion.setConnectTimeout(10000);
        connexion.setReadTimeout(10000);
        connexion.setRequestProperty("Cache-Control", "no-cache");
        try {
            int code = connexion.getResponseCode();
            if (code != 200) {
                throw new IOException("HTTP " + code);
            }
            InputStream flux = connexion.getInputStream();
            ByteArrayOutputStream tampon = new ByteArrayOutputStream();
            byte[] bloc = new byte[4096];
            int n;
            while ((n = flux.read(bloc)) != -1) {
                tampon.write(bloc, 0, n);
            }
            flux.close();
            return new JSONObject(tampon.toString("UTF-8")).getInt("versionCode");
        } finally {
            connexion.disconnect();
        }
    }

    private void verifierMiseAJour() {
        Toast.makeText(this, "Recherche d'une mise à jour…", Toast.LENGTH_SHORT).show();
        new Thread(new Runnable() {
            @Override
            public void run() {
                try {
                    final int distante = lireVersionEnLigne();
                    if (distante <= versionInstallee()) {
                        toast("L’Atelier du jour est à jour (version " + nomVersionInstallee() + ").");
                        return;
                    }
                    runOnUiThread(new Runnable() {
                        @Override
                        public void run() {
                            preparerInstallation();
                        }
                    });
                } catch (Exception e) {
                    toast("Vérification impossible. Vérifiez votre connexion Internet.");
                }
            }
        }).start();
    }

    private void preparerInstallation() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                && !getPackageManager().canRequestPackageInstalls()) {
            Toast.makeText(this,
                    "Autorisez L’Atelier du jour à installer des applications, puis réessayez.",
                    Toast.LENGTH_LONG).show();
            try {
                startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                        Uri.parse("package:" + getPackageName())));
            } catch (Exception ignore) {
                // Reglage indisponible sur cet appareil.
            }
            return;
        }
        Toast.makeText(this, "Téléchargement de la mise à jour…", Toast.LENGTH_SHORT).show();
        new Thread(new Runnable() {
            @Override
            public void run() {
                try {
                    File fichier = new File(getCacheDir(), "atelier-update.apk");
                    telechargerApk(fichier);
                    installerApk(fichier);
                } catch (Exception e) {
                    toast("La mise à jour a échoué. Réessayez plus tard.");
                }
            }
        }).start();
    }

    private void telechargerApk(File destination) throws Exception {
        HttpURLConnection connexion = (HttpURLConnection) new URL(URL_APK).openConnection();
        connexion.setConnectTimeout(15000);
        connexion.setReadTimeout(30000);
        connexion.setRequestProperty("Cache-Control", "no-cache");
        try {
            int code = connexion.getResponseCode();
            if (code != 200) {
                throw new IOException("HTTP " + code);
            }
            InputStream flux = connexion.getInputStream();
            FileOutputStream sortie = new FileOutputStream(destination);
            byte[] bloc = new byte[8192];
            int n;
            while ((n = flux.read(bloc)) != -1) {
                sortie.write(bloc, 0, n);
            }
            sortie.close();
            flux.close();
        } finally {
            connexion.disconnect();
        }
    }

    private void installerApk(File fichier) throws Exception {
        PackageInstaller gestion = getPackageManager().getPackageInstaller();
        PackageInstaller.SessionParams params = new PackageInstaller.SessionParams(
                PackageInstaller.SessionParams.MODE_FULL_INSTALL);
        int id = gestion.createSession(params);
        PackageInstaller.Session session = gestion.openSession(id);
        try {
            FileInputStream entree = new FileInputStream(fichier);
            OutputStream sortie = session.openWrite("atelier-du-jour.apk", 0, fichier.length());
            byte[] bloc = new byte[8192];
            int n;
            while ((n = entree.read(bloc)) != -1) {
                sortie.write(bloc, 0, n);
            }
            session.fsync(sortie);
            entree.close();
            sortie.close();
            Intent intention = new Intent(ACTION_STATUT_INSTALLATION).setPackage(getPackageName());
            PendingIntent attente = PendingIntent.getBroadcast(this, id, intention,
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_MUTABLE);
            session.commit(attente.getIntentSender());
            toast("Confirmez l'installation pour terminer la mise à jour.");
        } finally {
            session.close();
        }
    }

    /* ---------- Rappel quotidien (notification Android) ---------- */

    private boolean notificationsAutorisees() {
        NotificationManager gestion =
                (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        return gestion != null && gestion.areNotificationsEnabled();
    }

    /** "granted", "denied" ou "default" (autorisation Android pas encore demandee). */
    private String etatNotificationsInterne() {
        if (notificationsAutorisees()) return "granted";
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU
                && !Rappel.prefs(this).getBoolean(Rappel.CLE_DEMANDE, false)) {
            return "default";
        }
        return "denied";
    }

    private void demanderAutorisationNotifications() {
        String etat = etatNotificationsInterne();
        if (!"default".equals(etat)) {
            envoyerEtatNotifications(etat);
            return;
        }
        Rappel.prefs(this).edit().putBoolean(Rappel.CLE_DEMANDE, true).apply();
        requestPermissions(
                new String[]{android.Manifest.permission.POST_NOTIFICATIONS}, REQ_NOTIFICATIONS);
    }

    private void ouvrirReglagesNotifications() {
        try {
            Intent intention = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS);
            intention.putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName());
            startActivity(intention);
        } catch (Exception ignore) {
            // Reglage indisponible sur cet appareil.
        }
    }

    private void envoyerEtatNotifications(final String etat) {
        runOnUiThread(new Runnable() {
            @Override
            public void run() {
                if (webView == null) return;
                String js = "window.AtelierNotifications && window.AtelierNotifications.onPermission"
                        + " && window.AtelierNotifications.onPermission("
                        + JSONObject.quote(etat) + ");";
                webView.evaluateJavascript(js, null);
            }
        });
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == REQ_NOTIFICATIONS) {
            envoyerEtatNotifications(etatNotificationsInterne());
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (webView != null) {
            // La page relit l'autorisation (utile au retour des reglages Android).
            webView.evaluateJavascript(
                    "window.AtelierNotifications && window.AtelierNotifications.onResume"
                            + " && window.AtelierNotifications.onResume();",
                    null);
        }
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }
}
