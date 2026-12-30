# Skikarte live

Live-Skikarte für die Skigebiete in Österreich: erkennt das Gebiet am Standort und zeigt per GPS die aktuelle Piste, Tempo, Blickrichtung und die Abfahrten des Tages. Läuft nach dem ersten Öffnen auch ohne Netz.

Öffnen: https://benjaminrosenbaum-cpu.github.io/steinplatte-live/

Quellen: Pisten und Lifte © OpenStreetMap-Mitwirkende (ODbL). Für die Steinplatte liegt das Winterbild fertig bei, für alle anderen Gebiete berechnet es das Handy selbst (winter.js). Winterbild berechnet aus Luftbildern von basemap.at und der Bayerischen Vermessungsverwaltung (www.geodaten.bayern.de), beide CC BY 4.0, bearbeitet, sowie Mapzen Terrain Tiles (Austria terrain data © offene Daten Österreichs – Digitales Geländemodell (DGM) Österreich; Europe terrain data produced using Copernicus data and information funded by the European Union – EU-DEM layers; SRTM and GMTED2010 courtesy of the U.S. Geological Survey). Wetter: MET Norway (CC BY 4.0), für Tage zusammengefasst. Kartenbibliothek: Leaflet (BSD-2-Clause).

Liftstatus: `.github/workflows/liftstatus.yml` liest tagsüber etwa alle 30 Minuten die öffentlichen Statusseiten der Bergbahnen (`werkzeug/liftstatus.mjs`, hält sich an robots.txt) und legt das Ergebnis im Zweig `liftstatus` ab. Die Angaben gehören den jeweiligen Bergbahnen; Quelle und Link stehen in jeder Datei.
