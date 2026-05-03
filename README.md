# StrumSheet

A web-based tool for creating and visualizing strumming patterns with an integrated metronome.

## Features

- **Visual Pattern Editor**: Click cells to cycle through strum types (down, up, mute, rest)
- **Keyboard Navigation**: Rapid pattern entry using keyboard shortcuts
- **Multiple Subdivisions**: Support for 8th notes, 16th notes, triplets, and various time signatures
- **Accents**: Mark emphasized strums with accent notation
- **Metronome**: Built-in metronome with adjustable BPM (40-240)
- **Export**: Export your patterns as PNG, JPEG, or PDF
- **Multi-pattern Support**: Create and manage multiple patterns with optional labels

## Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd strumsheet
```

2. Install dependencies:
```bash
pip install -r requirements.txt
```

3. Install Playwright browsers (required for PDF/image export):
```bash
playwright install
```

## Usage

1. Start the server:
```bash
python main.py
```

2. Open your browser to `http://localhost:8000`

## Keyboard Shortcuts

Once you click on a cell to focus it, you can use:

- **`d`** - Down strum (↓)
- **`u`** - Up strum (↑)
- **`x`** - Muted strum (×)
- **`r`** - Rest (empty)
- **`a`** - Toggle accent (<)
- **`←` `→`** - Navigate between cells in the same measure
- **`↑` `↓`** - Navigate between measures and patterns

Keyboard input automatically advances to the next cell after setting a strum type.

## Pattern Types

- **8th notes** - 4/4 time with 8 subdivisions
- **16th notes** - 4/4 time with 16 subdivisions
- **Triplets** - 4/4 time with triplet subdivisions
- **8th notes 3/4** - 3/4 time with 8th notes
- **8th notes 6/8** - 6/8 time with 8th notes

## Tech Stack

- **Backend**: FastAPI, Python
- **Frontend**: Vanilla JavaScript, HTML, CSS
- **Export**: Playwright (headless browser for rendering)
- **Fonts**: IBM Plex Sans & IBM Plex Mono

## License

MIT
