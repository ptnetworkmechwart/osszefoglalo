# NetQuest — 14. és 15. Modul Dolgozatfelkészítő (Mobilra)

Interaktív, játékokkal teletűzdelt, mobilra optimalizált **2×45 perces** dolgozatfelkészítő weboldal a **14. modul (A szállítási réteg)** és a **15. modul (Az alkalmazási réteg)** teljes anyagából, valós idejű **tanári megfigyelő és elkalandozás-figyelő** felülettel.

- **Diák link (GitHub Pages):** `https://ptnetworkmechwart.github.io/osszefoglalo/`
- **Tanári felület:** `https://ptnetworkmechwart.github.io/osszefoglalo/tanar.html`
- **Tanári PIN kód:** `tanar2026` (vagy `dori123`)

## GitHub Pages bekapcsolása (10 másodperc)
1. Nyisd meg a GitHubon a repóban a **Settings → Pages** menüt.
2. A **Build and deployment / Branch** résznél válaszd ki a **`main`** ágat és a **`/ (root)`** mappát, majd kattints a **Save** gombra.
3. Kb. 30–60 másodperc múlva élesedik az oldal a fenti linken!

## Főbb funkciók
- **Szigorú osztálylista (28 fő):** A diákok csak a megadott névsorból tudnak belépni — nem lehet kitalált vagy tréfás neveket beírni.
- **2×45 perces, 12 pályás játékos felépítés:**
  - **1. óra (14. Modul — 6 pálya):** Szállítási réteg 5 feladata (Csomag-Válogató), TCP vs. UDP Párbaj, interaktív TCP (20 B) & UDP (8 B) Fejléc-Építő, Portvadász (14 kötelező port, IANA tartományok, Socket, `netstat`), 3-utas kézfogás + 4-lépéses lezárás + Flag-dekóder + portcsere, 14. Modul Boss Harc.
  - **2. óra (15. Modul — 5 pálya):** OSI 5–7. réteg Torony, Kliens-Szerver vs. P2P, Web (URL, HTTP GET/POST/PUT) & E-mail (SMTP/POP/IMAP), DNS Nyomozóiroda (gTLD/ccTLD/SLD, A/AAAA/NS/MX, `nslookup`), DHCP DORA & DHCPv6 + FTP/SMB.
  - **12. pálya — Nagy Dolgozat-Szimulátor:** 25 kérdéses vegyes felmérő, százalékkal, várható 1–5 jeggyel és részletes Hibajavító Áttekintővel.
- **Valós idejű Tanári Felület (`tanar.html`):**
  - Mind a 28 diák előre listázva (látszik, ki nem lépett még be).
  - Élő pontszám (XP), 14. és 15. modul bontás, haladás %, vizsgaeredmény és pontosság.
  - **Elkalandozás-figyelő:** Azonnal pirosan villogva jelez (hangjelzéssel is!), ha valaki más alkalmazásra, másik böngészőfülre vagy osztott képernyőre vált a telefonján, és időbélyeggel naplózza, hányszor és hány másodpercig volt távol.
  - **1 kattintásos figyelmeztetés küldése** a diák telefonjára, **Puskázó tiltás/engedélyezés**, **Excel/CSV export** és **Új óra / Nullázás**.
