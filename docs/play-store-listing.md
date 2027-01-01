# Angaben für den Google-Play-Eintrag

Vorlage zum Ausfüllen der Play Console. Die Bezeichnungen in der Console können leicht abweichen. Den Ablauf beschreibt [store-release.md](store-release.md).

## App anlegen

| Feld | Angabe |
| --- | --- |
| App-Name | Saituno – Stimmgerät |
| Standardsprache | Deutsch (de-DE) |
| App oder Spiel | App |
| Kostenlos oder kostenpflichtig | Kostenlos |
| Paketname | `de.saituno.app` |

## Store-Eintrag

Die Dateien liegen für Deutsch in `fastlane/metadata/android/de-DE/` und für Englisch in `fastlane/metadata/android/en-US/`.

| Feld | Datei | Grenze |
| --- | --- | --- |
| App-Name | `title.txt` | 30 Zeichen |
| Kurzbeschreibung | `short_description.txt` | 80 Zeichen |
| Vollständige Beschreibung | `full_description.txt` | 4000 Zeichen |
| Versionshinweise | `changelogs/<Versionsnummer>.txt` | 500 Zeichen |
| App-Symbol | `images/icon.png` | 512 × 512 |
| Vorstellungsgrafik | `images/featureGraphic.png` | 1024 × 500 |
| Screenshots Smartphone | `images/phoneScreenshots/` | 2 bis 8 Bilder |
| Screenshots 7-Zoll-Tablet | `images/sevenInchScreenshots/` | bis 8 Bilder |
| Screenshots 10-Zoll-Tablet | `images/tenInchScreenshots/` | bis 8 Bilder |
| Video | leer lassen | freiwillig |

Die Bilder nach ihrer Nummer geordnet hochladen.

## Store-Einstellungen

| Feld | Angabe |
| --- | --- |
| Kategorie | Musik & Audio |
| Tags | die passendsten aus der Liste der Console, zum Beispiel zu Musikinstrumenten |
| E-Mail | `webmaster@digital-medic.de` |
| Website | `https://saituno.de` |
| Telefon | freiwillig |

E-Mail-Adresse und Telefonnummer sind im Store öffentlich.

## App-Inhalte

| Bereich | Antwort |
| --- | --- |
| Datenschutzerklärung | `https://saituno.de/privacy.html` |
| Werbung | Nein, die App enthält keine Werbung |
| App-Zugriff | Alle Funktionen sind ohne besonderen Zugriff verfügbar |
| Zielgruppe | 13–15, 16–17 und ab 18 Jahren |
| Spricht die App ungewollt Kinder an? | Nein |
| Werbe-ID | Nein, die App nutzt keine Werbe-ID |
| Nachrichten-App | Nein |
| App einer Behörde | Nein |
| Finanzfunktionen | Keine |
| Gesundheitsfunktionen | Keine |

Jüngere Altersgruppen nicht auswählen: Dann gelten zusätzlich Googles Richtlinien für Familien.

### Datensicherheit

| Frage | Antwort |
| --- | --- |
| Erhebt oder teilt die App Nutzerdaten der genannten Arten? | Nein |

Begründung: Google zählt nur Daten als erhoben, die das Gerät verlassen. Saituno wertet den Ton auf dem Gerät aus und überträgt ihn nicht. Auch die Einstellungen bleiben auf dem Gerät. Ändert sich das, muss diese Angabe vor dem Release angepasst werden.

### Altersfreigabe (IARC-Fragebogen)

- E-Mail: `webmaster@digital-medic.de`
- Kategorie: alle anderen App-Arten (kein Spiel, kein soziales Netzwerk)
- Gewalt, Angst, Sexualität, Sprache, Drogen, Glücksspiel: jeweils Nein
- Austausch zwischen Nutzern, nutzergenerierte Inhalte: Nein
- Weitergabe des Standorts: Nein
- Käufe digitaler Güter: Nein

Zu erwarten ist die niedrigste Einstufung, in Deutschland „USK ab 0 Jahren“.

### Berechtigungen

| Berechtigung | Zweck |
| --- | --- |
| `RECORD_AUDIO` | Tonhöhe des Instruments erkennen, nur nach Tippen auf „Mikrofon aktivieren“ |
| `MODIFY_AUDIO_SETTINGS` | Audioeingang für die Web-Ansicht |
| `INTERNET` | von Capacitor benötigt; die App selbst überträgt keine Nutzerdaten |

## Veröffentlichung

- Länder: alle, oder zuerst Deutschland, Österreich und die Schweiz
- Preis: kostenlos. Eine kostenlose App kann später nicht kostenpflichtig werden.

## Von dir zu entscheiden

- **Kontotyp:** Ein Organisationskonto braucht eine D-U-N-S-Nummer, dafür entfällt der Test mit 12 Personen. Bei einem neuen privaten Konto ist er Pflicht.
- **Händlerstatus in der EU:** Google fragt, ob du als Händler auftrittst. Bei „Ja“ stehen Anschrift, E-Mail und Telefonnummer öffentlich im Store. Das Impressum nennt ein Gewerbe; prüfe, was für dich zutrifft.
- **Test auf echten Geräten:** Mikrofon und Messgenauigkeit sind laut [Release-Checkliste](PHASE_6_RELEASE_CHECKLIST.md) noch nicht auf echten Geräten geprüft. Erledige das vor der Produktion.
