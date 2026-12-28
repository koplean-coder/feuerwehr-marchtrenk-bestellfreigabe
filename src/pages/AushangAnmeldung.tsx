import { useEffect } from 'react';
import { Link } from 'react-router';
import { QRCodeSVG } from 'qrcode.react';
import { Printer, ArrowLeft, Share, SquarePlus, EllipsisVertical, Mail, Smartphone, Download, Apple, Bot, ShieldCheck } from 'lucide-react';
import logo from '@/assets/uploads/ff-marchtrenk-logo.png';
import { PhoneMock, Tap, MockButton, MockField } from '@/components/aushang/PhoneMock';
import { StepCard } from '@/components/aushang/StepCard';

const PORTAL_URL = 'https://portal.feuerwehr-marchtrenk.at';
const PORTAL_HOST = 'portal.feuerwehr-marchtrenk.at';
const REGISTER_URL = `${PORTAL_URL}/registrieren`;

function setMeta(name: string, content: string, attr: 'name' | 'property' = 'name') {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${name}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, name);
    document.head.appendChild(el);
  }
  el.content = content;
}

function Header({ subtitle }: {subtitle: string;}) {
  return (
    <header data-ev-id="ev_d5bf6eab12" className="flex items-start justify-between gap-4 border-b-4 border-primary pb-4">
      <div data-ev-id="ev_ae0a1af32b" className="flex flex-col gap-1">
        <p data-ev-id="ev_2d0fd3a068" className="text-sm font-semibold text-primary">Freiwillige Feuerwehr Marchtrenk</p>
        <h1 data-ev-id="ev_db8c394123" className="text-2xl sm:text-3xl font-bold text-balance leading-tight">{subtitle}</h1>
      </div>
      <img data-ev-id="ev_73924679f6" src={logo} alt="Logo FF Marchtrenk" className="w-16 h-16 sm:w-20 sm:h-20 object-contain shrink-0" />
    </header>);
}

function QrBox({ url, label }: {url: string;label: string;}) {
  return (
    <div data-ev-id="ev_8bb97d0d97" className="flex items-center gap-4 rounded-xl border-2 border-primary/30 bg-primary/5 p-4">
      <QRCodeSVG value={url} size={112} level="M" className="shrink-0 bg-white p-1 rounded" />
      <div data-ev-id="ev_4a43e27172" className="flex flex-col gap-1 min-w-0">
        <span data-ev-id="ev_dcb5a88423" className="text-xs font-medium text-neutral-600">{label}</span>
        <a data-ev-id="ev_5ee94489a0" href={url} className="text-lg sm:text-xl font-bold text-primary break-all leading-tight">{url.replace('https://', '')}</a>
        <span data-ev-id="ev_136e13a4f2" className="text-xs text-neutral-600">Mit der Handy-Kamera scannen oder Adresse im Browser eingeben.</span>
      </div>
    </div>);
}

