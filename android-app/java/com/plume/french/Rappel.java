package com.plume.french;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

import org.json.JSONArray;
import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.Date;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * Rappel quotidien : alarme locale + vraie notification Android.
 *
 * La page envoie l'activation, l'heure et l'historique des défis terminés
 * (pont AtelierAndroid). L'historique est gardé ici pour que la suggestion
 * soit calculée au moment de la notification, même si l'application n'a pas
 * été ouverte depuis plusieurs jours.
 */
final class Rappel {
    static final String PREFS = "atelier_rappel";
    static final String CLE_ACTIF = "actif";
    static final String CLE_HEURE = "heure";
    static final String CLE_HISTORIQUE = "historique";
    static final String CLE_DEMANDE = "notifications_demandees";
    static final String CLE_DERNIER_JOUR = "dernier_jour";

    static final String CANAL = "rappel-quotidien";
    static final int ID_NOTIFICATION = 1001;
    private static final int ID_ALARME = 2001;
    private static final int ID_OUVERTURE = 2002;

    private static final String HEURE_DEFAUT = "18:00";
    private static final String TITRE_DEFAUT = "L’Atelier du jour";
    private static final String TEXTE_DEFAUT = "Ton défi du jour t’attend.";

    private Rappel() {}

    static SharedPreferences prefs(Context context) {
        return context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    static void creerCanal(Context context) {
        NotificationManager gestion =
                (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (gestion == null) return;
        NotificationChannel canal = new NotificationChannel(
                CANAL, "Rappel quotidien", NotificationManager.IMPORTANCE_HIGH);
        canal.setDescription("Rappel du défi du jour");
        gestion.createNotificationChannel(canal);
    }

    /**
     * Enregistre l'activation et l'heure, puis planifie (ou annule) l'alarme.
     * Si l'heure change ou si le rappel est réactivé, la notification du jour
     * peut repartir : le garde-fou « déjà notifié aujourd'hui » est effacé.
     */
    static void enregistrer(Context context, boolean actif, String heure) {
        SharedPreferences prefs = prefs(context);
        boolean ancienActif = prefs.getBoolean(CLE_ACTIF, false);
        String ancienneHeure = prefs.getString(CLE_HEURE, HEURE_DEFAUT);
        String nouvelleHeure = (heure != null && !heure.trim().isEmpty())
                ? heure.trim() : ancienneHeure;

        SharedPreferences.Editor editeur = prefs.edit();
        editeur.putBoolean(CLE_ACTIF, actif);
        editeur.putString(CLE_HEURE, nouvelleHeure);
        if (actif && (!ancienActif || !nouvelleHeure.equals(ancienneHeure))) {
            editeur.remove(CLE_DERNIER_JOUR);
        }
        editeur.apply();

        if (actif) {
            planifierProchaine(context);
        } else {
            annulerAlarme(context);
        }
    }

    /** Garde l'historique envoyé par la page (tableau JSON de {date, activities}). */
    static void enregistrerHistorique(Context context, String json) {
        if (json == null) return;
        try {
            new JSONArray(json);
        } catch (Exception ignore) {
            return; // JSON illisible : on garde l'ancien historique.
        }
        prefs(context).edit().putString(CLE_HISTORIQUE, json).apply();
    }

    static Map<String, List<String>> lireHistorique(Context context) {
        Map<String, List<String>> historique = new HashMap<>();
        String json = prefs(context).getString(CLE_HISTORIQUE, "[]");
        try {
            JSONArray jours = new JSONArray(json);
            for (int i = 0; i < jours.length(); i++) {
                JSONObject jour = jours.optJSONObject(i);
                if (jour == null) continue;
                String date = jour.optString("date", "");
                List<String> ids = new ArrayList<>();
                JSONArray activites = jour.optJSONArray("activities");
                if (activites != null) {
                    for (int j = 0; j < activites.length(); j++) {
                        String id = activites.optString(j, "");
                        if (!id.isEmpty()) ids.add(id);
                    }
                }
                if (!date.isEmpty()) historique.put(date, ids);
            }
        } catch (Exception ignore) {
            // Historique illisible : la suggestion retombe sur l'ordre par défaut.
        }
        return historique;
    }

    private static int[] lireHeure(String heure) {
        try {
            String[] morceaux = heure.split(":");
            int h = Integer.parseInt(morceaux[0].trim());
            int m = Integer.parseInt(morceaux[1].trim());
            if (h >= 0 && h < 24 && m >= 0 && m < 60) return new int[]{h, m};
        } catch (Exception ignore) {
            // Heure illisible : on garde l'heure par defaut.
        }
        String[] morceaux = HEURE_DEFAUT.split(":");
        return new int[]{Integer.parseInt(morceaux[0]), Integer.parseInt(morceaux[1])};
    }

    private static long prochainDeclenchement(String heure) {
        int[] hm = lireHeure(heure);
        Calendar calendrier = Calendar.getInstance();
        calendrier.set(Calendar.HOUR_OF_DAY, hm[0]);
        calendrier.set(Calendar.MINUTE, hm[1]);
        calendrier.set(Calendar.SECOND, 0);
        calendrier.set(Calendar.MILLISECOND, 0);
        if (calendrier.getTimeInMillis() <= System.currentTimeMillis()) {
            calendrier.add(Calendar.DAY_OF_YEAR, 1);
        }
        return calendrier.getTimeInMillis();
    }

    private static PendingIntent intentionAlarme(Context context) {
        Intent intention = new Intent(context, RappelReceiver.class).setAction(RappelReceiver.ACTION_RAPPEL);
        return PendingIntent.getBroadcast(context, ID_ALARME, intention,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static void annulerAlarme(Context context) {
        AlarmManager alarmes = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (alarmes != null) alarmes.cancel(intentionAlarme(context));
    }

    /** Planifie la prochaine occurrence (aujourd'hui si l'heure n'est pas passee, sinon demain). */
    static void planifierProchaine(Context context) {
        SharedPreferences prefs = prefs(context);
        if (!prefs.getBoolean(CLE_ACTIF, false)) {
            annulerAlarme(context);
            return;
        }
        AlarmManager alarmes = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (alarmes == null) return;
        String heure = prefs.getString(CLE_HEURE, HEURE_DEFAUT);
        long quand = prochainDeclenchement(heure);
        PendingIntent intention = intentionAlarme(context);
        // Alarme exacte (permission USE_EXACT_ALARM) pour partir à l'heure,
        // même après plusieurs jours sans ouvrir l'application.
        try {
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S || alarmes.canScheduleExactAlarms()) {
                alarmes.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, quand, intention);
            } else {
                alarmes.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, quand, intention);
            }
        } catch (SecurityException e) {
            alarmes.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, quand, intention);
        }
    }

