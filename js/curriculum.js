// Teljes 14. modul (Szállítási réteg) és 15. modul (Alkalmazási réteg) tananyag és játékadatbázis
// 2 x 45 perces dolgozatfelkészítő felépítés: 12 pálya (6 + 5 + Nagy Dolgozat-Szimulátor)

window.CURRICULUM = {
  meta: {
    title: "NetQuest: 14–15. Modul Dolgozatfelkészítő",
    subtitle: "Szállítási & Alkalmazási réteg — 2×45 perces interaktív ismétlés",
    totalStages: 12,
    maxEstimatedMinutes: 90
  },

  modules: [
    {
      id: "m14",
      title: "1. óra — 14. Modul: A szállítási réteg",
      subtitle: "TCP, UDP, fejlécek, portszámok, socket, 3-utas kézfogás, flag-ek",
      badge: "🚚 Szállítási Mester",
      color: "#38bdf8"
    },
    {
      id: "m15",
      title: "2. óra — 15. Modul: Az alkalmazási réteg",
      subtitle: "OSI 5–7. réteg, Kliens-Szerver & P2P, HTTP/E-mail, DNS, DHCP, FTP/SMB",
      badge: "🌐 Alkalmazási Guru",
      color: "#a855f7"
    },
    {
      id: "exam",
      title: "Végső Kihívás — Dolgozat-Szimulátor",
      subtitle: "25 kérdéses vegyes felmérő az egész anyagból azonnali értékeléssel",
      badge: "🏆 Dolgozat Bajnok",
      color: "#f59e0b"
    }
  ],

  stages: [
    // =========================================================================
    // 1. PÁLYA — 14.1 A szállítási réteg szerepe
    // =========================================================================
    {
      id: "m14_1",
      moduleId: "m14",
      number: 1,
      code: "14.1",
      title: "A szállítási réteg szerepe",
      subtitle: "Logikai kapcsolat, 5 fő feladat, multiplexelés",
      icon: "📡",
      estMinutes: 7,
      studyCards: [
        {
          tag: "14.1 Hol helyezkedik el?",
          title: "Alkalmazások között — NEM gépek között!",
          body: [
            "A <b>szállítási réteg</b> (OSI 4. réteg) <b>alkalmazások között</b> teremt logikai kapcsolatot, nem gépek között.",
            "Az <b>IP</b> (hálózati réteg) csak a csomagok szerkezetével, címzésével és útválasztásával foglalkozik — a kézbesítés módját <b>nem</b> határozza meg.",
            "A szállítási rétegnek <b>nincs tudomása</b> róla: milyen típusú a célgép, milyen médiumon utazik az adat, milyen útvonalon megy, mekkora a torlódás vagy mekkora a hálózat."
          ],
          tip: "Dolgozat-csapda: Ha egy kérdés útválasztásról vagy fizikai médiumról kérdez, az NEM a szállítási réteg dolga!"
        },
        {
          tag: "14.1 Az 5 fő feladat",
          title: "Mit csinál pontosan a szállítási réteg?",
          body: [
            "<b>1. Beszélgetések (conversation) követése:</b> Külön-külön követi az egyszerre futó appokat (pl. 2 böngészőfül, e-mail, chat, videóhívás).",
            "<b>2. Szegmentálás és újraépítés:</b> Kezelhető darabokra bontja az adatot (TCP: <b>szegmens</b>, UDP: <b>datagram</b>), a vevő pedig visszaállítja.",
            "<b>3. Fejléc hozzáadása:</b> Bináris fejléc (sorrend, portok, hibaellenőrzés / <b>checksum</b>).",
            "<b>4. Alkalmazások azonosítása:</b> <b>Portszámokkal</b> (pl. e-mail → 110 POP3, weboldal → 80, internetes chat → 531).",
            "<b>5. Multiplexelés:</b> Több beszélgetés darabjai váltakozva (<b>interleaved</b>) haladnak ugyanazon a hálózaton. Plusz előny: ha egy darab sérül, elég csak azt újraküldeni!"
          ],
          tip: "Két protokoll tartozik ide: TCP (megbízható, teljes funkcionalitású) és UDP (egyszerű, gyors, kis többletterhelésű)."
        }
      ],
      rounds: [
        {
          type: "sorter",
          title: "Csomag-Válogató Árkád",
          instruction: "Döntsd el minden állításról, hova tartozik!",
          buckets: [
            { id: "transport", label: "Szállítási réteg", icon: "📦", color: "#38bdf8" },
            { id: "ip", label: "IP (Hálózati)", icon: "🗺️", color: "#f59e0b" },
            { id: "unknown", label: "Nem tudja a sz. réteg", icon: "🙈", color: "#f43f5e" }
          ],
          items: [
            { text: "Alkalmazások között teremt logikai kapcsolatot", answer: "transport", explain: "A szállítási réteg mindig alkalmazás–alkalmazás kapcsolatot hoz létre." },
            { text: "Csomagok címzése és útválasztása", answer: "ip", explain: "A logikai (IP) címzés és az útválasztás az IP feladata." },
            { text: "Milyen típusú fizikai médiumon (réz, optika, Wi-Fi) utazik az adat", answer: "unknown", explain: "A szállítási rétegnek nincs tudomása a fizikai médiumról." },
            { text: "Adatok darabolása szegmensekre és újraépítése", answer: "transport", explain: "Ez a szegmentálás és újraépítés feladata." },
            { text: "Mekkora a torlódás egy adott hálózati kapcsolaton", answer: "unknown", explain: "A szállítási réteg nem látja a köztes hálózati kapcsolatok torlódását." },
            { text: "Alkalmazások azonosítása portszámokkal (pl. 80, 110, 531)", answer: "transport", explain: "A portszámok azonosítják a konkrét alkalmazásokat a gépen." },
            { text: "Csomagok szerkezetének meghatározása a hálózati rétegben", answer: "ip", explain: "Az IP a csomagok szerkezetével, címzésével és útválasztásával foglalkozik." },
            { text: "Több beszélgetés darabjainak váltakozó (interleaved) továbbítása", answer: "transport", explain: "Ez a multiplexelés — így egy videó nem foglalja le a teljes sávszélességet." },
            { text: "Milyen típusú a célgép (PC, telefon, szerver)", answer: "unknown", explain: "A szállítási rétegnek nincs tudomása a célgép típusáról." },
            { text: "Egyidejű beszélgetések (conversation) külön-külön követése", answer: "transport", explain: "Pl. egyszerre futó böngészőfülek, chat és videóhívás elkülönítése." },
            { text: "Milyen konkrét útvonalon halad át az adat az interneten", answer: "unknown", explain: "Az útvonalválasztás a hálózati réteg (IP) dolga, a szállítási réteg nem tud róla." },
            { text: "Hibaellenőrző összeg (checksum) a szegmensben", answer: "transport", explain: "A fejlécben lévő checksum mutatja meg, megsérült-e az adat átvitel közben." }
          ]
        },
        {
          type: "quiz",
          title: "Villám-Ellenőrzés (14.1)",
          questions: [
            {
              q: "Mi az adatdarab (PDU) pontos neve TCP és UDP esetén?",
              options: ["TCP: csomag, UDP: keret", "TCP: szegmens, UDP: datagram", "TCP: datagram, UDP: szegmens", "Mindkettőnél bitfolyam"],
              correct: 1,
              explain: "TCP esetén szegmens, UDP esetén datagram a darabok neve."
            },
            {
              q: "Mi a multiplexelés KÉT nagy előnye a szegmentálással együtt?",
              options: [
                "Titkosítja az adatokat és IP-címet ad nekik",
                "Több beszélgetés haladhat egyszerre, és hiba esetén csak a sérült darabot kell újraküldeni",
                "Megszünteti a portszámok szükségességét",
                "Növeli a fizikai kábel sebességét"
              ],
              correct: 1,
              explain: "A váltakozó (interleaved) küldés megakadályozza, hogy egy streaming elvigye a teljes sávszélességet, és hiba esetén csak a sérült darab megy újra."
            },
            {
              q: "Melyik állítás IGAZ az IP protokollra a kézbesítés módjával kapcsolatban?",
              options: [
                "Az IP garantálja a sorrendhelyes kézbesítést",
                "Az IP a kézbesítés módját NEM határozza meg",
                "Az IP portszámokat használ",
                "Az IP létrehozza a 3-utas kézfogást"
              ],
              correct: 1,
              explain: "Az IP csak a csomagok szerkezetével, címzésével és útválasztásával foglalkozik, a kézbesítés módját nem határozza meg."
            },
            {
              q: "A tananyag ábrája szerint melyik portszám tartozik a weboldalhoz, az e-mailhez (POP3) és az internetes chathez?",
              options: ["Web: 80, E-mail: 110, Chat: 531", "Web: 21, E-mail: 80, Chat: 443", "Web: 53, E-mail: 25, Chat: 69", "Web: 110, E-mail: 531, Chat: 80"],
              correct: 0,
              explain: "A 14.1 jegyzet példája: e-mail → 110 (POP3), weboldal → 80, internetes chat → 531."
            }
          ]
        }
      ]
    },

    // =========================================================================
    // 2. PÁLYA — 14.2 & 14.3 TCP vs. UDP Párbaj Aréna
    // =========================================================================
    {
      id: "m14_2",
      moduleId: "m14",
      number: 2,
      code: "14.2–14.3",
      title: "TCP vs. UDP Párbaj",
      subtitle: "Szolgáltatások, stateful vs stateless, alkalmazások",
      icon: "⚔️",
      estMinutes: 8,
      studyCards: [
        {
          tag: "14.2 TCP — A megbízható óriás",
          title: "A TCP 4 szolgáltatása (RFC 793)",
          body: [
            "<b>1. Munkamenet felépítése:</b> Kapcsolatorientált — küldés előtt megegyeznek, mennyi adat mehet egyszerre.",
            "<b>2. Megbízható kézbesítés:</b> Sérült vagy elveszett szegmensek újraküldése.",
            "<b>3. Sorrendhelyes kézbesítés:</b> A számozott szegmenseket a helyes sorrendbe rakja vissza.",
            "<b>4. Forgalomszabályozás (flow control):</b> Ha a vevő túlterhelt, kéri a küldőt, hogy lassítson.",
            "A TCP <b>állapottartó (stateful)</b>! Tipikus TCP appok: <b>HTTP/HTTPS, FTP, SMTP, POP3, IMAP, SSH, Telnet, adatbázisok</b> (pl. netbank)."
          ],
          tip: "Ha egyetlen hibás adat is komoly gond (pl. netbanki utalás), mindig TCP-t használunk!"
        },
        {
          tag: "14.3 UDP — A villámgyors futár",
          title: "Best effort („legjobb szándékú”), kapcsolat nélküli",
          body: [
            "Az UDP is szegmentál és újraépít, DE <b>nincs megbízhatóság és forgalomszabályozás</b>!",
            "Amit <b>NEM</b> csinál: érkezési sorrendben rakja össze; elveszett darabokat <b>nem küldi újra</b>; <b>kapcsolat nélküli</b> (connectionless); nem kap tájékoztatást a vevő erőforrásairól; <b>állapotmentes (stateless)</b>.",
            "Ha megbízhatóság kell, az <b>alkalmazásnak</b> kell megoldania!",
            "<b>3 UDP kategória:</b><br>• Élő videó/multimédia (tűri a vesztést, nem tűri a késést): <b>VoIP, élő streaming</b><br>• Egyszerű kérés-válasz: <b>DNS, DHCP</b><br>• App kezeli a megbízhatóságot: <b>SNMP, TFTP</b>"
          ],
          tip: "Figyelem: a DNS főleg UDP-t használ, de TCP-t is tud (port 53)!"
        }
      ],
      rounds: [
        {
          type: "duel",
          title: "TCP vs. UDP Villámpárbaj",
          instruction: "Csapj rá gyorsan: TCP, UDP vagy Mindkettő!",
          choices: [
            { id: "tcp", label: "TCP", color: "#38bdf8", icon: "🛡️" },
            { id: "udp", label: "UDP", color: "#f97316", icon: "⚡" },
            { id: "both", label: "Mindkettő", color: "#a855f7", icon: "🔀" }
          ],
          items: [
            { text: "Állapottartó (stateful) működés", answer: "tcp", explain: "A TCP nyilvántartja, mit küldött el és mire kapott nyugtát." },
            { text: "Best effort („legjobb szándékú”) kézbesítés", answer: "udp", explain: "Az UDP könnyű, legjobb szándékú protokoll." },
            { text: "Forgalomszabályozás (flow control)", answer: "tcp", explain: "Ha a vevő túlterhelt, a TCP lassítja a küldőt." },
            { text: "VoIP (internetes hanghívás) és élő streaming", answer: "udp", explain: "Tűri a kisebb adatvesztést, de nem tűri a késleltetést." },
            { text: "HTTP / HTTPS és netbanki tranzakciók", answer: "tcp", explain: "Minden adatnak hiánytalanul, eredeti állapotban kell megérkeznie." },
            { text: "Kapcsolat nélküli (connectionless), állapotmentes (stateless)", answer: "udp", explain: "Nincs előzetes munkamenet-felépítés." },
            { text: "Fejléc mérete: 20 bájt (160 bit)", answer: "tcp", explain: "A TCP fejléc 10 mező, 20 bájt (opciók nélkül)." },
            { text: "Fejléc mérete: 8 bájt (64 bit)", answer: "udp", explain: "Az UDP fejléc mindössze 4 mező, 8 bájt." },
            { text: "DHCP (dinamikus IP-kiosztás)", answer: "udp", explain: "Egyszerű kérés-válasz típusú UDP alkalmazás (port 67/68)." },
            { text: "TFTP és SNMP", answer: "udp", explain: "Itt maga az alkalmazás kezeli a megbízhatóságot, nincs szükség TCP-re." },
            { text: "SSH, Telnet, FTP, SMTP, POP3, IMAP", answer: "tcp", explain: "Mind megbízható kézbesítést igénylő TCP-alkalmazások." },
            { text: "DNS (53-as port)", answer: "both", explain: "A DNS egyszerű kéréseknél UDP 53-at, nagyobb/zónaátviteleknél TCP 53-at is használ!" },
            { text: "Használ forrás- és célportszámot, valamint ellenőrző összeget", answer: "both", explain: "Mind a TCP, mind az UDP fejlécében van forrásport, célport és checksum!" },
            { text: "Az elveszett szegmenseket NEM küldi újra", answer: "udp", explain: "Az UDP érkezési sorrendben állítja össze az adatot, és nem ismétel." },
            { text: "Részletes leírása az RFC 793 szabványban található", answer: "tcp", explain: "A jegyzet kiemeli: a TCP részletes leírása az RFC 793." },
            { text: "Szegmentálást és újraépítést végez", answer: "both", explain: "Mindkét protokoll szegmentál és újraépít (csak az UDP megbízhatóság nélkül)." }
          ]
        },
        {
          type: "quiz",
          title: "Szituációs Döntések",
          questions: [
            {
              q: "Miért jó a forgalomszabályozás (flow control) a TCP-ben?",
              options: [
                "Mert így nincs szükség portszámokra",
                "Mert ha a vevő túlterhelt, kéri a küldőt hogy lassítson — elkerülve a felesleges újraküldést",
                "Mert gyorsabbá teszi a VoIP hívásokat",
                "Mert 8 bájtra csökkenti a fejlécet"
              ],
              correct: 1,
              explain: "A vevő memóriája és kapacitása korlátos; a flow control megakadályozza a túlterhelést és a felesleges újraküldéseket."
            },
            {
              q: "Ha egy UDP-t használó programnál mégis szükség van megbízhatóságra, ki oldja azt meg?",
              options: ["Az IP protokoll", "Az alkalmazás maga", "A hálózati kártya", "A DNS szerver"],
              correct: 1,
              explain: "UDP esetén ha megbízhatóság kell, azt magának az alkalmazásnak kell megoldania (pl. TFTP, SNMP)."
            },
            {
              q: "Hogyan rakja össze az UDP a beérkező datagramokat?",
              options: [
                "A Sorszám (Sequence Number) mező alapján",
                "Egyszerűen érkezési sorrendben",
                "ABC sorrendben",
                "Háromutas kézfogással egyeztetve"
              ],
              correct: 1,
              explain: "Az UDP fejlécében nincs sorszám mező — egyszerűen érkezési sorrendben adja át az adatot."
            }
          ]
        }
      ]
    },

    // =========================================================================
    // 3. PÁLYA — 14.2 & 14.3 Fejléc-Építő Mérnök
    // =========================================================================
    {
      id: "m14_3",
      moduleId: "m14",
      number: 3,
      code: "14.2–14.3",
      title: "Fejléc-Építő Mérnök",
      subtitle: "TCP 10 mező (20 B) & UDP 4 mező (8 B) bitre pontosan",
      icon: "🧱",
      estMinutes: 8,
      studyCards: [
        {
          tag: "2.2–2.3 A TCP fejléc (20 bájt = 160 bit)",
          title: "10 mező, soronként 32 bit (4 bájt)",
          diagram: "tcp_header",
          body: [
            "<b>1. sor:</b> Forrásport (16 bit) + Célport (16 bit)",
            "<b>2. sor:</b> Sorszám / Sequence Number (32 bit) — adat összerakása (sorrend)",
            "<b>3. sor:</b> Visszaigazolási szám / Ack Number (32 bit) — <b>következő várt bájt</b>",
            "<b>4. sor:</b> Fejléchossz / data offset (4 bit) + Fenntartott / Reserved (6 bit) + Vezérlő bitek / Flags (6 bit) + Ablakméret / Window Size (16 bit)",
            "<b>5. sor:</b> Ellenőrző összeg / Checksum (16 bit) + Sürgősségi mutató / Urgent (16 bit)",
            "<i>Összesen: 16+16+32+32+(4+6+6)+16+16+16 = <b>160 bit = 20 bájt</b> (+ változó Opciók, pl. MSS, SACK).</i>"
          ],
          tip: "Jegyezd meg a 4. sor bontását: 4 + 6 + 6 + 16 = 32 bit!"
        },
        {
          tag: "3.2 Az UDP fejléc (8 bájt = 64 bit)",
          title: "Mindössze 4 mező, mindegyik 16 bit!",
          diagram: "udp_header",
          body: [
            "<b>1. sor:</b> Forrásport (16 bit) + Célport (16 bit)",
            "<b>2. sor:</b> Hossz / Length (16 bit) + Ellenőrző összeg / Checksum (16 bit)",
            "<i>Összesen: 4 × 16 = <b>64 bit = 8 bájt</b> — két és félszer kisebb többletterhelés, mint a TCP!</i>"
          ],
          tip: "Az UDP-ben NINCS sorszám, NINCS nyugtaszám, NINCS ablakméret és NINCS vezérlő bit!"
        }
      ],
      rounds: [
        {
          type: "header_builder",
          title: "TCP Fejléc Összerakó (160 bit = 20 B)",
          instruction: "Építsd fel a 10 mezős TCP fejlécet felülről lefelé, balról jobbra! Koppints a következő mezőre!",
          totalBits: 160,
          slots: [
            { id: "src", label: "Forrásport", bits: 16, row: 1, span: 16 },
            { id: "dst", label: "Célport", bits: 16, row: 1, span: 16 },
            { id: "seq", label: "Sorszám (SEQ)", bits: 32, row: 2, span: 32 },
            { id: "ack", label: "Visszaigazolási szám (ACK)", bits: 32, row: 3, span: 32 },
            { id: "hlen", label: "Fejléchossz", bits: 4, row: 4, span: 6 },
            { id: "res", label: "Fenntartott", bits: 6, row: 4, span: 6 },
            { id: "flags", label: "Vezérlő bitek", bits: 6, row: 4, span: 8 },
            { id: "win", label: "Ablakméret", bits: 16, row: 4, span: 12 },
            { id: "chk", label: "Ellenőrző összeg", bits: 16, row: 5, span: 16 },
            { id: "urg", label: "Sürgősségi mutató", bits: 16, row: 5, span: 16 }
          ]
        },
        {
          type: "header_builder",
          title: "UDP Fejléc Összerakó (64 bit = 8 B)",
          instruction: "Most építsd meg a 4 mezős UDP fejlécet!",
          totalBits: 64,
          slots: [
            { id: "u_src", label: "Forrásport", bits: 16, row: 1, span: 16 },
            { id: "u_dst", label: "Célport", bits: 16, row: 1, span: 16 },
            { id: "u_len", label: "Hossz (Length)", bits: 16, row: 2, span: 16 },
            { id: "u_chk", label: "Ellenőrző összeg", bits: 16, row: 2, span: 16 }
          ]
        },
        {
          type: "match_pairs",
          title: "Fejlécmezők Szerepe & Bithossza",
          instruction: "Párosítsd a mezőt a pontos jelentésével vagy méretével!",
          pairs: [
            { left: "Sorszám (Sequence Number)", right: "32 bit — adat sorrendbe rakása" },
            { left: "Visszaigazolási szám (ACK)", right: "32 bit — következő várt bájt" },
            { left: "Fejléchossz (data offset)", right: "4 bit — a TCP fejléc hossza" },
            { left: "Fenntartott (Reserved)", right: "6 bit — későbbi használatra" },
            { left: "Vezérlő bitek (Flags)", right: "6 bit — szegmens célja/funkciója" },
            { left: "Ablakméret (Window Size)", right: "16 bit — egyszerre fogadható bájtok" },
            { left: "Sürgősségi mutató (Urgent)", right: "16 bit — jelzi, ha az adat sürgős" },
            { left: "UDP Hossz (Length)", right: "16 bit — a datagram hossza" }
          ]
        }
      ]
    },

    // =========================================================================
    // 4. PÁLYA — 14.4 Portszámok, IANA, Socket & netstat
    // =========================================================================
    {
      id: "m14_4",
      moduleId: "m14",
      number: 4,
      code: "14.4",
      title: "Portvadász & netstat",
      subtitle: "14 kötelező port, IANA tartományok, Socket pair, netstat",
      icon: "🎯",
      estMinutes: 10,
      studyCards: [
        {
          tag: "5.1–5.3 Portok, Socket és IANA",
          title: "Hogyan különíti el a gép a párhuzamos kapcsolatokat?",
          body: [
            "<b>Forrásport:</b> a kliens dinamikusan generálja („visszaküldési cím”). <b>Célport:</b> a szerveren futó szolgáltatás (pl. 80 = web).",
            "<b>Socket</b> = IP-cím + portszám (pl. <code>192.168.1.5:1099</code>).<br><b>Socket pair</b> = kliens socket + szerver socket együtt → így különbözteti meg a több párhuzamos folyamatot!",
            "<b>IANA portcsoportok (2¹⁶ = 65 536 érték):</b><br>• <b>Well-known (közismert):</b> <code>0 – 1 023</code><br>• <b>Registered (regisztrált):</b> <code>1 024 – 49 151</code> (pl. Cisco RADIUS: 1812)<br>• <b>Private / dynamic („ephemeral”):</b> <code>49 152 – 65 535</code>"
          ],
          tip: "A netstat parancs listázza az aktív TCP-kapcsolatokat — váratlan ESTABLISHED kapcsolat biztonsági kockázatot jelezhet!"
        },
        {
          tag: "5.4 Kötelező 14 közismert port (TANULD MEG!)",
          title: "Port-Puskázó a játék előtt",
          diagram: "ports_table",
          body: [
            "<b>FTP adat:</b> 20 (TCP) • <b>FTP vezérlés:</b> 21 (TCP) • <b>SSH:</b> 22 (TCP) • <b>Telnet:</b> 23 (TCP)",
            "<b>SMTP:</b> 25 (TCP) • <b>DNS:</b> 53 (UDP, TCP) • <b>DHCP szerver:</b> 67 (UDP) • <b>DHCP kliens:</b> 68 (UDP)",
            "<b>TFTP:</b> 69 (UDP) • <b>HTTP:</b> 80 (TCP) • <b>POP3:</b> 110 (TCP) • <b>IMAP:</b> 143 (TCP)",
            "<b>SNMP:</b> 161 (UDP) • <b>HTTPS:</b> 443 (TCP)"
          ],
          tip: "Jegyezd meg a 4 tisztán UDP portot ebből a 14-ből: 67, 68 (DHCP), 69 (TFTP), 161 (SNMP) — és az 53 (DNS) mindkettő!"
        }
      ],
      rounds: [
        {
          type: "sorter",
          title: "IANA Porttartomány-Radar",
          instruction: "Melyik IANA portcsoportba tartozik az adott portszám?",
          buckets: [
            { id: "well", label: "Well-known (0–1023)", icon: "🏛️", color: "#38bdf8" },
            { id: "reg", label: "Registered (1024–49151)", icon: "📋", color: "#a855f7" },
            { id: "dyn", label: "Dynamic (49152–65535)", icon: "🎲", color: "#10b981" }
          ],
          items: [
            { text: "Port 443 (HTTPS)", answer: "well", explain: "0 és 1023 közé esik → Well-known (közismert)." },
            { text: "Port 1812 (Cisco RADIUS hitelesítés)", answer: "reg", explain: "1024–49151 közé esik → Registered (a jegyzet példája!)." },
            { text: "Port 49 152 (kliens forrásport)", answer: "dyn", explain: "49 152-től 65 535-ig tart a Private/dynamic („ephemeral”) tartomány." },
            { text: "Port 1 023", answer: "well", explain: "Az 1023 még a Well-known (0–1023) felső határa!" },
            { text: "Port 1 024", answer: "reg", explain: "Az 1024 a Registered tartomány első portja." },
            { text: "Port 65 535", answer: "dyn", explain: "2¹⁶ = 65 536 érték (0-tól 65 535-ig), ez a legmagasabb dinamikus port." },
            { text: "Port 49 151", answer: "reg", explain: "A 49 151 még a Registered (1024–49151) felső határa!" },
            { text: "Port 22 (SSH)", answer: "well", explain: "A 22-es közismert (Well-known) port." },
            { text: "Port 51 152 (kliens e-mail forrásport)", answer: "dyn", explain: "49 152 felett van → dinamikus (ephemeral) port." }
          ]
        },
        {
          type: "match_pairs",
          title: "Kötelező Portok — 1. kör (20–69)",
          instruction: "Párosítsd a szolgáltatást a pontos portszámával és protokolljával!",
          pairs: [
            { left: "FTP – adat", right: "20 (TCP)" },
            { left: "FTP – vezérlés", right: "21 (TCP)" },
            { left: "SSH (Secure Shell)", right: "22 (TCP)" },
            { left: "Telnet", right: "23 (TCP)" },
            { left: "SMTP (levélküldés)", right: "25 (TCP)" },
            { left: "DNS", right: "53 (UDP, TCP)" },
            { left: "DHCP – szerver / kliens", right: "67 / 68 (UDP)" },
            { left: "TFTP", right: "69 (UDP)" }
          ]
        },
        {
          type: "match_pairs",
          title: "Kötelező Portok — 2. kör (80–443)",
          instruction: "Párosítsd a maradék 6 közismert portot!",
          pairs: [
            { left: "HTTP (web)", right: "80 (TCP)" },
            { left: "POP3 (levélletöltés)", right: "110 (TCP)" },
            { left: "IMAP (szinkr. levelezés)", right: "143 (TCP)" },
            { left: "SNMP (hálózatfelügyelet)", right: "161 (UDP)" },
            { left: "HTTPS (titkosított web)", right: "443 (TCP)" },
            { left: "Cisco RADIUS (regisztrált)", right: "1812 (UDP)" }
          ]
        },
        {
          type: "quiz",
          title: "Socket Pair & netstat Nyomozó",
          questions: [
            {
              q: "Miből áll pontosan egy „Socket”?",
              options: ["MAC-cím + IP-cím", "IP-cím + portszám (pl. 192.168.1.5:1099)", "Forrásport + célport", "IP-cím + alhálózati maszk"],
              correct: 1,
              explain: "Socket = IP-cím + portszám. A kliens és a szerver socketje együtt a Socket pair."
            },
            {
              q: "Egy kliens (192.168.1.5) egyszerre nyit FTP és Web kapcsolatot a 192.168.1.7 szerverhez. Melyik a helyes Web cél socket?",
              options: ["192.168.1.7:21", "192.168.1.7:80", "192.168.1.5:80", "192.168.1.5:1099"],
              correct: 1,
              explain: "A szerver IP-je (192.168.1.7) + a HTTP portja (80) alkotja a cél socketet."
            },
            {
              q: "Mire használjuk Windows parancssorban a `netstat` parancsot a tananyag szerint?",
              terminal: "C:\\> netstat\nProto  Local Address       Foreign Address        State\nTCP    192.168.1.124:3166  www.cisco.com:http     ESTABLISHED",
              options: [
                "IP-címek automatikus kiosztására",
                "Az aktív TCP-kapcsolatok listázására (váratlan kapcsolatok / biztonsági kockázat felderítésére)",
                "DNS rekordok törlésére",
                "A TCP fejléc méretének csökkentésére"
              ],
              correct: 1,
              explain: "A netstat listázza az aktív kapcsolatokat; a váratlan TCP-kapcsolatok biztonsági kockázatot jelezhetnek."
            },
            {
              q: "Hány különböző portszám létezik összesen a 16 bites portmező miatt?",
              options: ["1 024", "32 768", "65 536 (2¹⁶)", "49 152"],
              correct: 2,
              explain: "Mivel a portszám 16 bites, 2¹⁶ = 65 536 érték létezik (0-tól 65 535-ig)."
            }
          ]
        }
      ]
    },

    // =========================================================================
    // 5. PÁLYA — 14.5 & 14.7 Kézfogás, Lezárás, Flag-ek & Portcsere
    // =========================================================================
    {
      id: "m14_5",
      moduleId: "m14",
      number: 5,
      code: "14.5 & 14.7",
      title: "Kézfogás & Flag-Labor",
      subtitle: "3-utas kézfogás, 4-lépéses lezárás, vezérlő bitek, portcsere",
      icon: "🤝",
      estMinutes: 9,
      studyCards: [
        {
          tag: "6.2–6.4 TCP Kapcsolatfelépítés és Lezárás",
          title: "3 lépés az indítás, 4 lépés a lezárás!",
          body: [
            "<b>Háromutas kézfogás (Three-Way Handshake):</b><br>1. Kliens → Szerver: <b>SYN</b><br>2. Szerver → Kliens: <b>SYN + ACK</b><br>3. Kliens → Szerver: <b>ACK</b>",
            "<b>3 funkciója:</b> (1) célgép jelen van-e, (2) fut-e aktív szolgáltatás a célporton, (3) jelzi a munkamenet-igényt. Közben megegyeznek az <b>ablakméretről</b>! A TCP <b>full-duplex</b> (két egyirányú munkamenet).",
            "<b>Kapcsolat lezárása (4 lépés):</b> Mindkét irányt külön kell lezárni (bármelyik fél indíthatja): <b>FIN →</b>, <b>← ACK</b>, <b>← FIN</b>, <b>ACK →</b>."
          ],
          tip: "Azért 4 lépés a lezárás, mert a TCP két egyirányú munkamenetből áll — mindkettőhöz kell egy FIN + ACK (kétutas kézfogás irányonként)!"
        },
        {
          tag: "6.3 Vezérlő bitek (Flag-ek) & 14.7 Portcsere",
          title: "A 6 vezérlő bit és a válaszportok tükörképe",
          body: [
            "• <b>SYN</b> (Synchronize): kapcsolatfelépítés, sorszámok szinkronizálása<br>• <b>ACK</b> (Acknowledgment): visszaigazolási szám érvényes<br>• <b>FIN</b> (Finish): nincs több adat, kapcsolat lezárása<br>• <b>RST</b> (Reset): kapcsolat azonnali megszakítása, visszaállítása<br>• <b>PSH</b> (Push): adatot azonnal át kell adni az alkalmazásnak<br>• <b>URG</b> (Urgent): sürgősségi mutató érvényes",
            "<b>Portcsere (TCP és UDP esetén is!):</b> Ha a kliens küld: <code>Forrás: 49152 → Cél: 53</code>, akkor a szerver válaszában <b>felcserélődik</b>: <code>Forrás: 53 → Cél: 49152</code>! Egy szerveren két szolgáltatás nem használhatja ugyanazt a portot ugyanazon szállítási protokollal."
          ],
          tip: "UDP-nél a kliens a tranzakció összes datagramjában ugyanazt a választott portpárt használja!"
        }
      ],
      rounds: [
        {
          type: "sequence",
          title: "Háromutas Kézfogás (Three-Way Handshake)",
          instruction: "Állítsd helyes sorrendbe a TCP kapcsolatfelépítés 3 lépését!",
          steps: [
            { id: "s1", label: "Kliens → Szerver: SYN (kapcsolatkérés, SYN=1)" },
            { id: "s2", label: "Szerver → Kliens: SYN + ACK (visszaigazolás + saját kérés)" },
            { id: "s3", label: "Kliens → Szerver: ACK (szerver kérésének visszaigazolása)" }
          ]
        },
        {
          type: "sequence",
          title: "TCP Kapcsolat Lezárása (4 lépés)",
          instruction: "Állítsd helyes sorrendbe a full-duplex TCP kapcsolat lezárását!",
          steps: [
            { id: "t1", label: "1. Kliens → Szerver: FIN (kliens nem küld több adatot)" },
            { id: "t2", label: "2. Szerver → Kliens: ACK (szerver nyugtázza a kliens FIN-jét)" },
            { id: "t3", label: "3. Szerver → Kliens: FIN (szerver is végzett)" },
            { id: "t4", label: "4. Kliens → Szerver: ACK (kapcsolat lezárva)" }
          ]
        },
        {
          type: "match_pairs",
          title: "TCP Vezérlő Bitek (Flag-ek) Dekóder",
          instruction: "Párosítsd a flag rövidítését a pontos feladatával!",
          pairs: [
            { left: "SYN (Synchronize)", right: "Kapcsolatfelépítés, sorszámok szinkronizálása" },
            { left: "ACK (Acknowledgment)", right: "A visszaigazolási szám érvényes" },
            { left: "FIN (Finish)", right: "Nincs több adat, kapcsolat szabályos lezárása" },
            { left: "RST (Reset)", right: "Kapcsolat azonnali megszakítása, visszaállítása" },
            { left: "PSH (Push)", right: "Adatot azonnal át kell adni az alkalmazásnak" },
            { left: "URG (Urgent)", right: "Jelzi, hogy a sürgősségi mutató aktív" }
          ]
        },
        {
          type: "quiz",
          title: "Port-Tükör & Kommunikációs Szabályok",
          questions: [
            {
              q: "A kliens DNS-kérést küld UDP-n: Forrásport = 49 152, Célport = 53. Milyen portokkal érkezik a DNS-szerver válasza?",
              options: [
                "Forrásport: 49 152, Célport: 53",
                "Forrásport: 53, Célport: 49 152",
                "Forrásport: 53, Célport: 53",
                "Forrásport: 49 153, Célport: 53"
              ],
              correct: 1,
              explain: "A szerver válaszában a forrás- és a célport mindig felcserélődik!"
            },
            {
              q: "Egy kliens e-mailt küld SMTP-vel: Forrásport = 51 152, Célport = 25. Melyik a szerver válaszának célportja?",
              options: ["25", "51 152", "110", "80"],
              correct: 1,
              explain: "A válaszban a Forrásport 25 lesz, a Célport pedig 51 152 (a kliens dinamikus visszaküldési portja)."
            },
            {
              q: "Futhat-e egy szerveren egyszerre KÉT különböző webszerver alkalmazás ugyanazon a TCP 80-as porton?",
              options: [
                "Igen, ha gyors a hálózat",
                "Nem, egy szerveren két szolgáltatás nem használhatja ugyanazt a portot ugyanazon szállítási protokollal",
                "Igen, de csak full-duplex módban",
                "Csak ha az RST flag be van kapcsolva"
              ],
              correct: 1,
              explain: "Egy szerveren két szolgáltatás nem osztozhat ugyanazon a porton ugyanazon szállítási protokollal."
            },
            {
              q: "Melyik paraméterben egyeznek meg a felek a háromutas kézfogás során?",
              options: ["Az IP-címben", "Az ablakméretben (Window Size)", "A DNS zónában", "A fizikai kábel hosszában"],
              correct: 1,
              explain: "A kézfogás során egyeznek meg az ablakméretről (mennyi bájt küldhető egyszerre nyugtázás előtt)."
            }
          ]
        }
      ]
    },

    // =========================================================================
    // 6. PÁLYA — 14. MODUL BOSS HARC
    // =========================================================================
    {
      id: "m14_boss",
      moduleId: "m14",
      number: 6,
      code: "BOSS 14",
      title: "14. Modul Boss Harc",
      subtitle: "Győzd le a Szállítási Réteg Őrzőjét! (12 kérdés)",
      icon: "🐉",
      isBoss: true,
      estMinutes: 6,
      studyCards: [
        {
          tag: "⚔️ BOSS FELKÉSZÜLÉS",
          title: "14. Modul Villám-Összefoglaló",
          body: [
            "• <b>Szállítási réteg:</b> alkalmazások között, 5 feladat, nem tud a médiumról/útvonalról/torlódásról.",
            "• <b>TCP:</b> 20 bájt (10 mező), megbízható, sorrendhelyes, flow control, stateful, 3-utas kézfogás, 4-lépéses lezárás.",
            "• <b>UDP:</b> 8 bájt (4 mező), best effort, connectionless, stateless, érkezési sorrend, VoIP/DNS/DHCP/TFTP/SNMP.",
            "• <b>Portok:</b> 0–1023 Well-known, 1024–49151 Registered, 49152–65535 Dynamic; Socket = IP+port; válaszban portcsere!"
          ],
          tip: "Minden jó válasz sebez a Boss-on! Érj el legalább 75%-ot a 14. Modul jelvényéhez!"
        }
      ],
      rounds: [
        {
          type: "quiz",
          title: "🐉 Boss Harc: Szállítási Réteg Őrzője",
          bossName: "Szállítási Réteg Őrzője",
          questions: [
            { q: "Mekkora a TCP fejléc minimális mérete (opciók nélkül), és hány mezőből áll?", options: ["8 bájt, 4 mező", "20 bájt (160 bit), 10 mező", "32 bájt, 8 mező", "16 bájt, 6 mező"], correct: 1, explain: "A TCP fejléc 10 mezőből áll, összesen 160 bit = 20 bájt." },
            { q: "Melyik TCP fejlécmező jelzi, hogy melyik a KÖVETKEZŐ várt bájt?", options: ["Sorszám (Sequence Number)", "Visszaigazolási szám (Acknowledgment Number)", "Ablakméret", "Fejléchossz"], correct: 1, explain: "Az Acknowledgment Number jelzi, hogy az adat megérkezett és melyik a következő várt bájt." },
            { q: "Melyik porton figyel a DHCP SZERVER és a DHCP KLIENS?", options: ["Szerver: UDP 67, Kliens: UDP 68", "Szerver: TCP 67, Kliens: TCP 68", "Szerver: UDP 68, Kliens: UDP 67", "Szerver: UDP 69, Kliens: UDP 53"], correct: 0, explain: "DHCP szerver: UDP 67, DHCP kliens: UDP 68." },
            { q: "Melyik állítás HAMIS a szállítási rétegre?", options: ["Portszámokkal azonosítja az alkalmazásokat", "Tudja, hogy milyen útvonalon és mekkora torlódáson megy át a csomag", "Szegmentál és multiplexel", "Alkalmazások között teremt logikai kapcsolatot"], correct: 1, explain: "A szállítási rétegnek NINCS tudomása az útvonalról, médiumról, célgép típusáról vagy a torlódásról!" },
            { q: "Melyik TCP vezérlő bit (flag) kényszeríti ki, hogy az adatot AZONNAL adják át az alkalmazásnak?", options: ["URG", "RST", "PSH", "SYN"], correct: 2, explain: "PSH (Push) = az adatot azonnal át kell adni az alkalmazásnak." },
            { q: "Melyik protokoll használja a TCP 22-es és melyik a TCP 23-as portot?", options: ["22: Telnet, 23: SSH", "22: SSH, 23: Telnet", "22: FTP adat, 23: FTP vezérlés", "22: SMTP, 23: POP3"], correct: 1, explain: "22 = SSH (Secure Shell), 23 = Telnet (mindkettő TCP)." },
            { q: "Hány bites a TCP Fejléchossz (data offset), a Fenntartott és a Vezérlő bitek mező sorrendben?", options: ["8, 8, 16 bit", "4, 6, 6 bit", "16, 16, 16 bit", "6, 4, 6 bit"], correct: 1, explain: "4 bit Fejléchossz + 6 bit Fenntartott + 6 bit Vezérlő bitek (+ 16 bit Ablakméret = 32 bit)." },
            { q: "Melyik tartozik a Registered (regisztrált) porttartományba?", options: ["0 – 1 023", "1 024 – 49 151", "49 152 – 65 535", "1 – 65 535"], correct: 1, explain: "Registered: 1 024 – 49 151 (pl. Cisco RADIUS 1812)." },
            { q: "Ki kezdeményezheti a TCP kapcsolat lezárását (FIN)?", options: ["Csak a kliens", "Csak a szerver", "Bármelyik fél (kliens vagy szerver)", "Csak a router"], correct: 2, explain: "A TCP lezárását bármelyik fél kezdeményezheti, és összesen 4 lépésből áll." },
            { q: "Melyik portszám és protokoll tartozik a TFTP-hez és az SNMP-hez?", options: ["TFTP: UDP 69, SNMP: UDP 161", "TFTP: TCP 20, SNMP: TCP 25", "TFTP: TCP 69, SNMP: TCP 161", "TFTP: UDP 53, SNMP: UDP 143"], correct: 0, explain: "TFTP = UDP 69, SNMP = UDP 161 (mindkettőnél maga az alkalmazás kezeli a megbízhatóságot)." },
            { q: "Mi a különbség a Socket és a Socket pair között?", options: ["Semmi, ugyanaz", "Socket = IP+port; Socket pair = kliens socket + szerver socket együtt", "Socket = csak port; Socket pair = két port", "Socket = TCP; Socket pair = UDP"], correct: 1, explain: "A socket pair (kliens socket + szerver socket) teszi lehetővé a több párhuzamos kapcsolat elkülönítését." },
            { q: "Miért válasszunk UDP-t egy élő videóhíváshoz (VoIP)?", options: ["Mert garantálja a 0% adatvesztést", "Mert kis többletterhelésű, tűri a kis adatvesztést, de nem tűri a TCP újraküldés okozta késleltetést", "Mert titkosítja a hangot", "Mert 20 bájtos fejlécet használ"], correct: 1, explain: "Az élő multimédia nem tűri a késleltetést, ezért ideális a kis többletterhelésű UDP." }
          ]
        }
      ]
    },

    // =========================================================================
    // 7. PÁLYA — 15.1 Alkalmazási, megjelenítési és viszony réteg
    // =========================================================================
    {
      id: "m15_1",
      moduleId: "m15",
      number: 7,
      code: "15.1",
      title: "OSI Felső 3 Réteg Torony",
      subtitle: "Alkalmazási (7.), Megjelenítési (6.), Viszony (5.) réteg",
      icon: "🏰",
      estMinutes: 7,
      studyCards: [
        {
          tag: "15.1 OSI felső 3 réteg = TCP/IP Alkalmazási réteg",
          title: "Három OSI réteg egyetlen TCP/IP rétegben",
          diagram: "osi_top3",
          body: [
            "Az OSI-modell felső három rétege (<b>7. Alkalmazási, 6. Megjelenítési, 5. Viszony</b>) együttesen adja a TCP/IP-modell <b>Alkalmazási rétegének</b> funkcióit.",
            "<b>Alkalmazási réteg (7.):</b> Felületet biztosít a kommunikációra használt alkalmazások és a mögöttes hálózat között. Formátum + vezérlési információk; forrás- és céleszköznek kompatibilisnek kell lennie. Protokolljai: <b>HTTP, FTP, TFTP, IMAP, DNS, SMTP, POP, DHCP</b>."
          ],
          tip: "Nagyon gyakori dolgozatkérdés: melyik 3 OSI réteg felel meg a TCP/IP alkalmazási rétegének?"
        },
        {
          tag: "15.1 Megjelenítési (6.) & Viszony (5.) réteg",
          title: "Formázás–Tömörítés–Titkosítás vs. Dialógusok",
          body: [
            "<b>Megjelenítési réteg (Presentation) — 3 fő feladat:</b><br>1. <b>Formázás (megjelenítés):</b> kompatibilis formátumba alakítás (videó: <b>MKV, MPG, MOV</b>; képek: <b>GIF, JPG, PNG</b>)<br>2. <b>Tömörítés:</b> úgy tömörít, hogy a céleszköz ki tudja csomagolni<br>3. <b>Titkosítás:</b> átvitelhez titkosítás és fogadáskor visszafejtés",
            "<b>Viszony réteg (Session):</b><br>• Párbeszédeket (<b>dialógusokat</b>) hoz létre és tart fenn<br>• Kezeli az információk cseréjét a párbeszédek elindításához, aktívan tartásához, valamint a <b>megszakadt vagy hosszú ideig tétlen munkamenetek újraindításához</b>."
          ],
          tip: "Kulcsszavak: MKV/JPG/tömörítés/titkosítás → Megjelenítési (6.); dialógus/tétlen munkamenet újraindítása → Viszony (5.)!"
        }
      ],
      rounds: [
        {
          type: "sorter",
          title: "OSI Felső-3 Torony-Válogató",
          instruction: "Melyik OSI réteghez tartozik az alábbi feladat vagy példa?",
          buckets: [
            { id: "app", label: "Alkalmazási (7.)", icon: "💻", color: "#38bdf8" },
            { id: "pres", label: "Megjelenítési (6.)", icon: "🎨", color: "#a855f7" },
            { id: "sess", label: "Viszony (5.)", icon: "💬", color: "#10b981" }
          ],
          items: [
            { text: "Képek formázása GIF, JPG, PNG formátumba", answer: "pres", explain: "A formázás (megjelenítés) a Megjelenítési réteg 1. fő feladata." },
            { text: "Párbeszédek (dialógusok) létrehozása és fenntartása", answer: "sess", explain: "A dialógusok kezelése a Viszony réteg (Session Layer) feladata." },
            { text: "Felület biztosítása az alkalmazások és a mögöttes hálózat között", answer: "app", explain: "Ez az Alkalmazási réteg (Application Layer) definíciója." },
            { text: "Adatok tömörítése úgy, hogy a céleszköz ki tudja csomagolni", answer: "pres", explain: "A tömörítés a Megjelenítési réteg 2. fő feladata." },
            { text: "Megszakadt vagy hosszú ideig tétlen munkamenetek újraindítása", answer: "sess", explain: "A munkamenetek aktívan tartása és újraindítása a Viszony réteg dolga." },
            { text: "HTTP, DNS, DHCP, SMTP, FTP, TFTP, POP, IMAP protokollok", answer: "app", explain: "Ezek az Alkalmazási réteg legismertebb protokolljai." },
            { text: "Adatok titkosítása átvitelhez és visszafejtése fogadáskor", answer: "pres", explain: "A titkosítás/visszafejtés a Megjelenítési réteg 3. fő feladata." },
            { text: "Videóformátumok kezelése: MKV, MPG, MOV", answer: "pres", explain: "Kompatibilis videóformátumba alakítás = Megjelenítési réteg." },
            { text: "Gyakori internetes funkciók formátumának és vezérlési infóinak meghatározása", answer: "app", explain: "Az Alkalmazási réteg protokolljai írják le ezeket." },
            { text: "Információcsere kezelése a párbeszédek elindításához és aktívan tartásához", answer: "sess", explain: "A dialógusok elindítása és fenntartása a Viszony réteg feladata." }
          ]
        },
        {
          type: "quiz",
          title: "OSI 5–7. Réteg Villámkvíz",
          questions: [
            {
              q: "Melyik 3 OSI réteg funkcióit fogja össze a TCP/IP-modell Alkalmazási rétege?",
              options: [
                "Szállítási, Hálózati, Adatkapcsolati",
                "Alkalmazási, Megjelenítési, Viszony",
                "Alkalmazási, Szállítási, Viszony",
                "Megjelenítési, Fizikai, Alkalmazási"
              ],
              correct: 1,
              explain: "Az OSI felső három rétege (7. Alkalmazási, 6. Megjelenítési, 5. Viszony) alkotja a TCP/IP alkalmazási rétegét."
            },
            {
              q: "Mi a Megjelenítési réteg 3 fő feladata?",
              options: [
                "Címzés, útválasztás, kapcsolás",
                "Formázás (megjelenítés), Tömörítés, Titkosítás",
                "Szegmentálás, multiplexelés, flow control",
                "Kliens-szerver, P2P, indexelés"
              ],
              correct: 1,
              explain: "Ezt a hármast álmodból felkeltve is tudni kell: Formázás, Tömörítés, Titkosítás!"
            },
            {
              q: "Mi szükséges a sikeres kommunikációhoz a forrás- és a céleszköz alkalmazási rétegű protokolljai között?",
              options: [
                "Azonos gyártójú számítógép",
                "Mindkét eszköznek használnia kell a protokollt, és kompatibilisnek kell lenniük egymással",
                "Csak a szervernek kell ismernie a protokollt",
                "Mindig UDP-t kell használniuk"
              ],
              correct: 1,
              explain: "Mind a forrás-, mind a céleszköz használja ezeket a protokollokat, és kompatibilisnek kell lenniük."
            }
          ]
        }
      ]
    },

    // =========================================================================
    // 8. PÁLYA — 15.2 Kliens-szerver modell & Peer-to-Peer (P2P)
    // =========================================================================
    {
      id: "m15_2",
      moduleId: "m15",
      number: 8,
      code: "15.2",
      title: "Kliens-Szerver vs. P2P",
      subtitle: "Szerepek, peer, hibrid indexszerver, P2P alkalmazások",
      icon: "🕸️",
      estMinutes: 6,
      studyCards: [
        {
          tag: "15.2 Kliens-szerver modell",
          title: "Kérő = Kliens, Válaszoló = Szerver",
          body: [
            "A kliens- és szerverfolyamatok az <b>alkalmazási réteghez</b> tartoznak.",
            "Az információt kérő eszköz a <b>kliens</b>, a kérésre válaszoló eszköz a <b>szerver</b>.",
            "Az alkalmazási réteg protokolljai írják le a kérések és válaszok formátumát közöttük."
          ]
        },
        {
          tag: "15.2 Peer-to-Peer (P2P) hálózatok & alkalmazások",
          title: "Dedikált szerver nélkül — egyenrangú gépek",
          body: [
            "<b>P2P hálózatok:</b> Két vagy több gép <b>dedikált szerver nélkül</b> oszt meg erőforrásokat (nyomtató, fájl). Minden végberendezés (<b>peer</b>) képes kliensként és szerverként is működni — a szerepek <b>kérésenként</b> dőlnek el.",
            "<b>P2P alkalmazások:</b> Egy eszköz <b>ugyanazon a kommunikáción belül egyszerre</b> működhet kliensként és szerverként!",
            "<b>Hibrid P2P:</b> Egyes P2P appok <b>indexszervert</b> használnak, amelytől a peerek lekérdezik a másik peeren tárolt erőforrás helyét.",
            "<b>Gyakori P2P hálózatok:</b> <b>BitTorrent, Direct Connect, eDonkey, Freenet</b>."
          ],
          tip: "Jegyezd meg a 4 P2P példát: BitTorrent, Direct Connect, eDonkey, Freenet!"
        }
      ],
      rounds: [
        {
          type: "duel",
          title: "Kliens-Szerver vs. P2P Párbaj",
          instruction: "Döntsd el, melyik modellre jellemző az állítás!",
          choices: [
            { id: "cs", label: "Kliens-Szerver", color: "#38bdf8", icon: "🖥️" },
            { id: "p2p", label: "Peer-to-Peer (P2P)", color: "#10b981", icon: "🔗" }
          ],
          items: [
            { text: "Két vagy több gép dedikált szerver nélkül oszt meg nyomtatót vagy fájlt", answer: "p2p", explain: "Ez a Peer-to-Peer hálózat alapdefiníciója." },
            { text: "Az információt kérő eszköz a kliens, a válaszoló a dedikált szerver", answer: "cs", explain: "A klasszikus kliens-szerver felosztás." },
            { text: "BitTorrent, Direct Connect, eDonkey, Freenet", answer: "p2p", explain: "Mind a négy a tananyagban szereplő gyakori P2P hálózat." },
            { text: "A szerepek kérésenként dőlnek el: egyik tranzakcióban szerver, a másikban kliens", answer: "p2p", explain: "Minden peer képes kliensként és szerverként is működni." },
            { text: "Hibrid változata indexszervert használ az erőforrások helyének lekérdezésére", answer: "p2p", explain: "A hibrid P2P alkalmazások indexszervertől kérdezik le, melyik peeren van a fájl." },
            { text: "Weboldal lekérése a www.cisco.com webszerverről böngészővel", answer: "cs", explain: "A böngésző a kliens, a webszerver a dedikált szerver." },
            { text: "Egy eszköz ugyanazon kommunikáción belül egyszerre kliens és szerver", answer: "p2p", explain: "Ez a P2P alkalmazások kiemelt sajátossága." },
            { text: "Központi levelezőszerver adatbázisán keresztüli levélkezelés", answer: "cs", explain: "Az e-mail szerver–kliens architektúrát használ." }
          ]
        },
        {
          type: "quiz",
          title: "P2P & Kliens-Szerver Ellenőrző",
          questions: [
            {
              q: "Mi a szerepe az „indexszervernek” egyes hibrid P2P alkalmazásokban?",
              options: [
                "Az összes fájlt maga tárolja és küldi el",
                "A peerek tőle kérdezik le a másik peeren tárolt erőforrás helyét",
                "IP-címeket oszt ki DORA folyamattal",
                "Törli a leveleket letöltés után"
              ],
              correct: 1,
              explain: "A hibrid P2P-ben az indexszerver csak az erőforrás helyét (melyik peeren van) adja meg."
            },
            {
              q: "Melyik NEM szerepel a tananyagban gyakori P2P hálózatként?",
              options: ["BitTorrent", "Direct Connect", "eDonkey", "SNMP"],
              correct: 3,
              explain: "A 4 példa: BitTorrent, Direct Connect, eDonkey, Freenet. Az SNMP hálózatfelügyeleti protokoll."
            },
            {
              q: "Melyik réteghez tartoznak a kliens- és szerverfolyamatok?",
              options: ["Fizikai réteg", "Alkalmazási réteg", "Hálózati réteg", "Adatkapcsolati réteg"],
              correct: 1,
              explain: "A kliens- és szerverfolyamatok az alkalmazási réteghez tartoznak."
            }
          ]
        }
      ]
    },

    // =========================================================================
    // 9. PÁLYA — 15.3 Webes (HTTP/HTTPS) és E-mail (SMTP/POP/IMAP) protokollok
    // =========================================================================
    {
      id: "m15_3",
      moduleId: "m15",
      number: 9,
      code: "15.3",
      title: "Web & E-mail Postás",
      subtitle: "URL 3 része, HTTP GET/POST/PUT, SMTP, POP, IMAP",
      icon: "✉️",
      estMinutes: 9,
      studyCards: [
        {
          tag: "15.3 Web: HTTP, HTTPS és HTML",
          title: "Weboldal megnyitása (4 lépés) & HTTP üzenetek",
          body: [
            "<b>HTTP:</b> kérés-válasz (request/response) protokoll (TCP 80, 8080). <b>Nem biztonságos</b> → biztonságoshoz <b>HTTPS</b> (TCP 443) kell!",
            "<b>URL 3 része</b> (<code>http://www.cisco.com/index.html</code>):<br>1. protokoll/séma (<code>http</code>) • 2. szerver neve (<code>www.cisco.com</code>) • 3. kért fájlnév (<code>index.html</code>)",
            "<b>Megnyitás 4 lépése:</b> (1) URL 3 részének értelmezése → (2) DNS-sel IP-címre fordítás + csatlakozás + <b>HTTP GET</b> küldése → (3) Szerver elküldi a HTML-kódot → (4) Böngésző értelmezi és megjeleníti.",
            "<b>3 HTTP üzenettípus:</b> <b>GET</b> (adatlekérés, pl. HTML), <b>POST</b> (adatfájlok/űrlapadatok feltöltése), <b>PUT</b> (erőforrás/tartalom, pl. kép feltöltése)."
          ]
        },
        {
          tag: "15.3 E-mail protokollok (store-and-forward)",
          title: "SMTP (25) vs. POP (110) vs. IMAP (143)",
          body: [
            "Az e-mail <b>tárolás és továbbítás (store-and-forward)</b> módszerrel működik.",
            "<b>SMTP (port 25 — Levélküldés):</b> Helyi címzettnél helyi fiókba teszi, egyébként továbbítja másik szervernek. Ha a célszerver foglalt/nem elérhető, várakoztatja (<b>spoololja</b>). Formátum: <b>fejléc</b> (<i>from, to, subject, date</i>) + <b>üzenettörzs</b>.",
            "<b>POP (TCP 110 — Levélfogadás):</b> Letöltés után a levelek <b>törlődnek a szerverről</b> → <b>nem ajánlott kisvállalkozásoknak</b>, ha központi biztonsági mentés kell!",
            "<b>IMAP (TCP 143 — Levélfogadás):</b> Csak <b>másolatokat</b> tölt le, az eredeti levelek a szerveren maradnak kézi törlésig (a törlés szinkronizálódik a szerverrel)."
          ],
          tip: "Kiemelt órai jegyzet: SMTP fejléc mezői: from, to, subject, date!"
        }
      ],
      rounds: [
        {
          type: "sequence",
          title: "Weboldal Megnyitásának 4 Lépése",
          instruction: "Tedd pontos sorrendbe, mi történik, amikor beírod a http://www.cisco.com/index.html címet!",
          steps: [
            { id: "w1", label: "1. Böngésző értelmezi az URL 3 részét (protokoll, szervernév, fájlnév)" },
            { id: "w2", label: "2. Névszerverrel IP-címre fordít, csatlakozik, és HTTP GET kérést küld" },
            { id: "w3", label: "3. A webszerver válaszul elküldi az oldal HTML-kódját" },
            { id: "w4", label: "4. A böngésző értelmezi a HTML-kódot és megjeleníti (formázza) az oldalt" }
          ]
        },
        {
          type: "sorter",
          title: "E-mail Postahivatal — SMTP vs. POP vs. IMAP",
          instruction: "Melyik levelezési protokollra igaz a kártya?",
          buckets: [
            { id: "smtp", label: "SMTP (25)", icon: "📤", color: "#f59e0b" },
            { id: "pop", label: "POP (110)", icon: "📥", color: "#f43f5e" },
            { id: "imap", label: "IMAP (143)", icon: "☁️", color: "#38bdf8" }
          ],
          items: [
            { text: "E-mailek küldésére szolgál (kliens → szerver és szerver → szerver)", answer: "smtp", explain: "Az SMTP (Simple Mail Transfer Protocol) felel a levélküldésért." },
            { text: "Letöltés után az üzenetek törlődnek a szerverről", answer: "pop", explain: "A POP (Post Office Protocol) letöltéskor törli a leveleket a szerverről." },
            { text: "Csak másolatokat tölt le, az eredetik a szerveren maradnak kézi törlésig", answer: "imap", explain: "Az IMAP a szerveren tartja a leveleket, így több eszközről is láthatók." },
            { text: "Ha a célszerver nem elérhető vagy foglalt, várakoztatja (spoololja) az üzenetet", answer: "smtp", explain: "Az SMTP spoololással őrzi a levelet későbbi kézbesítéshez." },
            { text: "Nem ajánlott kisvállalkozásoknak, akiknek központi biztonsági mentés kell", answer: "pop", explain: "Mivel a POP nem tárolja központilag a leveleket letöltés után." },
            { text: "Ha a felhasználó töröl egy levelet, a szerver szinkronizálja és ott is törli", answer: "imap", explain: "Az IMAP kétirányúan szinkronizálja a műveleteket a szerverrel." },
            { text: "Üzenetformátuma fejlécet (from, to, subject, date) és üzenettörzset igényel", answer: "smtp", explain: "Az SMTP üzenetformátum fejlécből és törzsből áll." },
            { text: "A szerver a TCP 110-es porton figyel", answer: "pop", explain: "POP = TCP 110." },
            { text: "A kliens a 25-ös jól ismert porton csatlakozik", answer: "smtp", explain: "SMTP = port 25." }
          ]
        },
        {
          type: "quiz",
          title: "HTTP Metódusok & Web-E-mail Kvíz",
          questions: [
            {
              q: "Melyik HTTP üzenettípust használja a böngésző egy HTML-oldal lekérésére?",
              options: ["POST", "PUT", "GET", "PULL"],
              correct: 2,
              explain: "GET = kliens adatlekérése (pl. HTML-oldalak kérése)."
            },
            {
              q: "Mi a különbség a HTTP POST és PUT között a jegyzet szerint?",
              options: [
                "POST: űrlapadatok/adatfájlok feltöltése; PUT: erőforrások vagy tartalom (pl. kép) feltöltése",
                "POST: letöltés; PUT: törlés",
                "POST: biztonságos; PUT: nem biztonságos",
                "Nincs köztük különbség"
              ],
              correct: 0,
              explain: "POST = adatfájlok (pl. űrlapadatok) feltöltése; PUT = erőforrások/tartalom (pl. kép) feltöltése."
            },
            {
              q: "Milyen módszerrel működik az e-mail továbbítása a szerverek adatbázisain keresztül?",
              options: ["Peer-to-peer", "Tárolás és továbbítás (store-and-forward)", "Best effort", "Háromutas kézfogás"],
              correct: 1,
              explain: "Az e-mail tárolás és továbbítás (store-and-forward) módszerrel küldi, tárolja és kéri le az üzeneteket."
            },
            {
              q: "A `http://www.cisco.com/index.html` URL-ben melyik rész a „séma / protokoll” és melyik a „kért fájlnév”?",
              options: [
                "Séma: www.cisco.com, Fájlnév: http",
                "Séma: http, Fájlnév: index.html",
                "Séma: index.html, Fájlnév: cisco.com",
                "Séma: com, Fájlnév: www"
              ],
              correct: 1,
              explain: "Az URL 3 része: protokoll/séma (http), szerver neve (www.cisco.com), kért fájlnév (index.html)."
            },
            {
              q: "Miért kell HTTPS-t használni érzékeny adatoknál HTTP helyett?",
              options: [
                "Mert a HTTP nem biztonságos (titkosítatlan) protokoll",
                "Mert a HTTP nem tud képeket megjeleníteni",
                "Mert a HTTP csak UDP-n működik",
                "Mert a HTTPS 25-ös portot használ"
              ],
              correct: 0,
              explain: "A HTTP nem biztonságos; biztonságos internetes kommunikációhoz HTTPS-t kell használni."
            }
          ]
        }
      ]
    },

    // =========================================================================
    // 10. PÁLYA — 15.4a DNS Nyomozóiroda
    // =========================================================================
    {
      id: "m15_4a",
      moduleId: "m15",
      number: 10,
      code: "15.4 (DNS)",
      title: "DNS Nyomozóiroda",
      subtitle: "Hierarchia (gTLD/ccTLD/SLD), rekordok, üzenet 4 része, nslookup",
      icon: "🔍",
      estMinutes: 8,
      studyCards: [
        {
          tag: "15.4 DNS működés és hierarchia (TCP/UDP 53)",
          title: "FQDN → IP-cím, helyi feloldó, gTLD vs. ccTLD",
          body: [
            "A <b>DNS</b> a könnyen megjegyezhető tartományneveket (<b>FQDN</b>, pl. <code>www.cisco.com</code>) numerikus IP-címekre fordítja.",
            "<b>Működés:</b> Először a <b>helyi feloldónak küldi</b>; a DNS-szerver először saját rekordjai között keres, ha nincs meg, más szerverhez fordul, a választ pedig <b>ideiglenesen tárolja (cache)</b>. Minden szerver csak a <b>saját zónájáért</b> felel!",
            "<b>Hierarchia:</b> <b>Gyökérszint (Root)</b> → <b>Felső szintű (TLD)</b> → <b>Második szintű (SLD</b>, pl. <code>cisco.com</code>).<br>• <b>Általános (gTLD):</b> <code>.com</code> (kereskedelmi), <code>.org</code> (nonprofit), <code>.net</code> (hálózatok), <code>.edu</code> (oktatás)<br>• <b>Országkód (ccTLD):</b> <code>.hu</code> (Magyarország), <code>.au</code> (Ausztrália), <code>.de</code> (Németország)"
          ]
        },
        {
          tag: "15.4 DNS rekordok, üzenet 4 része & nslookup",
          title: "A, AAAA, NS, MX + Question–Answer–Authority–Additional",
          body: [
            "<b>DNS erőforrásrekordok:</b><br>• <b>A:</b> végberendezés <b>IPv4</b>-címe<br>• <b>AAAA (quad-A):</b> végberendezés <b>IPv6</b>-címe<br>• <b>NS:</b> hiteles (authoritative) névszerver<br>• <b>MX:</b> levelezési (mail exchange) rekord",
            "<b>DNS üzenetformátum 4 része:</b><br>1. <b>Question (Kérdés)</b> • 2. <b>Answer (Válasz)</b> • 3. <b>Authority (Hitelesítés)</b> • 4. <b>Additional (További)</b>",
            "<b>Hibakeresés:</b> <code>nslookup</code> segédprogram — manuális névfeloldáshoz, hibaelhárításhoz és névszerverek állapotának ellenőrzéséhez."
          ],
          tip: "Tipp: A = 1 db 'A' → rövidebb IPv4; AAAA = 4 db 'A' (quad-A) → 4× hosszabb IPv6 (128 bit vs 32 bit)!"
        }
      ],
      rounds: [
        {
          type: "match_pairs",
          title: "DNS Rekordok & Üzenetformátum Párosító",
          instruction: "Párosítsd a DNS fogalmakat a pontos jelentésükkel!",
          pairs: [
            { left: "A rekord", right: "Végberendezés IPv4-címe" },
            { left: "AAAA (quad-A) rekord", right: "Végberendezés IPv6-címe" },
            { left: "NS rekord", right: "Hiteles (authoritative) névszerver" },
            { left: "MX rekord", right: "Levelezési (mail exchange) rekord" },
            { left: "Question (Kérdés)", right: "A névszervernek feltett kérdés" },
            { left: "Answer (Válasz)", right: "Kérdésre választ adó erőforrásrekordok" },
            { left: "Authority (Hitelesítés)", right: "Hiteles névszerverre mutató rekordok" },
            { left: "Additional (További)", right: "Kiegészítő információkat tartalmazó rekordok" }
          ]
        },
        {
          type: "sorter",
          title: "DNS Tartomány-Osztályozó (gTLD / ccTLD / SLD)",
          instruction: "Sorold be a tartományokat a megfelelő szintre!",
          buckets: [
            { id: "gtld", label: "Általános (gTLD)", icon: "🌍", color: "#38bdf8" },
            { id: "cctld", label: "Országkód (ccTLD)", icon: "🇭🇺", color: "#10b981" },
            { id: "sld", label: "SLD / FQDN", icon: "🏢", color: "#a855f7" }
          ],
          items: [
            { text: ".com (kereskedelmi / üzleti)", answer: "gtld", explain: "Tevékenységre utaló általános felső szintű tartomány (gTLD)." },
            { text: ".hu (Magyarország)", answer: "cctld", explain: "Kétbetűs országkód alapú TLD (ccTLD)." },
            { text: "cisco.com", answer: "sld", explain: "Második szintű tartomány (SLD — Second-Level Domain), amit egy cég regisztrál." },
            { text: ".org (nonprofit szervezetek)", answer: "gtld", explain: "Általános felső szintű tartomány (gTLD)." },
            { text: ".au (Ausztrália)", answer: "cctld", explain: "Kétbetűs országkód (ccTLD)." },
            { text: ".edu (oktatás)", answer: "gtld", explain: "Oktatási célú általános felső szintű tartomány (gTLD)." },
            { text: ".de (Németország)", answer: "cctld", explain: "Németország kétbetűs országkódja (ccTLD)." },
            { text: ".net (hálózatok)", answer: "gtld", explain: "Általános felső szintű tartomány (gTLD)." },
            { text: "www.cisco.com", answer: "sld", explain: "Teljesen minősített tartománynév (FQDN), amely az SLD-n belül egy gépet azonosít." }
          ]
        },
        {
          type: "quiz",
          title: "DNS & nslookup Hibaelhárítás",
          questions: [
            {
              q: "Melyik operációs rendszer segédprogrammal kérdezhetők le manuálisan a DNS-szerverek hibaelhárításhoz?",
              options: ["netstat", "nslookup", "ipconfig /all", "tracert"],
              correct: 1,
              explain: "Az nslookup a DNS névfeloldás, hibaelhárítás és névszerver-ellenőrzés segédprogramja."
            },
            {
              q: "Mit csinál a DNS-szerver, miután egy másik szervertől megkapta a keresett IP-címet?",
              options: [
                "Azonnal elfelejti",
                "Ideiglenesen tárolja (gyorsítótárazza) a későbbi kérésekhez",
                "Átírja statikus IP-re a kliensen",
                "Elküldi SMTP-vel"
              ],
              correct: 1,
              explain: "A megtalált IP-címet ideiglenesen tárolja, így a következő hasonló kérés már azonnal megválaszolható."
            },
            {
              q: "Hogyan épül fel a DNS hierarchia felülről lefelé?",
              options: [
                "SLD → TLD → Root",
                "Gyökérszint (Root) → Felső szintű (TLD) → Második szintű (SLD)",
                "IPv4 → IPv6 → MX",
                "Kliens → Switch → Router"
              ],
              correct: 1,
              explain: "Root Level Domain → TLD (.com, .hu) → SLD (cisco.com)."
            },
            {
              q: "Mi történik, ha egy DNS-szerverhez a saját zónáján KÍVÜLI kérés érkezik?",
              options: [
                "Hibaüzenettel leáll",
                "Továbbítja a megfelelő zóna szerverének",
                "Átadja a DHCP szervernek",
                "Törli a kérést"
              ],
              correct: 1,
              explain: "Minden DNS-szerver csak a saját zónájáért felel; a zónán kívüli kéréseket továbbítja."
            }
          ]
        }
      ]
    },

    // =========================================================================
    // 11. PÁLYA — 15.4b DHCP (DORA & DHCPv6) + 15.5 FTP & SMB
    // =========================================================================
    {
      id: "m15_4b",
      moduleId: "m15",
      number: 11,
      code: "15.4–15.5",
      title: "DHCP DORA & FTP/SMB",
      subtitle: "DORA, DHCPNAK, DHCPv6, Statikus vs DHCP, FTP vs SMB",
      icon: "⚙️",
      estMinutes: 10,
      studyCards: [
        {
          tag: "15.4 DHCPv4 (DORA) és DHCPv6",
          title: "Automatikus IP-bérlet (lease) & a DHCPv6 csapda!",
          body: [
            "<b>DHCPv4 (UDP szerver 67, kliens 68):</b> Címtartományból (<b>pool</b>) oszt ki IP-címet, maszkot, átjárót bérletbe (<b>lease</b>).",
            "<b>DHCP vs. Statikus:</b> DHCP → általános végberendezések (PC, laptop, telefon); <b>Statikus</b> → hálózati eszközök (átjáró routerek, switchek, szerverek, nyomtatók).",
            "<b>DORA 4 lépése:</b> 1. <b>DHCPDISCOVER</b> (broadcast) → 2. <b>DHCPOFFER</b> → 3. <b>DHCPREQUEST</b> → 4. <b>DHCPACK</b>. Ha az ajánlat lejárt: <b>DHCPNAK</b> (negatív nyugta) → elölről indul!",
            "<b>DHCPv6:</b> <b>NEM ad alapértelmezett átjárót</b> (azt a router <i>Router Advertisement</i> üzenetéből kapja!). Üzenetei: <b>SOLICIT → ADVERTISE → INFORMATION REQUEST → REPLY</b>."
          ],
          tip: "Kiemelt csapda: A DHCPv6 NEM ad alapértelmezett átjáró címet!"
        },
        {
          tag: "15.5 Fájlmegosztás: FTP és SMB",
          title: "Két TCP-kapcsolat vs. Hosszú távú helyi érzet",
          body: [
            "<b>FTP (File Transfer Protocol):</b> Letöltés (<b>pull</b>) és feltöltés (<b>push</b>). <b>Két külön TCP-kapcsolat:</b><br>• <b>Vezérlő kapcsolat (TCP 21):</b> kliensparancsok és szerverválaszok<br>• <b>Adatkapcsolat (TCP 20):</b> tényleges adatátvitel, <b>minden adatátvitelkor újonnan jön létre</b>!",
            "<b>SMB (Server Message Block):</b> Kliens-szerver, kérés-válasz fájlmegosztó protokoll.<br><b>3 fő funkciója:</b> (1) Munkamenetek indítása, hitelesítése, lezárása; (2) Fájl- és nyomtatóhozzáférés vezérlése; (3) Alkalmazások közötti üzenetküldés/fogadás.<br><b>Különbség az FTP-től:</b> <b>hosszú távú kapcsolatot</b> létesít → úgy éri el a szerver erőforrásait, <b>mintha helyben lennének a saját gépén</b>!"
          ]
        }
      ],
      rounds: [
        {
          type: "sequence",
          title: "DHCPv4 — A DORA Folyamat",
          instruction: "Rendezd sorrendbe a DHCPv4 bérletkérés 4 lépését!",
          steps: [
            { id: "d1", label: "1. DHCPDISCOVER (kliens broadcasttal keresi a szervereket)" },
            { id: "d2", label: "2. DHCPOFFER (szerver bérleti ajánlatot küld)" },
            { id: "d3", label: "3. DHCPREQUEST (kliens elfogadja a választott ajánlatot)" },
            { id: "d4", label: "4. DHCPACK (szerver véglegesíti a bérletet)" }
          ]
        },
        {
          type: "sequence",
          title: "DHCPv6 Üzenetek Sorrendje",
          instruction: "Most állítsd sorrendbe a 4 DHCPv6 üzenetet!",
          steps: [
            { id: "v1", label: "1. SOLICIT" },
            { id: "v2", label: "2. ADVERTISE" },
            { id: "v3", label: "3. INFORMATION REQUEST" },
            { id: "v4", label: "4. REPLY" }
          ]
        },
        {
          type: "duel",
          title: "DHCP vs. Statikus Címzés — Eszköz-Válogató",
          instruction: "Melyik címzési módot ajánlja a tananyag ezekhez az eszközökhöz?",
          choices: [
            { id: "dhcp", label: "DHCP (dinamikus)", color: "#10b981", icon: "🔄" },
            { id: "static", label: "Statikus (kézi)", color: "#f59e0b", icon: "📌" }
          ],
          items: [
            { text: "Átjáró router (Default Gateway)", answer: "static", explain: "A hálózati eszközöknek (routereknek) állandó, statikus IP kell." },
            { text: "Diákok okostelefonjai és laptopjai", answer: "dhcp", explain: "Általános célú végberendezéseknél DHCP-t használunk." },
            { text: "Vállalati szerver (Web / DNS / Fájl)", answer: "static", explain: "A szerverek címének nem szabad változnia → statikus." },
            { text: "Hálózati nyomtató", answer: "static", explain: "A nyomtatókhoz statikus (kézi) IP-címzést ajánl a tananyag." },
            { text: "Irodai munkaállomások (általános célú PC-k)", answer: "dhcp", explain: "Az általános végberendezések automatikusan kapnak címet a DHCP pool-ból." },
            { text: "Menedzselhető hálózati switch", answer: "static", explain: "A switchek hálózati eszközök → statikus címzés." }
          ]
        },
        {
          type: "duel",
          title: "FTP vs. SMB Összecsapás",
          instruction: "Melyik fájlmegosztó protokollra igaz az állítás?",
          choices: [
            { id: "ftp", label: "FTP", color: "#38bdf8", icon: "📁" },
            { id: "smb", label: "SMB", color: "#a855f7", icon: "🖨️" }
          ],
          items: [
            { text: "Két külön TCP-kapcsolatot használ (21 vezérlés, 20 adat)", answer: "ftp", explain: "Az FTP a 21-es porton vezérel, a 20-as porton viszi át az adatot." },
            { text: "Hosszú távú kapcsolatot létesít: mintha helyben lennének a fájlok", answer: "smb", explain: "Ez az SMB fő különbsége az FTP-hez képest!" },
            { text: "Adatkapcsolata minden egyes adatátvitelkor újonnan jön létre", answer: "ftp", explain: "A TCP 20-as adatkapcsolat minden átvitelnél újonnan épül fel." },
            { text: "Fájl- és nyomtatóhozzáférés vezérlése + munkamenetek hitelesítése", answer: "smb", explain: "Az SMB 3 fő funkciójának egyike a fájl- és nyomtatóhozzáférés vezérlése." },
            { text: "Letöltés (pull) és feltöltés (push) kétirányú fájlátvitelhez", answer: "ftp", explain: "Az FTP kliens-szerver közt támogatja a pull és push átvitelt." },
            { text: "Alkalmazások közötti üzenetküldés és -fogadás lehetővé tétele más eszközökkel", answer: "smb", explain: "Ez az SMB 3. fő funkciója a tananyag szerint." }
          ]
        },
        {
          type: "quiz",
          title: "DHCPv4/v6 & FTP/SMB Csapdák",
          questions: [
            {
              q: "Mit küld a DHCPv4 szerver, ha a kliens által kért ajánlat már NEM érvényes?",
              options: ["DHCPSTOP", "DHCPNAK (negatív nyugta), és a folyamat elölről kezdődik", "DHCPRST", "DHCPFIN"],
              correct: 1,
              explain: "Érvénytelen ajánlat esetén a szerver DHCPNAK üzenetet küld, és újraindul a DORA."
            },
            {
              q: "Honnan kapja meg az IPv6 kliens az alapértelmezett átjáró címét DHCPv6 használatakor?",
              options: [
                "A DHCPv6 REPLY üzenetből",
                "A router Router Advertisement üzenetéből (a DHCPv6 NEM ad átjárót!)",
                "A DNS AAAA rekordból",
                "Az SMB szervertől"
              ],
              correct: 1,
              explain: "Nagyon fontos: a DHCPv6 nem ad meg alapértelmezett átjáró címet — azt a router Router Advertisement üzenetéből kapja!"
            },
            {
              q: "Melyik FTP port viszi a parancsokat, és melyik a tényleges fájladatokat?",
              options: [
                "TCP 20: parancsok, TCP 21: adatok",
                "TCP 21: vezérlés (parancsok), TCP 20: adatkapcsolat",
                "UDP 21: vezérlés, UDP 20: adat",
                "TCP 22: vezérlés, TCP 23: adat"
              ],
              correct: 1,
              explain: "FTP: TCP 21 = vezérlő kapcsolat, TCP 20 = adatkapcsolat."
            }
          ]
        }
      ]
    },

    // =========================================================================
    // 12. PÁLYA — VÉGSŐ NAGY DOLGOZAT-SZIMULÁTOR (14. + 15. MODUL)
    // =========================================================================
    {
      id: "final_exam",
      moduleId: "exam",
      number: 12,
      code: "VIZSGA",
      title: "Nagy Dolgozat-Szimulátor",
      subtitle: "25 kérdéses vegyes vizsga a 14. és 15. modulból",
      icon: "🏆",
      isExam: true,
      estMinutes: 12,
      studyCards: [
        {
          tag: "🏆 DOLGOZAT-SZIMULÁTOR",
          title: "Készen állsz a végső megmérettetésre?",
          body: [
            "Ez a <b>25 kérdéses</b> vizsga a <b>14. és a 15. modul összes fontos részéből</b> kérdez — pont úgy, mint a valódi dolgozat!",
            "• A szimulátor közben a <b>Puskázó le van zárva</b>.<br>• A rendszer számolja a százalékodat és a várható <b>1–5-ös jegyet</b>.<br>• A végén részletes <b>Hibajavító Áttekintőt</b> kapsz minden elrontott kérdésről!",
            "<b>Ne válts más alkalmazásra</b> — a tanári felület élőben látja az eredményed és a fókuszodat!"
          ],
          tip: "Ponthatárok: 85%+: 5-ös • 70–84%: 4-es • 55–69%: 3-as • 40–54%: 2-es • 0–39%: 1-es."
        }
      ],
      rounds: [
        {
          type: "quiz",
          title: "🏆 14–15. Modul Dolgozat-Szimulátor (25 kérdés)",
          isExamMode: true,
          questions: [
            { q: "1. Mi között teremt logikai kapcsolatot a szállítási réteg?", options: ["Fizikai kábelek között", "Alkalmazások között (nem gépek között)", "Routerek között", "DNS zónák között"], correct: 1, explain: "A szállítási réteg alkalmazások között teremt logikai kapcsolatot." },
            { q: "2. Hogyan nevezzük a szegmentált adatdarabot TCP, illetve UDP esetén?", options: ["TCP: keret, UDP: csomag", "TCP: szegmens, UDP: datagram", "TCP: datagram, UDP: szegmens", "Mindkettő: szegmens-csomag"], correct: 1, explain: "TCP = szegmens, UDP = datagram." },
            { q: "3. Miért előnyös a szegmentálás és multiplexelés (interleaved továbbítás)?", options: ["Több beszélgetés haladhat egyszerre, és hiba esetén csak a sérült darabot kell újraküldeni", "Kiváltja az IP-címeket", "Titkosítja a csomagokat", "Csökkenti a portok számát"], correct: 0, explain: "Egy nagy adatfolyam nem foglalja le a teljes sávszélességet, és csak a sérült rész ismétlődik." },
            { q: "4. Mekkora a TCP és az UDP fejléc alapmérete (opciók nélkül)?", options: ["TCP: 8 bájt, UDP: 20 bájt", "TCP: 20 bájt (160 bit), UDP: 8 bájt (64 bit)", "TCP: 32 bájt, UDP: 16 bájt", "Mindkettő 20 bájt"], correct: 1, explain: "TCP = 10 mező / 20 bájt (160 bit); UDP = 4 mező / 8 bájt (64 bit)." },
            { q: "5. Melyik TCP fejlécmező határozza meg, hány bájtot tud a vevő egyszerre fogadni?", options: ["Sorszám", "Fejléchossz", "Ablakméret (Window Size)", "Sürgősségi mutató"], correct: 2, explain: "Az Ablakméret (16 bit) szabályozza a forgalmat (flow control)." },
            { q: "6. Melyik protokoll „állapottartó (stateful)”, és melyik „állapotmentes (stateless)”?", options: ["TCP: stateful, UDP: stateless", "TCP: stateless, UDP: stateful", "Mindkettő stateful", "Mindkettő stateless"], correct: 0, explain: "A TCP követi a munkamenet állapotát (stateful), az UDP nem (stateless)." },
            { q: "7. Melyik NEM a TCP négy fő szolgáltatásának egyike?", options: ["Munkamenet felépítése", "Megbízható és sorrendhelyes kézbesítés", "Forgalomszabályozás (flow control)", "Csomagok útválasztása a routeren"], correct: 3, explain: "Az útválasztás az IP (hálózati réteg) feladata!" },
            { q: "8. Melyik porttartomány a „Private / dynamic (ephemeral)”?", options: ["0 – 1 023", "1 024 – 49 151", "49 152 – 65 535", "1 024 – 65 535"], correct: 2, explain: "Well-known: 0–1023, Registered: 1024–49151, Dynamic: 49152–65535." },
            { q: "9. Melyik port-párosítás TELJESEN HIBÁS?", options: ["SSH: TCP 22", "SMTP: TCP 25", "HTTPS: TCP 443", "TFTP: TCP 69"], correct: 3, explain: "A TFTP UDP 69-es portot használ (nem TCP-t!)." },
            { q: "10. Mit jelent a „Socket” fogalma?", options: ["IP-cím + portszám (pl. 192.168.1.5:1099)", "MAC-cím + IP-cím", "Két portszám összege", "A hálózati kábel csatlakozója"], correct: 0, explain: "Socket = IP-cím + portszám; a kliens és szerver socketje együtt a socket pair." },
            { q: "11. Mi a TCP háromutas kézfogásának pontos lépéssorrendje?", options: ["ACK → SYN → FIN", "SYN → SYN + ACK → ACK", "SYN → ACK → SYN + ACK", "FIN → ACK → FIN → ACK"], correct: 1, explain: "1. SYN, 2. SYN + ACK, 3. ACK." },
            { q: "12. Miért áll 4 lépésből a TCP kapcsolat lezárása?", options: ["Mert 4 bájt a fejléc", "Mert a TCP full-duplex (két egyirányú munkamenet), mindkettőt külön FIN + ACK-kal kell lezárni", "Mert a DNS 4 üzenetet küld", "Mert a szerver nem küldhet FIN-t"], correct: 1, explain: "Két egyirányú munkamenet → irányonként 1 FIN és 1 ACK = 4 lépés." },
            { q: "13. Melyik TCP vezérlő bit szakítja meg azonnal / állítja vissza a kapcsolatot?", options: ["FIN", "PSH", "RST", "ACK"], correct: 2, explain: "RST (Reset) = a kapcsolat megszakítása, visszaállítása." },
            { q: "14. A kliens 49 152-es forrásportról küld HTTP kérést (célport 80). Mi lesz a szerver válaszának forrás- és célportja?", options: ["Forrás: 49 152, Cél: 80", "Forrás: 80, Cél: 49 152", "Forrás: 80, Cél: 80", "Forrás: 443, Cél: 49 152"], correct: 1, explain: "A szerver válaszában a forrás- és célport mindig felcserélődik!" },
            { q: "15. Melyik 3 OSI réteg alkotja együtt a TCP/IP Alkalmazási rétegét?", options: ["Alkalmazási, Megjelenítési, Viszony", "Alkalmazási, Szállítási, Hálózati", "Viszony, Szállítási, Fizikai", "Megjelenítési, Hálózati, Adatkapcsolati"], correct: 0, explain: "OSI 7. (Alkalmazási), 6. (Megjelenítési) és 5. (Viszony) réteg." },
            { q: "16. Melyik OSI réteg végzi a formázást (JPG, MKV), a tömörítést és a titkosítást?", options: ["Alkalmazási réteg", "Megjelenítési réteg (Presentation)", "Viszony réteg (Session)", "Szállítási réteg"], correct: 1, explain: "Ez a Megjelenítési réteg 3 fő feladata." },
            { q: "17. Melyik réteg indítja újra a megszakadt vagy hosszú ideig tétlen párbeszédeket (dialógusokat)?", options: ["Megjelenítési réteg", "Viszony réteg (Session)", "Hálózati réteg", "Alkalmazási réteg"], correct: 1, explain: "A dialógusok létrehozása, fenntartása és újraindítása a Viszony réteg feladata." },
            { q: "18. Mi jellemzi a Peer-to-Peer (P2P) hálózatokat?", options: ["Mindig kell dedikált központi szerver", "Dedikált szerver nélkül minden peer lehet kliens és szerver is", "Csak e-mail küldésre használható", "Nem használhat indexszervert"], correct: 1, explain: "P2P-ben nincs dedikált szerver; a szerepek kérésenként dőlnek el (hibrid P2P-ben lehet indexszerver)." },
            { q: "19. Melyik e-mail protokoll TÖRLI a leveleket a szerverről letöltés után (ezért nem ajánlott központi mentéshez)?", options: ["SMTP (25)", "POP / POP3 (TCP 110)", "IMAP (TCP 143)", "HTTP (TCP 80)"], correct: 1, explain: "A POP (TCP 110) törli a letöltött leveleket a szerverről; az IMAP csak másolatot tölt le." },
            { q: "20. Mit csinál az SMTP, ha a cél levelezőszerver átmenetileg nem elérhető vagy foglalt?", options: ["Azonnal törli a levelet", "Várakoztatja (spoololja) az üzenetet későbbi küldéshez", "Átvált POP3-ra", "Elküldi DNS-en"], correct: 1, explain: "Az SMTP várakoztatja (spoololja) az üzenetet, majd később újra próbálja elküldeni." },
            { q: "21. Melyik DNS erőforrásrekord tárolja egy végberendezés IPv6-címét, és melyik a levelezőszervert?", options: ["IPv6: A, Levelezés: NS", "IPv6: AAAA (quad-A), Levelezés: MX", "IPv6: MX, Levelezés: AAAA", "IPv6: NS, Levelezés: A"], correct: 1, explain: "A = IPv4, AAAA = IPv6, NS = hiteles névszerver, MX = levelezési (mail exchange) rekord." },
            { q: "22. Melyik példa tartozik az országkód alapú (ccTLD) felső szintű tartományok közé?", options: [".com és .org", ".hu, .au, .de", ".edu és .net", "cisco.com"], correct: 1, explain: "ccTLD = kétbetűs országkódok (.hu, .au, .de); gTLD = .com, .org, .net, .edu." },
            { q: "23. Mi a DHCPv4 DORA folyamatának helyes sorrendje?", options: ["DHCPOFFER → DHCPDISCOVER → DHCPACK → DHCPREQUEST", "DHCPDISCOVER → DHCPOFFER → DHCPREQUEST → DHCPACK", "DHCPREQUEST → DHCPDISCOVER → DHCPOFFER → DHCPACK", "SOLICIT → ADVERTISE → REQUEST → ACK"], correct: 1, explain: "DORA = Discover → Offer → Request → Ack." },
            { q: "24. Melyik állítás IGAZ a DHCPv6 protokollra?", options: ["Ugyanúgy ad alapértelmezett átjárót, mint a DHCPv4", "NEM ad alapértelmezett átjáró címet — azt a router Router Advertisement üzenetéből kapja a kliens", "Üzenetei: DISCOVER, OFFER, REQUEST, ACK", "TCP 67-es portot használ"], correct: 1, explain: "A DHCPv6 nem ad átjárót (Router Advertisement adja), üzenetei: SOLICIT, ADVERTISE, INFORMATION REQUEST, REPLY." },
            { q: "25. Mi a legfőbb különbség az SMB és az FTP között a tananyag szerint?", options: ["Az SMB csak letöltésre jó", "Az SMB hosszú távú kapcsolatot létesít, így a szerver erőforrásai úgy érhetők el, mintha helyben lennének a saját gépen", "Az FTP 3 fő funkciója között szerepel a nyomtatóvezérlés", "Az SMB két portot használ: 20 és 21"], correct: 1, explain: "Az SMB hosszú távú kapcsolattal helyi erőforrásként kezeli a szerver fájljait/nyomtatóit, míg az FTP minden átvitelnél új TCP 20-as adatkapcsolatot nyit." }
          ]
        }
      ]
    }
  ],

  cheatSheet: [
    {
      title: "14.1 Szállítási réteg 5 feladata",
      items: [
        "Alkalmazások között teremt logikai kapcsolatot (nem gépek között!).",
        "1. Beszélgetések követése • 2. Szegmentálás (TCP: szegmens, UDP: datagram) • 3. Fejléc + checksum • 4. Portszámok • 5. Multiplexelés (interleaved).",
        "Nincs tudomása: célgép típusáról, médiumról, útvonalról, torlódásról, hálózat méretéről."
      ]
    },
    {
      title: "14.2–14.3 TCP vs. UDP",
      items: [
        "TCP (RFC 793): 20 bájt (10 mező), kapcsolatorientált, megbízható, sorrendhelyes, flow control, stateful.",
        "UDP: 8 bájt (4 mező: Forrásport, Célport, Hossz, Checksum), best effort, kapcsolat nélküli, stateless, érkezési sorrend.",
        "TCP appok: HTTP/HTTPS, FTP, SMTP, POP3, IMAP, SSH, Telnet, adatbázisok.",
        "UDP appok: VoIP, élő streaming, DNS, DHCP, SNMP, TFTP."
      ]
    },
    {
      title: "14.4 Portcsoportok & 14 kötelező port",
      items: [
        "Well-known: 0–1023 • Registered: 1024–49151 (pl. RADIUS 1812) • Dynamic: 49152–65535 (össz. 2¹⁶ = 65 536).",
        "TCP portok: 20 (FTP adat), 21 (FTP vezérlés), 22 (SSH), 23 (Telnet), 25 (SMTP), 80 (HTTP), 110 (POP3), 143 (IMAP), 443 (HTTPS).",
        "UDP portok: 67 (DHCP szerver), 68 (DHCP kliens), 69 (TFTP), 161 (SNMP) • Mindkettő: 53 (DNS).",
        "Socket = IP + port • Socket pair = kliens + szerver socket • netstat: aktív TCP-kapcsolatok listázása."
      ]
    },
    {
      title: "14.5 Kézfogás, Flag-ek & Lezárás",
      items: [
        "3-utas kézfogás: SYN → SYN+ACK → ACK (ablakméret egyeztetése, full-duplex).",
        "6 vezérlő bit: SYN (szinkron), ACK (nyugta), FIN (lezárás), RST (megszakítás), PSH (azonnali átadás), URG (sürgős).",
        "Lezárás (4 lépés, bármelyik fél indíthatja): FIN →, ← ACK, ← FIN, ACK →.",
        "Válaszban a forrás- és célport mindig felcserélődik (TCP és UDP esetén is)!"
      ]
    },
    {
      title: "15.1–15.2 OSI 5–7 & Kliens-Szerver / P2P",
      items: [
        "OSI 7. Alkalmazási + 6. Megjelenítési + 5. Viszony = TCP/IP Alkalmazási réteg.",
        "Megjelenítési 3 feladat: Formázás (MKV/MPG/MOV, GIF/JPG/PNG), Tömörítés, Titkosítás.",
        "Viszony: dialógusok létrehozása, aktívan tartása, megszakadt/tétlen munkamenet újraindítása.",
        "P2P: nincs dedikált szerver, peer = kliens+szerver, hibrid indexszerver; BitTorrent, Direct Connect, eDonkey, Freenet."
      ]
    },
    {
      title: "15.3 Web & E-mail",
      items: [
        "HTTP (TCP 80/8080, nem biztonságos → HTTPS 443): GET (lekérés), POST (űrlap/adatfeltöltés), PUT (tartalom/kép feltöltés).",
        "E-mail (store-and-forward): SMTP (25, küldés, spoololás, fejléc: from/to/subject/date + törzs).",
        "POP (TCP 110): letöltés után törli a szerverről • IMAP (TCP 143): másolatokat tölt le, törlést szinkronizál."
      ]
    },
    {
      title: "15.4–15.5 DNS, DHCP, FTP, SMB",
      items: [
        "DNS (TCP/UDP 53): Root → TLD (gTLD: .com/.org/.net/.edu; ccTLD: .hu/.au/.de) → SLD; rekordok: A (IPv4), AAAA (IPv6), NS, MX; üzenet: Question, Answer, Authority, Additional; hibakeresés: nslookup.",
        "DHCPv4 (UDP 67/68): DORA (DISCOVER → OFFER → REQUEST → ACK) + DHCPNAK; DHCPv6: SOLICIT, ADVERTISE, INFORMATION REQUEST, REPLY (átjáró: Router Advertisement!).",
        "Statikus IP: router, switch, szerver, nyomtató • DHCP: általános végberendezések.",
        "FTP: pull/push, TCP 21 (vezérlő) + TCP 20 (adat, mindig új) • SMB: hosszú távú kapcsolat (helyi érzet), fájl+nyomtató+üzenet."
      ]
    }
  ]
};
