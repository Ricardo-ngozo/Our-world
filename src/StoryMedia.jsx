import React, { useEffect, useMemo, useState } from 'react';
import { Upload } from 'lucide-react';
import { supabase } from './supabase.js';

export const ITUMELENG_SPACE_ID = 'af31c971-88de-4831-8b18-79156c645990';

const sections = {
  chat: ['LITTLE NOTES, OUR OWN WAY', 'A familiar face between the messages.', 'Snapshots from the everyday, right alongside the words we send.'],
  home: ['THE TWO OF YOU, IN YOUR OWN COLOUR', 'A little world that looks like us.', 'Your favourite people, caught in the everyday.'],
  us: ['A STORY MADE OF SMALL THINGS', 'Every version of us belongs here.', 'The faces, fits, and little moments that make this ours.'],
  memories: ['KEPT CLOSE, WITHOUT A GALLERY', 'The moments are part of the story.', 'These pictures live inside the places and pages they remind us of.'],
  songs: ['SOUNDTRACK TO YOUR STORY', 'Every song has a face.', 'The people behind the playlist, woven into the page.'],
  letters: ['A NOTE FOR ANOTHER MOMENT', 'A little piece of you, right here.', 'The photos carry the feeling before the words do.'],
  journal: ['THOUGHTS, SAVED FOR US', 'Some days deserve to be seen again.', 'A familiar face beside the words we keep.'],
  play: ['A LITTLE PLAY GOES A LONG WAY', 'The best plans look like us.', 'A glimpse of the people behind every next adventure.'],
  bucket: ['SOMEDAY, TOGETHER', 'A future with familiar faces.', 'The plans are ours; so are the people in them.'],
  timeline: ['THE STORY SO FAR', 'All the chapters look a little like us.', 'A few faces from the days that brought us here.'],
  map: ['MILES BETWEEN, STILL US', 'Two lives, one little world.', 'A few familiar faces to travel with.'],
  settings: ['PRIVATE TO THIS SPACE', 'Your shared story, in your own pictures.', 'Personal photos stay in this space and move with its pages.'],
};

const slots = {
  home: [0, 1], us: [2, 3], memories: [4, 5], songs: [6, 7], chat: [8, 9],
  letters: [10, 11], journal: [12, 13], play: [14, 15], bucket: [16, 17],
  timeline: [18, 19], map: [20, 21], settings: [0, 1],
};

function subjectOf(record) {
  const name = `${record.title || ''} ${record.media_path || ''}`.toLowerCase();
  if (record.data?.subject) return record.data.subject;
  if (name.includes('wa0038.jpg')) return 'itumeleng';
  if (/itumeleng|vid-20261201|img-20261201/.test(name)) return 'itumeleng';
  if (/you[-_]/.test(name)) return 'you';
  return 'shared';
}

function spreadOrder(items) {
  const groups = {
    you: items.filter((item) => subjectOf(item) === 'you'),
    itumeleng: items.filter((item) => subjectOf(item) === 'itumeleng'),
    shared: items.filter((item) => subjectOf(item) === 'shared'),
  };
  const ordered = [];
  for (let index = 0; index < Math.max(groups.you.length, groups.itumeleng.length); index += 1) {
    if (groups.you[index]) ordered.push(groups.you[index]);
    if (groups.itumeleng[index]) ordered.push(groups.itumeleng[index]);
  }
  return ordered.concat(groups.shared);
}

function mediaTitle(record) {
  return (record.title || 'A little moment').replace(/\.[^.]+$/, '').replace(/^(itumeleng|you)[-_]\d+[-_]?/i, '').replace(/[-_]+/g, ' ').trim();
}

