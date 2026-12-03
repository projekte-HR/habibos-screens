# Habibos — 3-Screen Digital-Menü

Drei TV-Screens, ein System. Gerichte und Preise kommen **live aus derselben Supabase**
wie Website und Kasse — nichts muss doppelt gepflegt werden.

## Lokal testen

Einfach **`index.html` doppelklicken** — die Screens laufen ohne Server direkt über
`file://`, weil bewusst keine ES-Module verwendet werden.

Oder mit lokalem Server (näher am Hosting):

```bash
cd "~/Desktop/HABIBOS SCREENS"
python3 -m http.server 8099
```

* Übersicht mit allen 3 Screens nebeneinander: <http://localhost:8099/>
* Einzeln: `screen-1.html`, `screen-2.html`, `screen-3.html`

**Drift-Test:** einen Screen-Tab neu laden (F5) — er steht sofort wieder im selben Takt
wie die anderen, weil die Phase aus der Systemuhr kommt und nicht aus einem Zähler ab
Seitenaufruf.

Logik-Selbstcheck: `node plan.test.js`

## Auf den TVs

| TV | Adresse (Hosting) |
|----|-------------------|
| Screen 1 | `https://DEINE-DOMAIN/screen-1` |
| Screen 2 | `https://DEINE-DOMAIN/screen-2` |
| Screen 3 | `https://DEINE-DOMAIN/screen-3` |

Kurzform `/1`, `/2`, `/3` geht auch. Im Fire-TV-Browser als Lesezeichen/Startseite setzen
und Vollbild aktivieren — die Seite blendet Cursor, Textmarkierung und Scrollbalken selbst aus.

## Deployment (Netlify)

Ordner per Drag & Drop auf Netlify ziehen (kein Build nötig). Die mitgelieferte Datei
`_redirects` sorgt dafür, dass `/screen-1`, `/screen-2`, `/screen-3` auch bei Direktaufruf
und Reload **ohne 404** laden. Bei anderem Hosting (Apache/nginx) dieselben drei Regeln als
Rewrite auf `screen-N.html` eintragen.

## Was man wo ändert — alles in `config.js`

| Einstellung | Bedeutung |
|---|---|
| `intervalSec: 15` | Sekunden pro Phase, bis alle 3 Screens wechseln |
| `itemsPerSlot: 6` | Gerichte pro Slide; längere Kategorien werden automatisch auf „Teil 1 von 2" aufgeteilt |
| `fadeMs: 450` | Dauer des Inhalts-Übergangs |
| `flightMs: 5000` | wie lange das Gericht von Screen 1 bis Screen 3 fliegt |
| `flyers` | die Gerichte, die fliegen (`img/food-*.png`, freigestellt) |
| `pollSec: 60` | wie oft bei Supabase nach neuen Preisen gefragt wird |
| `highlights` | Produkt-ID aus Supabase + Bild + Kicker-Zeile |

**Highlight-Bild austauschen:** Foto nach `img/` legen und den Dateinamen in `config.js`
eintragen (oder die vorhandene Platzhalter-Datei gleichnamig ersetzen). Hochformat ~800×1000
passt am besten.

**Gerichte/Preise ändern:** in der Kasse bzw. in Supabase — die TVs ziehen die Änderung
innerhalb von `pollSec` nach, ohne Neustart.

## Die drei Screens als eine Bühne

Die TVs bilden zusammen eine Fläche von 5760 × 1080 px (3 × 1920). Jeder Screen rendert
nur seinen Ausschnitt davon:

* **Parallax:** zwei Ebenen (Lichter, Ringe) laufen als
  eine durchgehende Szene mit unterschiedlichen Geschwindigkeiten über alle drei Geräte.
  Screen 2 zeigt exakt die Fortsetzung von Screen 1.
