# Pilecki AI Mafia

Jednostronicowa strona grupy mentoringowej „Pilecki AI Mafia” — rodziny ludzi, którzy robią biznes z AI.

**Strona:** https://pajdex.github.io/pilecki-ai-mafia/

## Co jest na stronie

- filmowy ekran startowy: warstwy miasta o zachodzie, mgła, odbicia w mokrym asfalcie, ziarno i flary,
- plakat szefa rodziny z labradorem i border collie,
- sekcje: Rodzina, Misje (6 kart z poziomem trudności), Szef, Zasady rodziny, FAQ,
- przycisk „Dołącz do rodziny” z animacją „Misja zaliczona”,
- pasek z gwiazdkami i licznikiem, które rosną w miarę czytania strony,
- intro jak ekran ładowania (klik lub klawisz pomija), paralaksa miasta i animacje przy przewijaniu,
- na komputerze kursor-celownik ze śladem i karty misji przechylane w 3D, na telefonie iskry po dotknięciu.

## Technika

Czysty HTML, CSS i JavaScript, bez budowania. Wystarczy otworzyć `index.html`. Grafiki są własne (SVG i warstwy malowane skryptem `npm run miasto`), fonty Anton i Barlow pochodzą z Google Fonts. Strona działa na telefonie i komputerze oraz przy włączonym „ogranicz ruch” wyłącza animacje, ekran ładowania i własny kursor.

## Portret na plakacie

Na plakacie jest ilustracja zrobiona ze zdjęcia z labradorem; border collie jest narysowany ręcznie (`img/border-collie.svg`). Żeby podmienić zdjęcie:

1. Wrzuć plik do `zdjecia/` (JPG, PNG lub HEIC), dobrze oświetlony, z wyraźnie widoczną postacią.
2. W folderze projektu uruchom:

```sh
npm install
npm run portret -- zdjecia/mateusz.jpg            # sam człowiek
npm run portret -- zdjecia/mateusz.jpg --z-psem   # człowiek i pies, każdy osobno
```

3. Obejrzyj `index.html` w przeglądarce, potem: `git add img index.html && git commit -m "Portret szefa" && git push origin HEAD:main`.

Skrypt wycina tło (na macOS, lokalnie, bez wysyłania zdjęcia gdziekolwiek), posteryzuje, rysuje kontury i koloruje w stylu strony, a wynik zmniejsza do WebP. Na innym systemie podaj PNG z usuniętym tłem (bez `--z-psem`). Foldery `zdjecia/` i `zrodla/` nie trafiają do repozytorium.

## Do uzupełnienia

- historia Mateusza i cytat (sekcja „Szef” w `index.html`),
- link do zapisów: podmień `href="#"` w przyciskach z klasą `join`,
- treści przykładowe: misje, zasady i FAQ.

## Zrzuty ekranu

W folderze [`zrzuty/`](zrzuty/): wersja na telefon i na komputer.