export default function StoryMediaSpread({ variant, media = [], signed, spaceId }) {
  const story = sections[variant];
  const isItumelengSpace = spaceId === ITUMELENG_SPACE_ID;
  const ordered = useMemo(() => spreadOrder([...media].sort((a, b) => new Date(a.created_at) - new Date(b.created_at))), [media]);
  const selection = ordered.length
    ? (slots[variant] || [0, 1]).map((index) => ordered[index % ordered.length])
    : [];
  const signature = selection.map((record) => `${record.id}:${record.media_path}`).join('|');
  const [urls, setUrls] = useState({});

  useEffect(() => {
    let active = true;
    setUrls({});
    Promise.all(selection.map(async (record) => [record.id, await signed(record.media_path)]))
      .then((entries) => { if (active) setUrls(Object.fromEntries(entries)); })
      .catch(() => { if (active) setUrls({}); });
    return () => { active = false; };
  }, [signature, signed]);

  if (!story || (!isItumelengSpace && !sections[variant])) return null;
  if (isItumelengSpace && !selection.length) return null;

  const images = isItumelengSpace
    ? selection.map((record) => ({ key: record.id, src: urls[record.id], alt: mediaTitle(record), video: (record.data?.media_type || '').startsWith('video/') }))
    : variant === 'home' ? [
      { key: 'portrait-02', src: '/images/portrait-02.jpg', alt: 'Portrait on a tree-lined street' },
      { key: 'portrait-11', src: '/images/portrait-11.jpg', alt: 'Mirror portrait in a striped top' },
    ] : variant === 'us' ? [
      { key: 'portrait-08', src: '/images/portrait-08.jpg', alt: 'Portrait against a sunlit wall' },
      { key: 'portrait-07', src: '/images/portrait-07.jpg', alt: 'Playful portrait collage' },
    ] : variant === 'memories' ? [
      { key: 'portrait-09', src: '/images/portrait-09.jpg', alt: 'Full-length mirror portrait' },
      { key: 'portrait-03', src: '/images/portrait-03.jpg', alt: 'Close-up portrait collage' },
    ] : variant === 'timeline' ? [
      { key: 'portrait-01', src: '/images/portrait-01.jpg', alt: 'Portrait against a stone wall' },
      { key: 'portrait-04', src: '/images/portrait-04.jpg', alt: 'Mirror portrait in a bright room' },
    ] : [
      { key: 'portrait-06', src: '/images/portrait-06.jpg', alt: 'Portrait in a grey hoodie' },
      { key: 'portrait-10', src: '/images/portrait-10.jpg', alt: 'A candid portrait' },
    ];

  return (
    <section className={`portrait-spread portrait-spread--${variant} ${isItumelengSpace ? 'portrait-spread--personal' : ''}`} aria-label={story[0]}>
      <div className="portrait-spread-visual">
        {images.map((photo, index) => photo.src ? photo.video ? (
          <video className={`portrait-spread-image portrait-spread-image-${index + 1}`} key={photo.key} src={photo.src} aria-label={photo.alt} controls playsInline preload="metadata" />
        ) : (
          <img className={`portrait-spread-image portrait-spread-image-${index + 1}`} key={photo.key} src={photo.src} alt={photo.alt} loading="lazy" decoding="async" />
        ) : <div className={`portrait-spread-image portrait-spread-image-${index + 1} portrait-spread-loading`} key={photo.key} aria-label="Loading private photo" />)}
      </div>
      <div className="portrait-spread-copy">
        <p className="eyebrow">{story[0]}</p>
        <h2>{story[1]}</h2>
        <p>{story[2]}</p>
      </div>
    </section>
  );
}

export function StoryMediaUpload({ space, uid, records, uploadFile, refresh, action }) {
  async function addMedia(files) {
    const selected = Array.from(files || []);
    if (!selected.length) return;
    if (selected.some((file) => !file.type.startsWith('image/') && !file.type.startsWith('video/'))) {
      throw new Error('Choose image or video files for the page spreads.');
    }

    const paths = [];
    try {
      const rows = [];
      for (const [index, file] of selected.entries()) {
        const path = await uploadFile(file);
        paths.push(path);
        const lower = file.name.toLowerCase();
        const subject = /^you[-_]/.test(lower) ? 'you' : /itumeleng|img-20261201|vid-20261201/.test(lower) ? 'itumeleng' : 'shared';
        rows.push({
          space_id: space.id,
          kind: 'story_media',
          created_by: uid,
          title: file.name,
          body: '',
          data: { media_type: file.type, subject, sequence: records.length + index },
          media_path: path,
          visible_at: new Date().toISOString(),
        });
      }

      const { error } = await supabase.from('records').insert(rows);
      if (error) throw error;
      await refresh();
    } catch (error) {
      if (paths.length) await supabase.storage.from('couple-private').remove(paths);
      throw error;
    }
  }

  return (
    <section className="setting-card story-media-upload">
      <span className="panel-kicker">YOUR STORY, THROUGHOUT THE PAGES</span>
      <h2>Photos and videos as part of your world.</h2>
      <p>Choose both of your pictures and Itumeleng’s videos. They will appear in the page spreads around your space, not as a new gallery or memory cards.</p>
      <label className="story-media-picker">
        <Upload size={16} /> Add photos and videos
        <input type="file" accept="image/*,video/*" multiple onChange={(event) => {
          const files = Array.from(event.target.files || []);
          if (files?.length) action(() => addMedia(files), `${files.length} private story visuals added ♡`);
          event.target.value = '';
        }} />
      </label>
      <small>{records.length} private visual{records.length === 1 ? '' : 's'} in this space</small>
    </section>
  );
}
