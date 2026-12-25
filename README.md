# Wesel in 3D

Begehbarer, humorvoller Nachbau von Wesel als Browserspiel mit Mehrspieler (bis 5) und Prop Hunt. Ladennamen und Logos sind erfunden.

## Online stellen
1. *Settings → General → Change visibility → Public*
2. *Settings → Pages → Deploy from a branch → `main` / `(root)` → Save*
3. Nach etwa einer Minute steht oben der Link zum Spiel.

## Mehrspieler
Spiel öffnen → „Mit Bros spielen“ → „Link teilen“. Wer den Link öffnet, landet im selben Raum. Die Geräte verbinden sich direkt (WebRTC), zum Finden dient der öffentliche PeerJS-Server, zum Verbinden Server von Google (STUN) und PeerJS (TURN). Mitspieler können dabei die IP-Adresse der anderen sehen.

Kartendaten © [OpenStreetMap-Mitwirkende](https://www.openstreetmap.org/copyright), ODbL.
