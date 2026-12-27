# LYT Linear Calendar

**Your life is bigger than a week.** I want to see my entire year on one screen. Every trip, every launch, every birthday, laid out in a line I can read at a glance.

And when plans change, which they will, I want to grab them and move them. No eraser required.

That's the LYT Linear Calendar. I've mapped my life on a linear calendar for over a decade, mostly on paper. This year, I built the version I always wanted, and it's free.

By [Linking Your Thinking](https://www.linkingyourthinking.com). Also free on the web at [lytlinearcalendar.com](https://lytlinearcalendar.com).

![A year of Knowledge Accelerator in the LYT Linear Calendar: twelve months in lines, with workshops, live sessions, sprints and monthly themes laid across them](docs/ka-2027.png)

Each row is a month. Each box is a day. Twelve rows, and that's the whole year.

## Why a linear calendar

Don't get rid of week view if you like it. Week view is great to see the week. But it's really bad at seeing the bigger picture. That's where the Linear Calendar helps.

- **Shift perspective**: The week view keeps you thinking small. The linear calendar helps you see the big picture.
- **Adjust your bandwidth**: Are you overbooking yourself? Do you see back-to-back or concurrent demands on your energy? When you see a lot of events clustering together, you probably need to prioritize what really matters. What can you reschedule (or re-think)?
- **Preserve your memories**: This is my favorite reason. In a single view, you have a way to remember so much of your life's context so fast.

I don't know when the Linear Calendar started for personal use, but from what I can tell, I was one of the first to design them and talk about them online in 2012.

[![Nick Milo walking through the LYT Linear Calendar](docs/video-nick.png)](https://www.youtube.com/watch?v=e3DavWHqM5Q)

## How to use your linear calendar

I think of it as three layers.

1. Start with life events: birthdays, anniversaries, trips, vacations.
2. Then add your obligations: deadlines, launches, the big work commitments.
3. Then the sneaky ones. These are efforts with no deadline that still take up room in your head, like learning a new skill or chipping away at a creative project. If you only track the things with deadlines, you'll always feel like you have more capacity than you do.

Now, you might be wondering why I don't just sync this with Google Calendar.

That's on purpose. I don't want every Zoom call and dentist reminder flooding in. Every date on here is one I chose to add, and that's why I can read the thing.

## What you can do with your linear calendar

- **Add an event:** drag across the days and type a name.
- **Change it:** if the dates change, I just drag it. If it runs long, I grab the end and pull.
- **Copy it:** hold Option on a Mac, or Alt on Windows, and drag.
- **Use categories:** each has its own color and mark. Click one to turn it off, or Command-click it (Control-click on Windows) to see only that one.
- **Park it in Sometime** when you know the month but not the day. Most of next year is still a maybe, and now the maybes have somewhere to sit.
- **Repeat it:** weekly, every other week, or monthly.
- **See where your year goes:** At a glance adds it up, Focus marks what had your attention, and Places shows where you were. Turn them on in Display.
- **Write about it:** a Plan and a Reflection for any event, and Intentions and a Reflection for the whole year.
- **Keep it private:** hide an event's name, or show a stand-in like "Gathering", on screen and on paper.
- **Line up the weekends:** start each month under its own weekday, so Saturdays and Sundays stack down the year. Turn it on in Display.
- **Pick a theme:** Play, Soft Paper or LYT Mode. It works on desktop, tablet and phone.

## Two checks to run on your year

- **First, catch your clusters.** Scan down the calendar for places where big things stack up in the same weeks. That's your early warning system for burnout.
- **Second, break your chains.** Scan across for one commitment running straight into the next with no gap. We tend to assume we can roll from one intense stretch right into another. But all of us need recovery time, and a chain shows you where to put it.

## Amazingly robust printing options

Hit Print, then choose color or black and white, Letter or A4, and which categories to include. You can even print a blank one to fill in by hand. Put it on your wall, or fold it into your notebook.

![The print preview: the year on a page, with the print choices beside it](docs/print-preview.png)

You see the page before you print it. You can also:

- Click an event in the preview to leave it off the page, and bring it back later.
- Change the text size, and choose thick or thin lines.
- Print on 11 × 17, for wider days to write in. For A3, choose A4, save it as a PDF, and print that at 141%.
- Fold away the Sometime column.
- Keep private names hidden on paper.

It always prints on plain white, whatever your Obsidian theme. On a computer, the page opens in your browser, where you print it or save it as a PDF. Printing isn't available on phones and tablets.

## Every event is just a note

Every event is its own note. It's a plain Markdown file with a property called start for the date, and end if it runs longer than a day.

So your calendar is made of the same stuff as the rest of your notes. You can link to an event. You can write inside it. And if this app disappeared tomorrow, you'd still have every one of those files. No lock-in.

- Every note with a `start` date (or a `month`, for Sometime plans) shows, wherever it lives. Notes with no dates are never read or changed.
- A new event becomes a note in the `Calendar/Linear` folder. You can change the folder in the plugin's settings.
- New notes can start from a template of yours, with your own properties and layout: choose a note under Template for new notes in the plugin's settings. `{{title}}`, `{{date}}`, `{{start}}`, `{{end}}`, `{{month}}`, `{{year}}` and `{{category}}` are filled in. Keep the headings `## Plan` and `## Reflection` so the calendar can find them.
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

- **With the book.** If you want a little extra, there are bonus colors and marks that come with my book, *Linking Your Thinking*, which comes out June 2027. Extra mark designs and the Advanced features (a vertical view, hiding every event name at once, filtering by category marks, more special marks and Life Trends) come with it: connect your [LYT Pass](https://lytpass.com) from a category's card or the plugin's settings. Everything else is free. The extras need a purchase (the Linking Your Thinking book) and a free LYT Pass account, which uses your email address. The majority of the calendar needs neither.
- **Network use.** The calendar's font, Recursive, loads from Google Fonts. Without a connection it uses your system font. The "Pre-order the book" and "Connect LYT Pass" links open lytlinearcalendar.com and lytpass.com in your browser; after you sign in there, LYT Pass can send your unlocks back through an `obsidian://` link. The settings also link to the book on Amazon, this page's issues and our email address. The pass is checked on your device; it isn't sent anywhere or kept. Nothing else leaves your vault.
- **Printing (desktop).** To print on plain white, the calendar saves a temporary page in your system's temp folder and opens it in your browser.

Made by Nick Milo, creator of Linking Your Thinking.

## Building

No bundler and no dependencies. The shared core (`src/core`: drawing, export format and the whole interface, also used by the web app) and the plugin platform (`src/plugin`: the view, settings and the vault) are joined into one file:

```
npm run build              # node tools/build.mjs: writes main.js and styles.css
python3 test/smoke.py      # drives the built plugin in headless Chrome against a stand-in for Obsidian's API and an in-memory vault
```

`styles.css` scopes the core's styles to the view and leaves out rules Obsidian's plugin review flags.

## License

[GPL-3.0](LICENSE). "Linking Your Thinking" and "LYT" are trademarks of Linking Your Thinking and are not covered by this license.
