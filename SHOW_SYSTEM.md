# Cline Classic TV

The original cabinet and Program guide use twelve numbered channels. The only active program files are `library/channels/ch-01.md` through `library/channels/ch-12.md`. They cover one alphabetical list in dial order. The player chooses the video or radio controls from the file extension.

## Updating the lineup

Use the file containing the titles nearest the new program. Follow the existing format of one bullet per program with the title, a spaced em dash and the direct media URL. Include the series name and episode number when available. The player sorts each file by title, ignoring case and punctuation and comparing numbers numerically. Keep the boundaries between files in alphabetical order. There is no fixed program limit per channel.

Check for an existing URL before adding a title. Spaces and their percent-encoded equivalents can refer to the same file. Preserve distinct prints and the original episode numbering. Follow the exclusions in [the review notes](library/CONTENT_REVIEW_HOLD.md).

The Guide searches all channels by default. Shared links and saved positions follow the program ID across channel changes. Each channel remembers one selection. When importing older selections, the last played program takes priority if several land on one channel.

## December 2026 restore

The initial twelve files combine the reviewed December 3 lineup, all 63 selections from the December 18 Christmas player and the 39 supplied SDYAW episodes. They contain 5,320 entries after merging repeated links, including 13 pairs with equivalent URL spellings. The seasonal files take priority where the same file has two titles. The supplied episode list skips S03E04 and S03E14.

The earlier sources are preserved but inactive. The full seasonal player is on branch `backup/christmas-199-470c292`. The earlier general player is on `backup/pre-christmas-2026-c621071`. The domain binding is unchanged.
