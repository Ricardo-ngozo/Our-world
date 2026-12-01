const stories = {
  home: {
    eyebrow: 'THE PEOPLE AT THE HEART OF THIS STORY',
    title: 'This is what our world looks like.',
    body: 'The little looks, the laughter, the everyday versions of us.',
    photos: [
      { src: '/images/portrait-02.jpg', alt: 'Portrait on a tree-lined street' },
      { src: '/images/portrait-11.jpg', alt: 'Her mirror selfie in a striped top' },
    ],
  },
  us: {
    eyebrow: 'OUR STORY IS MADE OF ORDINARY DAYS',
    title: 'Every version of us belongs here.',
    body: 'A favourite photo, a silly face, and all the days in between.',
    photos: [
      { src: '/images/portrait-08.jpg', alt: 'Portrait against a sunlit wall' },
      { src: '/images/portrait-07.jpg', alt: 'Two playful selfie portraits' },
    ],
  },
  memories: {
    eyebrow: 'THE PEOPLE IN THE PICTURES',
    title: 'The best memories look a little like us.',
    body: 'Keep the photos, places, and tiny details you will want to revisit.',
    photos: [
      { src: '/images/portrait-09.jpg', alt: 'Full-length mirror portrait' },
      { src: '/images/portrait-03.jpg', alt: 'Two close-up portraits in a car' },
    ],
  },
  timeline: {
    eyebrow: 'A STORY, IN OUR OWN FACES',
    title: 'Two people. All the little chapters.',
    body: 'From the first saved moment to whatever comes next.',
    photos: [
      { src: '/images/portrait-01.jpg', alt: 'Portrait against a stone wall' },
      { src: '/images/portrait-04.jpg', alt: 'Mirror portrait in a bright room' },
    ],
  },
  journal: {
    eyebrow: 'THE VOICE BEHIND THE WORDS',
    title: 'A place to keep the honest little things.',
    body: 'Some memories live in photos. Others live in what we say to each other.',
    photos: [
      { src: '/images/portrait-06.jpg', alt: 'Portrait in a grey hoodie' },
      { src: '/images/portrait-10.jpg', alt: 'A candid photo being taken' },
    ],
  },
};

export default function PortraitSpread({ variant }) {
  // These portraits are personal to the original space; keep them out of Itumeleng's view.
  if (localStorage.getItem('active-space-id') === 'af31c971-88de-4831-8b18-79156c645990') return null;
  const story = stories[variant];
  if (!story) return null;

  return (
    <section className={`portrait-spread portrait-spread--${variant}`} aria-label={story.eyebrow}>
      <div className="portrait-spread-visual">
        {story.photos.map((photo, index) => (
          <img
            className={`portrait-spread-image portrait-spread-image-${index + 1}`}
            key={photo.src}
            src={photo.src}
            alt={photo.alt}
            loading="lazy"
            decoding="async"
          />
        ))}
      </div>
      <div className="portrait-spread-copy">
        <p className="eyebrow">{story.eyebrow}</p>
        <h2>{story.title}</h2>
        <p>{story.body}</p>
      </div>
    </section>
  );
}
