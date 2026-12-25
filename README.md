# Grand Katamari 舞踏会

**[Open the site](https://thehillbeyondthisone.github.io/grand-katamari/)**

[![King Sol shouts the title Grand Katamari through a rainbow above a beach ball](art/share.jpg)](https://thehillbeyondthisone.github.io/grand-katamari/)

This is the website for Grand Katamari, a rolling game inside GTA VI Story Mode. Scroll the page and a beach ball grows from 10 cm to 12,000 km. Press Play for a 60-second roll in the browser.

**[Download Grand Katamari for Windows x64](https://github.com/thehillbeyondthisone/grand-katamari/releases/latest)**. Choose the Grand Katamari ZIP under Assets. The source archives contain the website.

## Add the video and screenshots

Edit [`media.js`](media.js). Empty entries show a placeholder.

| Setting | What to put there |
|---|---|
| `video` | A YouTube link, or a file such as `'media/trailer.mp4'` |
| `poster` | Optional still for the video, such as `'media/trailer.jpg'` |
| `download` | The public release link. While it's empty the button says "Download coming soon" |
| `shots` | Four widescreen images. Put them in `media/`, then fill in `src` and `alt` |

A finished screenshot entry looks like this:

```js
{ src: 'media/cars.jpg', alt: 'The ball covered in parked cars', caption: 'Big enough for cars' },
```

Push to `main` and the site updates within a few minutes. GitHub rejects files over 100 MB, so long videos belong on YouTube.

## Run it on your computer

There is nothing to install or build. The page uses JavaScript modules, so open it through a local server:

```
python -m http.server 8000
```

Then visit `http://localhost:8000`.

## What's in the folder

| Path | Contents |
|---|---|
| `index.html`, `style.css` | The page |
| `media.js` | Video, screenshots and download link |
| `js/gl.js` | WebGL 2 renderer and every 3D model |
| `js/world.js` | The scrolling ball and the 60-second roll |
| `js/paper.js` | Cut-paper edges, rainbows and the size blossom |
| `js/stars.js` | The 32 stars and King Sol's wishes |
| `js/main.js` | Page layout, controls and sound |
| `art/`, `sound/` | Pictures and effects from the mod |

## Credits

Grand Katamari is an independent fan project. It isn't affiliated with or endorsed by Rockstar Games, Take-Two Interactive or Bandai Namco Entertainment. Their names and trademarks belong to them.

Lettering uses [Mochiy Pop One](https://fonts.google.com/specimen/Mochiy+Pop+One) and [M PLUS Rounded 1c](https://fonts.google.com/specimen/M+PLUS+Rounded+1c), both under the SIL Open Font License.
