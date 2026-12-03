# Sample Room Images

This directory contains fallback sample room images for the demo.

## Expected Files

- `sampleRoom1.jpg` - Room 1 (learning phase)
- `sampleRoom2.jpg` - Room 2 (skill test)
- `sampleRoom3.jpg` - Room 3 (intensity rise)
- `sampleRoom4.jpg` - Room 4 (final gauntlet)

## Notes

- Images should be 1920×1080 pixels (responsive scaling handled by Canvas)
- Max file size: 1 MB per image (optimize before committing)
- If not present, game will generate placeholder rooms using Canvas

## Placeholder Generation

For testing, placeholder images are generated procedurally if these files don't exist.
