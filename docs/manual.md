# Manual

Open music sketchpad is for sketching music that mixes drawing with ordinary notation, for groups where people play at different levels. You draw on a timeline, listen to a rough version, and print a score and parts.

**[Open the app](https://bfk.github.io/open-music-sketchpad/)**

- [Your first piece](#your-first-piece)
- [Finding your way around](#finding-your-way-around)
- [Sections](#sections)
- [The pulse](#the-pulse)
- [Putting music on the page](#putting-music-on-the-page)
- [Writing notes](#writing-notes)
- [Loops](#loops)
- [Tap a loop](#tap-a-loop)
- [Parts and instruments](#parts-and-instruments)
- [Listening and checking](#listening-and-checking)
- [Saving and sharing](#saving-and-sharing)
- [Printing](#printing)
- [For the conductor and players](#for-the-conductor-and-players)
- [For a poet or other collaborator](#for-a-poet-or-other-collaborator)
- [When something goes wrong](#when-something-goes-wrong)
- [What it can't do yet](#what-it-cant-do-yet)

## Your first piece

![The first screen, with a draft of Everest](images/start.png)

1. Pick a **story** or a **shape**. The picture shows a draft of it.
2. Tap **Try another** until one interests you. Set the title, minutes and fullness if you like.
3. Tap **Open this draft**, then **Play**.
4. Tap something you don't like, and move it, change it or delete it.
5. Tap **Undo** freely.
6. Tap **Save** if you want to keep it. Otherwise it's gone when you close the tab.

To start with nothing on the page, choose **Blank**.

Under **Pitches**, a shape lets you choose any scale. River and Murmuration offer a short list: one mode throughout, or one shift to a second mode that shares some notes with the first. The other stories have pitches of their own. You can set the **Centre** for all of them. Every story has an idea behind it, explained under the buttons when you pick it. They leave the voice part empty, and the electronics are only names for sounds you'd need to find.

## Finding your way around

![A whole piece on one screen](images/whole.png)

From top to bottom, above the music:

- **Sections**, the coloured bands. Tap one to change it.
- **Timings**. Tap here to move the playhead.
- **Pulse**. Tap it to set how fast the conductor beats, or that there's no pulse.

Part names are down the left. Tap one to change the part. The drawing tools are along the bottom.

### Three views

| View | Use it for |
|---|---|
| **Whole** | The shape of the piece |
| **Section** | Drawing, moving and arranging, one section at a time |
| **Notes** | Reading and writing notation. Written notes get the room they need, so the seconds are unevenly spaced |

### On a touch screen

- Spread two fingers on the score to go in a view, pinch to come out, or slide them together to move around.
- Tap something to select it. Then drag it to move it. A finger can't move anything it hasn't selected first, so scrolling is safe.
- Drag the red dot at the end of a selected item to change its length.
- If you use a pencil, your fingers scroll while the pencil draws.

### On a keyboard

| Key | Does |
|---|---|
| Space | Play or stop |
| 1, 2, 3 | Whole, Section, Notes |
| + and − | Go in or out a view |
| Ctrl or ⌘ + Z | Undo. Add Shift to redo |
| Ctrl or ⌘ + D | Duplicate what's selected |
| Delete | Delete what's selected |
| Escape | Put the tool down and select nothing |

## Sections

![Section settings, with an open section followed by a staggered start](images/sections.png)

Tap a section's band to set its name, length, colour and **instruction to players**. You can also drag the end of a selected band. Everything inside stretches or shrinks to fit.

The **pitch field** is the set of notes the section draws on. Generated material uses it, and so does playback for held tones and clouds. It doesn't change notes you've already chosen.

**Order**, at the bottom, moves, duplicates, adds and deletes sections, with their music.

### Let the app fill some in

Under **Generate material**, choose a texture and how full it should be, then tap **Generate**. It only fills parts that are empty in that section. **Try another** replaces what was generated, but never anything you drew or changed.

### Sections with no fixed length

Tick **Open** when the players improvise and the conductor decides when to move on.

- The length becomes a guess, used for the page and for playback.
- Anything that reaches the end gets an arrow, meaning keep going until the cue. You can turn that on or off for each item.
- The timings start again from 0:00 afterwards. Nobody knows how long the open section will last, so the conductor restarts the stopwatch at the cue.

### Parts that start at different times

Open **Start parts at different times** and give each part a number of seconds, or a minus number to start early. **One at a time** spaces the pitched parts out for you. The section line then steps from part to part.

This moves the section line, not the music. Move the music yourself, or generate it afterwards.

## The pulse

![Pulse settings](images/pulse.png)

There's one pulse for everybody, in quarter notes a minute. Any stretch of the piece either has one or doesn't.

- **With a pulse,** the conductor beats it. Loops and written notes start on a beat. Parts can use different time signatures at once.
- **Without a pulse,** the conductor uses the timings and a stopwatch. Written notes are in free time, spread over the seconds you give them. Loops need a pulse to count against, so avoid them here.

**Change it partway** adds a change inside a section, at the playhead if it's there and otherwise halfway. When you change the speed, loops and written notes keep their place in beats.

## Putting music on the page

Choose a tool, then drag along a part. Tapping also works for everything except a line, and gives you a sensible length. The line and cue tools stay on until you choose another. The rest go back to **Select** so that you can adjust what you made.

| Tool | What players do | Worth knowing |
|---|---|---|
| **Line** | Follow the shape. Height is pitch within their range | Can slide, or step through the pitch field |
| **Held** | Hold one tone. Thickness is loudness | Set it to swell, grow, fade or stay even |
| **Cloud** | Scatter short notes, brushed notes or noises | Drag out a rectangle. Its height is the range |
| **Cell** | Repeat the boxed notes as told, until the arrow ends | Write the instruction yourself: *Any order*, *With long silences* |
| **Chord** | Play the stack, or choose from it | Starts as *Pick one* for melodic parts. Clear the instruction to have every note played |
| **Loop** | Repeat a rhythm in groups that drift apart and meet | See [Loops](#loops) |
| **Notes** | Read ordinary notation | See [Writing notes](#writing-notes) |
| **Poem** | Speak the words | The width shows how long the line should take |
| **Sample** | Play a sound file | Only the name is saved, not the audio |
| **Cue** | Watch the conductor | Goes across every part, and is numbered |
| **Note** | Read an instruction | Plain text on one part |

In cells and loops, join notes with a plus sign to play them together: `C4+E4+G4`. C4 is middle C.

## Writing notes

![Writing notes in the side panel](images/notes.png)

Draw with the **Notes** tool, or tap a staff you already have. Then, in the panel:

1. Choose a note length, and **Dot** or **Triplet** if you need it.
2. Tap the small staff at the height you want. The note goes on the end.
3. Tap a note to change it. The buttons then act on that note.

**Rest** adds a rest. **Up** and **Down** move a note a step.

### Chords

Select a note and tap **Chord**. Each tap on the staff then adds a note to it, or takes one out. Below the buttons you can choose which note of the chord the sharps and flats change.

### Expression

With a note selected you can add staccato, an accent, a tenuto mark, a fermata, a dynamic, or words above it.

A **hairpin** runs from the selected note to the next dynamic, or to the end of the measure if there isn't one. **Shorter** and **Longer** adjust it.

### Easier staves

Under **Staff**, a passage can have fewer than five lines:

- **Three lines:** high, middle and low. Players choose a note for each and keep to them.
- **Two lines:** high and low.
- **One line:** rhythm only.

Going to fewer lines loses the exact pitches, though undo brings them back.

Under **Noteheads**, **Crosses** on a five-line staff mean *follow the shape, on any pitches*.

To change every staff in a part at once, use the part's own settings.

### Typing instead

Every staff is also text, in a small part of [ABC notation](https://abcnotation.com/). An eighth note is the unit.

| Type | For |
|---|---|
| `A` `A2` `A4` `A/` | Eighth, quarter, half, sixteenth |
| `A3` | Dotted quarter |
| `A,` `A` `a` `a'` | The same note, going up by octaves |
| `^F` `_B` `=F` | F sharp, B flat, F natural |
| `z2` | Quarter rest |
| `[CEG]4` | Chord |
| `(3ABc` | Triplet |
| `A4-` before `A4` | Tie |
| `(ABc)` | Slur |
| `.A` `!>!A` `!tenuto!A` `!fermata!A` | Staccato, accent, tenuto, fermata |
| `!pp!` `!mf!` `!ff!` | Dynamics |
| `!<(!A2 B2 !<)!c2` | Crescendo over three notes. Use `>` for a decrescendo |
| `"Pick one"[CEG]4` | Words above |

Slurs can only be typed.

## Loops

A loop is a short rhythm that players repeat. Split into groups, they slide out of step and come back together.

- **Pattern:** tap the numbered notes to turn them on or off. **Smallest note** switches between eighths and sixteenths, without changing how the loop sounds unless notes fall between the eighths.
- **Groups:** how many ways the part divides, from one to four.
- **How they drift:**
  - **Slip:** every few times through, a group waits an extra eighth or sixteenth note.
  - **Unequal loops:** each group's loop is a different length.
- **The rhythm:** play all of it throughout, or let it change line by line.
  - **Fill in:** start with one note and rests everywhere else. Each line turns a rest into a note.
  - **Empty:** the reverse. Each line turns a note into a rest.
  - **Fill in, then empty:** go down the lines, then back up.
- **Players move to the next line:** after counting repeats, when they like, or when the conductor signals. The app works out the repeats from how long the loop lasts. Playback always counts.

The loop stays the same length the whole time, and the players keep counting through the rests.

On the page, the groups' lines part and rejoin. A ring marks where they meet, and **End where they meet** stops the loop there. **What players are told** shows the wording and the lines they'll see. Each printed part has pages that write out all its loops this way. A loop of more than 20 notes is too long for the box in the score, so it's only written out there.

## Tap a loop

A scratch pad for rhythms, made for a phone. A phone opens it straight away, and the score sketchpad is one link away. On anything bigger, it's **Tap a loop** on the first screen.

1. Pick a time signature and a length: one, two or four measures. Tap **Start** and listen for the count.
2. Tap your rhythm on the pad. It lands on the nearest sixteenth note and repeats straight away, so you can add to it each time round. Tap a box to add or take out a note. The shaded boxes are eighth notes.
3. Tap **Next** to hear a second part play the same rhythm on a loop of a different length. **Add a part** brings in more, up to four. **Shorter** and **Longer** move by a sixteenth.
4. **Fill in the rhythm** starts everyone together on one note and adds the rest one at a time. **Empty the rhythm** takes them away.
5. **Keep** gives it a name and saves it in the repo's `loops` folder, where anyone can see it. Until then it's a sketch, and closing the tab loses it. The first time, it asks for a [GitHub token](#setting-up-one-tap-saving).

To use one in a score, draw a loop, then choose from **Use a loop you kept** in its panel. It takes on the rhythm, the parts and the filling in. It keeps its own notes, place and length, and plays at the score's pulse. Its parts all start together, even if you brought them in one at a time.

It always plays at 84 quarter notes a minute. If your notes land late, try the phone's speaker, since Bluetooth headphones add a delay.

## Parts and instruments

You start with four pitched parts, percussion, keyboard, voice and electronics. Tap a part's name to rename it, change its clef and range, move it, split it, mute it or delete it. **+ Staff** adds one.

- **List the instruments** under *Who plays it*, with commas: `Clarinet, Alto sax, Viola`. Each then gets its own part in the right key and clef. The score itself is always in concert pitch.
- **For glockenspiel, marimba and the like**, set the kind to *Keyboard, mallets or plucked*.
- **For drums**, use *Unpitched percussion* with one, two or three lines.
- **Work on this part alone** hides the others and makes this one bigger.

**Piece** lists every part and its instruments together, which is quicker for a big change.

## Listening and checking

**Play** gives you a rough idea of timing, density and balance, not of how it will sound. **Hear it** plays one item. A sample with no audio is a quiet noise.

Clouds and cells come out differently every time in performance. **Piece → New realisation** gives you another version of that chance to listen to.

**Piece → Check for players** looks for trouble, and tapping a problem takes you to it. It flags things such as:

- a section that starts without a cue
- notes outside a part's range
- a loop with no pulse, or one still going when the pulse stops
- a fermata in one part while another is still counting
- more words than someone can comfortably speak
- a player left to count alone, or a part that rests for over two minutes

These are warnings, not rules. If you meant it, leave it.

## Saving and sharing

A piece is either a **sketch**, which isn't kept anywhere, or it's **saved in the repo** on GitHub. The button at the top right tells you which: it says **Save** when there's something to lose, and **Saved** when there isn't.

- **To play around,** ignore it. Close the tab and the sketch is gone.
- **To keep something,** tap **Save**. The first time, you choose a file name.

If you leave with unsaved changes, the app asks first. Reloading the page brings back what you were doing in that tab, but don't count on that instead of saving.

### Setting up one-tap saving

Tap **Save**, then **Set up one-tap saving**. That opens a page of its own, with steps for making a GitHub token. Your work stays open, and you go straight back to it. Give it access to this repo only, with *Contents: read and write* and a short expiry. Never put it in a message or a file.

Your browser keeps the token but may forget it after a while, so let your password manager save it as well. The token page is the only place a password manager should offer to fill anything. If it offers to fill a box in the score, don't let it. The app refuses to save anything that contains a GitHub token.

Without a token, use **Copy and open GitHub**. Paste, then commit. If the piece is already there, select everything before you paste. When you come back to the app, it checks that the piece arrived.

### Earlier versions

GitHub keeps every save. **Piece → Show earlier versions** lists them, and **Go back to this** opens one. Undo returns you to where you were. The old version only replaces the current one if you save it.

### Sharing

- **Copy a link to this piece** gives you an address to send people. It opens the last version you saved.
- If someone else saved a newer version, the app stops and asks before replacing anything.
- **Piece → Save to a file** makes a copy that doesn't need GitHub, and **Open a file** on the first screen opens it.

**The repo is public.** Don't save someone else's words or music there until they've agreed. See [pieces/README.md](../pieces/README.md).

Audio isn't saved with a piece, only the name of the file. You hear it until you close the page, then you need to choose the file again.

To rename or delete a piece, do it on GitHub, in the `pieces` folder.

## Printing

When you save a piece to the repo, GitHub makes a full set of PDFs within a minute or two and puts them on the **[scores branch](https://github.com/bfk/open-music-sketchpad/tree/scores)**:

- a conductor's score, on A3
- a part for each instrument, on A4
- a timing sheet

These are the ones to print for players.

For a quick copy without saving, use **Piece → Make PDF**. Choose the score, every part, or one part in any key. On an iPad or phone, **Share or print it** may appear afterwards. These PDFs are a little less sharp.

You can't control the page layout. The app breaks lines at barlines and leaves out staves that rest for a whole line.

## For the conductor and players

The first page of every score and part explains the signs. In short:

| You see | It means |
|---|---|
| A line | Follow its shape. Higher on the page is higher in your range |
| A black wedge | One held tone, louder where it's thicker |
| Dots, dashes, crosses | Scattered short notes, brushed notes, noises |
| A box with an arrow | Repeat what's in the box until the arrow ends |
| Stacked notes with a wedge | Play them all, or choose as the words say, and hold |
| Lines that part and join | Groups drifting apart. A ring is where they meet |
| A black triangle | A cue from the conductor |
| **= 72** in the strip | The pulse, in quarter notes a minute |
| **No pulse** in the strip | Watch the timings and the conductor |
| **Open** | Keep going until the conductor moves on |
| High, Middle, Low | Choose your own note for each line, and keep to it |

For the conductor:

- Use a stopwatch wherever there's no pulse.
- **Restart it at the cue after every open section.** The timings start again from 0:00 there.
- The timing sheet lists every event in order, in case you'd rather work from a list.

## For a poet or other collaborator

You don't need an account to look at a piece or listen to it.

1. Open the link you were sent. Nothing you do changes the original.
2. Tap **Play** and follow the coloured sections.
3. Use the **Poem** tool on the Voice part to place a line. Drag its end until the timing feels right. Two words a second is relaxed speech.
4. To send your work back, use **Piece → Save to a file** and send the file.

Check that you're happy for your words to be public before they go in the repo.

## When something goes wrong

| Problem | Try |
|---|---|
| The app looks out of date | Close the tab and open it again |
| A piece isn't on the first screen | It was never saved. Only pieces in the repo are listed |
| A sample is silent or just hiss | Choose the audio file again. It isn't saved with the piece |
| A drag scrolls the page instead | Tap the item first, then drag it |
| Nothing happens when I draw | Check which part you're over, and that a tool is chosen |
| The staff says *Free time* | There's no pulse there. Tap the Pulse strip to set one |
| A loop or staff jumps when I move it | It's moving to the nearest beat |
| Save asks for a token again | The browser forgot it. Fill it in from your password manager |
| The save is refused | The token has probably expired. Tap **Forget token** and make a new one |
| No new PDFs on the scores branch | Wait a couple of minutes, then look at **Scores** under the repo's [Actions](https://github.com/bfk/open-music-sketchpad/actions) |

## What it can't do yet

- Key signatures, grace notes, or two voices on one staff
- Stopping playback for a fermata
- Page layout
- Working on the same piece together at the same time

To suggest something, [open an issue](https://github.com/bfk/open-music-sketchpad/issues).
