# Camouflagekaart - Zoek het dier!

Een interactieve educatieve installatie voor kinderen over camouflage in de natuur. Het project combineert een fysieke wereldkaart met LED-verlichting, Arduino-bediening en een webgebaseerde quiz-interface.

## 🛠️ Tech Stack

### Hardware
- **Raspberry Pi** - Hoofdcomputer die de applicatie draait
- **Arduino** - Bestuurt LED-strips en fysieke knoppen
- **MakeyMakey** - Joystick en continenten
- **LED Strips** - 2x 144 LED strips (FastLED library)
- **Fysieke knoppen** - 3 knoppen met LED-feedback
- **TV Scherm** - Voor weergave van de quiz-interface

### Backend
- **Python**
- **Flask** - Framework
- **Flask-SocketIO** - Websockets
- **pySerial** - Seriële communicatie met Arduino
- **gpiozero** - GPIO control voor Raspberry Pi

### Frontend
- **HTML**
- **CSS**
- **JavaScript** - Interactieve logica
- **Jinja** - Template engine
- **Socket.IO** - Websockets

### Hardware Componenten

#### 1. **Raspberry Pi**
- **Model:** Raspberry Pi
- **OS:** Raspberry Pi OS (Linux)

#### 2. **Arduino**
- **Baudrate:** 115200
- **Library:** FastLED (voor LED strip control)

#### 3. **LED Strips**
- **Type:** WS2812B of compatibel (FastLED)
- **Aantal:** 2 strips van 144 LEDs
- **Functie:** Visuele feedback voor continent selectie
- **Power:** Externe 5V voeding (niet via Arduino!)
- **Kleuren:** HSV kleuren per continent (data.json)

#### 4. **Fysieke Knoppen**
- **Aantal:** 3 stuks
- **Functies:**
  - Button 1: Hint trigger
  - Button 2: Sound trigger
  - Button 3: Select knop

#### 5. **MakeyMakey**
- **Functie:** 
  - Joystick navigatie
  - Continent selectie

#### 6. **Display**
- **Functie:** Weergave van quiz interface

### Data toevoegen

#### Stap 1: Bereid je afbeeldingen en audio voor

Voor elk nieuw dier heb je de volgende bestanden nodig:

1. **Afbeeldingen** (plaats in `/app/static/images/quizzes/[continent]/[diernaam]/`):
   - `[diernaam] wiki.jpg` - Duidelijke foto van het dier (voor info scherm)
   - `[diernaam].jpg` of `.webp` - Camouflage foto waar het dier verstopt is
   - `[diernaam] gevonden.png` - Highlight afbeelding met het dier gemarkeerd
   - `[diernaam] blur1.png` - Eerste hint
   - `[diernaam] blur2.png` - Tweede hint
   - `[diernaam] blur3.png` - Derde hint

2. **Audio** (plaats in `/app/static/audio/`):
   - `[diernaam].mp3` of `.m4a` of `.wav` - Geluid van het dier

**Voorbeeld:** Voor een "koala" in Oceanië:
```
/app/static/images/quizzes/Oceanie/koala/
├── koala wiki.jpg
├── koala.webp
├── koala gevonden.png
├── koala blur1.png
├── koala blur2.png
└── koala blur3.png

/app/static/audio/
└── koala.m4a
```

#### Stap 2: Voeg data toe aan data.json

Open [/app/static/data/data.json](app/static/data/data.json) en voeg een nieuw quiz object toe aan het juiste continent:

```json
{
  "id": 5,
  "animalName": "Koala",
  "animalImage": "/static/images/quizzes/Oceanie/koala/koala wiki.jpg",
  "camouflageImage": "/static/images/quizzes/Oceanie/koala/koala.webp",
  "highlightImage": "/static/images/quizzes/Oceanie/koala/koala gevonden.png",
  "hints": [
    "/static/images/quizzes/Oceanie/koala/koala blur1.png",
    "/static/images/quizzes/Oceanie/koala/koala blur2.png",
    "/static/images/quizzes/Oceanie/koala/koala blur3.png"
  ],
  "sound": "/static/audio/koala.m4a",
  "description": "<h2>Koala's zijn <strong>meesters in slapen!</strong></h2> <ul> <li>Hun grijze vacht laat hen opgaan in eucalyptusbomen.</li> <li>Ze slapen tot 22 uur per dag om energie te besparen.</li> </ul>",
  "choices": [
    "Koala",
    "Wasbeer",
    "Luiaard"
  ],
  "gridPosition": [3, 7, 11]
}
```

**Velden uitleg:**
- **id**: Uniek nummer binnen het continent (1, 2, 3, etc.)
- **animalName**: Naam van het dier
- **animalImage**: Pad naar de wiki foto
- **camouflageImage**: Pad naar de camouflage foto
- **highlightImage**: Pad naar de highlight afbeelding
- **hints**: Array met 3 hint afbeeldingen (van minst naar meest duidelijk)
- **sound**: Pad naar het geluidsbestand
- **description**: HTML beschrijving (gebruik `<h2>`, `<strong>`, `<ul>`, `<li>`)
- **choices**: Array met 3 antwoordopties (de juiste + 2 foute)
- **gridPosition**: Voor grid game - posities waar het dier zich bevind (0-12)

### Auteurs
Justin Descan, Bavo De Bondt, Jarno Pennoit, Mathijs De Langhe
