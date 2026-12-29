// Public browser paths relative to public/. The server, source archive, Docker
// build and smoke test use this same list. Images from the host stay separate.
export const webFiles = [
  'index.html', 'icon.svg', 'icon.png', 'barlow-LICENSE.txt', 'barlow-extrabold-italic.ttf',
  'binder.css', 'sets.css', 'simulator.css', 'tear.css', 'themes.css', 'tilt.css',
  'app.js', 'model.js', 'packs.js', 'print-art.js', 'set-art.js', 'starting-list.js',
  'gyro.js', 'tilt.js', 'themes.js', 'sound.js', 'pack-sound.js', 'simulator.js',
  'tear.js', 'celebrate.js',
  ...[
    'chime', 'pop', 'rise', 'flip0', 'flip1', 'flip2', 'flip3', 'flip4',
    'shine1', 'shine2', 'shine3', 'shine4', 'tear0', 'tear1', 'tear2', 'tear3'
  ].map(name => 'audio/' + name + '.mp3')
]
