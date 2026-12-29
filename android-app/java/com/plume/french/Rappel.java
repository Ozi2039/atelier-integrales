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

import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.Locale;

/**
 * Rappel quotidien : alarme locale + vraie notification Android.
 *
 * Les reglages (actif, heure, titre, texte) viennent de la page (localStorage)
 * par le pont AtelierAndroid.enregistrerRappel(...) et sont gardes ici pour que
 * l'alarme et la notification marchent meme quand l'application est fermee.
 */
final class Rappel {
    static final String PREFS = "atelier_rappel";
    static final String CLE_ACTIF = "actif";
    static final String CLE_HEURE = "heure";
    static final String CLE_TITRE = "titre";
    static final String CLE_TEXTE = "texte";
    static final String CLE_DEMANDE = "notifications_demandees";
    static final String CLE_DERNIER_JOUR = "dernier_jour";

    static final String CANAL = "rappel-quotidien";
    static final int ID_NOTIFICATION = 1001;
    private static final int ID_ALARME = 2001;
    private static final int ID_OUVERTURE = 2002;

    private static final String HEURE_DEFAUT = "18:00";
    private static final String TITRE_DEFAUT = "L’Atelier du jour";
    private static final String TEXTE_DEFAUT = "C’est l’heure de ton défi du jour.";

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

    /** Enregistre les reglages et planifie (ou annule) l'alarme suivante. */
    static void enregistrer(Context context, boolean actif, String heure, String titre, String texte) {
        SharedPreferences.Editor editeur = prefs(context).edit();
        editeur.putBoolean(CLE_ACTIF, actif);
        if (heure != null && !heure.trim().isEmpty()) {
            editeur.putString(CLE_HEURE, heure.trim());
        }
        if (titre != null && !titre.trim().isEmpty()) {
            editeur.putString(CLE_TITRE, titre.trim());
        }
        if (texte != null && !texte.trim().isEmpty()) {
            editeur.putString(CLE_TEXTE, texte.trim());
        }
        editeur.apply();
        if (actif) {
            planifierProchaine(context);
        } else {
            annulerAlarme(context);
        }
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

        String titre = prefs.getString(CLE_TITRE, TITRE_DEFAUT);
        String texte = prefs.getString(CLE_TEXTE, TEXTE_DEFAUT);

        Intent ouvrir = new Intent(context, MainActivity.class)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK
                        | Intent.FLAG_ACTIVITY_CLEAR_TOP
                        | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent ouverture = PendingIntent.getActivity(context, ID_OUVERTURE, ouvrir,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);

        Notification notification = new Notification.Builder(context, CANAL)
                .setSmallIcon(R.drawable.ic_notification)
                .setContentTitle(titre)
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
