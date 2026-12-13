# Pilecki AI Mafia

Jednostronicowa strona grupy mentoringowej „Pilecki AI Mafia” — rodziny ludzi, którzy robią biznes z AI.

**Strona:** https://pajdex.github.io/pilecki-ai-mafia/

## Co jest na stronie

- na górze animowana ilustracja: Mateusz z labradorem i border collie nad miastem, paralaksa, auta na moście, łodzie, neony i dym z cygara,
- sekcje: Rodzina, Misje (6 kart z poziomem trudności), Szef, Zasady rodziny, FAQ,
- przycisk „Dołącz do rodziny” z animacją „Misja zaliczona”,
- pasek z gwiazdkami i licznikiem, które rosną w miarę czytania strony,
- intro jak ekran ładowania (klik lub klawisz pomija), animacje przy przewijaniu,
- na komputerze kursor-celownik ze śladem i karty misji przechylane w 3D, na telefonie iskry po dotknięciu.

## Technika

Czysty HTML, CSS i JavaScript, bez budowania. Wystarczy otworzyć `index.html`. Ilustracje misji to własne SVG, fonty Anton i Barlow pochodzą z Google Fonts. Strona działa na telefonie i komputerze oraz przy włączonym „ogranicz ruch” wyłącza animacje, ekran ładowania i własny kursor.

## Animowany nagłówek

Silnik to `hero.js` (zwykłe płótno 2D, bez bibliotek). Rysuje dwie warstwy (`img/hero-tlo.webp` z miastem i `img/hero-przod.webp` z postaciami), a między nimi pojazdy wycięte z ilustracji (`img/hero-auta.webp`). Kamera reaguje na mysz, przechylenie telefonu lub dotyk, a bez nich sama powoli się porusza. Bez JavaScriptu i przy „ogranicz ruch” zostaje nieruchomy `img/hero.webp`.

Warstwy buduje skrypt (wycinanie postaci wymaga macOS 14+):

```
swift narzedzia/wytnij.swift zrodla/miasto-szef.jpg zrodla/wyciecie.png
node narzedzia/warstwy.js zrodla/miasto-szef.jpg zrodla/wyciecie.png
```

Współrzędne dróg, aut i łodzi w tym skrypcie pasują do tej jednej ilustracji. Przy nowej trzeba je wyznaczyć od nowa.

Skrypt `npm run portret -- zdjecia/plik.jpg [--z-psem]` przerabia zwykłe zdjęcie na styl ilustracji (wycięcie tła na macOS, posteryzacja, kontury) i zapisuje wynik w `img/`. Foldery `zdjecia/` i `zrodla/` nie trafiają do repozytorium.

## Do uzupełnienia

- historia Mateusza i cytat (sekcja „Szef” w `index.html`),
- link do zapisów: podmień `href="#"` w przyciskach z klasą `join`,
- treści przykładowe: misje, zasady i FAQ.

## Zrzuty ekranu

W folderze [`zrzuty/`](zrzuty/): wersja na telefon i na komputer.
