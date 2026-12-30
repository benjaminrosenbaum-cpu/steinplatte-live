// Gebietsname -> Kennung in den Dateinamen (auch in Hochladen, App und Gipfel gleich)
export const kennung=n=>n.normalize('NFD').replace(/[^a-z0-9]+/gi,'').toLowerCase();
