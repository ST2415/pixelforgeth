import { describe, expect, it } from 'vitest';
import { makeUniqueZipNames } from '@/lib/zipHelper';

describe('makeUniqueZipNames', () => {
  it('adds suffixes for colliding names regardless of letter case', () => {
    expect(makeUniqueZipNames(['Photo.jpg', 'photo.jpg', 'PHOTO.jpg'])).toEqual([
      'Photo.jpg',
      'photo_1.jpg',
      'PHOTO_2.jpg',
    ]);
  });

  it('handles names without extensions, dotfiles and repeated collisions', () => {
    expect(makeUniqueZipNames(['readme', 'readme', '.gitignore', '.gitignore'])).toEqual([
      'readme',
      'readme_1',
      '.gitignore',
      '.gitignore_1',
    ]);

    expect(makeUniqueZipNames(['a.jpg', 'A.jpg', 'a.jpg'])).toEqual([
      'a.jpg',
      'A_1.jpg',
      'a_2.jpg',
    ]);
  });
});