* **Der Tausch:** bei jedem Wechsel fliegt ein Gericht (Burger, Döner, Pizza — pro Flug
  eines, der Reihe nach; das Motiv wechselt nie mitten im Flug) von links über alle drei Screens nach rechts. Jeder Screen tauscht seinen
  Inhalt in dem Moment, in dem das Essen bei ihm vorbeikommt: erst Screen 1, dann 2,
  dann 3. Titel und Karten ziehen dabei aus verschiedenen Tiefen nach.
* Flugbahn, Kamerafahrt und Tauschzeitpunkt kommen alle aus `Date.now()` — darum sitzt
  das Gericht auf allen drei TVs auf dem Pixel genau an der richtigen Stelle, ohne dass
  die Geräte miteinander reden.
* Gerendert wird mit `requestAnimationFrame`, animiert nur `transform`/`opacity`.

## Bewusst sparsam — für Fire TV Stick 4K / 4K Plus

Die Sticks haben eine schwache GPU (Mali-G31) und wenig RAM. Darum ist alles rausgeflogen,
was pro Frame über die ganze Fläche arbeitet:

* **kein animiertes Filmkorn** — ein ganzflächiges, halbtransparentes Overlay muss in jedem
  Frame über das bewegte Bild geblendet werden; der mit Abstand teuerste Posten.
* **nur zwei bewegte Ebenen** statt vier. Der Riesen-Schriftzug (`-webkit-text-stroke` in
  300 px) musste beim Fahren ständig neu gerastert werden, das Punktraster erzwang einen
  Repaint der kompletten Fläche.
* **kein `drop-shadow`-Filter** am fliegenden Foto — ein Filter auf einem rotierenden,
  skalierten Bild wird in jedem Frame neu berechnet. Der Lichtkreis dahinter reicht.
* **Hintergrund nur mit 30 fps**, das fliegende Gericht mit 60. Bei dem langsamen Tempo
  sieht man den Unterschied nicht, es halbiert aber die Arbeit.
* **`opacity` und Fortschrittsbalken nur bei Änderung** geschrieben statt 60-mal pro Sekunde;
  den Balken animiert eine CSS-Transition weiter.
* **Fotos verkleinert und quantisiert**: 1,9 MB → 0,33 MB, das spart Dekodier-Speicher.

Wenn es auf dem Stick trotzdem hakt: in `config.js` `flightMs` erhöhen (langsamer = weniger
Pixel pro Frame) und notfalls in `style.css` die Ebene `.layer.rings` auf `display:none`
setzen — dann bewegt sich nur noch der Lichtverlauf.

## Wie die Synchronisation funktioniert

* Die Phase ist `Math.floor(Date.now() / (intervalSec * 1000))` — jedes Gerät rechnet sie
  unabhängig aus der Systemuhr aus. Kein `setInterval`-Zähler ab Seitenaufruf, also kein Drift.
* Geprüft wird alle 150 ms, der Wechsel passiert dadurch auf allen TVs auf die Zehntelsekunde gleich.
* Screen *n* zeigt `slots[(phase * 3 + n - 1) % slots.length]`. Die Slot-Zahl ist nie durch 3
  teilbar (Guard in `plan.js`), darum zeigen nie zwei Screens dasselbe und die Zuordnung
  verschiebt sich mit jedem Durchlauf.
* Fällt das Netz aus, bleibt die zuletzt geladene Karte stehen (localStorage) und unten
  erscheint ein dezenter „Offline"-Hinweis.

## Dateien

```
index.html     Kontrollseite mit allen 3 Live-Vorschauen
screen-1.html  TV 1  — nur ein paar Zeilen, setzt SCREEN_NO und laedt die Skripte
screen-2.html  TV 2
screen-3.html  TV 3
config.js      Takt, Bilder, Supabase-Zugang
plan.js        Rotationslogik (rein, ohne DOM)
plan.test.js   Selbstcheck dieser Logik
app.js         Markup, Daten, Takt, Flug, Rendering
style.css    Design-Tokens der Website, TV-Layout, Kiosk-Regeln
img/         food-*.png = freigestellte Fotos, die fliegen; highlight-*.svg = Platzhalter
_redirects   Netlify-Regeln für /screen-1 … /screen-3
```
