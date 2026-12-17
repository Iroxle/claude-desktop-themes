# ASCII Wallpapers für Claude

Animierte Hintergründe aus Zeichen-Kacheln für die Claude-App: ein drehender Funke mit Clawd, ein Mondhimmel,
ein Koi-Teich, Laternen auf einem Fluss und acht weitere. Ausgewählt werden sie in einer Leiste direkt über dem
Eingabefeld.

Das Plugin braucht keine Browser-Erweiterung, keine Umgebungsvariable und keinen Neustart. Jeder Hintergrund ist
ein Look, den die App selbst zeichnet.

| | | |
|:-:|:-:|:-:|
| <img src="docs/wallpapers/clawd.gif" alt="Clawd"><br>**Clawd** | <img src="docs/wallpapers/moonlit.gif" alt="Moonlit"><br>**Moonlit** | <img src="docs/wallpapers/cloud-drift.gif" alt="Cloud Drift"><br>**Cloud Drift** |
| <img src="docs/wallpapers/honu-lagoon.gif" alt="Honu Lagoon"><br>**Honu Lagoon** | <img src="docs/wallpapers/koi-pond.gif" alt="Koi Pond"><br>**Koi Pond** | <img src="docs/wallpapers/jellyfish.gif" alt="Jellyfish"><br>**Jellyfish** |
| <img src="docs/wallpapers/lantern-night.gif" alt="Lantern Night"><br>**Lantern Night** | <img src="docs/wallpapers/fireflies.gif" alt="Fireflies"><br>**Fireflies** | <img src="docs/wallpapers/neon-rain.gif" alt="Neon Rain"><br>**Neon Rain** |
| <img src="docs/wallpapers/sakura-dusk.gif" alt="Sakura Dusk"><br>**Sakura Dusk** | <img src="docs/wallpapers/snow-cabin.gif" alt="Snow Cabin"><br>**Snow Cabin** | <img src="docs/wallpapers/star-voyage.gif" alt="Star Voyage"><br>**Star Voyage** |

Die Vorschauen sind aus den Szenen dieses Plugins in einem Browser aufgenommen.

## Installieren

In Claude Desktop: **Einstellungen → Plugins → Add → Add marketplace**, dort
`https://github.com/Iroxle/claude-desktop-themes.git` eintragen und **ascii-wallpapers** installieren.

Oder in einem Terminal:

```bash
claude plugin install ascii-wallpapers --marketplace Iroxle/claude-desktop-themes
```

Wer vorher `themes-for-claude` aus jenem Projekt installiert hat, deinstalliert es zuerst: Beide hören auf `/themes`.

Solange dieses Repository privat ist, muss der Rechner für git bei GitHub angemeldet sein, zum Beispiel mit
`gh auth login`.

## Benutzen

- **`/themes`** öffnet die Auswahl über dem Eingabefeld. Ein Klick auf ein Bild oder einen Namen wechselt den
  Hintergrund; er blendet in knapp einer Sekunde ein.
- **Abdunklung** legt die Seitenfarbe über die Szene, damit der Text gut lesbar bleibt. Einstellbar von aus bis
  60 %, voreingestellt sind 30 %.
- **Kein Hintergrund** stellt das normale Aussehen der App wieder her.
- Die Auswahl wird gespeichert und gilt auch in späteren Sitzungen.

Jeder Hintergrund bringt eine passende Farbpalette für die App mit.

## Wie es funktioniert

Die App nimmt als Hintergrund kein Programm an, nur ein SVG-Bild. Die Szenen sind aber ursprünglich Programme, die
dreißigmal pro Sekunde jede Kachel neu ausrechnen. Der Übersetzer in
[`tools/bake.mjs`](tools/bake.mjs) schließt diese Lücke:

1. Er führt eine Szene zwei Minuten lang aus.
2. Er misst, wie sich jedes Teil darin bewegt: eine Wolke, die durchs Bild zieht und wieder von vorn kommt, ein
   Glühwürmchen, das hin- und herschwingt, ein Stern, der blinkt, ein Fisch, der seine Gestalt wechselt.
3. Er schreibt ein SVG, in dem CSS genau diese Bewegungen abspielt.

Die Clawd-Szene ist von Hand gebaut
([`tools/clawd.mjs`](tools/clawd.mjs)): Ihre elf Strahlen schwellen nacheinander an und
ab, sodass sich das Bild nach einem Elftel einer Umdrehung wiederholt und jede Kachel nur ihre An- und Aus-Zeiten
innerhalb von vierzehn Sekunden braucht.

Die Szenen neu erzeugen:

```bash
node tools/bake.mjs
```

```bash
node tools/clawd.mjs
```

## Grenzen

- **Der Balken am Eingabefeld** gehört der App und lässt sich unter Windows nicht durchsichtig schalten. Jede
  Szene läuft deshalb unten weich in genau seine Farbe aus, sodass Balken und Bild wie eine Fläche wirken.
- **Die Zeichen auf den Kacheln** stehen still.
- **Zufällige Ereignisse** wie Sternschnuppen wiederholen sich in einer Schleife von unter einer Minute.
- **Figuren mit vielen Einzelbildern**, etwa ein Koi, der sich beim Schwimmen dreht, zeigen acht davon.
- Das Plugin läuft in der Desktop- und der Mobil-App, nicht im Terminal.

## Aufbau

- `hooks/` ist das Plugin: die Auswahl-Leiste, die Paletten und unter `hooks/scenes/` die fertigen Szenen.
- `tools/` erzeugt die Szenen.
- `original/` enthält die Szenen-Programme, aus denen der Übersetzer liest. Davon läuft nichts in der App.
- `tests/` prüft, dass die App jede Szene annimmt und die Leiste funktioniert.

## Herkunft und Lizenz

Die zwölf Szenen, ihre Namen und ihre Farben stammen aus
[claude-desktop-themes](https://github.com/0toshigami/claude-desktop-themes) von 0toshigami (MIT-Lizenz,
Copyright (c) 2026 0toshigami). Ihre Programme liegen unverändert in [`original/`](original). Jenes Projekt zeichnet
sie über eine Browser-Erweiterung, die aktuelle Versionen von Claude Desktop für Windows nicht mehr laden.

Neu in diesem Repository sind der Übersetzer, der die Szenen für den eigenen Hintergrund der App aufbereitet, die
Auswahl-Leiste, die neu gebaute Clawd-Szene und die Vorschaubilder oben.

Alles steht unter der MIT-Lizenz, siehe [LICENSE](LICENSE). Dies ist ein Community-Projekt, nicht von Anthropic
erstellt oder unterstützt. Claude und Clawd gehören Anthropic.
