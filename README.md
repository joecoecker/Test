# Wesel in 3D

Begehbarer, humorvoller Nachbau von Wesel als Browserspiel mit Mehrspieler (bis 5) und Prop Hunt. Ladennamen und Logos sind erfunden.

## Online stellen
1. *Settings → General → Change visibility → Public*
2. *Settings → Pages → Deploy from a branch → `main` / `(root)` → Save*
3. Nach etwa einer Minute steht oben der Link zum Spiel.

## Mehrspieler
Spiel öffnen → „Mit Bros spielen“ → „Link teilen“. Wer den Link öffnet, landet im selben Raum. Alle treffen sich über öffentliche MQTT-Vermittler (ThingsBoard TBMQ, HiveMQ, EMQX); darüber laufen Spielername und Spielstand. Auch Chat und Flüstern laufen unverschlüsselt darüber, also nichts Privates schreiben. Klappt eine direkte Verbindung (WebRTC), wird sie genutzt; Mitspieler können dabei die IP-Adresse der anderen sehen. `netztest.html` prüft die Verbindung.

Kartendaten © [OpenStreetMap-Mitwirkende](https://www.openstreetmap.org/copyright), ODbL.

## Sprachchat

Das Mikrofon ist aus, bis du es im Spiel einschaltest. Die Sprache geht mit dem Raumcode verschlüsselt an die anderen im selben Raum, direkt oder über einen öffentlichen Vermittler. Wer den Raumcode kennt, kann mithören. Es wird nichts gespeichert.
