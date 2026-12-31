/** Ordnet einen Bedarfseintrag anhand seines Namens dem passenden Bereich zu. */
const AUFBAU = /biertisch|schneegatter|alusteher|scherengitter|blinkleuchte|fahrverbot|müllständer|muellstaender|kabel|verteiler|schuko|gasflasch|absperr|steher|gitter|leiter|werkzeug|zelt|bauhof|leih/;
const GETRAENKE = /bier|spritzer|cola|eistee|almdudler|mezzomix|fruchtetee|früchtetee|getränk|getraenk|wasser|saft|limo|sekt|wein|kaffee|tee|gläser|glaeser|flasche/;
const SPEISEN = /bratwürstel|würstel|wuerstel|kraut|brot|öl|oel|pappteller|serviette|holzgabel|besteck|gabel|teller|becher|geschirr|senf|ketchup|salat|käse|kaese|semmel|grill/;

export function bereichFuerBedarf(
  what: string,
  bereiche: { id: string; name: string }[],
): string | null {
  const w = what.toLowerCase();
  const finde = (muster: RegExp) => bereiche.find((b) => muster.test(b.name.toLowerCase()))?.id ?? null;
  if (AUFBAU.test(w)) return finde(/aufbau|sicherheit|leih|bauhof/) ?? finde(/aufbau|sicherheit/);
  if (GETRAENKE.test(w)) return finde(/getränk|getraenk/);
  if (SPEISEN.test(w)) return finde(/speisen|essen|küche|kueche/);
  return null;
}
