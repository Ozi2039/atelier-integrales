package com.plume.french;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Recoit l'alarme du rappel quotidien, affiche la notification et planifie le lendemain. */
public class RappelReceiver extends BroadcastReceiver {
    public static final String ACTION_RAPPEL = "com.plume.french.ACTION_RAPPEL";

    @Override
    public void onReceive(Context context, Intent intent) {
        if (!Rappel.prefs(context).getBoolean(Rappel.CLE_ACTIF, false)) return;
        Rappel.afficherNotification(context);
        Rappel.planifierProchaine(context);
    }
}
