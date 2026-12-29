package com.plume.french;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/**
 * Remet l'alarme du rappel apres un redemarrage, un changement d'heure ou de
 * fuseau, ou une mise a jour de l'application (Android efface les alarmes).
 */
public class BootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        if (Rappel.prefs(context).getBoolean(Rappel.CLE_ACTIF, false)) {
            Rappel.planifierProchaine(context);
        }
    }
}
