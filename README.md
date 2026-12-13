# Pilecki AI Mafia

Jednostronicowa strona grupy mentoringowej „Pilecki AI Mafia” — rodziny ludzi, którzy robią biznes z AI.

**Strona:** https://pajdex.github.io/pilecki-ai-mafia/

## Co jest na stronie

- ekran startowy z ilustracją zachodu słońca nad miastem,
- sekcje: Rodzina, Misje (6 kart z poziomem trudności), Szef, Zasady rodziny, FAQ,
- przycisk „Dołącz do rodziny” z animacją „Misja zaliczona”,
- pasek z gwiazdkami i licznikiem, które rosną w miarę czytania strony,
- intro jak ekran ładowania (klik lub klawisz pomija), paralaksa miasta i animacje przy przewijaniu,
- na komputerze kursor-celownik ze śladem i karty misji przechylane w 3D, na telefonie iskry po dotknięciu.

## Technika

Czysty HTML, CSS i JavaScript, bez budowania. Wystarczy otworzyć `index.html`. Grafiki to własne SVG, fonty Anton i Barlow pochodzą z Google Fonts. Strona działa na telefonie i komputerze oraz przy włączonym „ogranicz ruch” wyłącza animacje, ekran ładowania i własny kursor.

## Do uzupełnienia

- imię i nazwisko mentora, opis i cytat (sekcja „Szef” w `index.html`),
- link do zapisów: podmień `href="#"` w przyciskach z klasą `join`,
- treści przykładowe: misje, zasady i FAQ.

## Zrzuty ekranu

W folderze [`zrzuty/`](zrzuty/): wersja na telefon i na komputer.
