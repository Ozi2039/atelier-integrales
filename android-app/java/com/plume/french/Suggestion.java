package com.plume.french;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Choix du défi suggéré dans la notification. Même règle que suggestActivity
 * (src/lib/streak.ts) dans la page : le défi fait le moins récemment, puis le
 * moins souvent ; les défis déjà terminés aujourd'hui sont ignorés tant qu'il
 * reste un choix. Classe Java pure, sans dépendance Android.
 */
final class Suggestion {
    static final String[] ORDRE = {"integrale", "plume", "enigme"};
    static final String[] LIBELLES = {
            "L’intégrale du jour",
            "La Plume",
            "L’énigme du jour",
    };

    private Suggestion() {}

    private static int indexDe(String id) {
        for (int i = 0; i < ORDRE.length; i++) {
            if (ORDRE[i].equals(id)) return i;
        }
        return -1;
    }

    static String libelle(String id) {
        int index = indexDe(id);
        return LIBELLES[index < 0 ? 0 : index];
    }

    /** Texte de la notification, identique à buildReminderBody dans la page. */
    static String texteNotification(String id) {
        return "Ton défi du jour t’attend. Suggestion : " + libelle(id) + ".";
    }

    /**
     * @param dateDuJour clé locale AAAA-MM-JJ du jour où la notification part
     * @param historique date AAAA-MM-JJ -> identifiants des défis terminés ce jour
     * @return "integrale", "plume" ou "enigme"
     */
    static String suggerer(String dateDuJour, Map<String, List<String>> historique) {
        Set<String> faitAujourdHui = new LinkedHashSet<>();
        if (historique != null && dateDuJour != null) {
            List<String> aujourdHui = historique.get(dateDuJour);
            if (aujourdHui != null) faitAujourdHui.addAll(aujourdHui);
        }

        List<String> restants = new ArrayList<>();
        for (String id : ORDRE) {
            if (!faitAujourdHui.contains(id)) restants.add(id);
        }
        List<String> vivier = restants.isEmpty() ? Arrays.asList(ORDRE) : restants;

        String[] dernieres = new String[ORDRE.length];
        int[] comptes = new int[ORDRE.length];
        for (int i = 0; i < ORDRE.length; i++) {
            dernieres[i] = "";
            comptes[i] = 0;
        }

        if (historique != null) {
            for (Map.Entry<String, List<String>> entree : historique.entrySet()) {
                String date = entree.getKey();
                if (date == null || !date.matches("\\d{4}-\\d{2}-\\d{2}")) continue;
                List<String> activites = entree.getValue() == null
                        ? Collections.<String>emptyList()
                        : entree.getValue();
                Set<String> uniques = new LinkedHashSet<>(activites);
                for (String id : uniques) {
                    int index = indexDe(id);
                    if (index < 0) continue;
                    if (date.compareTo(dernieres[index]) > 0) dernieres[index] = date;
                    comptes[index] += 1;
                }
            }
        }

        int meilleur = -1;
        for (String id : vivier) {
            int index = indexDe(id);
            if (index < 0) continue;
            if (meilleur < 0) {
                meilleur = index;
                continue;
            }
            int comparaison = dernieres[index].compareTo(dernieres[meilleur]);
            if (comparaison < 0 || (comparaison == 0 && comptes[index] < comptes[meilleur])) {
                meilleur = index;
            }
        }
        return ORDRE[meilleur < 0 ? 0 : meilleur];
    }
}
