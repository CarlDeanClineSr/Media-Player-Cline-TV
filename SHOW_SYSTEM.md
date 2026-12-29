# Picture Show

[Picture Show](https://www.oldtvandmovies.com/) opens the illustrated movie guide. The regular player streams from the Archive only after Play. The [Classic TV cabinet](https://www.oldtvandmovies.com/classic.html) keeps the old controls, favorites and channel resume positions. Old links using a channel, program ID and time still open that cabinet.

The [A–Z guide](https://www.oldtvandmovies.com/guide.html) searches titles, years, subjects and synopses. Search keeps the selected channel until you choose another one or All. Exact titles come first and clearing the search restores alphabetical order. Try `E.T.`, `science fiction movies`, `westerns` or `Star Trek S01E01`. Classic TV uses the same search and has a Picture Show button to return home. Every movie has an HTML page, a poster, a synopsis, sharing metadata and its Archive source. The [Kolchak collection](https://www.oldtvandmovies.com/guide.html?q=Kolchak) puts the two TV movies before all 20 episodes. Search also accepts “Kolchac” and “Night Stalker”. My list and playback progress are local to the browser.

## Programming

- The twelve files under [library/channels](library/channels/) are the shared playback source. CH 1 has the handpicked selection. CH 2 through CH 12 carry the remaining films in order. The two Home Alone tapes are on CH 5, Kolchak stays on CH 6, and both Star Trek series stay together on CH 9.
- Use one Markdown bullet per program with its title, a spaced em dash and a direct HTTPS video URL. Use each file once. Keep each channel in alphabetical order.
- Only reviewed programs belong in these files. Check content, availability, rights, picture and sound before adding a new program. The separate [film review tool](review.html) searches Archive metadata and never adds results. Older lists are historical references.
- Movie details live in [_picture-show/films.json](_picture-show/films.json), keyed by the same program IDs as Classic TV. Use a unique numbered WebP file under art for each film. The two Star Trek series reuse their respective series artwork. [_picture-show/kolchak.json](_picture-show/kolchak.json) holds each Kolchak synopsis, year and artwork number. Season zero denotes the TV movies.
- For a new film, add its program ID and space-separated topics to [_picture-show/topics.json](_picture-show/topics.json). Use the existing singular spellings. The topics are only used for matching. The shared [_picture-show/search.js](_picture-show/search.js) handles alternate spellings and episode searches. The generator bundles both files into `picture.js`.
- To change the lineup, edit the source lists, descriptions and artwork first. Run the build below. If a new ID needs a description, the build reports its ID. Check any obsolete pages before removing them. Update the featured movie and poster selection in the generator if CH 1 changes.

## Build and verify

Run these commands from the repository root. The generator uses Node.js built-ins. The optional Classic TV test also uses Python 3.

```sh
node _picture-show/build.cjs
node _picture-show/verify.cjs
node _picture-show/search_test.cjs
node _picture-show/legacy_test.cjs
python3 _picture-show/classic_test.py .
```

Commit the generated files with the source changes. Pages serves the static files directly. No build service, database or video storage is needed. The generator reads the public hostname from CNAME and generates the sitemap and search metadata. Personal lists stay out of the sitemap.

## Previous versions

The branch `backup/classic-226-08cf326` is the last cabinet-first version. The earlier 5,320-program and seasonal versions are preserved on `backup/numbered-5320-0c5bcce` and `backup/christmas-199-470c292`.

## ABC editions

The guide keeps one entry per title. The version menu on selected Picture Show pages reads alternate broadcasts from `_picture-show/broadcasts.json`, keyed by the title's unique art number. Alternate broadcasts save progress separately. Classic TV plays the main edition. The feature-length Salvage 1 and Lois & Clark pilots and the Superman making-of special are listed as standalone features.
