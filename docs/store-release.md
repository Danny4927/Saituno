# Veröffentlichung in Google Play und F-Droid

Texte und Bilder für beide Stores liegen in `fastlane/metadata/android/` auf Deutsch und Englisch.

## Neue Version veröffentlichen

1. Version setzen: `npm run release:version 0.2.0`
2. Änderungen in `CHANGELOG.md` und in den beiden Dateien beschreiben, die der Befehl nennt (je höchstens 500 Zeichen).
3. Hat sich die Oberfläche geändert: `npm run store-assets` erneuert die Bilder.
4. `npm run release:check` ausführen, committen und nach `main` mergen.
5. Den passenden Tag auf diesen Commit setzen, zum Beispiel `v0.2.0`.

Der Tag startet `release.yml`. Der Workflow signiert die APK, legt sie ins GitHub-Release und lädt das App Bundle zu Google Play hoch, sobald das eingerichtet ist. F-Droid findet neue Tags selbst.

Aus der Version entsteht die Nummer, die Android vergleicht: `1.2.3` wird zu `10203`.

## Google Play einrichten

1. [Entwicklerkonto](https://play.google.com/console/signup) anlegen und die Identität bestätigen.
2. App „Saituno“ anlegen: kostenlos, Standardsprache Deutsch.
3. Bei der Play-App-Signatur den **eigenen vorhandenen Schlüssel** hochladen, also den aus `ANDROID_KEYSTORE_BASE64`. Sonst signiert Google mit einem anderen Schlüssel, und Nutzer können nicht zwischen Play, GitHub und F-Droid wechseln. Das lässt sich später nicht einfach ändern.
4. Das erste App Bundle von Hand in den geschlossenen Test hochladen. Es liegt als Artefakt `saituno-android-bundle` am Lauf des Release-Workflows.
5. Die Angaben unter „App-Inhalte“ ausfüllen:
   - Datenschutzerklärung: `https://danny4927.github.io/Saituno/privacy.html`
   - Werbung: nein
   - Anmeldung nötig: nein
   - Datensicherheit: Es werden keine Daten erhoben oder geteilt. Der Ton wird nur auf dem Gerät verarbeitet.
6. Neue private Konten: 12 Tester müssen 14 Tage ohne Unterbrechung teilnehmen. Danach den Zugriff auf die Produktion beantragen.

### Automatischer Upload

1. In der Google Cloud Console ein Projekt anlegen, die „Google Play Android Developer API“ einschalten, ein Dienstkonto anlegen und dafür einen JSON-Schlüssel erzeugen.
2. Das Dienstkonto in der Play Console unter „Nutzer und Berechtigungen“ einladen. Es braucht für Saituno die Rechte für Releases und den Store-Eintrag.
3. In GitHub unter „Settings → Secrets and variables → Actions“ eintragen:

| Art | Name | Wert |
| --- | --- | --- |
| Secret | `PLAY_SERVICE_ACCOUNT_JSON` | Inhalt der JSON-Datei |
| Variable | `PLAY_TRACK` | `alpha` (geschlossener Test), später `production` |
| Variable | `PLAY_RELEASE_STATUS` | leer lassen; nach der ersten Freigabe durch Google `completed` |

Ohne `PLAY_TRACK` wird der Upload übersprungen. Solange `PLAY_RELEASE_STATUS` leer ist, entsteht nur ein Entwurf, den du in der Play Console freigibst.

Der Upload überschreibt Texte und Bilder in der Play Console. Ändere sie deshalb nur im Repository.

## F-Droid einrichten

F-Droid nimmt nur Apps auf, die seit mindestens sechs Monaten öffentlich gepflegt werden. Saituno ist seit dem 15. November 2026 öffentlich, erfüllt das also ab dem **15. Mai 2027**.

1. Bei [GitLab](https://gitlab.com) anmelden und [fdroiddata](https://gitlab.com/fdroid/fdroiddata) forken.
2. `docs/fdroid/de.saituno.app.yml` als `metadata/de.saituno.app.yml` in einen neuen Branch kopieren. `versionName`, `versionCode`, `CurrentVersion` und `CurrentVersionCode` auf das neueste Release setzen, bei `commit` den vollständigen Hash des Tags eintragen (`git rev-parse v0.1.1`).
3. Einen Merge Request „New app: Saituno“ öffnen und die Vorlage ausfüllen.

Das Rezept nutzt reproduzierbare Builds: F-Droid baut die App selbst nach und liefert unsere signierte APK aus, wenn beide übereinstimmen. Dafür muss Node.js im Rezept dieselbe Version haben wie in `.nvmrc`. Ändere immer beide Stellen samt Prüfsumme.

Wechselt der Signaturschlüssel, muss auch `AllowedAPKSigningKeys` geändert werden.
