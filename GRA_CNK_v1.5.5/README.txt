# Gra terenowa CNK – PWA v4b (HTTPS, offline, per-tablet progress)

## Kluczowe założenia
- Każda z 6 grup ma **dedykowany tablet** → postęp zapisany lokalnie (`localStorage`) per tablet.
- Aplikacja jest PWA, działa **offline** po zainstalowaniu (Add to Home Screen).
- Do rejestracji Service Workera na Androidzie wymagany jest **HTTPS** (poza `localhost`).

## Pliki do edycji
- `tasks.json` – treści zadań (HTML w `prompt` dozwolony; obrazki w folderze `images/`).
- `config.json` – ustawienia gry: `gameId`, `pin`, `mainTasksToSolve`, `altLimit`, `title`.
- `service-worker.js` – podbij `CACHE_VERSION` po większych zmianach, by wymusić update na tabletach.

## Dev (na PC)
1) `python -m http.server 8000` i otwórz `http://localhost:8000`.
2) Edytuj `tasks.json`/`config.json`, odśwież (Ctrl+F5). Po większych zmianach → zwiększ `CACHE_VERSION`.

## Produkcja (na tabletach)
- Hostuj pliki pod HTTPS na serwerze wewnętrznym.
- Na każdym tablecie: otwórz adres, **Dodaj do ekranu głównego**, uruchom raz online.
- Tablet przypisz do konkretnej grupy (najlepiej naklejki 1..6).

