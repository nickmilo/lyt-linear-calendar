# LYT Linear Calendar

**Your life is bigger than a week.** See your whole year on one screen: twelve months, each a single line of days, with your trips, projects, launches and rest laid across them. Then plan it, live it and look back on it, all in plain Markdown notes in your vault.

By [Linking Your Thinking](https://www.linkingyourthinking.com). Also free on the web at [lytlinearcalendar.com](https://lytlinearcalendar.com).

![A year of Knowledge Accelerator in the LYT Linear Calendar: twelve months in lines, with workshops, live sessions, sprints and monthly themes laid across them](docs/ka-2027.png)

## Why a linear calendar

Month grids chop your year into boxes, and week views hide everything past Sunday. A linear calendar puts the year in a line, so you can see how long things really are, where they overlap, and where the open space is. It helps you shift perspective, adjust your bandwidth, and keep your memories.

Made by Nick Milo, creator of Linking Your Thinking.

![Nick Milo walking through the LYT Linear Calendar](docs/video-nick.png)

## What you can do

- **Drag across days to add an event.** Drag to move it, drag an edge to change its length.
- **Plan in categories.** Each gets its own color and mark, and you can show, mute or hide any of them.
- **Keep a Sometime list** for plans that have a month but no day yet.
- **Repeat things:** weekly, every other week, or monthly.
- **Write a Plan and a Reflection** for any event, and Intentions and a Reflection for the whole year.
- **Track Life Trends:** threads that run through the year, like energy, health or focus. *With the book.*
- **See it at a glance:** where your attention went and where you were, month by month. *With the book.*
- **Keep private events private.** Hide an event's name, or show a stand-in like "Gathering", on screen and on paper.
- **Print a poster of your year,** with the most complete print options you'll find in any calendar app (more below).
- **Pick a theme:** Play, Soft Paper or LYT Mode. It works on desktop, tablet and phone.

## Printing, done properly

Most apps hand you the same unwelcome system print dialog and hope for the best. The LYT Linear Calendar opens a live preview of your year on paper, with every choice beside it, so what you see is exactly what prints. Once you've used it, you'll wonder why more apps don't do this.

![The print preview: the year on a page, with the print choices beside it](docs/print-preview.png)

- **Toggle categories on and off** for this print, without touching your calendar.
- **Remove individual events:** click any event in the preview to leave it off the page. They're listed, so you can bring them back.
- **Your calendar, or a blank one to write on,** for any year.
- **US Letter or A4,** landscape, fitted to the page.
- **Color, or black and white** that still reads clearly, spans and marks included.
- **Text size** you can tune, with the actual point sizes shown.
- **Thick or thin span lines,** and the Sometime column folded away or shown.
- **Private events stay private:** hidden names stay hidden on paper.
- **True colors in every PDF viewer:** gradients are printed as solid color bands, so blues stay blue even in Preview.
- **Plain white paper,** whatever your Obsidian theme. On desktop the finished page opens in your browser to print or save as a PDF.

## Your notes are the calendar

Every event is a note. Nothing hides in a database, so your year stays yours: searchable, linkable and readable by any app.

- Every note with a `start` date (or a `month`, for Sometime plans) shows, wherever it lives. Notes with no dates are never read or changed.
- A new event becomes a note in the `Calendar/Linear` folder. You can change the folder in the plugin's settings.
- Moving or editing an event changes only its dates, category and `hide-name` properties and its `## Plan` and `## Reflection` sections. Your other properties and sections stay as they are.
- A file follows its event's name and dates only while it still has the name the calendar gave it. Names you chose stay.
- Deleting an event moves its note to the trash, as set in Obsidian (Files and links → Deleted files).

```
Linear/
  2027 Linear.md                ← the year: Intentions, Reflection
  2027-03-14 London trip.md     ← start, end (a span)
  2027-06-02 Launch day.md      ← start (a single date)
  Sometime/2027-04 Title.md     ← month (no day yet)
```

Properties: `start`, `end` (spans only), `month` (Sometime only), `category` (a list; a plain text value still reads), `hide-name`. A calendar made in the web app exports to exactly these notes.

## Example calendars

The web app comes with example years to explore. Here are a few.

**Work + Life:** a year of projects, training, trips and family, in three categories.

![Work + Life example](docs/example-work-life.png)

**LOTR:** the journey of the Fellowship, with battles, places and turning points.

![The Lord of the Rings timeline example](docs/example-lotr.png)

## Good to know

- **With the book.** Extra mark designs and the Advanced features (hiding event names, filtering by category marks, more special marks, At a glance, Focus, Places and Life Trends) come with the *Linking Your Thinking* book: connect your [LYT Pass](https://lytpass.com) from a category's card or the plugin's settings. Everything else is free.
- **Network use.** The calendar's font, Recursive, loads from Google Fonts. Without a connection it uses your system font. The "Pre-order the book" and "Connect LYT Pass" links open lytlinearcalendar.com and lytpass.com in your browser; after you sign in there, LYT Pass can send your unlocks back through an `obsidian://` link. The pass is checked on your device; it isn't sent anywhere or kept. Nothing else leaves your vault.
- **Printing (desktop).** To print on plain white, the calendar saves a temporary page in your system's temp folder and opens it in your browser.

## Building

No bundler and no dependencies. The shared core (`src/core`: drawing, export format and the whole interface, also used by the web app) and the plugin platform (`src/plugin`: the view, settings and the vault) are joined into one file:

```
npm run build              # node tools/build.mjs: writes main.js and styles.css
python3 test/smoke.py      # drives the built plugin in headless Chrome against a stand-in for Obsidian's API and an in-memory vault
```

`styles.css` scopes the core's styles to the view and leaves out rules Obsidian's plugin review flags.

## License

[GPL-3.0](LICENSE). "Linking Your Thinking" and "LYT" are trademarks of Linking Your Thinking and are not covered by this license.
