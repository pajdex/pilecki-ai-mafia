# Pilecki AI Mafia

Jednostronicowa strona grupy mentoringowej „Pilecki AI Mafia” — rodziny ludzi, którzy robią biznes z AI.

**Strona:** https://pajdex.github.io/pilecki-ai-mafia/

## Co jest na stronie

- na górze ilustracja z Mateuszem, labradorem i border collie,
- sekcje: Rodzina, Misje (6 kart z poziomem trudności), Szef, Zasady rodziny, FAQ,
- przycisk „Dołącz do rodziny” z animacją „Misja zaliczona”,
- pasek z gwiazdkami i licznikiem, które rosną w miarę czytania strony,
- intro jak ekran ładowania (klik lub klawisz pomija), animacje przy przewijaniu,
- na komputerze kursor-celownik ze śladem i karty misji przechylane w 3D, na telefonie iskry po dotknięciu.

## Technika

Czysty HTML, CSS i JavaScript, bez budowania. Wystarczy otworzyć `index.html`. Ilustracje misji to własne SVG, fonty Anton i Barlow pochodzą z Google Fonts. Strona działa na telefonie i komputerze oraz przy włączonym „ogranicz ruch” wyłącza animacje, ekran ładowania i własny kursor.

## Ilustracja na górze

To `img/szef.webp` i mniejsza `img/szef-maly.webp`. Żeby ją podmienić, zapisz nową pod tymi nazwami (WebP, szerokość 1600 i 900 px).

Skrypt `npm run portret -- zdjecia/plik.jpg [--z-psem]` przerabia zwykłe zdjęcie na styl ilustracji (wycięcie tła na macOS, posteryzacja, kontury) i zapisuje wynik w `img/`. Foldery `zdjecia/` i `zrodla/` nie trafiają do repozytorium.

## Do uzupełnienia

- historia Mateusza i cytat (sekcja „Szef” w `index.html`),
- link do zapisów: podmień `href="#"` w przyciskach z klasą `join`,
- treści przykładowe: misje, zasady i FAQ.

## Zrzuty ekranu

W folderze [`zrzuty/`](zrzuty/): wersja na telefon i na komputer.
