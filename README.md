# Habibo's — 3-Screen Menüboard

Ruhiges TV-Menü mit Feuerrahmen. Gerichte und Preise kommen live aus derselben Supabase
wie Website und Kasse.

| TV | Datei | Inhalt |
|----|-------|--------|
| 1 | `screen-1.html` | Burger und Menüs |
| 2 | `screen-2.html` | Pizza, Lahmacun, Fingerfood, Dips, Desserts, Getränke |
| 3 | `screen-3.html` | Döner, Lavasteingrill, Schnitzel, Vegetarisch |

Jeder Screen zeigt alle seine Gerichte gleichzeitig; die Schriftgröße passt sich an die Menge an.

## Testen

`index.html` doppelklicken, oder `python3 -m http.server 8099` und <http://localhost:8099/>.
Selbstcheck: `node plan.test.js`

## Ändern (alles in `config.js`)

| Einstellung | Bedeutung |
|---|---|
| `fireMotion` | `false` = Feuer steht still |
| `hideDesc` | Kategorien ohne Zutatenzeile |
| `screens` | Titel, Bilder und Kategorien je TV; unbekannte Kategorien landen auf Screen 3 |

Preise und Gerichte ändert man in der Kasse bzw. in Supabase, die TVs ziehen sie in etwa
einer Minute nach. Ohne Netz bleibt die letzte Karte stehen.

## Bilder

`img/cut-*.png` und `img/food-*.png` sind freigestellte Cutouts;
Das Feuer wird live in `fire.js` berechnet; `img/fire-a.png` ist nur der Ersatz ohne WebGL.

## Hosting

GitHub Pages bzw. Netlify (`_redirects` bietet dort `/screen-1` … ohne `.html`).