export default function AushangAnmeldung() {
  useEffect(() => {
    document.title = 'Anleitung: Anmelden & App einrichten | FF Marchtrenk';
    setMeta('description', 'Schritt für Schritt: Im FF-Marchtrenk-Portal registrieren, anmelden und die App am iPhone oder Android-Handy einrichten.');
    setMeta('og:title', 'Anleitung: Anmelden & App einrichten', 'property');
    setMeta('og:description', 'So kommst du ins FF-Marchtrenk-Portal und richtest die App am Handy ein.', 'property');
    setMeta('og:type', 'website', 'property');
    setMeta('og:image', '/og-image.jpeg', 'property');
    setMeta('twitter:card', 'summary_large_image');
    setMeta('twitter:image', '/og-image.jpeg');
    let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) {link = document.createElement('link');link.rel = 'canonical';document.head.appendChild(link);}
    link.href = `${PORTAL_URL}/hilfe/anmeldung`;
  }, []);

  return (
    <div data-ev-id="ev_08e31e217c" className="min-h-screen bg-neutral-100 print:bg-white text-neutral-900">
      <style data-ev-id="ev_b399703002">{'@media print { @page { size: A4; margin: 10mm; } }'}</style>

      {/* Werkzeugleiste – nicht im Druck */}
      <div data-ev-id="ev_152ae15e37" className="print:hidden sticky top-0 z-10 bg-white/95 backdrop-blur border-b border-neutral-200">
        <div data-ev-id="ev_95ffeb8100" className="max-w-[210mm] mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <Link data-ev-id="ev_36eb10eb72" to="/" className="flex items-center gap-1.5 text-sm text-neutral-600 hover:text-primary">
            <ArrowLeft className="w-4 h-4" /> Zum Portal
          </Link>
          <button data-ev-id="ev_55a35ece2f" onClick={() => window.print()} className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-white text-sm font-semibold hover:opacity-90">
            <Printer className="w-4 h-4" /> Drucken / als PDF speichern
          </button>
        </div>
      </div>

      <main data-ev-id="ev_21f499bf42" className="max-w-[210mm] mx-auto p-4 sm:p-6 print:p-0 flex flex-col gap-6 print:gap-0">
        {/* SEITE 1 – Anmelden */}
        <section data-ev-id="ev_8308b88c5f" className="bg-white rounded-2xl shadow-sm print:shadow-none print:rounded-none p-6 sm:p-8 print:p-0 flex flex-col gap-6">
          <Header subtitle="So kommst du ins FF-Portal" />
          <QrBox url={REGISTER_URL} label="Hier geht's zur Registrierung" />

          <div data-ev-id="ev_968e485c9b" className="grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-6">
            <StepCard n={1} title="Seite öffnen" text={<>QR-Code scannen oder <strong data-ev-id="ev_e4e236dada">{PORTAL_HOST}</strong> eingeben.</>}>
              <PhoneMock>
                <div data-ev-id="ev_8fc789908c" className="flex-1 flex flex-col items-center justify-center gap-2">
                  <img data-ev-id="ev_9dad5f5cf3" src={logo} alt="" className="w-10 h-10 object-contain" />
                  <span data-ev-id="ev_608bd7a103" className="font-bold text-[9px]">FF-Portal</span>
                  <MockField label="E-Mail" value="" />
                  <MockButton>Anmelden</MockButton>
                </div>
              </PhoneMock>
            </StepCard>

            <StepCard n={2} title="„Hier registrieren“" text="Beim ersten Mal unten auf „Hier registrieren“ tippen.">
              <PhoneMock>
                <div data-ev-id="ev_5fbbb5c482" className="flex-1 flex flex-col justify-end gap-1.5 items-center">
                  <MockButton>Anmelden</MockButton>
                  <span data-ev-id="ev_429887c6e9" className="text-primary text-[7px]">Passwort vergessen?</span>
                  <span data-ev-id="ev_f0032d2e95" className="text-[7px]">Feuerwehr-Mitglied?</span>
                  <Tap className="px-1"><span data-ev-id="ev_d4727bcbe9" className="text-primary font-semibold text-[8px]">Hier registrieren</span></Tap>
                </div>
              </PhoneMock>
            </StepCard>

            <StepCard n={3} title="Daten eingeben" text={<>Name, deine <strong data-ev-id="ev_e11e5b7be4">@feuerwehr-marchtrenk.at</strong>-Adresse und ein Passwort (mind. 6 Zeichen).</>}>
              <PhoneMock>
                <div data-ev-id="ev_1887d0dafd" className="flex-1 flex flex-col gap-1 justify-center">
                  <MockField label="Name" value="Max Mustermann" />
                  <MockField label="E-Mail" value="max.mustermann@feuerwehr-marchtrenk.at" />
                  <MockField label="Passwort" value="••••••••" />
                  <MockField label="Wiederholen" value="••••••••" />
                  <MockButton tap>Registrieren</MockButton>
                </div>
              </PhoneMock>
            </StepCard>

            <StepCard n={4} title="E-Mail bestätigen" text="Link in der Bestätigungs-E-Mail antippen. Auch den Spam-Ordner prüfen!">
              <PhoneMock url={false}>
                <div data-ev-id="ev_6538257c6b" className="flex-1 flex flex-col gap-1.5 justify-center">
                  <div data-ev-id="ev_fa5fc3edc1" className="flex items-center gap-1 font-semibold"><Mail className="w-3 h-3 text-primary" /> Posteingang</div>
                  <div data-ev-id="ev_352709f0cd" className="rounded border border-neutral-200 p-1.5 flex flex-col gap-1">
                    <span data-ev-id="ev_ab3826cfc5" className="font-semibold">FF-Portal</span>
                    <span data-ev-id="ev_644793a6e5" className="text-neutral-500">Bitte bestätige deine E-Mail-Adresse.</span>
                    <MockButton tap>E-Mail bestätigen</MockButton>
                  </div>
                </div>
              </PhoneMock>
            </StepCard>
          </div>

          <div data-ev-id="ev_e928adf8e7" className="grid sm:grid-cols-2 gap-4">
            <div data-ev-id="ev_54facbcfb4" className="rounded-xl border border-neutral-200 p-4 flex gap-3">
              <ShieldCheck className="w-6 h-6 text-primary shrink-0" />
              <div data-ev-id="ev_c351529615" className="text-sm">
                <p data-ev-id="ev_d9227e6025" className="font-semibold">Danach: anmelden & loslegen</p>
                <p data-ev-id="ev_24366bf6f6" className="text-neutral-600 text-pretty">Mit E-Mail und Passwort anmelden. Du siehst zuerst die Grundfunktionen. Weitere Bereiche schaltet das Kommando passend zu deiner Funktion frei.</p>
              </div>
            </div>
            <div data-ev-id="ev_8d8d0b75d4" className="rounded-xl border border-neutral-200 p-4 flex gap-3">
              <Smartphone className="w-6 h-6 text-primary shrink-0" />
              <div data-ev-id="ev_bd08efe34c" className="text-sm">
                <p data-ev-id="ev_0c7e8389e7" className="font-semibold">Passwort vergessen?</p>
                <p data-ev-id="ev_729fafda51" className="text-neutral-600 text-pretty">Auf der Anmeldeseite „Passwort vergessen?“ antippen. Du bekommst einen Link per E-Mail.</p>
              </div>
            </div>
          </div>
          <p data-ev-id="ev_99b4476942" className="text-xs text-neutral-500 border-t border-neutral-200 pt-3">Fragen oder Probleme? Im Portal über „Problem melden“ oder direkt beim Kommando. · Seite 1/2</p>
        </section>

        {/* SEITE 2 – App am Handy */}
        <section data-ev-id="ev_1304456419" className="bg-white rounded-2xl shadow-sm print:shadow-none print:rounded-none p-6 sm:p-8 print:p-0 flex flex-col gap-6 break-before-page">
          <Header subtitle="Portal als App am Handy einrichten" />
          <div data-ev-id="ev_78a926a620" className="grid sm:grid-cols-[1fr_auto] gap-4 items-center">
            <p data-ev-id="ev_1d234ec26f" className="text-sm text-neutral-700 text-pretty">
              Kein App-Store nötig: Das Portal wird direkt aus dem Browser auf den Startbildschirm gelegt und öffnet sich danach wie eine eigene App, mit Symbol und ohne Adressleiste.
            </p>
            <QrBox url={PORTAL_URL} label="Portal-Link" />
          </div>

          {/* iPhone */}
          <div data-ev-id="ev_994b741305" className="flex flex-col gap-3">
            <h2 data-ev-id="ev_f82e64d3cd" className="flex items-center gap-2 text-lg font-bold"><Apple className="w-5 h-5" /> iPhone / iPad <span data-ev-id="ev_436bf6a57d" className="text-sm font-normal text-neutral-500">(mit Safari)</span></h2>
            <div data-ev-id="ev_59efd61760" className="grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-6">
              <StepCard n={1} title="In Safari öffnen" text={<>{PORTAL_HOST} in <strong data-ev-id="ev_6d98b4993f">Safari</strong> öffnen (nicht in Chrome oder einer anderen App).</>}>
                <PhoneMock>
                  <div data-ev-id="ev_6ef697ed92" className="flex-1 flex items-center justify-center"><img data-ev-id="ev_19b13ee256" src={logo} alt="" className="w-12 h-12 object-contain" /></div>
                  <div data-ev-id="ev_3237bc63d9" className="flex justify-around border-t border-neutral-200 pt-1 text-neutral-400"><span data-ev-id="ev_15e1e9b415">‹</span><span data-ev-id="ev_4f28b4df9a">›</span><Share className="w-3 h-3" /><span data-ev-id="ev_57e5cf9d28">▢</span></div>
                </PhoneMock>
              </StepCard>
              <StepCard n={2} title="Teilen-Symbol antippen" text="Unten in der Leiste (Quadrat mit Pfeil nach oben).">
                <PhoneMock>
                  <div data-ev-id="ev_14768d7bf5" className="flex-1" />
                  <div data-ev-id="ev_51ef7573bf" className="flex justify-around items-center border-t border-neutral-200 pt-1 text-neutral-400"><span data-ev-id="ev_821ee10690">‹</span><span data-ev-id="ev_89061b8c99">›</span><Tap className="p-0.5"><Share className="w-3.5 h-3.5 text-primary" /></Tap><span data-ev-id="ev_0281ac979d">▢</span></div>
                </PhoneMock>
              </StepCard>
              <StepCard n={3} title="„Zum Home-Bildschirm“" text="Im Menü etwas nach unten wischen und antippen.">
                <PhoneMock>
                  <div data-ev-id="ev_3882499fda" className="flex-1 flex flex-col justify-end gap-1">
                    <div data-ev-id="ev_a040160430" className="rounded-lg bg-neutral-100 p-1 flex flex-col gap-1">
                      <span data-ev-id="ev_dfbe144169" className="px-1 py-0.5 bg-white rounded">Kopieren</span>
                      <span data-ev-id="ev_0f1e8754ca" className="px-1 py-0.5 bg-white rounded">Zur Leseliste</span>
                      <Tap className="w-full"><span data-ev-id="ev_be036c8931" className="w-full px-1 py-0.5 bg-white rounded flex items-center justify-between font-semibold">Zum Home-Bildschirm <SquarePlus className="w-3 h-3" /></span></Tap>
                    </div>
                  </div>
                </PhoneMock>
              </StepCard>
              <StepCard n={4} title="„Hinzufügen“ – fertig" text="Oben rechts auf „Hinzufügen“. Das FFM-Portal-Symbol liegt jetzt am Startbildschirm.">
                <PhoneMock url={false}>
                  <div data-ev-id="ev_b8ef27f7ff" className="flex justify-between items-center py-1"><span data-ev-id="ev_8cb6a81423" className="text-neutral-500">Abbrechen</span><Tap className="px-1"><span data-ev-id="ev_e8689d7216" className="font-semibold text-primary">Hinzufügen</span></Tap></div>
                  <div data-ev-id="ev_492e5c93a0" className="flex-1 grid grid-cols-3 gap-2 content-center justify-items-center">
                    {[0, 1, 2, 3].map((i) => <span data-ev-id="ev_81f68a157a" key={i} className="w-6 h-6 rounded-md bg-neutral-200" />)}
                    <span data-ev-id="ev_4bb5fc92c5" className="flex flex-col items-center gap-0.5"><img data-ev-id="ev_c12a570768" src="/icons/icon-192x192.png" alt="" className="w-6 h-6 rounded-md ring-2 ring-primary" /><span data-ev-id="ev_a9c112f4ac" className="text-[5.5px]">FFM-Portal</span></span>
                  </div>
                </PhoneMock>
              </StepCard>
            </div>
          </div>

          {/* Android */}
          <div data-ev-id="ev_2a9d543111" className="flex flex-col gap-3">
            <h2 data-ev-id="ev_177d7ec943" className="flex items-center gap-2 text-lg font-bold"><Bot className="w-5 h-5" /> Android <span data-ev-id="ev_1fe25dc0e6" className="text-sm font-normal text-neutral-500">(mit Chrome)</span></h2>
            <div data-ev-id="ev_07eb513ebf" className="grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-6">
              <StepCard n={1} title="In Chrome öffnen" text={<>{PORTAL_HOST} in <strong data-ev-id="ev_4a8cccda6e">Chrome</strong> öffnen.</>}>
                <PhoneMock>
                  <div data-ev-id="ev_740fea3514" className="flex-1 flex items-center justify-center"><img data-ev-id="ev_3f85857b72" src={logo} alt="" className="w-12 h-12 object-contain" /></div>
                </PhoneMock>
              </StepCard>
              <StepCard n={2} title="Menü ⋮ antippen" text="Die drei Punkte oben rechts neben der Adresse.">
                <PhoneMock url={false}>
                  <div data-ev-id="ev_9df1686d88" className="flex items-center gap-1 mt-1"><span data-ev-id="ev_519ac8318f" className="flex-1 rounded bg-neutral-100 px-1 py-0.5 text-[6.5px] truncate">{PORTAL_HOST}</span><Tap className="p-0.5"><EllipsisVertical className="w-3 h-3 text-primary" /></Tap></div>
                  <div data-ev-id="ev_8ea574831a" className="flex-1" />
                </PhoneMock>
              </StepCard>
              <StepCard n={3} title="„App installieren“" text="Oder „Zum Startbildschirm hinzufügen“, je nach Handy.">
                <PhoneMock url={false}>
                  <div data-ev-id="ev_297c254f42" className="ml-auto mt-1 w-[85%] rounded-lg shadow border border-neutral-200 bg-white p-1 flex flex-col gap-1">
                    <span data-ev-id="ev_24dd8e5850" className="px-1">Neuer Tab</span>
                    <span data-ev-id="ev_4880577fd8" className="px-1">Lesezeichen</span>
                    <Tap className="w-full"><span data-ev-id="ev_83c095f857" className="w-full px-1 py-0.5 flex items-center gap-1 font-semibold"><Download className="w-3 h-3" /> App installieren</span></Tap>
                    <span data-ev-id="ev_3cec4e0828" className="px-1">Einstellungen</span>
                  </div>
                </PhoneMock>
              </StepCard>
              <StepCard n={4} title="„Installieren“ – fertig" text="Bestätigen. Das FFM-Portal-Symbol erscheint am Startbildschirm bzw. in der App-Liste.">
                <PhoneMock url={false}>
                  <div data-ev-id="ev_4c43d52465" className="flex-1 flex flex-col justify-center gap-2">
                    <div data-ev-id="ev_94fd6a2b00" className="rounded-lg border border-neutral-200 p-1.5 flex flex-col gap-1.5 shadow-sm">
                      <span data-ev-id="ev_2eb706bd0c" className="flex items-center gap-1 font-semibold"><img data-ev-id="ev_83db3678af" src="/icons/icon-192x192.png" alt="" className="w-4 h-4 rounded" /> App installieren?</span>
                      <div data-ev-id="ev_694cc0768f" className="flex justify-end gap-2"><span data-ev-id="ev_23a7af33d6" className="text-neutral-500">Abbrechen</span><Tap className="px-1"><span data-ev-id="ev_d413aecc8a" className="font-semibold text-primary">Installieren</span></Tap></div>
                    </div>
                  </div>
                </PhoneMock>
              </StepCard>
            </div>
          </div>

          <div data-ev-id="ev_31e3afa9e6" className="rounded-xl bg-neutral-50 border border-neutral-200 p-4 text-sm flex flex-col gap-1">
            <p data-ev-id="ev_89fa2ef3ba" className="font-semibold">Tipp: Benachrichtigungen erlauben</p>
            <p data-ev-id="ev_682fc4369e" className="text-neutral-600 text-pretty">Fragt das Portal nach Benachrichtigungen, tippe auf „Erlauben“. So bekommst du Aufgaben, Freigaben und Sitzungen direkt aufs Handy. Am iPhone geht das nur in der App vom Startbildschirm (ab iOS 16.4).</p>
          </div>
          <p data-ev-id="ev_df459058ea" className="text-xs text-neutral-500 border-t border-neutral-200 pt-3">{PORTAL_URL} · Online-Version dieser Anleitung: {PORTAL_HOST}/hilfe/anmeldung · Seite 2/2</p>
        </section>
      </main>
    </div>);
}