    /** Affiche la notification du rappel, une seule fois par jour. */
    static void afficherNotification(Context context) {
        SharedPreferences prefs = prefs(context);
        NotificationManager gestion =
                (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (gestion == null || !gestion.areNotificationsEnabled()) return;

        creerCanal(context);
        String aujourdHui = new SimpleDateFormat("yyyy-MM-dd", Locale.ROOT).format(new Date());
        if (aujourdHui.equals(prefs.getString(CLE_DERNIER_JOUR, ""))) return;
        prefs.edit().putString(CLE_DERNIER_JOUR, aujourdHui).apply();

        String suggestion = Suggestion.suggerer(aujourdHui, lireHistorique(context));
        String texte = Suggestion.texteNotification(suggestion);
        if (texte == null || texte.isEmpty()) texte = TEXTE_DEFAUT;

        Intent ouvrir = new Intent(context, MainActivity.class)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK
                        | Intent.FLAG_ACTIVITY_CLEAR_TOP
                        | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent ouverture = PendingIntent.getActivity(context, ID_OUVERTURE, ouvrir,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);

        Notification notification = new Notification.Builder(context, CANAL)
                .setSmallIcon(R.drawable.ic_notification)
                .setContentTitle(TITRE_DEFAUT)
                .setContentText(texte)
                .setStyle(new Notification.BigTextStyle().bigText(texte))
                .setAutoCancel(true)
                .setCategory(Notification.CATEGORY_REMINDER)
                .setContentIntent(ouverture)
                .setShowWhen(true)
                .build();
        gestion.notify(ID_NOTIFICATION, notification);
    }
}
