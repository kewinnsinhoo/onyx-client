package site.onyxclient.onyxguard.paper;

import java.util.HashMap;
import java.util.Map;

/** Mensajes del plugin en los 4 idiomas de Onyx: es, en, ca, fr (language= en config.properties). */
final class Messages {
    private static final Map<String, String[]> M = new HashMap<>();
    private static void m(String k, String es, String en, String ca, String fr) { M.put(k, new String[]{es, en, ca, fr}); }

    static {
        m("alert", "§d[OnyxGuard] §f{player} §7· §e{check}§7: {detail} §8(nivel {vl})",
            "§d[OnyxGuard] §f{player} §7· §e{check}§7: {detail} §8(level {vl})",
            "§d[OnyxGuard] §f{player} §7· §e{check}§7: {detail} §8(nivell {vl})",
            "§d[OnyxGuard] §f{player} §7· §e{check}§7: {detail} §8(niveau {vl})");
        m("fly", "Vuelo", "Flying", "Vol", "Vol");
        m("speed", "Velocidad", "Speed", "Velocitat", "Vitesse");
        m("reach", "Alcance", "Reach", "Abast", "Portée");
        m("cps", "Clics", "Clicks", "Clics", "Clics");
        m("aura", "Golpes", "Hits", "Cops", "Coups");
        m("usage", "§d[OnyxGuard] §7Uso: §f/onyxguard key <clave> §7| §ftest §7| §falerts §7| §fstatus <jugador> §7| §freload",
            "§d[OnyxGuard] §7Usage: §f/onyxguard key <key> §7| §ftest §7| §falerts §7| §fstatus <player> §7| §freload",
            "§d[OnyxGuard] §7Ús: §f/onyxguard key <clau> §7| §ftest §7| §falerts §7| §fstatus <jugador> §7| §freload",
            "§d[OnyxGuard] §7Utilisation : §f/onyxguard key <clé> §7| §ftest §7| §falerts §7| §fstatus <joueur> §7| §freload");
        m("key_saved", "§d[OnyxGuard] §aClave guardada. §7Compruébala con §f/onyxguard test",
            "§d[OnyxGuard] §aKey saved. §7Check it with §f/onyxguard test",
            "§d[OnyxGuard] §aClau desada. §7Comprova-la amb §f/onyxguard test",
            "§d[OnyxGuard] §aClé enregistrée. §7Vérifie-la avec §f/onyxguard test");
        m("key_bad", "§d[OnyxGuard] §cEsa clave no parece buena (empieza por kg_). Cópiala del panel → instancia → Protección.",
            "§d[OnyxGuard] §cThat key doesn't look right (it starts with kg_). Copy it from the panel → instance → Protection.",
            "§d[OnyxGuard] §cAquesta clau no sembla bona (comença per kg_). Copia-la del panel → instància → Protecció.",
            "§d[OnyxGuard] §cCette clé ne semble pas bonne (elle commence par kg_). Copie-la depuis le panel → instance → Protection.");
        m("key_error", "§d[OnyxGuard] §cNo se pudo guardar la clave: {error}", "§d[OnyxGuard] §cCouldn't save the key: {error}",
            "§d[OnyxGuard] §cNo s'ha pogut desar la clau: {error}", "§d[OnyxGuard] §cImpossible d'enregistrer la clé : {error}");
        m("testing", "§d[OnyxGuard] §7Preguntando al panel…", "§d[OnyxGuard] §7Asking the panel…", "§d[OnyxGuard] §7Preguntant al panel…", "§d[OnyxGuard] §7Question au panel…");
        m("test_ok", "§d[OnyxGuard] §aTodo bien: conectado a la instancia §f{instance}§a.", "§d[OnyxGuard] §aAll good: connected to the instance §f{instance}§a.",
            "§d[OnyxGuard] §aTot bé: connectat a la instància §f{instance}§a.", "§d[OnyxGuard] §aTout va bien : connecté à l'instance §f{instance}§a.");
        m("test_off", "§d[OnyxGuard] §eLa clave vale, pero OnyxGuard está apagado en esa instancia. Actívalo en el panel → Protección.",
            "§d[OnyxGuard] §eThe key works, but OnyxGuard is off in that instance. Turn it on in the panel → Protection.",
            "§d[OnyxGuard] §eLa clau val, però OnyxGuard està apagat en aquesta instància. Activa'l al panel → Protecció.",
            "§d[OnyxGuard] §eLa clé fonctionne, mais OnyxGuard est désactivé dans cette instance. Active-le dans le panel → Protection.");
        m("test_bad", "§d[OnyxGuard] §cLa clave no vale. Cópiala otra vez del panel → instancia → Protección.",
            "§d[OnyxGuard] §cThe key isn't valid. Copy it again from the panel → instance → Protection.",
            "§d[OnyxGuard] §cLa clau no val. Copia-la una altra vegada del panel → instància → Protecció.",
            "§d[OnyxGuard] §cLa clé n'est pas valide. Copie-la à nouveau depuis le panel → instance → Protection.");
        m("test_nokey", "§d[OnyxGuard] §cTodavía no hay clave: §f/onyxguard key <clave>", "§d[OnyxGuard] §cNo key yet: §f/onyxguard key <key>",
            "§d[OnyxGuard] §cEncara no hi ha clau: §f/onyxguard key <clau>", "§d[OnyxGuard] §cPas encore de clé : §f/onyxguard key <clé>");
        m("test_fail", "§d[OnyxGuard] §cNo se pudo hablar con el panel ({error}).", "§d[OnyxGuard] §cCouldn't reach the panel ({error}).",
            "§d[OnyxGuard] §cNo s'ha pogut parlar amb el panel ({error}).", "§d[OnyxGuard] §cImpossible de joindre le panel ({error}).");
        m("alerts_on", "§d[OnyxGuard] §aVerás los avisos en el chat.", "§d[OnyxGuard] §aYou'll see alerts in chat.",
            "§d[OnyxGuard] §aVeuràs els avisos al xat.", "§d[OnyxGuard] §aTu verras les alertes dans le chat.");
        m("alerts_off", "§d[OnyxGuard] §7Ya no verás los avisos en el chat.", "§d[OnyxGuard] §7You won't see alerts in chat anymore.",
            "§d[OnyxGuard] §7Ja no veuràs els avisos al xat.", "§d[OnyxGuard] §7Tu ne verras plus les alertes dans le chat.");
        m("reloaded", "§d[OnyxGuard] §aAjustes recargados.", "§d[OnyxGuard] §aSettings reloaded.", "§d[OnyxGuard] §aConfiguració recarregada.", "§d[OnyxGuard] §aParamètres rechargés.");
        m("status", "§d[OnyxGuard] §f{player}§7: {levels}", "§d[OnyxGuard] §f{player}§7: {levels}", "§d[OnyxGuard] §f{player}§7: {levels}", "§d[OnyxGuard] §f{player}§7: {levels}");
        m("status_clean", "sin sospechas", "no suspicion", "sense sospites", "aucun soupçon");
        m("not_found", "§d[OnyxGuard] §cEse jugador no está conectado.", "§d[OnyxGuard] §cThat player isn't online.",
            "§d[OnyxGuard] §cAquest jugador no està connectat.", "§d[OnyxGuard] §cCe joueur n'est pas connecté.");
        m("players_only", "§d[OnyxGuard] §cSolo desde el juego.", "§d[OnyxGuard] §cIn-game only.", "§d[OnyxGuard] §cNomés des del joc.", "§d[OnyxGuard] §cSeulement en jeu.");
        m("no_perm", "§d[OnyxGuard] §cNo tienes permiso.", "§d[OnyxGuard] §cYou don't have permission.", "§d[OnyxGuard] §cNo tens permís.", "§d[OnyxGuard] §cTu n'as pas la permission.");
    }

    static String get(String lang, String key, String... vars) {
        String[] row = M.get(key);
        if (row == null) return key;
        int i = "en".equals(lang) ? 1 : "ca".equals(lang) ? 2 : "fr".equals(lang) ? 3 : 0;
        String s = row[i];
        for (int k = 0; k + 1 < vars.length; k += 2) s = s.replace("{" + vars[k] + "}", vars[k + 1]);
        return s;
    }
}
