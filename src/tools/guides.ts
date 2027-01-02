/**
 * Longer guides shown under a tool: measured results, worked examples and limits.
 *
 * Only server components may import this file (ToolInfo does), so the text never ends up in a page's script.
 * Every number comes from running the tool on the file named beside it, or from the tool's own code. Measure again
 * when a tool's defaults change. File sizes are in KB of 1,024 bytes.
 */
export interface GuidePart {
  h: string;
  /** Paragraphs before the table, list or code. `[Merge PDF](/merge-pdf)` becomes a link. */
  p?: string[];
  table?: { head: string[]; rows: string[][]; /** Set the first column in the code font. */ mono?: boolean; /** Wrap the cells on a phone, for columns of words. */ wrap?: boolean };
  list?: string[];
  code?: string;
  /** A closing line under the table, list or code. */
  after?: string;
}

/** Built at run time: the minifier turns two escape codes written out in a string back into the emoji they stand for. */
const BACKSLASH = String.fromCharCode(92);

/** The AI tools page: how to choose, what the tests showed, and where the AI fails. */
export const AI_GUIDE: GuidePart[] = [
  {
    h: "Which one do you need?",
    table: {
      head: ["You have", "Use", "Look out for"],
      rows: [
        ["A photo of a notice, a receipt or a book page", "[Text from a picture](/text-from-picture)", "Handwriting, and scripts other than Latin letters"],
        ["A picture that is too small to print or post", "[Upscale image](/upscale-image)", "Small faces and small letters, which it may redraw wrongly"],
        ["A recording with a fan or traffic in it", "[Voice cleanup](/voice-cleanup)", "Music and singing, which it treats as noise"],
        ["A photo of a product or a person to cut out", "[Remove background](/remove-background)", "Fine hair and see-through glass"],
      ],
    },
  },
  {
    h: "What the tests showed",
    p: ["Three of the four were measured on a four-core laptop before they were added here. The results show how far you can trust them."],
    list: [
      "**Reading text:** on clean printed pages, it got at most 1 letter in 1,000 wrong. On eight real receipt scans, 91% of the pieces of text were exactly right. A page took 3 to 9 seconds.",
      "**Enlarging:** a picture of half a megapixel took 31 to 45 seconds. Faces that were small in the picture came out with odd, dark eyes at full strength, so half of the plain enlargement is mixed in by default.",
      "**Cleaning a voice:** a minute of sound took about 14 seconds. It was tested on speech with added noise, not on music.",
    ],
    after: "The receipts are the useful warning. If 9 pieces in 100 need fixing, check every amount before you type it into your accounts.",
  },
  {
    h: "How AI can run without an upload",
    p: [
      "An AI is a file of numbers and a program that uses them. Large ones, like chat assistants, need a data centre. The ones here do a single job, so they are small enough for a browser to download and run.",
      "Your browser gets the AI from this site and keeps a copy. After that the picture or the recording goes from your disk to the browser tab and back. You can test this: open a tool, use it once, turn off your internet and use it again.",
      "The price is speed. A data centre would answer sooner, but it would need your file.",
    ],
  },
  {
    h: "When not to use AI",
    list: [
      "**The PDF already has text.** If you can select the words, [PDF to text](/pdf-to-text) copies them without a single reading mistake.",
      "**The logo sits on one flat colour.** The Plain background mode of Remove background works by colour and keeps the edges sharp.",
      "**The picture has to be evidence.** An enlarged picture holds detail the AI made up. Never use it to read a number plate or a serial number.",
      "**The photo is large enough.** For most web pages, [resizing](/resize-image) it down gives a better picture than any AI.",
    ],
  },
  {
    h: "If a tool is slow or stops",
    list: [
      "Close other heavy tabs. The AI needs memory, and phones have the least to spare.",
      "Start with a smaller picture or a shorter recording. [Trim video & audio](/trim-video) cuts a long one into parts.",
      "Plug in the laptop. Many slow down on battery to save power.",
      "Update your browser. Newer versions run this kind of work faster.",
    ],
  },
];

export const GUIDES: Record<string, GuidePart[]> = {
  colors: [
    {
      h: "Which shade for what",
      table: {
        head: ["Shades", "Good for"],
        rows: [
          ["50 to 200", "Backgrounds and soft tags, with dark words on them"],
          ["300 and 400", "Borders, and marks on a dark background"],
          ["500 to 700", "Buttons, links and icons"],
          ["800 to 950", "Words on a pale background of the same colour"],
        ],
      },
    },
    {
      h: "Colours that read well together",
      list: [
        "**Words on a pale colour:** 800 on 50, 100 or 200 is easy to read in all 22 colours.",
        "**White words on a colour:** 700 and darker work for every colour here. On 500 and lighter, use dark words.",
        "**Two shades close together,** like 500 on 300, are hard to read. Check a pair of your own in the [contrast checker](/contrast-checker).",
      ],
    },
  ],
  "convert-to-webp": [
    {
      h: "How much smaller WebP is",
      p: ["Five test files, saved here at the default quality of 85%:"],
      table: {
        head: ["Test file", "Before", "WebP", "Change"],
        rows: [
          ["Tall buildings, JPG", "1,507 KB", "371 KB", "75% smaller"],
          ["Screenshot, PNG", "117 KB", "60 KB", "49% smaller"],
          ["Plate of food, JPG", "503 KB", "327 KB", "35% smaller"],
          ["Flower close-up, JPG", "1,265 KB", "1,004 KB", "21% smaller"],
          ["Portrait, JPG", "926 KB", "775 KB", "16% smaller"],
        ],
      },
      after: "A photo saved at very high quality has a lot of room to shrink. One that was already compressed for the web gives back much less.",
    },
    {
      h: "When to keep JPG or PNG",
      list: [
        "Upload forms for jobs, schools and government sites often take only JPG or PNG. Use [Convert to JPG](/convert-to-jpg) for those.",
        "Older desktop programs and some print shops can't open WebP.",
        "Keep your original as the master copy. WebP made here drops a little detail each time you save, so convert from the original every time.",
      ],
    },
    {
      h: "Use it on a web page",
      p: ["Name both files and the browser picks the first one it can show:"],
      code: `<picture>
  <source srcset="photo.webp" type="image/webp">
  <img src="photo.jpg" alt="What the photo shows" width="1200" height="800">
</picture>`,
      after: "The width and height hold the space while the picture loads, so the text below doesn't jump.",
    },
  ],

  "convert-to-png": [
    {
      h: "Expect a bigger file",
      p: ["PNG stores every pixel exactly. That suits flat colours, and it costs a lot of space for photos:"],
      table: {
        head: ["Test photo", "JPG", "PNG", "Change"],
        rows: [
          ["Plate of food", "503 KB", "5,575 KB", "11 times bigger"],
          ["Flower close-up", "1,265 KB", "6,138 KB", "5 times bigger"],
          ["Tall buildings", "1,507 KB", "4,140 KB", "3 times bigger"],
        ],
      },
      after: "Running the flower PNG through [Compress image](/compress-image) brought it from 6,138 KB to 1,751 KB. It does that with a 256-colour palette, so look closely at skies and skin before you use it.",
    },
    {
      h: "When it's worth the size",
      list: [
        "You will edit the picture several times. Each JPG save loses a little, and PNG saves don't.",
        "The picture is a screenshot, a diagram or a logo, where JPG leaves smudges round the letters.",
        "An app or a print service asks for PNG.",
        "You need to keep see-through areas from a WebP or SVG file.",
      ],
    },
    {
      h: "What converting can't fix",
      list: [
        "Blur and blocky marks in a JPG are copied exactly.",
        "A white background stays white. To make it see-through, use [Remove background](/remove-background).",
        "An animated GIF becomes a still picture of its first frame.",
      ],
    },
  ],

  "convert-to-jpg": [
    {
      h: "Photos shrink, screenshots don't",
      p: ["The same change of format, at the default quality of 90%, on two PNG files:"],
      table: {
        head: ["Test file", "PNG", "JPG", "Change"],
        rows: [
          ["Flower photo, 1920 × 1497", "6,138 KB", "1,327 KB", "78% smaller"],
          ["Screenshot, 1440 × 900", "117 KB", "121 KB", "3% bigger"],
        ],
      },
      after: "JPG is built for soft changes of colour, like skin and sky. Sharp letters on a flat background are the hard case, so keep screenshots as PNG unless a form insists on JPG.",
    },
    {
      h: "Pick the background first",
      p: [
        "A white logo with a see-through background disappears when the background is filled with white. Set the background to the colour of the page or slide where the picture will go.",
        "This can't be undone from the JPG. Keep the PNG, WebP or SVG you started from.",
      ],
    },
    {
      h: "Which quality to set",
      table: {
        head: ["Quality", "Use it for"],
        rows: [
          ["90% and up", "Printing, albums, and photos you will crop or edit later"],
          ["75 to 85%", "Web pages, listings and email"],
          ["Below 60%", "Strict size limits only. Look for blocks round edges and in skies"],
        ],
      },
      after: "For an exact limit such as 200 KB, use the target size in [Compress image](/compress-image). It finds the highest quality that fits.",
    },
  ],

  "rotate-image": [
    {
      h: "Which setting to pick",
      table: {
        head: ["What you see", "Setting"],
        rows: [
          ["The top of the photo points left", "90° right"],
          ["The top of the photo points right", "90° left"],
          ["The photo is upside down", "180°"],
          ["Words in a selfie read backwards", "Flip horizontally"],
          ["A reflection or a stencil needs its mirror image", "Flip vertically"],
        ],
      },
      after: "Turning by 180° and flipping vertically look alike on a landscape, but a flip also mirrors any words in the picture.",
    },
    {
      h: "Why the file can grow",
      p: [
        "The turned photo is saved again at 95% quality, so you won't see a loss. If the original was packed more tightly than that, the new file is bigger.",
        "In a test, a 1,265 KB flower photo became 1,703 KB after a quarter turn. A 503 KB photo of food became 694 KB after a half turn. Run the result through [Compress image](/compress-image) if size matters.",
      ],
    },
    {
      h: "Turning a batch",
      p: [
        "Every photo you add gets the same turn. Sort them first, and do the photos that lean left and the ones that lean right as two batches.",
        "For a scanned document, stay with the PDF. [Organise pages](/organize-pdf) turns single pages without saving the pictures again, so nothing is lost.",
      ],
    },
  ],

  "svg-to-png": [
    {
      h: "What each scale gives you",
      p: ["This site's own logo is a 32 × 32 SVG of 457 bytes. Exported here, it came out like this:"],
      table: {
        head: ["Scale", "Pixels", "PNG size"],
        rows: [
          ["1x", "32 × 32", "641 bytes"],
          ["2x", "64 × 64", "1.2 KB"],
          ["4x", "128 × 128", "2.7 KB"],
        ],
      },
      after: "The scale multiplies the size written in the SVG. If that size is tiny, as it is for most icons, switch to Exact width.",
    },
    {
      h: "How wide to make it",
      list: [
        "**For a web page**, use twice the width it is shown at. A logo shown 200 pixels wide needs a 400-pixel PNG to look sharp on phones.",
        "**For print**, multiply the width in inches by 300. A 2-inch logo needs 600 pixels.",
        "**For a full slide**, 1,920 pixels is enough for most projectors.",
      ],
    },
    {
      h: "If the PNG looks wrong",
      list: [
        "The letters changed: the SVG names a font your device doesn't have. Turn the text into outlines in your drawing app and export the SVG again.",
        "A picture is missing: the SVG links to a file somewhere else. Embed the picture in the SVG first.",
        "There is a lot of empty space: the drawing is smaller than its page. Trim the page in your drawing app, or [crop](/crop-image) the PNG.",
      ],
      after: "To make the SVG itself smaller, use the [SVG optimizer](/svg-optimizer).",
    },
  ],

  "photo-filters": [
    {
      h: "What each look changes",
      p: ["Every look is a fixed recipe, so you can get close to it by hand or build on it with the sliders."],
      table: {
        head: ["Look", "What it does"],
        rows: [
          ["Vivid", "Colours up by 35 and contrast up by 15"],
          ["Warm", "Adds orange, with slightly stronger colours"],
          ["Cool", "Shifts the photo towards blue"],
          ["Black & white", "Takes out the colour and changes nothing else"],
          ["Noir", "Black and white with 40 more contrast, a little darker"],
          ["Sepia", "Brown tones and nothing else, like an old print"],
          ["Faded", "Softer contrast and colours, with greyer shadows"],
          ["Vintage", "Brown tones, softer contrast and lifted shadows"],
        ],
      },
    },
    {
      h: "Getting a set to match",
      list: [
        "Preview the hardest photo first, such as the darkest one. A look that suits it will usually suit the rest.",
        "Fix brightness before colour. A dark photo turns muddy when you raise its colours.",
        "Go easy on Vivid for faces. Skin turns orange long before a landscape looks wrong.",
        "If a black and white photo looks grey, raise the contrast or pick Noir.",
      ],
    },
    {
      h: "What happens to the file",
      p: [
        "Photos are saved again at 92% quality in their own format. A 1,265 KB flower photo came out at 1,511 KB with Vivid and 1,183 KB with Black & white, because stronger colours take more space.",
        "The filter becomes part of the new file. Keep your original if you may want another look later.",
      ],
    },
  ],

  collage: [
    {
      h: "How large you can print it",
      p: ["The size of the collage depends on its shape. These print sizes are at 300 pixels per inch, the usual standard for photos:"],
      table: {
        head: ["Shape", "Pixels", "Prints sharp up to"],
        rows: [
          ["Square", "2000 × 2000", "17 × 17 cm"],
          ["4:5", "1600 × 2000", "13.5 × 17 cm"],
          ["3:2", "2400 × 1600", "20 × 13.5 cm"],
          ["9:16", "1125 × 2000", "Made for phone stories"],
        ],
      },
      after: "Four test photos of 4,201 KB in total became one square JPG of 1,341 KB.",
    },
    {
      h: "Choosing a layout",
      p: ["Each photo is cut from its middle to fill its space. A tall 1215 × 2000 photo loses 39% of its height in a square space, so match shapes where you can."],
      list: [
        "Tall photos suit 2 or 3 side by side.",
        "Wide photos suit the stacked layout, or the wide space above two small ones.",
        "One strong photo and a few details suit 1 big and 2 small, or 1 big and 3 small.",
        "The 3 × 3 grid suits photos of one kind, such as products on a plain background.",
      ],
    },
    {
      h: "If a face is cut off",
      p: ["Crop that photo yourself first. [Crop image](/crop-image) lets you keep the top, the bottom or a side. Then add the cropped photo to the collage, where it already fits its space."],
    },
  ],

  "remove-metadata": [
    {
      h: "What one photo gave away",
      p: ["A photo of tall buildings, downloaded from the web as a test, still carried all of this:"],
      list: ["The camera model, a Canon EOS 400D", "The date it was taken", "The camera settings", "The software used to edit it", "The author's name"],
      after: "A phone adds one thing that camera couldn't: the place, often close enough to find the house.",
    },
    {
      h: "Which apps already do this",
      p: [
        "Many social apps take this data out when they show your photo to others, though they may read it first. Email, cloud links and “send as a file” in a chat usually pass the original on with everything in it.",
        "Cleaning the photo yourself means you don't have to know which app does what.",
      ],
    },
    {
      h: "The size will change",
      p: ["The photo is saved again at 95% quality, which can go either way:"],
      table: {
        head: ["Test photo", "Before", "After"],
        rows: [
          ["Tall buildings", "1,507 KB", "797 KB"],
          ["Plate of food", "503 KB", "918 KB"],
        ],
      },
      after: "Keep the original for yourself, and share the copy that ends in “-clean”.",
    },
    {
      h: "What it can't hide",
      list: [
        "The file name, which may hold the date. Change it with [Batch rename](/batch-rename).",
        "A house number, a school badge or a number plate in the picture. Cover those with [Blur & pixelate](/blur-image).",
        "A view that people nearby would know.",
      ],
    },
  ],

  "image-to-base64": [
    {
      h: "How long the text gets",
      p: ["Base64 writes 4 letters for every 3 bytes, and the start of the data URI adds about 25 more."],
      table: {
        head: ["Image file", "Text in your code"],
        rows: [
          ["457 bytes (this site's logo)", "638 letters"],
          ["2 KB", "About 2,800 letters"],
          ["10 KB", "About 13,700 letters"],
          ["100 KB", "About 136,600 letters"],
        ],
      },
      after: "At 100 KB, the code round it becomes hard to read and slow to open in an editor. Link to the file instead.",
    },
    {
      h: "When to put it inline",
      list: [
        "A small icon that every page needs at once.",
        "A single HTML file that has to work on its own, such as a report you send to someone.",
        "A test or a config file that must hold its own image.",
      ],
    },
    {
      h: "When a file is better",
      list: [
        "A picture used on several pages. The browser keeps a file and reuses it, but it reads inline text again on every page.",
        "HTML email. Many mail apps, Gmail among them, don't show data URI images.",
        "A site whose security policy doesn't list `data:` under `img-src`. The image is blocked and leaves an empty space.",
      ],
    },
    {
      h: "Make it shorter first",
      p: ["Every byte you save counts for more here. Shrink a PNG with [Compress image](/compress-image), or clean an SVG with the [SVG optimizer](/svg-optimizer), before you convert it."],
    },
  ],

  "screenshot-mockups": [
    {
      h: "Which frame to use",
      table: {
        head: ["Frame", "Suits"],
        rows: [
          ["Browser", "Websites and web apps. The address bar tells people what they are looking at"],
          ["Phone", "App screens and mobile pages, taken on a phone or in a narrow window"],
          ["No frame", "Desktop apps, or a close-up of one part of a screen"],
        ],
      },
    },
    {
      h: "Before you take the screenshot",
      list: [
        "Make the window about 1,200 to 1,440 pixels wide. On a full-width monitor, the words end up too small to read in a post.",
        "Close other tabs, hide the bookmarks bar and use sample names in place of real customers.",
        "Set the page zoom to 110% or 125% if the text matters. Larger letters survive when the picture is shown small.",
        "Cover anything private with [Blur & pixelate](/blur-image) before you add the frame.",
      ],
    },
    {
      h: "Size of the finished picture",
      p: [
        "The background decides most of it. A 1440 × 900 screenshot of 117 KB became a 1670 × 1195 mockup of 854 KB on the Sunset blend, and 219 KB on the plain Mist colour.",
        "A see-through background came out at 220 KB. For a web page, [convert the PNG to WebP](/convert-to-webp).",
      ],
    },
  ],

  "blur-image": [
    {
      h: "How strong is strong enough",
      p: ["Both effects throw detail away, and the strength sets how much. The size of the blocks follows the longer side of the photo, so a setting looks the same on any picture."],
      table: {
        head: ["Strength", "Block size on a 1920-pixel photo", "Good for"],
        rows: [
          ["20", "46 pixels", "A background you want out of the way"],
          ["60, the default", "119 pixels", "Faces, names and number plates"],
          ["100", "192 pixels", "Bank details, passwords and codes"],
        ],
      },
      after: "Each block should be taller than the letters it hides. Small blocks over a number are risky, because someone can pixelate every possible number and compare.",
    },
    {
      h: "What people forget to cover",
      list: [
        "The same name further down, often in an email signature or a browser tab.",
        "Reflections in windows, mirrors, glasses and car doors.",
        "Bar codes and QR codes on tickets and parcels, which can be scanned from a photo.",
        "A face in the background, or on a photo hanging on the wall.",
      ],
    },
    {
      h: "What the saved copy holds",
      p: [
        "The covered pixels are replaced, so no hidden layer can be peeled off. The new file also leaves out the camera data and location of the original.",
        "For a PDF, use [Redact PDF](/redact-pdf). A dark box drawn in a PDF editor often leaves the words underneath, ready to copy.",
      ],
    },
  ],

  "resize-image": [
    {
      h: "What smaller sizes save",
      table: {
        head: ["Test photo", "Before", "After"],
        rows: [
          ["Tall buildings, set to 600 pixels wide", "1215 × 2000, 1,507 KB", "600 × 988, 152 KB"],
          ["Flower close-up, set to 50%", "1920 × 1497, 1,265 KB", "960 × 749, 366 KB"],
        ],
      },
      after: "Resizing saves more than compressing alone, so do it first. Compress afterwards if you still need a smaller file.",
    },
    {
      h: "Pixels for common prints",
      p: ["At 300 pixels per inch, a sharp print needs at least this many pixels:"],
      table: {
        head: ["Print", "Pixels"],
        rows: [
          ["Passport photo, 35 × 45 mm", "413 × 531"],
          ["10 × 15 cm", "1181 × 1772"],
          ["A5", "1748 × 2480"],
          ["A4", "2480 × 3508"],
        ],
      },
      after: "For any other size, multiply the centimetres by 118.",
    },
    {
      h: "Working out a size for a web page",
      p: [
        "Find the width the picture takes up on the page, then double it. A photo shown 600 pixels wide should be saved at 1,200, because most phone screens pack two or three pixels into each one.",
        "Set the width and leave the height empty. The tool works out the height, so nothing is stretched.",
      ],
    },
    {
      h: "Making a picture bigger",
      p: ["With a size in pixels, enlarging is off until you turn on Allow enlarging, because spreading out the same pixels looks soft. A percentage over 100 always enlarges. For a small photo that has to be larger, try [Upscale image](/upscale-image), which redraws the edges."],
    },
  ],

  "text-on-image": [
    {
      h: "Which style stays readable",
      table: {
        head: ["Style", "Works on"],
        rows: [
          ["Outline", "Any photo. The usual look for memes"],
          ["Shadow", "Calm areas such as sky, walls and water"],
          ["Box", "Busy photos, and captions of a full sentence"],
          ["Plain", "Flat colours only"],
        ],
      },
      after: "To check it, zoom out until the picture is as small as it will be on a phone. If you have to look twice, make the letters bigger or use fewer words.",
    },
    {
      h: "Where to put the words",
      list: [
        "Keep them off faces, and away from the outer edge, where apps crop a picture for their previews.",
        "For stories and short videos, buttons cover the top and bottom. Check yours with [Safe zones](/safe-zones).",
        "Put the text where people already look, usually beside the subject, and leave the empty side empty.",
        "Break a long line yourself at a natural pause. Two short lines read faster than one that wraps in a bad place.",
      ],
    },
    {
      h: "Good to know before saving",
      p: [
        "The words become part of the picture and can't be edited afterwards. Keep the original photo, so you can fix a typo.",
        "The picture is saved at high quality. A 503 KB photo with two lines of text came out at 739 KB, and [Compress image](/compress-image) can bring that down.",
      ],
    },
  ],

  "add-border": [
    {
      h: "How wide to make it",
      p: ["The width is a share of the photo's shorter side. On a 1920 × 1497 photo, the default of 5% adds 75 pixels to each side and gives 2070 × 1647."],
      table: {
        head: ["Width", "Looks like"],
        rows: [
          ["1 to 2%", "A thin line that separates a photo from a page of the same colour"],
          ["4 to 6%", "A classic print border"],
          ["10% and more", "A mounted photo on a gallery wall"],
        ],
      },
    },
    {
      h: "Square without cropping",
      p: [
        "Make it square fills the short sides instead of cutting the long ones. The same 1920 × 1497 photo became 2070 × 2070 with nothing lost.",
        "On a feed with a white background, a white border can't be seen, and the photo seems to float. Use light grey or black if you want people to see a frame.",
      ],
    },
    {
      h: "Borders for printing",
      list: [
        "Print shops trim a millimetre or two, so a thin border can come out uneven. Go for 5% or more.",
        "A border adds pixels round the photo, so the photo prints a little smaller on the same paper.",
        "For round corners, choose the paper's colour as the page background. The area outside the corners is see-through.",
      ],
      after: "The framed copy is saved at high quality. The test photo went from 1,265 KB to 1,450 KB.",
    },
  ],

  "crop-image": [
    {
      h: "How much of a photo you keep",
      p: ["Cameras usually take photos in the shape 3:2, and phones in 4:3. This is how much of a 3:2 photo is left after a crop:"],
      table: {
        head: ["Crop to", "You keep", "Used for"],
        rows: [
          ["16:9", "84%", "Video thumbnails, slides and wide banners"],
          ["1:1", "67%", "Product grids and profile pictures"],
          ["4:5", "53%", "Tall posts in a feed"],
          ["9:16", "38%", "Stories and short videos"],
        ],
      },
      after: "If the photo can't lose that much, pad it to a square with [Add border](/add-border) instead.",
    },
    {
      h: "Picking the part to keep",
      list: [
        "**People:** keep the top, so heads stay in the picture.",
        "**Products:** keep the centre, so every item sits in the same place in the grid.",
        "**Landscapes:** keep the bottom if the sky is empty, or the top if the sky is the point.",
      ],
      after: "One choice applies to every photo you add. Do the odd ones out as a separate batch.",
    },
    {
      h: "Round pictures get big",
      p: [
        "A circle needs see-through corners, and JPG can't store those. A 926 KB portrait cropped to a circle became a PNG of 6,141 KB. The square crop of the same photo was a JPG of 1,065 KB.",
        "Most sites cut profile pictures into a circle themselves, so a square is all they need. If you do need the circle, [resize](/resize-image) it to about 400 pixels.",
      ],
    },
  ],

  "compress-image": [
    {
      h: "Results on five test files",
      table: {
        head: ["Test file", "Before", "Recommended", "Strong"],
        rows: [
          ["Tall buildings, JPG", "1,507 KB", "397 KB", "272 KB"],
          ["Flower close-up, JPG", "1,265 KB", "1,032 KB", "699 KB"],
          ["Portrait, JPG", "926 KB", "802 KB", "397 KB"],
          ["Plate of food, JPG", "503 KB", "453 KB", "292 KB"],
          ["Screenshot, PNG", "117 KB", "49 KB", "44 KB"],
        ],
      },
      after: "At Light, four of the five came back unchanged, because a new copy would have been bigger. Only the tall buildings shrank, to 625 KB.",
    },
    {
      h: "Why one photo shrinks and another doesn't",
      p: [
        "A photo straight from a camera is saved at very high quality, so a lot can go before you notice. A photo from a website or a chat app was already compressed once.",
        "Fine texture matters too. Petals, grass and hair need more space than a plain wall or the sky.",
      ],
    },
    {
      h: "Hitting an upload limit",
      p: [
        "Turn on Use a target size and type the limit. The tall buildings photo was asked to fit 200 KB and came out at 198 KB, still 1215 × 2000 pixels.",
        "If the result looks rough, the picture has too many pixels for that limit. [Resize it](/resize-image) to about 1,600 pixels wide, then try the same target again.",
      ],
    },
    {
      h: "Compress once",
      p: ["Each round of JPG or WebP compression removes a little more, and the losses add up. Keep the original, and start from it whenever you need another size."],
    },
  ],

  "gif-maker": [
    {
      h: "How big the GIF gets",
      p: ["Five photos made into one GIF, and three plain screenshots for comparison:"],
      table: {
        head: ["Pictures", "Size", "GIF"],
        rows: [
          ["5 photos, Small", "320 × 250", "257 KB"],
          ["5 photos, Medium", "480 × 374", "574 KB"],
          ["5 photos, Large", "720 × 561", "1,254 KB"],
          ["3 screenshots, Medium", "480 × 300", "43 KB"],
        ],
      },
      after: "At Medium, each photo cost about 8 times as much as a flat screenshot, because GIF stores rows of the same colour well and little else.",
    },
    {
      h: "How long to show each picture",
      table: {
        head: ["Seconds", "Feels like"],
        rows: [
          ["0.1 to 0.2", "Movement, for photos taken in a burst"],
          ["0.5, the default", "A quick slideshow"],
          ["1.5 to 2", "Steps with a few words on them"],
          ["3", "A screen people have to read"],
        ],
      },
      after: "Read the words aloud at a normal pace. If you can't finish, the picture needs longer.",
    },
    {
      h: "Making it look tidy",
      list: [
        "The first picture sets the shape. Put the one with the shape you want first.",
        "Fill crops the other pictures to that shape. Fit shows them whole, with a colour round them.",
        "Crop screenshots to the same area, so the page doesn't jump between steps.",
        "Turn off Loop for ever for a how-to, so it ends on the finished result.",
      ],
      after: "To start from a clip instead, use [Video to GIF](/video-to-gif).",
    },
  ],

  "merge-pdf": [
    {
      h: "What carries over",
      p: ["Checked with a three-page form that had a bookmark and a filled-in field, merged with a price list:"],
      table: {
        head: ["Part of the PDF", "After merging"],
        rows: [
          ["Text", "Kept. You can still select and search it"],
          ["Page size and rotation", "Kept for each page"],
          ["Answers typed into a form", "Still shown, but you can't edit them any more"],
          ["Bookmarks in the side panel", "Left out"],
        ],
      },
      after: "So fill in forms before you merge, and keep the originals of long reports with bookmarks.",
    },
    {
      h: "The best order for the job",
      list: [
        "Turn or remove pages first, in [Organise pages](/organize-pdf).",
        "Unlock any file that has a password.",
        "Merge the files.",
        "Add [page numbers](/add-page-numbers), so they run through the whole document.",
        "[Compress](/compress-pdf) last, once, if the file is too big to send.",
      ],
    },
    {
      h: "How big the result is",
      p: ["About the sum of its parts. A 50 KB price list and a 111 KB scan became one PDF of 158 KB. If the total is a surprise, one of the files is probably a scan full of large pictures."],
    },
    {
      h: "Signed documents",
      p: ["A certified digital signature covers the exact file it was made for. Merging makes a new file, so the signature no longer checks out. Send a document like that on its own, next to the merged one."],
    },
  ],

  "split-pdf": [
    {
      h: "How to write the pages",
      p: ["Under Pick pages, each part between commas becomes its own PDF:"],
      table: {
        mono: true,
        head: ["You type", "You get"],
        rows: [
          ["1-3, 5", "Two files: pages 1 to 3, and page 5"],
          ["8-", "One file, from page 8 to the end"],
          ["-4", "One file, with the first four pages"],
          ["1, 2, 3", "Three files of one page each"],
          ["2-6, 4-9", "Two files that both hold pages 4 to 6"],
        ],
      },
      after: "To take pages 1, 2 and 9 into one file, delete the rest in [Organise pages](/organize-pdf).",
    },
    {
      h: "Why the parts add up to more",
      p: ["Each part has to work on its own, so it carries its own copy of the fonts and logos it uses. A two-page price list of 50 KB split into two files of 93 KB together. For a scan there is almost no difference, since each page is its own picture."],
    },
    {
      h: "What the parts leave out",
      list: [
        "Bookmarks from the original.",
        "Form fields you can type in. Answers already filled in still show.",
        "Links that jump to a page in another part.",
      ],
    },
    {
      h: "Before you send a part",
      p: ["Open it and look at the page numbers printed on the pages. They still show the numbers of the full document, so tell the reader that “page 14” is the first page they have."],
    },
  ],

  "organize-pdf": [
    {
      h: "Common jobs",
      table: {
        head: ["Problem", "What to do"],
        rows: [
          ["The scanner added blank backs", "Delete every page that is empty"],
          ["The cover came out last", "Move it earlier until it is page 1"],
          ["One table is sideways", "Turn only that page"],
          ["Pages went in upside down", "Turn each one twice"],
          ["You need three pages from a long file", "Delete the others, or type the pages in [Split PDF](/split-pdf)"],
        ],
      },
    },
    {
      h: "What the new file leaves out",
      p: [
        "The pages are copied into a new PDF. In a test with a form, the words and the typed answer were still there, but the bookmark was gone and the answer could no longer be edited.",
        "If the file is a form, organise it after everyone has filled it in.",
      ],
    },
    {
      h: "Turned is not straightened",
      p: ["Pages turn in quarter steps. A page that went through the scanner a few degrees off stays tilted, so scan that one again. Laying the paper against the edge of the glass helps more than any later fix."],
    },
    {
      h: "Long documents",
      p: ["The tool shows the first 300 pages. For anything longer, split it into parts, put each part in order, then [merge](/merge-pdf) them."],
    },
  ],

  "sign-pdf": [
    {
      h: "Getting a clean signature",
      list: [
        "**By finger or pen:** turn your phone sideways, so you have room for your whole name.",
        "**By photo:** use a dark pen on plain white paper, in daylight, with no shadow from your hand.",
        "Sign a little larger than usual. Shrinking keeps lines crisp, and enlarging doesn't.",
        "With a mouse, sign slowly in one go. Clear it and try again as often as you like.",
      ],
    },
    {
      h: "Is a drawn signature enough?",
      table: {
        head: ["Document", "What is usually asked for"],
        rows: [
          ["School forms, quotes, delivery notes", "A drawn signature is normally fine"],
          ["Rental and work contracts", "Often fine. Ask the other side before you sign"],
          ["Property, wills and court papers", "Often ink, a witness or a certified digital signature"],
        ],
      },
      after: "Rules differ by country, and this isn't legal advice.",
    },
    {
      h: "Several pages or people",
      p: [
        "Each run places one signature on one page. For initials on every page, or a second person, open the signed copy again and add the next one.",
        "Put a date beside your name if the form has a line for it. Without one, people can't tell when you agreed.",
      ],
    },
    {
      h: "After you sign",
      p: ["Your signature is a picture on the page, so someone with an editor could copy it. Send the file only to people who need it, and lock it with [Protect & unlock PDF](/protect-pdf) if it goes by email."],
    },
  ],

  "watermark-pdf": [
    {
      h: "Which layout to use",
      table: {
        head: ["Layout", "Use it for"],
        rows: [
          ["Diagonal", "Drafts and samples. Easy to notice, and the page stays readable"],
          ["Straight", "Slides and wide tables, where a slope would cross more of the content"],
          ["Repeated", "Copies that shouldn't be passed on. Cropping one part off isn't enough"],
        ],
      },
    },
    {
      h: "Words that help",
      list: [
        "**Status:** DRAFT, SAMPLE or VOID.",
        "**Version:** Draft 3, 12 March. It stops people from commenting on an old copy.",
        "**Reader:** Copy for Aina, HR. A named copy is less likely to be forwarded.",
      ],
      after: "Short text prints larger, because the size is a share of the page. You can use up to 80 letters.",
    },
    {
      h: "Checking that it can be read",
      p: [
        "The default opacity is 20%. Test it on a page with small text, and go lower if the letters behind it are hard to read.",
        "Then print one page. Pale colours that look right on screen can vanish on a black and white printer, so grey or red is safer than yellow.",
      ],
    },
    {
      h: "Pages and size",
      p: ["Every page gets the mark, placed upright as you see the page, even if some pages are turned. The text adds almost nothing to the file. A 50 KB price list stayed at 49 KB, and form fields and bookmarks were kept."],
    },
  ],

  "add-page-numbers": [
    {
      h: "The four formats",
      p: ["This is how page 3 of a 12-page report looks in each one:"],
      table: {
        mono: true,
        head: ["Format", "Good for"],
        rows: [
          ["3", "Books, essays and most reports"],
          ["Page 3", "Letters and forms"],
          ["Page 3 of 12", "Contracts and faxes, where a missing page matters"],
          ["3 / 12", "Slides and handouts"],
        ],
      },
    },
    {
      h: "Covers and contents pages",
      p: [
        "Turn on Leave out the first page for a cover. Page 2 of the file then becomes number 1, and a 12-page report runs from 1 to 11.",
        "To leave out a cover and a contents page, use [Split PDF](/split-pdf) to cut them off. Number the rest, then [merge](/merge-pdf) the two parts.",
      ],
    },
    {
      h: "Carrying on from another file",
      p: ["Set the first number yourself when a report comes in parts. If part one ends on page 24, start part two at 25. The version with a total counts on from there too, so pick the plain number for work in parts."],
    },
    {
      h: "Before you add them",
      list: [
        "Put the pages in their final order first. The numbers are drawn on the page, so they don't change when you move it later.",
        "Look for numbers that are already there. The preview shows whether the two would overlap, and a different corner solves it.",
        "Wide and turned pages get the number where you expect it, upright and at the edge you picked.",
      ],
      after: "Form fields and bookmarks in the file are kept.",
    },
  ],

  "compress-pdf": [
    {
      h: "Results on three kinds of PDF",
      table: {
        head: ["Test file", "Before", "Smallest", "Balanced", "Light"],
        rows: [
          ["Three photos", "3,095 KB", "470 KB", "1,255 KB", "2,232 KB"],
          ["Scanned price list", "111 KB", "41 KB", "81 KB", "No change"],
          ["Price list made in software", "50 KB", "48 KB", "48 KB", "48 KB"],
        ],
      },
      after: "The last row is a file of text and lines. No level helps it much, because there are no large pictures to shrink.",
    },
    {
      h: "What each level does",
      p: ["Pictures are scaled so their longer side fits a limit. The last column shows what that means for a scan of a full A4 page."],
      table: {
        head: ["Level", "Longer side", "JPG quality", "On an A4 scan"],
        rows: [
          ["Smallest", "1,200 pixels", "55%", "103 dots per inch. Fine on screen, soft in print"],
          ["Balanced", "1,800 pixels", "70%", "154 dots per inch. Normal text prints clearly"],
          ["Light", "2,600 pixels", "82%", "222 dots per inch. Close to the original"],
        ],
      },
      after: "Check small print, stamps and signatures on a scan before you delete the original.",
    },
    {
      h: "What stays as it is",
      list: [
        "Text, fonts, links and drawings.",
        "Pictures under 16 KB, such as small logos.",
        "Pure black and white scans, like a fax. They are already packed tightly.",
        "Pictures in print colours (CMYK), because changing them could shift the colours.",
      ],
    },
    {
      h: "Still too big?",
      list: [
        "Remove pages the reader doesn't need, with [Organise pages](/organize-pdf).",
        "Send it in parts with [Split PDF](/split-pdf).",
        "Scan again at 150 or 200 dots per inch, in grey instead of colour.",
      ],
    },
  ],

  "image-to-pdf": [
    {
      h: "Smaller file or best quality",
      p: ["Three photos of 3,698 KB in total, made into a three-page PDF:"],
      table: {
        head: ["File size", "Pictures are limited to", "PDF"],
        rows: [
          ["Smaller file", "2,000 pixels, 80% quality", "2,233 KB"],
          ["Best quality", "5,000 pixels, 92% quality", "3,095 KB"],
        ],
      },
      after: "On a full A4 page, 2,000 pixels is about 171 dots per inch. That is clear enough to read and print a letter.",
    },
    {
      h: "Which page size",
      list: [
        "**A4 or Letter** for anything that will be printed or filed. Every page has the same size, whatever the photos look like.",
        "**Fit to image** for screenshots, posters and portfolios. There are no white edges, but a printer will scale each page.",
        "**Auto orientation** turns the page to match each picture, so wide receipts and tall forms can share one PDF.",
      ],
    },
    {
      h: "Photographing a document",
      list: [
        "Lay the page on a dark, flat surface near a window, and turn off the flash.",
        "Hold the phone level above the middle of the page, so the sides stay straight.",
        "If the table still shows, cut it away afterwards. [Crop & resize PDF pages](/crop-pdf) can crop each page on its own.",
        "Take one photo per page. Small print is hard to read when two pages share a picture.",
      ],
    },
    {
      h: "What the PDF can't do",
      p: ["The pages are pictures, so you can't search them or copy their words. To get the words out, use [Text from a picture](/text-from-picture). One PDF takes up to 100 pictures."],
    },
  ],

  "pdf-to-jpg": [
    {
      h: "What the three sizes give you",
      p: ["The pixels are for an A4 page. The file sizes are for a two-page price list, both pages together."],
      table: {
        head: ["Size", "Pixels per inch", "A4 page", "JPG", "PNG"],
        rows: [
          ["Screen", "96", "794 × 1123", "134 KB", "93 KB"],
          ["Standard", "150", "1240 × 1754", "229 KB", "220 KB"],
          ["Print", "300", "2480 × 3508", "453 KB", "615 KB"],
        ],
      },
      after: "At screen size, PNG was smaller than JPG, because the page is mostly white with sharp text. For pages full of photos, JPG wins at every size.",
    },
    {
      h: "Which one to pick",
      list: [
        "**A page in a chat:** Standard and JPG. Screen looks blurry once people zoom in.",
        "**A page in slides:** Standard and PNG, for clean letters.",
        "**A page to print again:** Print. Better still, print the PDF itself.",
        "**A small part of a page:** convert at Print size, then [crop](/crop-image) the picture.",
      ],
    },
    {
      h: "What a picture loses",
      p: [
        "The words in a picture can't be searched, copied or read out by a screen reader. Links stop working too. If you need the words, use [PDF to text](/pdf-to-text), and for tables use [PDF to Excel](/pdf-to-excel).",
        "When you post a page as a picture, write its main point beside it, so everyone can follow.",
      ],
    },
    {
      h: "Limits",
      p: ["One PDF at a time, and up to 300 pages of it. If the PDF asks for a password, [unlock it](/protect-pdf) first."],
    },
  ],

  "case-converter": [
    {
      h: "One name in every code style",
      p: ["Starting from `customer_first-name 2`, which mixes three styles:"],
      table: {
        mono: true,
        head: ["Result", "Where it's used"],
        rows: [
          ["customerFirstName2", "JavaScript and Java variables, JSON keys"],
          ["CustomerFirstName2", "Classes and React components"],
          ["customer_first_name_2", "Python, Ruby and SQL columns"],
          ["customer-first-name-2", "CSS classes and page addresses"],
          ["CUSTOMER_FIRST_NAME_2", "Constants and environment variables"],
          ["customer.first.name.2", "Settings files and translation keys"],
        ],
      },
    },
    {
      h: "Names with their own capitals",
      p: ["Title Case leaves words like iPhone alone. Sentence case can't tell a name from a word, so it lowers them:"],
      table: {
        head: ["Case", "new iPhone case for McDonald"],
        rows: [
          ["Title Case", "New iPhone Case for McDonald"],
          ["Sentence case", "New iphone case for mcdonald"],
          ["kebab-case", "new-i-phone-case-for-mc-donald"],
        ],
      },
      after: "After Sentence case, put the capitals back in names, places, months and the word I.",
    },
    {
      h: "Titles that end in a small word",
      p: [
        "Short words such as of, in and for stay small unless they start the line. So “the lord of the rings” becomes “The Lord of the Rings”.",
        "Most style guides also give the last word a capital. This tool doesn't, so check a title like “What Are You Waiting for” by eye.",
      ],
    },
    {
      h: "Lists and spreadsheets",
      p: ["Each line is changed on its own. You can copy a column of headings from a sheet, turn them all into snake_case and paste them back in the same order."],
    },
  ],

  "csv-to-json": [
    {
      h: "The same rows, three ways",
      p: ["Two rows of a customer list, with one price left empty:"],
      code: `id,name,postcode,price,paid
1,Aina O'Neil,05400,12.50,true
2,Ben,50450,,false`,
    },
    {
      h: "Objects with real values",
      p: ["Numbers and true/false lose their quotes, and the empty price becomes null:"],
      code: `[
{"id":1,"name":"Aina O'Neil","postcode":"05400","price":12.50,"paid":true},
{"id":2,"name":"Ben","postcode":50450,"price":null,"paid":false}
]`,
      after: "Look at the postcodes. The first keeps its quotes because it starts with a zero, and the second becomes a number. Code that expects one kind may break.",
    },
    {
      h: "Everything as text",
      p: ["Turn off “Numbers and true/false as values” when a column holds codes, phone numbers or postcodes:"],
      code: `[
{"id":"1","name":"Aina O'Neil","postcode":"05400","price":"12.50","paid":"true"},
{"id":"2","name":"Ben","postcode":"50450","price":"","paid":"false"}
]`,
      after: "Every value now has the same type in every row, and your code decides which columns are numbers.",
    },
    {
      h: "Objects or arrays",
      list: [
        "**Objects** repeat the column names in every row. They are easy to read, and most APIs expect them.",
        "**Arrays** give the names once, in the first row. The file is much smaller when a table has thousands of rows.",
        "Both keep numbers exactly as typed, so 12.50 doesn't turn into 12.5.",
      ],
      after: "Rename or remove columns first in [CSV Studio](/csv-studio). The headings become the keys, so short names without spaces are the easiest to use.",
    },
  ],

  "csv-to-sql": [
    {
      h: "What it writes",
      p: ["For a file with two customers, the PostgreSQL version looks like this:"],
      code: `CREATE TABLE "customers" (
  "id" INTEGER,
  "name" TEXT,
  "postcode" TEXT,
  "price" NUMERIC,
  "paid" BOOLEAN,
  "joined" DATE
);

INSERT INTO "customers" ("id", "name", "postcode", "price", "paid", "joined") VALUES
  (1, 'Aina O''Neil', '05400', 12.50, TRUE, '2026-01-31'),
  (2, 'Ben', '50450', NULL, FALSE, '2026-02-14');`,
      after: "The quote in O'Neil is doubled, the postcode keeps its zero, and the empty price is NULL.",
    },
    {
      h: "Types in each database",
      table: {
        head: ["Column holds", "PostgreSQL", "MySQL", "SQLite"],
        rows: [
          ["Whole numbers", "INTEGER", "INTEGER", "INTEGER"],
          ["Prices like 12.50", "NUMERIC", "DECIMAL(4, 2)", "REAL"],
          ["true or false", "BOOLEAN", "BOOLEAN", "INTEGER, as 1 or 0"],
          ["Dates like 2026-01-31", "DATE", "DATE", "TEXT"],
          ["Anything else", "TEXT", "VARCHAR(255) or TEXT", "TEXT"],
        ],
      },
      after: "One odd value turns a whole column into text. If a price column comes out as TEXT, look for a currency sign, a space or a word like “none”.",
    },
    {
      h: "Check these before you run it",
      list: [
        "Dates have to be written as 2026-01-31. A date like 31/01/2026 is treated as text.",
        "In MySQL, a price column is sized for the prices in your file. Make DECIMAL(4, 2) wider if larger amounts will come later.",
        "No primary key is added. Put `PRIMARY KEY` after the id column if you want one.",
        "Run the file inside a transaction, or on a test copy first, so a mistake is easy to undo.",
      ],
    },
  ],

  "json-formatter": [
    {
      h: "Common mistakes and what they mean",
      p: ["The tool names the line and column of the first mistake. These are its real messages:"],
      table: {
        mono: true,
        head: ["JSON with a mistake", "Message"],
        rows: [
          [`{'a': 1}`, `Expected a key in double quotes but found "'"`],
          [`{"a": 1,}`, "Remove the comma before }"],
          [`{"a": 1 "b": 2}`, `Expected , or } but found """. Is a comma missing?`],
          [`{a: 1}`, `Expected a key in double quotes but found "a"`],
          [`{"a": 01}`, "Numbers can't start with 0 or have a second dot"],
          [`{"a": undefined}`, `Expected a value but found "u"`],
        ],
      },
      after: "The mistake often sits right before the place that is named. A missing comma on line 7 is noticed when line 8 starts.",
    },
    {
      h: "JSON isn't quite JavaScript",
      p: ["Text copied from code often fails, because JSON is stricter:"],
      list: [
        "Keys and text need double quotes.",
        "Comments aren't allowed, although some settings files accept them.",
        "`undefined`, `NaN` and functions don't exist. Use `null` for an empty value.",
        "A list or an object can't end with a comma.",
      ],
    },
    {
      h: "Why large numbers matter",
      p: [
        "JavaScript can hold whole numbers exactly up to 9,007,199,254,740,991. Many formatters read your JSON with JavaScript, so a longer order or message number comes back with its last digits changed.",
        "This tool never turns numbers into JavaScript numbers, so they come out as they went in. If your own code reads such a number, ask for it as text.",
      ],
    },
    {
      h: "Next steps",
      list: [
        "To search a large file or turn it into a table, open it in [JSON Studio](/json-studio).",
        "To write types for it, use [JSON to TypeScript](/json-to-typescript).",
        "To see what changed between two responses, format both and use [Text compare](/text-compare).",
      ],
    },
  ],

  "zip-files": [
    {
      h: "What gets smaller and what doesn't",
      table: {
        head: ["Test files", "Before", "ZIP", "Saved"],
        rows: [
          ["A CSV with 5,000 orders", "169 KB", "41 KB", "75%"],
          ["A photo, a PDF and a screenshot", "1,432 KB", "1,430 KB", "Almost nothing"],
        ],
      },
      after: "Photos, videos, PDFs and Office files are already compressed inside. Zipping them is still useful for sending one attachment instead of twenty.",
    },
    {
      h: "When the ZIP is too big to email",
      list: [
        "Shrink the contents, not the ZIP. [Compress image](/compress-image) and [Compress PDF](/compress-pdf) can save far more.",
        "Make two or three smaller ZIPs and name them part 1, part 2 and part 3.",
        "Many mail services stop at about 25 MB, and an attachment grows by about a third on the way. Aim for 18 MB or less.",
      ],
    },
    {
      h: "A ZIP isn't private",
      p: ["Anyone who gets the ZIP can open it and read every file name. For payslips, medical letters or passwords, lock the ZIP with [Encrypt file](/encrypt-file) and give the password by phone."],
    },
    {
      h: "Before opening a ZIP from someone else",
      list: [
        "Read the list of names first. You can look without unpacking anything.",
        "Be careful with names that end in .exe, .js, .scr or .bat, above all when you expected a document.",
        "A name like invoice.pdf.exe is a program, whatever its icon shows. [What is this file?](/what-is-this-file) tells you the real type.",
      ],
    },
  ],

  "password-generator": [
    {
      h: "Length beats symbols",
      p: ["Strength is measured in bits. Each extra bit doubles the number of guesses an attacker needs."],
      table: {
        head: ["Length", "Digits only", "Letters and digits", "With symbols"],
        rows: [
          ["8", "27 bits", "48 bits", "52 bits"],
          ["12", "40 bits", "71 bits", "77 bits"],
          ["16", "53 bits", "95 bits", "103 bits"],
          ["20", "66 bits", "119 bits", "129 bits"],
        ],
      },
      after: "If a site refuses symbols, turn them off and add two or three letters. A 22-letter password without symbols is as strong as a 20-letter one with them.",
    },
    {
      h: "What that means in time",
      p: ["Suppose someone steals a site's password list and tries a trillion guesses each second. Trying every option for letters, digits and symbols would take:"],
      list: ["8 characters: less than an hour", "12 characters: about 6,000 years", "16 characters: hundreds of billions of years"],
      after: "These times are only for random passwords. A name with a year at the end is guessed almost at once, however long it is.",
    },
    {
      h: "When you have to type it",
      p: [
        "For a TV, a router or a guest network, turn on the option that leaves out look-alikes such as l, 1, O and 0. Turn symbols off too, and make it a little longer.",
        "To put a Wi-Fi password on the wall, make a code people can scan with the [QR code generator](/qr-code-generator).",
      ],
    },
    {
      h: "Good habits",
      list: [
        "Use a different password for every account. A leak at one shop then can't open your email.",
        "Protect your email first. Whoever controls it can reset the rest.",
        "Turn on two-step sign-in where you can. It helps even when a password leaks.",
        "Change a password after a leak or if you shared it. Changing it every month isn't needed.",
      ],
    },
  ],

  "word-counter": [
    {
      h: "Reading and speaking time",
      p: ["The times come from the word count, so you can plan a length before you write:"],
      table: {
        head: ["Words", "To read", "To say aloud"],
        rows: [
          ["250", "1 min", "1 min 47 s"],
          ["500", "2 min 6 s", "3 min 34 s"],
          ["1,000", "4 min 12 s", "7 min 9 s"],
          ["2,000", "8 min 24 s", "14 min 17 s"],
        ],
      },
    },
    {
      h: "Same news, two scores",
      p: ["Both of these tell people about the same deadline. The tool scores them very differently."],
      table: {
        head: ["Text", "Score", "Label"],
        rows: [
          ["Send the form by Friday. Late forms are not accepted. Bring a copy of your payslip when you come to the office on Monday morning.", "90", "Very easy"],
          ["Applicants are required to submit the documentation prior to Friday. Late submissions will not be considered. Supporting remuneration statements must accompany every application.", "8", "Very hard"],
        ],
      },
      after: "The sentences are about the same length in both. The long words make the difference. A score appears once there are at least 20 words and 2 sentences.",
    },
    {
      h: "Most used words",
      p: ["This list shows up to eight words that appear twice or more. Short words and common ones such as `the` and `with` are left out. If one word tops the list by far, look for places to say it another way."],
    },
  ],

  "text-cleaner": [
    {
      h: "A paragraph from a PDF",
      p: ["Text copied out of a PDF often arrives cut like this:"],
      code: "The meeting starts at 9 in the morn-\ning and ends before\nlunch.",
      after: "With **Join broken lines** on, it becomes `The meeting starts at 9 in the morning and ends before lunch.` The split word is joined and its hyphen goes.",
    },
    {
      h: "Which switches are on",
      table: {
        head: ["Cleaning", "At the start", "Turn it on or off when"],
        rows: [
          ["Extra spaces", "On", "Keep it off for code or text lined up with spaces"],
          ["Blank lines", "One at most", "Remove them all for a tight list"],
          ["Hidden characters", "On", "Leave it on for passwords, codes and formulas you paste"],
          ["Join broken lines", "Off", "Text comes from a PDF or an old email"],
          ["Repeated lines", "Off", "You have a list of emails or names with copies in it"],
        ],
      },
    },
    {
      h: "Before you join lines",
      p: [
        "A line that ends with a full stop, a colon or a closing bracket keeps its break. So does a line that starts a list.",
        "A heading without a full stop can be joined to the line below it. Put an empty line after your headings first.",
      ],
    },
  ],

  "lorem-ipsum": [
    {
      h: "How much you get",
      table: {
        head: ["You pick", "Largest amount", "Good for"],
        rows: [
          ["Words", "10,000", "Buttons, titles and menu items"],
          ["Sentences", "500", "Card text and image captions"],
          ["Paragraphs", "100", "Article and document pages"],
        ],
      },
      after: "A sentence has 6 to 15 words and a paragraph has 3 to 6 sentences. A paragraph comes to about 45 words on average, though some are half that.",
    },
    {
      h: "Testing a layout",
      p: ["Filler that is all the same size can hide problems. Try your design with very little text and with a lot of it:"],
      list: [
        "Three words in a heading, then twelve. See that the second line has room.",
        "One short paragraph beside three long ones, to check how columns line up.",
        "English-like words if your readers will see English, since Latin words run longer.",
      ],
    },
    {
      h: "Before you publish",
      p: ["Filler text is easy to forget. Search your page for `lorem` before it goes live. If you picked English-like words, search for a phrase you can remember from the text."],
    },
  ],

  "encode-decode": [
    {
      h: "One text, five ways",
      p: ["This is `Café & <tea> 🙂` in each format:"],
      table: {
        head: ["Format", "Result"],
        rows: [
          ["URL", "`Caf%C3%A9%20%26%20%3Ctea%3E%20%F0%9F%99%82`"],
          ["Base64", "`Q2Fmw6kgJiA8dGVhPiDwn5mC`"],
          ["HTML", "`Café &amp; &lt;tea&gt; 🙂`"],
          ["Unicode escapes", `\`Caf${BACKSLASH}u00e9 & <tea> ${BACKSLASH}ud83d${BACKSLASH}ude42\``],
          ["Hex", "`43 61 66 c3 a9 20 26 20 3c 74 65 61 3e 20 f0 9f 99 82`"],
        ],
      },
      after: "The emoji shows why results differ in length. It is one picture on screen, four bytes in UTF-8 and two escape codes in JavaScript.",
    },
    {
      h: "When decoding fails",
      list: [
        "**Base64 with an odd character.** It allows letters, digits, `+`, `/`, `-` and `_`, with `=` at the end.",
        "**Base64 that holds a file.** The result isn't text. A picture or a PDF encoded this way can't be shown here.",
        "**A stray percent sign.** In a web address, `%` must be followed by two hex digits. Write a real percent sign as `%25`.",
        "**Hex with a digit missing.** Each byte needs two.",
      ],
    },
    {
      h: "Size after encoding",
      p: ["Base64 makes data about a third longer: 300 letters become 400. Keep that in mind when a field or an email has a size limit."],
    },
  ],

  "qr-code-generator": [
    {
      h: "Longer links, denser codes",
      p: ["A QR code is a grid of small squares. More text means more squares, which are harder to scan when printed small."],
      table: {
        head: ["Text length", "Low", "Medium", "Highest"],
        rows: [
          ["19 characters", "25 × 25", "25 × 25", "29 × 29"],
          ["100 characters", "37 × 37", "41 × 41", "57 × 57"],
          ["300 characters", "61 × 61", "69 × 69", "89 × 89"],
        ],
      },
      after: "A white margin of four squares is added around the code. Keep it, because some scanners fail without it.",
    },
    {
      h: "The most one holds",
      table: {
        head: ["Error correction", "Plain letters"],
        rows: [
          ["Low", "2,953"],
          ["Medium", "2,331"],
          ["High", "1,663"],
          ["Highest", "1,273"],
        ],
      },
      after: "Real codes work best far below these limits. Shorten a long link first with the [link cleaner](/link-cleaner).",
    },
    {
      h: "Before you print",
      list: [
        "Scan it with two different phones if you can.",
        "Print one copy at the final size and scan that, from where people will stand.",
        "Check the link once more. A printed code can't be changed afterwards.",
      ],
    },
  ],

  "regex-tester": [
    {
      h: "What the samples catch",
      p: ["The ready patterns are short, so they make good starting points. Know what each one lets through:"],
      table: {
        head: ["Pattern", "It finds", "Watch out"],
        rows: [
          ["Email", "`a.b+c@mail.co`", "It doesn't prove the address exists"],
          ["Link", "`https://localtab.cc`", "A full stop right after the link is taken too"],
          ["Phone", "`+60 12-345 6789`", "It also matches dates such as `2026-12-16`"],
          ["Hex colour", "`#f25a18`", "Only the 3 and 6 digit forms"],
        ],
      },
    },
    {
      h: "Flags in practice",
      list: [
        "**Find all** lists every match, not only the first.",
        "**Ignore capitals** makes `paid` also match `PAID`.",
        "**^ and $ per line** lets each line of a list be checked on its own.",
        "**Dot matches new lines** helps when a match runs over two lines.",
      ],
    },
    {
      h: "Limits of the list",
      p: ["Up to 1,000 matches are listed, so narrow the pattern when you have more. A pattern that runs for longer than a second and a half is stopped."],
    },
  ],

  "jwt-decoder": [
    {
      h: "What each claim means",
      table: {
        head: ["Claim", "Means"],
        mono: true,
        rows: [
          ["iss", "Who made the token"],
          ["sub", "Who or what it is about"],
          ["aud", "Which app or API it is meant for"],
          ["iat", "When it was made"],
          ["nbf", "Not to be accepted before this time"],
          ["exp", "When it stops working"],
        ],
      },
      after: "A token can carry any other claim too. Those are listed with the names as written.",
    },
    {
      h: "Why a check fails",
      list: [
        "The secret has a space or a line break at the end.",
        "The secret is stored as Base64, so turn on **The secret is Base64**.",
        "The public key belongs to another environment, such as test instead of live.",
        "The token was changed or cut short when it was copied.",
      ],
    },
    {
      h: "Keys it accepts",
      p: [
        "Paste a public key as PEM that starts with `BEGIN PUBLIC KEY`, or as JWK. From a set of keys, the one with the same `kid` as the token is used.",
        "A private key is refused, because checking a signature never needs it. A token that says `alg: none` has no signature at all, so never accept one.",
      ],
    },
  ],

  "token-generator": [
    {
      h: "Which format to pick",
      table: {
        head: ["Format", "At its usual length", "Good for"],
        rows: [
          ["Letters and numbers", "32 characters, 191 bits", "API keys that people copy by hand"],
          ["Hex", "32 bytes, 64 characters", "Signing keys and settings files"],
          ["Base64", "32 bytes, 43 characters when safe for links", "Keys that go in links or headers"],
        ],
      },
    },
    {
      h: "What the starting word is for",
      p: [
        "A starting word such as `tk_` shows what a key belongs to. It also makes a key easier to find if it ends up in your code by mistake.",
        "Anyone can see the word, so it adds no strength. Only the random part protects you.",
      ],
    },
    {
      h: "Keeping a secret safe",
      list: [
        "Put it in a settings file that stays off shared code, such as `.env`.",
        "Give each service its own token.",
        "Make a new one if it was shown in a chat, a screenshot or a log.",
      ],
    },
  ],

  "uuid-hash-generator": [
    {
      h: "Telling hashes apart",
      p: ["The length of a hex hash shows which kind it is:"],
      table: {
        head: ["Hex characters", "Hash", "Where you meet it"],
        rows: [
          ["32", "MD5", "Old download pages and file checks"],
          ["40", "SHA-1", "Git commit ids"],
          ["64", "SHA-256", "Most checksums today"],
          ["96", "SHA-384", "Script tags that check their file"],
          ["128", "SHA-512", "Package lists and archives"],
        ],
      },
    },
    {
      h: "What a v7 tells",
      p: [
        "A version 7 id begins with the time it was made, to the millisecond. One made at midnight UTC on 1 January 2027 starts `01a2ce8b-d400`.",
        "That is useful for sorting rows. It also means anyone who sees the id can read when the record was made. Use version 4 where that must stay private.",
      ],
    },
    {
      h: "Making a batch",
      p: ["You can make up to 1,000 ids at once. The first 100 are shown and **Copy all** takes every one. Quoted with commas, they paste straight into an array or an SQL list."],
    },
  ],

  "time-converter": [
    {
      h: "Read by its length",
      table: {
        head: ["Digits", "Unit", "Seen in"],
        rows: [
          ["10", "Seconds", "Unix tools, PHP and most APIs"],
          ["13", "Milliseconds", "JavaScript and Java"],
          ["16", "Microseconds", "Some databases"],
          ["19", "Nanoseconds", "Logs and tracing tools"],
        ],
      },
    },
    {
      h: "One moment, written out",
      p: ["The timestamp `1798761600` is the first second of 2027 in UTC. In Kuala Lumpur, the clock then shows 8 in the morning."],
      table: {
        head: ["Format", "In UTC"],
        rows: [
          ["ISO 8601", "`2027-01-01T00:00:00.000Z`"],
          ["RFC 2822", "`Fri, 01 Jan 2027 00:00:00 +0000`"],
          ["SQL", "`2027-01-01 00:00:00`"],
        ],
      },
    },
    {
      h: "Week numbers surprise people",
      p: ["1 January 2027 is in week 53 of 2026. The ISO rule gives a week to the year that holds its Thursday. Check this before you group sales or hours by week."],
    },
  ],

  "text-compare": [
    {
      h: "What the copy looks like",
      p: ["Two short price lists, compared and copied:"],
      code: "--- Original\n+++ Changed\n@@ -1,3 +1,4 @@\n-Price: RM 1,800.00\n+Price: RM 1,950.00\n Delivery: 14 days\n-Payment on delivery\n+Payment in advance\n+Warranty: 1 year",
      after: "Lines with `-` were in the old text and lines with `+` are in the new one. On screen, only `1,800.00` is marked in the price line, as one whole amount.",
    },
    {
      h: "Which view to use",
      table: {
        head: ["View", "Best when"],
        rows: [
          ["Side by side", "You check a contract line against line on a wide screen"],
          ["One column", "You read on a phone"],
          ["As text", "You want to read the new wording with the old words still shown"],
        ],
      },
    },
    {
      h: "If everything looks changed",
      list: [
        "One copy has hard line breaks from a PDF. Clean it first with the [text cleaner](/text-cleaner).",
        "The lines are in another order. This compares lines in place, so sort both lists the same way.",
        "A file is over 20 MB, which is more than the tool opens.",
      ],
    },
  ],

  "compare-word": [
    {
      h: "How changes are shown",
      table: {
        head: ["In the new file", "What you see"],
        rows: [
          ["A new price or date", "The paragraph, with the whole amount or word marked"],
          ["A paragraph rewritten from scratch", "One removed and one added, since they share too little"],
          ["A clause moved lower down", "Marked as moved, at both places"],
          ["A changed table cell", "The whole row, with its cells side by side"],
          ["A new number in the contents list", "Nothing, because page numbers there are skipped"],
        ],
      },
    },
    {
      h: "Checking a returned contract",
      list: [
        "Put the copy you sent as **Before** and the copy you got back as **After**.",
        "Step through each change with the arrows. Don't stop at the price and the dates.",
        "Keep headers, footers and notes switched on. Terms sometimes sit there.",
        "Copy the list of changes into your reply, so both sides talk about the same ones.",
      ],
    },
    {
      h: "Also look by eye",
      p: ["A change to a picture, a signature box or the look of the text isn't listed. Open both files and look at those parts yourself."],
    },
  ],

  "merge-word": [
    {
      h: "Which fonts option",
      table: {
        head: ["Option", "Use it when", "What happens"],
        rows: [
          ["Keep each file's own", "Each part must look as its writer made it", "Fonts may differ from part to part"],
          ["Like the first file", "It should read as one report", "Headings and body text follow the first file"],
        ],
      },
    },
    {
      h: "Group reports",
      p: ["The second option works best when everyone used Word's styles. Ask each writer to do this before they send their part:"],
      list: [
        "Use **Heading 1** and **Heading 2** for titles, not bigger bold text.",
        "Leave body text in **Normal**.",
        "Accept or settle tracked changes, so nobody's notes reach the final copy.",
        "Use the same page size, A4 or Letter, to avoid odd pages in print.",
      ],
    },
    {
      h: "After you download",
      p: [
        "Put the file with the cover page first in the list. Then open the result in Word and press Ctrl+A and F9 to update numbers and cross references.",
        "Files up to 50 MB each are accepted. The preview draws the first 200 pages, and the Word file holds all of them.",
      ],
    },
  ],

  "clean-word": [
    {
      h: "What a file can say",
      p: ["These are some of the things the tool looks for. Most people never see them in Word:"],
      table: {
        head: ["Found", "What it can tell a stranger"],
        rows: [
          ["Author and last saved by", "Who wrote it and who touched it last"],
          ["Minutes of editing", "How long the work took"],
          ["Template and folder paths", "Names of computers, clients or projects"],
          ["Tracked changes", "An earlier price or a deleted sentence"],
          ["Photo details", "The camera and where the photo was taken"],
        ],
      },
    },
    {
      h: "Good times to clean",
      list: [
        "Before you send a quotation that started as another client's quotation.",
        "Before a resume goes to an employer, if someone else helped you edit it.",
        "Before a report or a form is put on a public website.",
      ],
    },
    {
      h: "What stays behind",
      p: ["Macros and files placed inside the document stay in it, and you are told when there are any. A digital signature stops being valid after any change, so sign after cleaning, not before."],
    },
  ],

  "word-to-text": [
    {
      h: "Same words, three results",
      table: {
        head: ["In Word", "Plain text", "Markdown", "HTML"],
        rows: [
          ["A bold word", "Word", "`**Word**`", "`<strong>Word</strong>`"],
          ["A link", "The words only", "Words and address", "An `a` tag"],
          ["A footnote", "`[1]`", "`[^1]`", "A small raised link"],
          ["A table", "Cells split by tabs", "A table of `|` signs", "A `table`"],
        ],
      },
    },
    {
      h: "What is left out",
      list: [
        "Text marked as hidden in Word.",
        "Pictures and drawings.",
        "Fonts, colours, sizes and spacing.",
        "Headers, footers and footnotes, when you switch them off.",
      ],
      after: "Words set to show in capitals come out in capitals, as you see them on the page.",
    },
    {
      h: "Pasting into a website",
      p: ["Pick HTML and paste into the code view of your editor, not the normal view. The result has no style rules, so your site's own fonts and colours apply."],
    },
  ],

  "pictures-from-word": [
    {
      h: "What you may find",
      table: {
        head: ["Marked as", "Meaning"],
        rows: [
          ["No mark", "A picture in the body of the document"],
          ["Header or footer", "Often a logo or a letterhead"],
          ["Footnote", "A picture inside a note"],
          ["Not on a page", "Left in the file, though no page shows it"],
        ],
      },
      after: "Pictures that are not on any page start unticked. Open each one before you share the Word file, as it may be something you thought you had removed.",
    },
    {
      h: "Names and types",
      p: [
        "Files are numbered in the order they appear, such as `Picture 01.jpg`. The type is read from the file itself, so a wrongly named picture gets the right ending.",
        "Word keeps some screenshots inside a Windows drawing. The picture in it is taken out and saved as a PNG.",
      ],
    },
    {
      h: "Getting the best copy",
      p: ["If you have the original photo, use that. Word may have made it smaller when the document was saved. In Word's options you can turn off picture compression for files you make next."],
    },
  ],

  "text-from-picture": [
    {
      h: "What to expect",
      table: {
        head: ["Picture", "Result", "Check"],
        rows: [
          ["A screenshot or clean scan", "Very few wrong letters", "Names and numbers"],
          ["A photo of a printed page", "Good in even light", "Shadows and the curve near the binding"],
          ["A shop receipt", "Harder, with faint or small print", "That each amount sits on the right line"],
          ["Handwriting", "Much of it is wrong", "Type it instead"],
        ],
      },
    },
    {
      h: "Size and speed",
      p: [
        "A file can be up to 50 MB, and 30 pictures or PDF pages fit at a time.",
        "In tests on an ordinary laptop, a page took between 3 and 16 seconds. Crowded pages took longest.",
      ],
    },
    {
      h: "Tables and columns",
      p: ["Choose **Lines as in the picture** for a price list, then paste into a spreadsheet. For a page with two columns, check that the reading order makes sense before you copy."],
    },
  ],

  "docs-builder": [
    {
      h: "Typing shortcuts",
      p: ["Type one of these at the start of an empty line, then carry on writing:"],
      table: {
        head: ["Type", "You get"],
        mono: true,
        rows: [
          ["# and a space", "A heading"],
          ["## and a space", "A smaller heading"],
          ["- and a space", "A bullet list"],
          ["1. and a space", "A numbered list"],
          ["> and a space", "A note box"],
          ["Three backticks", "A block of code"],
        ],
      },
    },
    {
      h: "What it suits",
      list: [
        "**A user guide** with screenshots and numbered marks for each button.",
        "**A process document** with a flowchart and the steps below it.",
        "**A short report** with a contents list, tables and a chart.",
      ],
      after: "For a letter or a design with free placement of boxes, a word processor fits better.",
    },
    {
      h: "Keeping your work",
      p: ["Save a copy as a file at the end of each session. It is the only copy outside this browser, and private windows forget everything when closed."],
    },
  ],

  "markdown-editor": [
    {
      h: "Marks to learn first",
      p: ["Type this on the left:"],
      code: "## Meeting notes\n\n**Date:** 4 January\n\n- [x] Book the room\n- [ ] Send the agenda\n\n> Bring the printed budget.\n\n| Item | Owner |\n| --- | --- |\n| Slides | Aina |\n\n[LocalTab](https://localtab.cc)",
      after: "You get a heading, a bold label, two tick boxes, a quote, a small table and a link.",
    },
    {
      h: "Things that catch people",
      list: [
        "One new line doesn't start a new paragraph. Leave an empty line between them.",
        "A link needs `https://` in front to become clickable on its own.",
        "Files up to 5 MB open here.",
      ],
    },
    {
      h: "Which file to save",
      p: ["Keep the `.md` file if you will edit the text again. Save a web page when the reader only needs to read it. Copy the HTML when it goes into your own site."],
    },
  ],

  "flowchart-maker": [
    {
      h: "Shapes and arrows",
      table: {
        head: ["Type", "You get"],
        mono: true,
        rows: [
          ["a[Send form]", "A box for a step"],
          ["a(Send form)", "A box with round corners"],
          ["a([Start])", "A pill for start or end"],
          ["a{Paid?}", "A diamond for a question"],
          ["a[/Order number/]", "Something typed in or printed out"],
          ["a -- Yes --> b", "An arrow with a word on it"],
          ["a -.-> b", "A dotted arrow"],
          ["a ==> b", "A thick arrow"],
        ],
      },
    },
    {
      h: "A payment check",
      p: ["Four boxes and one loop:"],
      code: "flowchart LR\n  a([Start]) --> b{Paid?}\n  b -- Yes --> c[Send receipt]\n  b -- No --> d[Send reminder]\n  d --> b",
      after: "Each box has a short id, such as `b`. Write the words once, then use the id alone. `LR` runs the chart left to right and `TD` runs it downwards.",
    },
    {
      h: "Keeping it readable",
      p: ["Give each box a few words. Put one question in each diamond and label both ways out. If a chart passes about fifteen boxes, split it into two charts."],
    },
  ],

  "compress-video": [
    {
      h: "Sharpness by video length",
      p: ["These are the picture sizes the tool plans for a 1080p video with sound, at 30 frames a second. A higher number means a sharper picture."],
      table: {
        head: ["Video length", "Email (14 MB)", "Discord (20 MB)", "WhatsApp (64 MB)"],
        rows: [
          ["30 seconds", "1080p", "1080p", "1080p"],
          ["1 minute", "720p", "720p", "1080p"],
          ["3 minutes", "360p", "480p", "720p"],
          ["5 minutes", "240p", "360p", "720p"],
          ["10 minutes", "180p", "240p", "480p"],
        ],
      },
    },
    {
      h: "Keeping it sharp",
      p: [
        "Length matters most. A shorter video gets more space for every second, so [cut off what you don't need](/trim-video) first.",
        "You can also turn on **Remove the sound**. On a 5 minute video for Discord, sound takes about a fifth of the space.",
      ],
    },
    {
      h: "When it won't fit",
      p: ["A very long video would turn into a blur at a small size. Then the tool asks you to pick a larger size or trim it. For Email, that happens at about 27 minutes. For Discord, it happens at about 38 minutes."],
    },
  ],

  "video-to-gif": [
    {
      h: "Size and smoothness",
      p: ["A wide 1920 × 1080 video comes out at these sizes:"],
      table: {
        head: ["Size", "Pixels", "Use it for"],
        rows: [
          ["Small", "320 × 180", "Chat reactions"],
          ["Medium", "480 × 270", "Messages and bug reports"],
          ["Large", "640 × 360", "Screen recordings with small text"],
        ],
      },
      after: "Light takes 5 pictures a second, Normal takes 10 and Smooth takes 20. Smooth holds four times as many pictures as Light for the same seconds.",
    },
    {
      h: "Making it lighter",
      list: [
        "Shorten the part first. It saves more than anything else.",
        "Drop from Smooth to Normal before you make the picture smaller, if text must stay readable.",
        "Record a screen with a still background and move the mouse only when needed.",
      ],
    },
    {
      h: "About the estimate",
      p: ["The expected size is worked out from the first few pictures of your part. If the action starts later, the finished GIF can be larger than shown."],
    },
  ],

  "trim-video": [
    {
      h: "Exact or Fast",
      table: {
        head: ["", "Exact", "Fast"],
        rows: [
          ["Where it starts", "On your mark", "At or before your mark"],
          ["Picture", "Saved again at high quality", "Copied as it is"],
          ["Long videos", "Takes a while", "Done in about a second"],
          ["Pick it for", "Clips you share", "Rough cuts of large files"],
        ],
      },
    },
    {
      h: "Getting the marks right",
      list: [
        "Drag the ends roughly into place first.",
        "Type the times when you know them, such as `1:05.5`.",
        "Play the selection and listen to its last second, so no word is cut in half.",
        "Leave a short pause before speech starts. A cut in the middle of a breath sounds abrupt.",
      ],
    },
    {
      h: "Voice messages and songs",
      p: ["The same strip works for sound alone, so you can cut the silence from a recording or take a chorus for a ringtone. The cut lands within a few hundredths of a second of your mark."],
    },
  ],

  "save-a-frame": [
    {
      h: "Finding the sharp one",
      p: ["Movement blurs single frames. Look for a moment when things pause, such as the top of a jump or the end of a wave. Then step one frame at a time in both directions."],
    },
    {
      h: "Which size to save",
      table: {
        head: ["Longest side", "Good for"],
        rows: [
          ["Full size", "Printing and cropping"],
          ["1,920 pixels", "Thumbnails and slides, from 4K video"],
          ["1,280 pixels", "Websites and documents"],
          ["640 pixels", "Email and small previews"],
        ],
      },
      after: "Only sizes smaller than your video are offered. JPG has a quality slider from 50 to 100.",
    },
    {
      h: "Sheets and storyboards",
      p: [
        "Let the tool pick from 2 to 40 frames spread over the video, or keep your own, up to 200. A sheet holds them with 1 to 6 in each row.",
        "For a lesson, keep one frame for each step and use 2 in a row, so the pictures stay large.",
      ],
    },
  ],

  "video-speed": [
    {
      h: "How long it becomes",
      p: ["A video of 1 minute at each speed:"],
      table: {
        head: ["Speed", "New length"],
        rows: [
          ["0.25×", "4:00"],
          ["0.5×", "2:00"],
          ["0.75×", "1:20"],
          ["1.25×", "0:48"],
          ["1.5×", "0:40"],
          ["2×", "0:30"],
          ["4×", "0:15"],
          ["8×", "0:07.5"],
        ],
      },
    },
    {
      h: "Smooth slow motion",
      table: {
        head: ["Filmed at", "At half speed", "At quarter speed"],
        rows: [
          ["30 a second", "15, looks jumpy", "7.5, very jumpy"],
          ["60 a second", "30, smooth", "15, looks jumpy"],
          ["120 a second", "60, very smooth", "30, smooth"],
        ],
      },
      after: "The numbers are new pictures shown each second. Most phones have a slow motion or frame rate setting in the camera app.",
    },
    {
      h: "Time-lapse from long videos",
      p: ["At 8×, ten minutes of cooking or drawing becomes 75 seconds. Choose **None** for the sound, since talk can't be followed that fast."],
    },
  ],

  "logo-on-video": [
    {
      h: "What you can set",
      table: {
        head: ["Setting", "Range", "Tip"],
        rows: [
          ["Size", "5 to 60% of the width", "Small for a corner mark"],
          ["Gap from the edge", "0 to 12%", "Keep some, as apps crop edges"],
          ["Strength", "10 to 100%", "Lower it so the picture shows through"],
        ],
      },
      after: "Size and gap follow the picture's width, so a mark looks alike on small and large videos.",
    },
    {
      h: "A sharp logo",
      p: [
        "Start with a logo at least as wide as it will appear. On a video 1920 pixels wide, a size of 15% is 288 pixels.",
        "A white version of your logo often reads better on video. Check it against both the brightest and darkest parts.",
      ],
    },
    {
      h: "Showing it for part",
      p: ["Pick **Part of it** for a name at the start or a handle at the end. The fade lasts half a second on each side."],
    },
  ],

  "vertical-video": [
    {
      h: "Sizes you get",
      table: {
        head: ["Shape", "Larger", "Smaller"],
        rows: [
          ["9:16", "1080 × 1920", "720 × 1280"],
          ["4:5", "1080 × 1350", "720 × 900"],
          ["1:1", "1080 × 1080", "720 × 720"],
        ],
      },
    },
    {
      h: "What gets cut off",
      p: ["With **Fill the frame** on a 1920 × 1080 video, this much of the width is kept:"],
      table: {
        head: ["Shape", "Pixels kept", "Share of the width"],
        rows: [
          ["9:16", "608", "About a third"],
          ["4:5", "864", "Less than half"],
          ["1:1", "1,080", "A little over half"],
        ],
      },
      after: "Zoom goes up to 250%. Each step closer uses fewer pixels of your video, so the picture gets softer.",
    },
    {
      h: "Filming for both",
      p: ["If you know a video will be posted both ways, keep the person near the middle and leave space at the sides. Then one take works wide and tall."],
    },
  ],

  subtitles: [
    {
      h: "Time to read a line",
      p: ["The warnings are based on about 17 characters a second:"],
      table: {
        head: ["Line length", "Shortest comfortable time"],
        rows: [
          ["20 characters", "1.2 seconds"],
          ["40 characters", "2.4 seconds"],
          ["64 characters", "3.8 seconds"],
        ],
      },
    },
    {
      h: "How a script splits",
      p: ["Each new sentence starts a new line, and long sentences are cut at about 64 characters. A short welcome of two sentences becomes three lines:"],
      table: {
        head: ["Line", "Words"],
        rows: [
          ["1", "Welcome to the class."],
          ["2", "Today you will learn how to save a video with subtitles,"],
          ["3", "and how to share it with your friends."],
        ],
      },
    },
    {
      h: "Lines that read well",
      list: [
        "End a line where you would pause when speaking.",
        "Write numbers as digits. They are quicker to read.",
        "Add who is speaking only when the picture doesn't show it.",
        "Include sounds that matter, such as `[phone rings]`.",
      ],
    },
  ],

  "extract-audio": [
    {
      h: "How big each choice is",
      p: ["Rough size of one minute of sound:"],
      table: {
        head: ["Quality", "MP3", "M4A"],
        rows: [
          ["Small", "0.7 MB", "0.5 MB"],
          ["Good", "1.4 MB", "1 MB"],
          ["Best", "2.4 MB", "1.9 MB"],
        ],
      },
      after: "WAV is about 10 MB a minute whatever you pick. A one hour talk in WAV is about 600 MB.",
    },
    {
      h: "Lectures and meetings",
      p: ["A recorded lecture can be too large to send as video. Take out the sound as MP3 on Small, and an hour comes to about 43 MB. Speech stays clear at that setting."],
    },
    {
      h: "Noisy recordings",
      p: ["If a fan or traffic covers the voice, run the file through [voice cleanup](/voice-cleanup). It takes video too, so you can clean first and take the sound out afterwards."],
    },
  ],

  "voice-cleanup": [
    {
      h: "What it handles well",
      table: {
        head: ["Noise", "Result"],
        rows: [
          ["Fan or air conditioner", "Removed well"],
          ["Traffic and street sound", "Much quieter"],
          ["Room echo", "Only a little better"],
          ["Other people talking", "Stays"],
          ["Music behind speech", "May be cut unevenly"],
        ],
      },
    },
    {
      h: "Checking the result",
      list: [
        "Switch between **Before** and **After** on a quiet part and on a loud part.",
        "Listen for soft word endings that have been clipped off.",
        "Use headphones. Small speakers hide what is left.",
        "Keep your original file, in case you want a lighter setting later.",
      ],
    },
    {
      h: "Recording better next time",
      p: ["Hold the phone about a hand's width from your mouth and a little to one side. Turn off the fan for short messages. A room with curtains and cushions echoes less than a bare one."],
    },
  ],

  "audio-converter": [
    {
      h: "Pick by the source",
      table: {
        head: ["You have", "Save as", "Quality"],
        rows: [
          ["A WhatsApp voice message", "MP3", "Small"],
          ["A WAV from a recorder", "M4A or MP3", "Good"],
          ["FLAC music", "M4A", "Best"],
          ["Anything you will edit", "WAV", "No choice needed"],
        ],
      },
    },
    {
      h: "A five minute file",
      table: {
        head: ["Quality", "MP3", "M4A"],
        rows: [
          ["Small", "3.6 MB", "2.4 MB"],
          ["Good", "7.2 MB", "4.8 MB"],
          ["Best", "12 MB", "9.6 MB"],
        ],
      },
    },
    {
      h: "What changes inside",
      p: ["MP3 and M4A files keep at most two channels, so surround sound is folded down. You can add up to 50 files and set the format once for all of them."],
    },
  ],

  "screen-recorder": [
    {
      h: "What each mode records",
      table: {
        head: ["Mode", "Picture", "Download as"],
        rows: [
          ["Screen", "A tab, window or screen, at about 30 a second", "MP4, or WebM right away"],
          ["Camera", "About 1280 × 720 where the camera allows", "MP4, or WebM right away"],
          ["Voice", "None", "MP3 or M4A"],
        ],
      },
      after: "Some browsers record MP4 from the start, and then there is no WebM choice to make.",
    },
    {
      h: "A clear demo",
      list: [
        "Close chats and turn off notifications before you start.",
        "Make the text larger with Ctrl and the plus key.",
        "Use the three second countdown to move to the right window.",
        "Press **Pause** while a page loads, then carry on.",
      ],
    },
    {
      h: "If the window changes size",
      p: ["The video keeps the shape it started with. A window you resize halfway is fitted inside that shape, so set its size before you press Start."],
    },
  ],
  "protect-pdf": [
    {
      h: "What your file may need",
      table: {
        wrap: true,
        head: ["Your PDF", "What you can do"],
        rows: [
          ["Has no password", "Add one. It needs at least 6 characters, typed twice."],
          ["Asks for a password to open", "Type that password, then save an unlocked copy."],
          ["Opens, but blocks printing or copying", "Remove the block. No password is needed."],
        ],
      },
      after: "The new file's name ends in **-protected** or **-unlocked**. Your original file stays as it is.",
    },
    {
      h: "Picking a password",
      p: ["A program can try short and common passwords very quickly."],
      list: [
        "Use a few words that don't belong together, not one word with a number.",
        "Leave out birthdays, names and phone numbers. People who know you can guess them.",
        "Send the password another way, not in the same email as the file.",
      ],
    },
    {
      h: "What a password doesn't stop",
      p: [
        "Anyone who has the password can open the file and save an unlocked copy.",
        "One password does everything here. You can't let people read the file and still stop them printing it.",
        "To keep part of a page from the reader, [black it out](/redact-pdf) before you lock the file.",
      ],
    },
  ],
  "word-to-pdf": [
    {
      h: "Fonts used in the PDF",
      table: {
        head: ["Font in your file", "Drawn with"],
        rows: [
          ["Calibri or Aptos", "Carlito"],
          ["Cambria", "Caladea"],
          ["Arial", "Liberation Sans"],
          ["Times New Roman", "Liberation Serif"],
          ["Courier New", "Liberation Mono"],
        ],
      },
      after: "These free fonts are made to take the same room. A font that isn't listed gets the one that looks most like it.",
    },
    {
      h: "Update these in Word first",
      p: ["Page numbers at the top and bottom are counted again. A few other things print as Word last saved them."],
      list: ["Page numbers in a table of contents", "Dates that Word fills in for you", "References such as “see page 4” or “see Table 2”"],
      after: "In Word, press **Ctrl + A**, then **F9**, and save. That brings them up to date.",
    },
    {
      h: "Keeping only some pages",
      p: [
        "With one file, you can type the pages to keep, such as **1-3, 5**. The preview fades the others.",
        "The whole file is laid out before pages are picked, so printed page numbers don't change. Page 4 still says 4.",
      ],
    },
  ],
  "pdf-to-word": [
    {
      h: "Pages that are scans",
      table: {
        wrap: true,
        head: ["Kind of page", "In the Word file"],
        rows: [
          ["A page with real text", "Text you can edit"],
          ["A scan that already has hidden text", "Text you can edit, from that hidden text"],
          ["A scan left unread", "A picture of the page"],
          ["A scan after **Read the words**", "Text you can edit, without the page's pictures"],
        ],
      },
    },
    {
      h: "Reading a scan",
      p: [
        "The first time, about 15.7 MB is downloaded for reading words. Your browser keeps it for next time.",
        "On an ordinary laptop a page takes a few seconds, and a dense one longer. Phones are slower.",
        "A straight, well lit scan reads best. Photos taken at an angle give more mistakes.",
      ],
    },
    {
      h: "Worth checking in Word",
      list: [
        "**Headings** aren't always marked as headings. Give them heading styles if you need a table of contents.",
        "**Long papers in two columns** are the most likely to drift. Look at where each page ends.",
        "**Names and numbers** from a scan. One wrong digit is easy to miss.",
        "**Fonts**, if the text looks wider or narrower than before.",
      ],
    },
  ],
  "excel-to-pdf": [
    {
      h: "Which scaling to pick",
      table: {
        head: ["Your sheet", "Scaling to pick"],
        rows: [
          ["Already set up for printing in Excel", "As set in the file"],
          ["An invoice or form that belongs on one page", "Fit sheet on one page"],
          ["A long list that's a bit too wide", "Fit all columns on one page"],
          ["A timetable that's wide but short", "Fit all rows on one page"],
          ["A small table you want bigger", "Custom size"],
        ],
      },
      after: "The fit choices only make a sheet smaller. **Custom size** goes from 10% to 400%.",
    },
    {
      h: "Margin sizes",
      table: {
        head: ["Margins", "Left and right", "Top and bottom"],
        rows: [
          ["Narrow", "6 mm", "19 mm"],
          ["Normal", "18 mm", "19 mm"],
          ["Wide", "25 mm", "25 mm"],
        ],
      },
      after: "**As in the file** keeps the margins saved with each sheet.",
    },
    {
      h: "Set it up once in Excel",
      p: ["These are saved with the workbook, so the next PDF comes out the same way. All three are on the **Page Layout** tab."],
      list: ["**Print Area**, for the cells you want printed", "**Print Titles**, for heading rows on every page", "**Breaks**, to start a new page where you choose"],
    },
  ],
  "pdf-to-excel": [
    {
      h: "What turns into a number",
      table: {
        wrap: true,
        head: ["In the PDF", "In your Excel file"],
        rows: [
          ["1,215.00", "The number 1215, shown the same way"],
          ["RM 45.50", "A number that still shows RM"],
          ["(250)", "The number -250"],
          ["12%", "A percentage you can calculate with"],
          ["00417", "Text, with its zeros"],
        ],
      },
      after: "One code such as 00417 keeps its whole column as text. Turn off **Turn numbers into numbers** to keep everything as text.",
    },
    {
      h: "When a table runs on",
      p: [
        "A table at the foot of one page and the top of the next is joined when its columns line up.",
        "If two tables should stay apart, turn off **Join a table that runs over pages**.",
        "Each table can have its own sheet. Or put them all on one sheet, with a blank row between.",
      ],
    },
    {
      h: "Fixing the columns",
      list: [
        "Drag a line on the page, or move it with the arrow keys.",
        "Use **Add a line** to split a column that holds two things.",
        "Use **Remove a line** to put split words back together.",
        "Tables that may only be ordinary text start unticked. Tick them if you want them.",
      ],
    },
  ],
  "pdf-to-text": [
    {
      h: "Which setting to use",
      table: {
        head: ["For this", "Use"],
        rows: [
          ["Pasting into an email or a letter", "**Flowing text**"],
          ["Keeping the columns of a form or price list", "**Keep the layout**"],
          ["Quoting something with its page number", "**Mark where each page starts**"],
        ],
      },
      after: "A marked page starts with a line such as **--- Page 3 ---**.",
    },
    {
      h: "Words split across lines",
      p: [
        "A word cut with a hyphen at the end of a line is put back together. “Invest-” and “ment” become “investment”.",
        "A real hyphen can fall at a line end too. Then “long-term” can come out as “longterm”.",
        "Turn off **Join words split at the end of a line** if your PDF has many of these.",
      ],
    },
    {
      h: "Leaving things out",
      list: [
        "Tap a page in the list to leave the whole page out. The word count follows.",
        "A page number on its own line at the top or bottom, such as “Page 3 of 9”, is dropped.",
        "Turn off **Leave out page headers and numbers** if something you need is missing.",
      ],
    },
  ],
  "crop-pdf": [
    {
      h: "A4, Letter and other sizes",
      table: {
        wrap: true,
        head: ["Change", "With Scale to fit", "Cut if you keep the size"],
        rows: [
          ["A4 to Letter", "94% of the size", "9 mm at the top and at the bottom"],
          ["Letter to A4", "97% of the size", "3 mm at each side"],
          ["A3 to A4", "71% of the size", "44 mm at each side, 62 mm at top and bottom"],
          ["A5 to A4", "141% of the size", "Nothing, with white space all round"],
        ],
      },
      after: "**Scale to fit** never cuts anything off. Legal and A5 are in the list of paper sizes too.",
    },
    {
      h: "What trimming looks for",
      p: [
        "**Trim white edges** looks for anything darker than near white, and leaves about 3 mm around it.",
        "Tiny specks are ignored, so a little scanner dust doesn't count.",
        "A grey shadow along the edge of a scan counts as content. Drag the box yourself on those pages.",
      ],
    },
    {
      h: "Scanned books",
      p: [
        "Left and right pages often have their wide margin on opposite sides.",
        "Set **Pages to crop** to **Odd** and drag the box. Then choose **Even** and do the same.",
        "Each set keeps its own box.",
      ],
    },
  ],
  "redact-pdf": [
    {
      h: "What happens to everything else",
      table: {
        wrap: true,
        head: ["In your PDF", "Hidden details removed", "Hidden details left in"],
        rows: [
          ["Title and author", "Removed", "Kept"],
          ["Comments and filled-in fields", "Removed", "Kept on pages without boxes"],
          ["Bookmarks and attachments", "Removed", "Removed"],
          ["Links", "Kept on pages without boxes", "Kept on pages without boxes"],
        ],
      },
      after: "**Remove hidden details too** starts switched on. Leave it on unless you need those things.",
    },
    {
      h: "Find and the quick picks",
      list: [
        "**Find** ignores capital letters and the spacing between your words. Dashes and dots have to match.",
        "**Phone numbers** picks up numbers written with spaces, dashes or brackets.",
        "**Card and bank numbers** looks for long numbers of 12 digits or more.",
        "Dates are left alone.",
      ],
    },
    {
      h: "Check the copy before sending",
      p: ["Marked pages are redrawn at about 180 dpi, which reads well on screen and on paper."],
      list: [
        "Open the new file and search for the name or number you removed.",
        "Look for the same detail written another way.",
        "Check headers, footers and signatures, where details often hide.",
        "Check the file's name too. It may hold a name or an account number.",
      ],
    },
  ],
  "adjust-quality": [
    {
      h: "What Auto fix light changes",
      table: {
        wrap: true,
        head: ["Your photo's light", "What happens"],
        rows: [
          ["Flat or grey, with no deep black or bright white", "It's stretched to run from black to white"],
          ["Already has deep blacks and bright whites", "It's left as it is"],
          ["Almost one tone, such as fog or a blank wall", "It's left as it is"],
          ["Very flat, but not one tone", "It's stretched, but no more than 2.5 times"],
        ],
      },
      after: "A few very dark or very bright dots don't count, so one lamp in the picture won't stop the fix.",
    },
    {
      h: "How much to sharpen",
      p: [
        "It starts at 30. Raise it until hair, lettering or leaves look clear.",
        "A pale line along a dark edge means it's too much. Bring it down a little.",
        "The light is fixed first and the sharpening comes after.",
      ],
    },
    {
      h: "Fixing a whole batch",
      list: [
        "Add photos from the same place and time together, since they share the settings.",
        "The preview shows your first photo, so start with a typical one.",
        "Need smaller photos too? [Resize them](/resize-image) first, then sharpen here.",
      ],
    },
  ],
  "upscale-image": [
    {
      h: "How big the result is",
      table: {
        head: ["Your picture", "At 2×", "At 4×", "4× prints sharply at about"],
        rows: [
          ["400 × 300", "800 × 600", "1600 × 1200", "14 × 10 cm"],
          ["800 × 600", "1600 × 1200", "3200 × 2400", "27 × 20 cm"],
          ["1600 × 1200", "3200 × 2400", "6400 × 4800", "54 × 41 cm"],
        ],
      },
      after: "Sizes are in pixels. The print sizes are at 300 dpi, which looks sharp held in the hand.",
    },
    {
      h: "Where the guess shows",
      p: ["Small faces in a group photo can come out with odd, dark eyes. That happens at 2× too.", "Small print can change letters, such as an a into an o. Read any words afterwards."],
      list: ["Start with the AI detail halfway, then compare.", "Turn it down if a face stops looking like the person.", "Turn it up for drawings, fur, leaves and stone."],
    },
    {
      h: "Start with the best copy",
      p: [
        "Find the earliest copy you can. A picture sent through a chat is often smaller than the original.",
        "For a photo that's already large, you're asked to frame only the part you want.",
      ],
    },
  ],
  "heic-to-jpg": [
    {
      h: "What carries over",
      table: {
        wrap: true,
        head: ["In the HEIC photo", "In the JPG"],
        rows: [
          ["The picture", "The same size in pixels"],
          ["Which way up it goes", "Turned the right way"],
          ["Where it was taken", "Left out"],
          ["Camera details and the date taken", "Left out"],
          ["Live Photo movement", "Not included, only the still picture"],
        ],
      },
    },
    {
      h: "Keep your originals",
      p: [
        "If you sort photos by date or place, keep the HEIC files. The JPGs don't carry that.",
        "The JPG is often larger than the HEIC, since HEIC packs a picture more tightly.",
      ],
    },
    {
      h: "What to do next",
      list: [
        "For an upload form with a size limit, use [Compress image](/compress-image).",
        "If the form asks for a PDF, use [Image to PDF](/image-to-pdf).",
        "To trim the edges first, use [Crop image](/crop-image).",
      ],
    },
  ],
  "add-watermark": [
    {
      h: "Size and position",
      table: {
        wrap: true,
        head: ["Setting", "What it does"],
        rows: [
          ["Size, 5% to 80%", "How wide the mark is, as a share of the photo's width"],
          ["Opacity, 10% to 100%", "How solid the mark looks"],
          ["Position", "Nine places, each a little way in from the edge"],
          ["Angle, -60° to 60°", "Tilts the repeating pattern"],
        ],
      },
      after: "It starts at 30% wide and 60% solid, in the bottom right corner.",
    },
    {
      h: "Keeping it readable",
      p: [
        "White text has a faint shadow, so it shows on light and dark areas alike.",
        "On a very bright photo, a dark text colour reads better.",
        "A logo can be a PNG, WebP, JPG or SVG. Only a see-through one avoids a box round it.",
      ],
    },
    {
      h: "Marking copies of documents",
      list: [
        "Turn on **Repeat across the image**.",
        "Say who the copy is for and when, such as “For ABC Rentals, June”.",
        "Keep the opacity low enough to read what's underneath.",
        "Hide numbers the other side doesn't need with [Blur image](/blur-image).",
      ],
    },
  ],
  "remove-background": [
    {
      h: "Tuning a plain background",
      table: {
        wrap: true,
        head: ["What you see", "What to change"],
        rows: [
          ["Bits of the background are left", "Raise **Tolerance** a little"],
          ["Parts of the subject have gone", "Lower **Tolerance**"],
          ["The outline looks jagged", "Raise **Edge softness**"],
          ["The same colour is left inside a letter or ring", "Turn on **Remove this colour everywhere**"],
        ],
      },
      after: "These show in **Plain background** mode. Tolerance starts at 14 and softness at 25.",
    },
    {
      h: "Photos that cut well",
      list: [
        "The subject is sharp and stands out from what's behind it.",
        "The light is good, with no deep shadow along one side.",
        "Dark hair against a dark wall is the hard case. Plan to touch it up.",
      ],
    },
    {
      h: "Using the cut-out",
      p: [
        "Keep it see-through for a logo you'll put on photos with [Add watermark](/add-watermark).",
        "Pick **White** under **New background** if a shop or form asks for a white one.",
        "Some apps fill see-through areas with black or white. Keep the file as PNG to avoid that.",
      ],
    },
  ],
  "image-splitter": [
    {
      h: "What gets cut off",
      table: {
        wrap: true,
        head: ["Grid and tile shape", "From a 4000 × 3000 photo", "From a 3000 × 4000 photo"],
        rows: [
          ["3 across, 4:5", "1332 × 1666 tiles, 55% kept", "999 × 1249 tiles, 31% kept"],
          ["3 × 3, 3:4", "750 × 1000 tiles, 56% kept", "999 × 1333 tiles, nearly all kept"],
          ["2 × 2, Any", "2000 × 1500 tiles, all kept", "1500 × 2000 tiles, all kept"],
          ["3 × 2, 3:4", "1125 × 1500 tiles, 84% kept", "999 × 1333 tiles, 67% kept"],
        ],
      },
    },
    {
      h: "Before you post",
      list: [
        "Check the preview for a face or a word sitting on a cut line.",
        "The dimmed edges are the parts that will be lost.",
        "Read the tile size under the preview. Very small tiles look soft.",
      ],
    },
    {
      h: "Choosing which part stays",
      p: ["The trim is taken evenly from two opposite sides, so the middle stays.", "To keep a different part, [crop the photo](/crop-image) first and then split it."],
    },
  ],
  "social-media-sizes": [
    {
      h: "Every size in the list",
      table: {
        head: ["Use", "Pixels"],
        rows: [
          ["Instagram square post", "1080 × 1080"],
          ["Instagram portrait post", "1080 × 1350"],
          ["Instagram story and reel", "1080 × 1920"],
          ["Instagram landscape post", "1080 × 566"],
          ["Facebook shared image", "1200 × 630"],
          ["Facebook page cover", "1640 × 624"],
          ["X post image", "1600 × 900"],
          ["X header", "1500 × 500"],
          ["YouTube thumbnail", "1280 × 720"],
          ["YouTube channel banner", "2560 × 1440"],
          ["LinkedIn post image", "1200 × 627"],
          ["LinkedIn profile banner", "1584 × 396"],
          ["TikTok video cover", "1080 × 1920"],
          ["Pinterest pin", "1000 × 1500"],
          ["Profile picture, any network", "800 × 800"],
        ],
      },
    },
    {
      h: "Which part Fill keeps",
      p: ["One choice under **Part to keep** applies to every size.", "A very wide banner keeps only a strip of an ordinary photo. Look at each banner before you post it."],
    },
    {
      h: "Small pictures",
      p: ["A picture smaller than a size is stretched to fit it, and looks soft.", "Start with the largest copy you have, or [enlarge a small one](/upscale-image) first."],
    },
  ],
  "annotate-screenshot": [
    {
      h: "Tools and their keys",
      table: {
        wrap: true,
        head: ["Tool", "Key", "Good for"],
        rows: [
          ["Arrow", "A", "Pointing at one thing"],
          ["Box", "B", "Framing an area"],
          ["Number", "N", "Steps in order, or one note per problem"],
          ["Text", "T", "A short label on the picture"],
          ["Highlight", "H", "Drawing the eye to a line of writing"],
          ["Hide", "D", "Names, emails and other private details"],
          ["Blur", "U", "Softening things that only distract"],
          ["Select", "V", "Moving or changing a mark"],
        ],
      },
    },
    {
      h: "Taking the screenshot",
      p: [
        "On Windows, press the **Windows key + Shift + S** and drag round an area.",
        "On a Mac, press **Control + Shift + Command + 4** to copy an area.",
        "Then paste it here. On a phone, take a screenshot and choose the file.",
      ],
    },
    {
      h: "A bug report people can follow",
      list: [
        "Number the spots in the order you did things.",
        "In each note, say what happened and what you expected.",
        "Use **Copy notes** to put them into the ticket as a numbered list.",
        "Hide customer details before you send anything.",
      ],
    },
  ],
  "image-compare": [
    {
      h: "Which view to use",
      table: {
        wrap: true,
        head: ["View", "Good for"],
        rows: [
          ["**Changes**", "Finding every difference, marked in pink"],
          ["**Slide**", "Wiping from one picture to the other over one spot"],
          ["**Both**", "Reading the two side by side"],
          ["**Fade**", "Catching something that moved a little"],
        ],
      },
      after: "Zoom to 100% or 200% to look closely at small lettering.",
    },
    {
      h: "Reading the list",
      p: [
        "Places are listed with the biggest change first. Changes close together count as one place.",
        "Each has a position, such as **Top left**, and its size in pixels.",
        "The percentage under the count is how much of the picture changed.",
      ],
    },
    {
      h: "Getting a fair comparison",
      list: [
        "Scroll to the same spot before you take the second screenshot.",
        "Use two PNG files if you can, since JPG adds specks of its own.",
        "[Crop both](/crop-image) to the same area if one has an extra toolbar.",
      ],
    },
  ],
  "csv-studio": [
    {
      h: "The order of cleaning",
      p: [
        "Spaces are trimmed first, then empty rows go, then repeated rows. So “Ali” and “Ali ” count as the same.",
        "Capitals do count. “ali” and “Ali” stay as two rows.",
        "Repeats are compared across every column, including columns you leave out of the download.",
      ],
    },
    {
      h: "Which separator to pick",
      table: {
        head: ["The file is for", "Separator"],
        rows: [
          ["Most programs and websites", "**Comma**"],
          ["Excel that writes 1,50 for one and a half", "**Semicolon**"],
          ["A program that asks for tab-separated data", "**Tab**"],
        ],
      },
    },
    {
      h: "What ends up in the download",
      list: [
        "Only the rows that match your search, if you've typed one.",
        "Only the columns you've kept.",
        "Rows in the order you sorted them.",
        "To send each branch its own rows, use [Split a sheet](/split-sheet).",
      ],
    },
  ],
  "json-studio": [
    {
      h: "Reading a path",
      table: {
        wrap: true,
        mono: true,
        head: ["Path", "What it points to"],
        rows: [
          ["orders[0]", "The first order"],
          ["orders[0].customer.name", "The name of that order's customer"],
          ['data["first-name"]', "A key with a dash in it, inside data"],
        ],
      },
      after: "Counting starts at 0, so the second order is `orders[1]`.",
    },
    {
      h: "How a list becomes columns",
      table: {
        wrap: true,
        head: ["In the JSON", "In the CSV"],
        rows: [
          ["A customer with a name and a city", "Columns **customer.name** and **customer.city**"],
          ["A list inside an item", "One cell that holds the whole list"],
          ["A key that some items don't have", "An empty cell"],
          ["A value that is null", "An empty cell"],
        ],
      },
    },
    {
      h: "With a large file",
      list: [
        "Search shows the first 100 matches. Type more of the word to narrow them.",
        "The table on screen shows the first 50 rows. The CSV has them all.",
        "To get types for your code, use [JSON to TypeScript](/json-to-typescript).",
      ],
    },
  ],
  "json-to-typescript": [
    {
      h: "How each value is typed",
      table: {
        head: ["In your JSON", "In the types"],
        rows: [
          ["Text in quotes", "`string`"],
          ["Whole or decimal numbers", "`number`"],
          ["true or false", "`boolean`"],
          ["Text in one item, null in another", "`string | null`"],
          ["An object", "A type of its own"],
          ["A list that's always empty", "`unknown[]`"],
        ],
      },
    },
    {
      h: "Where the names come from",
      p: [
        "A nested object is named after its key. The items of a list get the singular, so **orders** becomes **Order**.",
        "Change the main name to suit your code, such as Reply or Product.",
      ],
    },
    {
      h: "Worth checking afterwards",
      list: [
        "Dates arrive as text in JSON, so they're typed as `string`.",
        "A whole number used as an ID is still a `number`.",
        "Keys with dashes or spaces are written in quotes.",
      ],
    },
  ],
  "mock-data": [
    {
      h: "What each starting set holds",
      table: {
        wrap: true,
        head: ["Start from", "Columns"],
        rows: [
          ["People", "ID, names, email, phone, city, country, sign-up date, plan, active"],
          ["Orders", "Order ID, customer, email, product, quantity, price, time ordered, status"],
          ["Products", "SKU, name, price, stock, colour, description"],
          ["Accounts", "User ID, username, email, password hash, last IP address, time created, admin"],
        ],
      },
    },
    {
      h: "Getting the same rows again",
      p: [
        "Ask for more rows with the same seed, and the first ones stay as they were.",
        "Rename a column or change its kind, and the values come out differently.",
      ],
    },
    {
      h: "Values that stay harmless",
      list: [
        "**IP addresses** come from ranges set aside for examples.",
        "**Websites** use an example.com address.",
        "**Password hashes** are random text shaped like bcrypt. No password matches them.",
        "**Prices** end in .99, .49 or .00, like shop prices.",
      ],
    },
  ],
  "combine-excel": [
    {
      h: "Headings that get paired",
      table: {
        head: ["In one file", "In another"],
        rows: [
          ["Qty", "Quantity or Kuantiti"],
          ["Tel", "Mobile"],
          ["Date", "Tarikh"],
          ["Amount (RM)", "Jumlah"],
          ["Cawangan", "Outlet"],
          ["Customer name", "Client"],
        ],
      },
      after: "Capitals and punctuation don't matter. Check any pair that looks wrong before you save.",
    },
    {
      h: "A column with no partner",
      p: ["It stays as a column of its own, and is empty for the other files' rows.", "You can move it under another column, or leave it out of the new file."],
    },
    {
      h: "The switches for rows",
      list: [
        "**Add a file name column** shows where each row came from.",
        "**Leave out total rows** stops sums being counted twice.",
        "**Leave out repeated rows** helps when the same file was sent twice.",
      ],
    },
  ],
  "split-sheet": [
    {
      h: "Ways to split",
      table: {
        wrap: true,
        head: ["How to split", "You get"],
        rows: [
          ["By a column", "A file for each value, such as each branch"],
          ["By date, each month", "Files such as January 2026 and February 2026"],
          ["By date, each quarter", "Files such as Quarter 1, 2026"],
          ["By date, each year", "One file for each year"],
          ["By row count", "Part 1, Part 2 and so on"],
        ],
      },
    },
    {
      h: "What the files are called",
      table: {
        head: ["File names", "From sales.xlsx"],
        rows: [
          ["File name, then value", "sales Penang.xlsx"],
          ["Value, then file name", "Penang sales.xlsx"],
          ["Value only", "Penang.xlsx"],
        ],
      },
    },
    {
      h: "Totals and odd spellings",
      p: [
        "A row whose first words are Total, Grand total or Jumlah is left out.",
        "Turn off **Join different spellings** if “North” and “north” should stay apart.",
        "Rows with nothing in the chosen column can also be left out altogether.",
      ],
    },
  ],
  "compare-sheets": [
    {
      h: "What counts as the same",
      table: {
        head: ["Older file", "Newer file", "Result"],
        rows: [
          ["Tissue", "tissue", "Same"],
          ["27.5", "27.50", "Same"],
          ["1,200", "1200", "Same"],
          ["00417", "417", "Changed"],
        ],
      },
      after: "This is with both switches on. A code that starts with 0 keeps its zeros.",
    },
    {
      h: "Choosing what names a row",
      p: [
        "Pick something each row has only once, such as an order number or staff number.",
        "Names are a poor choice when two people share one.",
        "**Row number** compares the first row with the first row. Use it only when nothing was added, removed or sorted.",
      ],
    },
    {
      h: "Before you compare",
      list: [
        "Give both files the same headings, since columns are paired by name.",
        "Under **Columns to compare**, switch off ones that always change, such as a last updated date.",
        "If the files have messy spaces or dates, [clean them up](/clean-up-sheet) first.",
      ],
    },
  ],
  "clean-up-sheet": [
    {
      h: "Examples of each fix",
      table: {
        wrap: true,
        head: ["In the cell", "After cleaning", "Starts"],
        rows: [
          ["1,215.00 stored as text", "The number 1,215.00", "On"],
          ["3 Apr 2026 typed as text", "A real date", "On"],
          ["MAPLE STATIONERY", "Maple Stationery", "Off"],
          ["SITI BINTI ALI", "Siti binti Ali", "Off"],
          ["+60125550117", "012-555 0117", "Off"],
        ],
      },
      after: "Capitals are changed only under headings that look like names, such as Customer or Supplier.",
    },
    {
      h: "Checking before you save",
      list: [
        "Open each kind of problem and read a few before and after.",
        "Use its switch to leave that whole kind alone.",
        "Pick how dates should look under **Write dates like**.",
        "Look at the sheet after the fixes, not only the count.",
      ],
    },
    {
      h: "Reports with gaps",
      p: [
        "Reports often write a branch once and leave the cells below it empty.",
        "**Empty cells under a heading** copies it down, so you can filter or [split the sheet](/split-sheet) by branch.",
      ],
    },
  ],
  "match-data": [
    {
      h: "How typed answers are read",
      table: {
        wrap: true,
        head: ["Typed", "In your list", "What happens"],
        rows: [
          ["kuala  lumpur", "Kuala Lumpur", "Settled for you"],
          ["PETALING-JAYA", "Petaling Jaya", "Settled for you"],
          ["Bukan member", "Non-member", "Settled for you"],
          ["Kuala Lumpor", "Kuala Lumpur", "Suggested, and you say yes"],
          ["HR", "Human Resources", "Suggested, and you say yes"],
          ["Johor", "Johor Bahru and Johor Jaya", "You choose"],
        ],
      },
      after: "**Member** is never suggested for **Non-member**, though the two look alike.",
    },
    {
      h: "Setting up the two sheets",
      list: [
        "Give each sheet one row of headings.",
        "Write each name once in your list, so there's one answer to find.",
        "To bring columns across, both sheets need one in common, such as a staff number.",
      ],
    },
    {
      h: "Values or formulas",
      p: [
        "**Plain values** are the answers themselves. They don't change afterwards.",
        "**Excel formulas** put INDEX and MATCH on every row, so a change in your list carries through.",
      ],
    },
  ],
  "charts-from-csv": [
    {
      h: "Which chart to pick",
      table: {
        head: ["You want to show", "Chart"],
        rows: [
          ["Amounts for each group", "Bar"],
          ["Change over time", "Line"],
          ["Whether two measurements move together", "Scatter"],
          ["How spread out each group is", "Box"],
          ["How often each range of values comes up", "Histogram"],
        ],
      },
    },
    {
      h: "Sizes in pixels",
      table: {
        head: ["Size", "On paper", "PNG at 300 dpi", "PNG at 600 dpi"],
        rows: [
          ["One column", "85 × 64 mm", "1004 × 756", "2008 × 1512"],
          ["Two columns", "175 × 95 mm", "2067 × 1122", "4134 × 2244"],
          ["Slide", "254 × 143 mm", "3000 × 1688", "6000 × 3376"],
        ],
      },
    },
    {
      h: "What the error bars mean",
      table: {
        wrap: true,
        head: ["Error bars", "What they show"],
        rows: [
          ["SD", "How spread out the values are"],
          ["SE", "How closely the mean is known: SD divided by the square root of the count"],
          ["95% CI", "A range round the mean, worked out with the t value for your count"],
        ],
      },
      after: "Say in the caption which one you used. For the numbers themselves, try [Statistics calculator](/statistics-calculator).",
    },
  ],

  "link-cleaner": [
    {
      h: "What comes off and what stays",
      table: {
        wrap: true,
        head: ["Link from", "Removed", "Kept"],
        rows: [
          ["**YouTube**", "`si`, `feature`, `pp`", "The video and its start time, `t`"],
          ["**X**", "`s`, `t`", "The post's address"],
          ["**Amazon**", "`qid`, `sr`, `th` and the `/ref=` ending", "The product code"],
          ["**Spotify**", "`si`, `context`", "The track or list"],
        ],
      },
      after: "`utm_` tags, `fbclid`, `gclid` and the like come off links from any site. A setting the tool doesn't know stays.",
    },
    {
      h: "Redirect links it opens",
      p: ["Some sites wrap a link in one of their own, to count the click. The real address is inside, so the tool reads it out."],
      list: [
        "**Google** search results.",
        "**Facebook**, **Messenger** and **Instagram** outside links.",
        "**Reddit**, **YouTube**, **LinkedIn** and **Tumblr** outside links.",
      ],
      after: "A short link such as a bit.ly one stays as it is, because its address isn't written inside it.",
    },
    {
      h: "Cleaning a whole message",
      p: [
        "The words around your links come out as they went in, with their commas and full stops.",
        "A part after `#` usually points to a place on the page, so it stays. Tracking written there comes off.",
      ],
    },
  ],

  "utm-builder": [
    {
      h: "How your words are written",
      table: {
        wrap: true,
        head: ["You type", "Spaces become", "In the link"],
        rows: [
          ["News Letter", "Underscore", "`news_letter`"],
          ["Winter Sale", "Dash", "`winter-sale`"],
          ["Winter sale", "%20", "`winter%20sale`"],
        ],
      },
      after: "Spaces at the start and end are trimmed. A character such as `&` is written as `%26`, so it can't break the link.",
    },
    {
      h: "Names that sort well later",
      p: ["These are suggestions. What matters most is using the same pair every time."],
      table: {
        wrap: true,
        head: ["Where the link goes", "Source", "Medium"],
        rows: [
          ["Your email newsletter", "newsletter", "email"],
          ["A post on Instagram", "instagram", "social"],
          ["A paid search link", "google", "paid"],
          ["A poster with a QR code", "poster", "qr"],
        ],
      },
    },
    {
      h: "Links that already have settings",
      list: [
        "Your tags go after the settings the link already has, and before any `#` part.",
        "Old `utm_` tags for these five names are replaced, and a note says which.",
        "A link typed without `https://` gets it added.",
      ],
    },
  ],

  "whatsapp-link": [
    {
      h: "How your number is written",
      p: ["Here is what ends up in the link when Malaysia is the country picked."],
      table: {
        head: ["You type", "In the link"],
        mono: true,
        rows: [
          ["012-345 6789", "wa.me/60123456789"],
          ["+44 7700 900123", "wa.me/447700900123"],
          ["0044 7700 900123", "wa.me/447700900123"],
        ],
      },
      after: "The country box starts on your device's region. A number that begins with `+` or `00` keeps its own country code.",
    },
    {
      h: "Before you print the code",
      list: [
        "The number is written into the link. If you change numbers, make a new link and a new QR code.",
        "Anyone who has the link can see your number in it.",
        "Use **Test it** first, and check that the chat opens with the right person.",
      ],
    },
    {
      h: "What the message looks like inside",
      p: ["Spaces become `%20` and a new line becomes `%0A`. That looks odd in the link, but the chat shows your words as you typed them."],
    },
  ],

  "email-sms-link": [
    {
      h: "What an email link holds",
      p: ["This one writes to two people, with a subject. The parts after `?` fill in the new email."],
      code: "mailto:hello@example.com,sales@example.com?subject=Order%2012",
      after: "Commas, semicolons or spaces between addresses all work. The link is written with commas.",
    },
    {
      h: "Which format to copy",
      table: {
        wrap: true,
        head: ["Where it goes", "Copy as"],
        rows: [
          ["A link-in-bio page or a QR code", "**Link**"],
          ["A web page you edit as code", "**HTML**"],
          ["A README or a notes app that reads Markdown", "**Markdown**"],
        ],
      },
      after: "Without link text of your own, the HTML and Markdown links get ready-made words. Type your own if those don’t fit.",
    },
    {
      h: "What others can read",
      p: [
        "An address in a link can be read by anyone who has the page, including programs that collect addresses for spam.",
        "For a public page, consider an address you keep for enquiries only.",
      ],
    },
  ],

  "calendar-event": [
    {
      h: "Which parts each way carries",
      table: {
        head: ["Way", "Repeats", "Reminder"],
        rows: [
          [".ics file", "Yes", "Yes"],
          ["Google Calendar link", "Yes", "No"],
          ["Outlook.com link", "No", "No"],
        ],
      },
      after: "When people add the event from a link, they set their own reminder.",
    },
    {
      h: "How times are saved",
      list: [
        "**A one-off event** is saved as one moment, so each calendar shows it in its own time zone.",
        "**A repeating event** keeps the zone you picked, so 18:00 stays 18:00 after a clock change.",
        "**An all-day event** has dates and no times.",
      ],
    },
    {
      h: "Repeats have no end date",
      p: [
        "A weekly event in the file repeats until someone deletes the series in their calendar.",
        "For a course with six sessions, put the last date in the details, so people know when to remove it.",
      ],
    },
  ],

  "link-extractor": [
    {
      h: "What counts as a link",
      table: {
        wrap: true,
        head: ["In your text", "Found"],
        rows: [
          ["An address that starts with `https://` or `http://`", "Yes"],
          ["One that starts with `www.`", "Yes, with `https://` added"],
          ["A bare name such as example.com", "No"],
          ["An email address", "With **Include email addresses** on"],
        ],
      },
      after: "A full stop or comma at the end of a sentence is left off the link.",
    },
    {
      h: "When two links look the same",
      p: [
        "Addresses have to match letter for letter to count once. A slash at the end makes a second link.",
        "Turn on **Clean tracking too** when the same page was shared with different tags.",
      ],
    },
    {
      h: "What the CSV file holds",
      list: [
        "Three columns: the link, its site, and how many times it was found.",
        "The site is written without `www.`.",
        "With **Only links to** set to example.com, links to blog.example.com stay too.",
      ],
    },
  ],

  "fancy-text": [
    {
      h: "What each style changes",
      table: {
        wrap: true,
        head: ["Styles", "Changes"],
        rows: [
          ["Bold, Bold sans, Outline, Typewriter, Circles", "Letters and numbers"],
          ["Italic, Bold italic, Script, Gothic, Small caps", "Letters only"],
          ["Squares", "Letters, all as capitals"],
          ["Wide", "Letters, numbers, punctuation and spaces"],
          ["Upside down", "Letters, numbers and some punctuation, in reverse order"],
        ],
      },
      after: "Strikethrough and Underline add a line to the characters you typed, including accented letters.",
    },
    {
      h: "Where to keep plain letters",
      p: ["A fancy letter is a different character from the plain one, even when it looks alike. Keep these plain:"],
      list: ["Usernames and handles.", "Hashtags.", "Links and email addresses.", "Your shop or product name, so people can search for it."],
    },
  ],

  "caption-helper": [
    {
      h: "How X counts differently",
      table: {
        head: ["In the caption", "Most apps", "X"],
        rows: [
          ["One plain letter", "1", "1"],
          ["One emoji or flag", "1", "2"],
          ["One Chinese character", "1", "2"],
          ["A link 57 characters long", "57", "23"],
        ],
      },
    },
    {
      h: "What the hashtag buttons do",
      list: [
        "**Remove repeats** keeps the first of each tag. Capitals don't matter.",
        "**Move to the end** puts every tag on one line under your text.",
        "**Remove all** takes every tag out.",
        "**Undo** steps back through your last 20 changes from these buttons.",
      ],
    },
    {
      h: "Room for the blank lines",
      p: [
        "With **Keep blank lines when you paste** on, the copied caption gets one extra character on each blank line.",
        "The bars don't count those, so leave a little room when a caption is close to the limit.",
      ],
    },
  ],

  "safe-zones": [
    {
      h: "Starting sizes for each choice",
      p: ["All are in pixels. The five video choices are 1080 × 1920."],
      table: {
        head: ["Choice", "Top, bottom", "Left, right"],
        rows: [
          ["All short video apps", "260, 260", "90, 90"],
          ["TikTok", "108, 320", "60, 120"],
          ["Instagram Reels", "210, 310", "60, 84"],
          ["YouTube Shorts", "120, 300", "48, 96"],
          ["Stories", "250, 250", "64, 64"],
        ],
      },
      after: "**Feed post 4:5** is 1080 × 1350 and only trims the sides, by 34 pixels each.",
    },
    {
      h: "Guide or preview",
      list: [
        "**Download guide** gives the zones alone, on a see-through background. Use it as a layer in your editor.",
        "**Save preview** gives your picture with the zones on top. Send it to someone to show what gets covered.",
      ],
    },
    {
      h: "When your video has another shape",
      p: [
        "A picture or video that isn't 9:16 fills the screen and loses its edges, as it does in the apps. A note shows your size.",
        "To keep the whole picture, change its shape first with [Vertical video](/vertical-video) or [Social media sizes](/social-media-sizes).",
      ],
    },
  ],

  "thumbnail-maker": [
    {
      h: "What the four checks measure",
      table: {
        wrap: true,
        head: ["Check", "Passes when"],
        rows: [
          ["Number of words", "There are 5 or fewer. A big number counts as one."],
          ["Size of the letters", "All words fit, at about 84 pixels or more on the 1280 × 720 picture."],
          ["Contrast", "The words stand out from the background, outline or box."],
          ["Video length", "No words sit in the bottom right corner, where YouTube shows the length."],
        ],
      },
      after: "A failed check is advice. You can still download the picture.",
    },
    {
      h: "What the download holds",
      list: [
        "One version gives **thumbnail.jpg**.",
        "Two or three versions give a ZIP, named thumbnail-a.jpg, thumbnail-b.jpg and so on.",
        "Pictures are JPG at 94% quality, in the size you picked.",
      ],
    },
    {
      h: "Photos that cut out well",
      p: [
        "A person who stands clear of the background works best, with even light and the whole head in the picture.",
        "Check the hair and hands after the cut-out. If they look rough, turn **Cut out the person** off.",
      ],
    },
  ],

  "carousel-maker": [
    {
      h: "How your text picks the slide type",
      table: {
        wrap: true,
        head: ["In your text", "The slide becomes"],
        rows: [
          ["The first block", "Cover"],
          ["Lines that start with `-`, `•` or `*`", "List"],
          ["A title that starts with a quote mark", "Quote"],
          ["The last block, with three slides or more", "Last slide"],
          ["Anything else", "Point"],
        ],
      },
      after: "You can change a slide's type by hand, and it keeps your choice.",
    },
    {
      h: "When a slide has too many words",
      p: [
        "The letters shrink to fit. If the words still don't fit, the page says so.",
        "Split a long slide in two. One idea a slide is easier to read on a phone.",
      ],
    },
    {
      h: "Files for each app",
      list: [
        "**Instagram:** PNG pictures, named slide-01.png onwards, in a ZIP.",
        "**LinkedIn:** one PDF, with one page a slide. Photo slides are saved as JPG inside it, to keep the file small.",
      ],
    },
  ],

  "feed-planner": [
    {
      h: "How the days are picked",
      p: [
        "The planned post lowest in the grid goes up first, on the next day you post on. The one above it takes the day after that.",
        "Days that have passed are skipped, so marking a post as posted never leaves the next one on an old date.",
      ],
      after: "A new plan starts with Monday, Wednesday and Friday at 18:00.",
    },
    {
      h: "What's in the calendar file",
      list: [
        "One event for each planned post, 15 minutes long.",
        "The title is the first line of your caption, and the whole caption is in the details.",
        "No reminder is set. Add one in your calendar if you want an alert.",
      ],
      after: "Each event keeps its identity, so adding a newer file should update it, not copy it.",
    },
    {
      h: "Before you clear your browser",
      p: [
        "The plan is kept in this browser only. Download your photos and captions before you clear site data or change devices.",
      ],
    },
  ],

  "random-groups": [
    {
      h: "What 23 names turn into",
      table: {
        wrap: true,
        head: ["You ask for", "Group sizes"],
        rows: [
          ["4 groups", "6, 6, 6, 5"],
          ["At most 5 people in each group", "5, 5, 5, 4, 4"],
        ],
      },
    },
    {
      h: "Keep a copy of the split",
      p: [
        "Each press of the button makes a new split, and the old one isn't kept. Copy or download it before you press again.",
        "If you need to show how it was made, save the CSV with the date in its name.",
      ],
    },
    {
      h: "Balancing study groups",
      p: [
        "A plain random split doesn't balance age, sex or anything else.",
        "To balance one of these, split each set of people on its own, then join the results. Researchers call this stratified randomisation.",
      ],
    },
  ],

  "sample-size-calculator": [
    {
      h: "Answers needed at 95% confidence",
      p: ["These use an expected answer of 50%."],
      table: {
        head: ["Margin", "Large group", "2,000 people", "500 people"],
        rows: [
          ["±10%", "97", "92", "81"],
          ["±5%", "385", "323", "218"],
          ["±3%", "1,068", "697", "341"],
        ],
      },
    },
    {
      h: "Small changes need many people",
      p: ["Each group needs this many, from a rate of 10% now, at 95% confidence and 80% power."],
      table: {
        head: ["Change to find", "In each group"],
        rows: [
          ["10% to 15%", "686"],
          ["10% to 12%", "3,841"],
          ["10% to 11%", "14,751"],
        ],
      },
    },
    {
      h: "Answers, not invitations",
      p: [
        "The number you need is the number of finished answers. Set **Response rate** to see how many people to ask.",
        "With 1,200 people, ±5% and a 30% response rate, you need 292 answers, so ask 974.",
      ],
    },
  ],

  "statistics-calculator": [
    {
      h: "What one odd value does",
      p: ["Change one number in a set of five, from 16 to 95."],
      table: {
        head: ["Measure", "12 14 15 13 16", "12 14 15 13 95"],
        rows: [
          ["Mean", "14", "29.8"],
          ["Median", "14", "14"],
          ["Standard deviation", "1.58", "36.47"],
        ],
      },
      after: "Check an odd value before you remove it. It may be a typing slip, or it may be real.",
    },
    {
      h: "Commas in and between numbers",
      list: [
        "`1,200 1,350` is read as 1200 and 1350, because a space or a new line separates them.",
        "`165,172,180` with no spaces is read as three numbers.",
        "When a number such as 1,200 could go either way, the note under the box says how it was read.",
        "Write 1.5, not 1,5. A comma before one or two digits separates numbers.",
        "A `%` sign is fine. A value such as $40 is skipped, and the page says so.",
        "In a CSV file, a cell written as 1,200 counts as 1200. The page lists the cells it leaves out.",
      ],
    },
    {
      h: "Why pairing matters",
      p: [
        "Take 10, 12, 14, 16, 18 before, and 11, 13, 16, 17, 20 after.",
        "As two separate groups, p is about 0.53. As the same people measured twice, p is about 0.005.",
        "Pick the option that matches how you collected the numbers, not the one with the smaller p.",
        "For pairs, put one number on each line and leave a line empty where one is missing. A CSV file does that for you.",
      ],
    },
  ],

  "pixel-profile-maker": [
    {
      h: "Keyboard shortcuts",
      table: {
        head: ["Key", "What it does"],
        rows: [
          ["B", "Pencil"],
          ["E", "Eraser"],
          ["G", "Fill an area"],
          ["I", "Pick a colour from the drawing"],
          ["M", "Mirror on or off"],
          ["Ctrl Z", "Undo. Add Shift to redo."],
        ],
      },
      after: "On a Mac, use the Cmd key in place of Ctrl.",
    },
    {
      h: "Changing the grid size",
      p: [
        "Going from 16 to 32 splits every pixel into four, so the drawing looks the same and you can add detail.",
        "Going back to 16 keeps one of each four, so fine lines can vanish. Undo brings them back.",
      ],
    },
    {
      h: "Empty squares and round pictures",
      p: [
        "A square you erase stays see-through in the PNG. Some apps show that as white or black.",
        "**Round** cuts the corners away. Many apps crop to a circle anyway, so keep eyes and ears away from the corners.",
      ],
    },
  ],

  "icon-refactor": [
    {
      h: "One-colour sets",
      table: {
        wrap: true,
        head: ["Set", "Colour", "Sizes"],
        rows: [
          ["Tab bar", "Black", "25, 50 and 75 px"],
          ["Notification", "White", "24 to 96 px"],
          ["Toolbar", "Near black, `#111827`", "16 to 48 px"],
        ],
      },
      after: "These use only the shape of your picture, so a simple logo reads best. A plain background around it is taken out first.",
    },
    {
      h: "What your starting image needs",
      list: [
        "**PNG, JPG, SVG or WebP**, up to 15 MB.",
        "At least 512 × 512 pixels, or an SVG. Under 64 pixels is refused.",
        "A wide or tall picture can be cropped and placed in the edit step.",
      ],
    },
    {
      h: "Recent files",
      p: [
        "Up to five recent images are kept in this browser, so you can open one again. Images of 1.5 MB or more aren't kept.",
        "On a shared computer, clear this site's data in your browser when you finish.",
      ],
    },
  ],

  "theme-builder": [
    {
      h: "What lands in your project",
      table: {
        wrap: true,
        head: ["File", "When you get it"],
        rows: [
          ["`public/css/ui.css`", "Always. With **Minified** on, it's `ui.min.css`."],
          ["`public/js/ui.js`", "When something you kept needs it, such as a select menu."],
          ["`public/css/fonts/`", "When you upload your own font."],
          ["`app.blade.php`", "Only if you download the starter layout."],
        ],
      },
      after: "With more than one file, the download is a ZIP with the folders already in place.",
    },
    {
      h: "Making the file smaller",
      list: [
        "**Only what my page uses** reads a page you give it and ticks what that page needs.",
        "**Let me pick** lets you untick components and classes you don't use.",
        "**Minified** takes out spaces and comments. It's smaller, and harder to read.",
        "A page you add later may need more. Open your file here again and tick it.",
      ],
    },
    {
      h: "After you replace the file",
      p: [
        "A browser may keep the old ui.css for a while. If a page looks the same, reload it without the cache.",
        "Keep a copy of the old file until your pages look right.",
      ],
    },
  ],

  "components": [
    {
      h: "Blade or plain HTML",
      table: {
        wrap: true,
        head: ["Your project", "What you copy"],
        rows: [
          ["Laravel", "The component's file once, then its tag, such as `<x-ui.button>`, on any page."],
          ["Plain HTML or another back end", "The HTML of the example, where you want it."],
        ],
      },
    },
    {
      h: "Using your own folder name",
      p: [
        "Blade files go in `resources/views/components/ui` by default, and tags start with `x-ui.`.",
        "If your project already has a `ui` folder, type another name on a component's page. The paths and tags in the code change to match.",
      ],
    },
    {
      h: "Updating later",
      p: [
        "The **What's new** page in the components docs lists the changes in each version of ui.css.",
        "Replace ui.css, and ui.js if you use it. Then copy again only the Blade files for components that changed.",
      ],
    },
  ],

  "icons": [
    {
      h: "Adding icons to a file you have",
      list: [
        "Open your file on this page, tick the new icons and download it again.",
        "Or copy the new lines and paste them above `</svg>` at the end of your file.",
        "To take an icon out, untick it and download the whole file.",
      ],
    },
    {
      h: "What's in ui-icons.min.svg",
      p: [
        "Each icon is one line, named `ui-i-` and then the icon's name. A page draws only the icons it calls.",
        "A short licence note sits at the top. Keep it in the file.",
      ],
    },
    {
      h: "Text for screen readers",
      table: {
        wrap: true,
        head: ["The icon", "What to add"],
        rows: [
          ["Sits beside words that say the same", "Nothing. Leave it hidden from screen readers."],
          ["Stands alone, such as in a button with no text", "A `label` that says what it does"],
        ],
      },
    },
  ],

  "color-palette": [
    {
      h: "How the colours are picked",
      p: [
        "The picture is made smaller first, then similar pixels are gathered into groups. Each group becomes one colour, with its share of the picture.",
        "See-through pixels are left out, so the empty area around a logo doesn't count. The same picture gives the same colours every time.",
        "You can get fewer colours than you asked for. A flat logo with three colours has only three to give.",
      ],
    },
    {
      h: "What the export looks like",
      table: {
        wrap: true,
        head: ["Format", "What you get"],
        rows: [
          ["CSS", "Variables named `--color-1`, `--color-2` and so on"],
          ["SCSS", "Variables named `$color-1`, `$color-2` and so on"],
          ["JSON", "A list with each colour's HEX, RGB and share of the picture"],
        ],
      },
      after: "The numbers follow the order on screen, so `1` is the colour that covers the most.",
    },
  ],

  "contrast-checker": [
    {
      h: "Pairs worth knowing",
      table: {
        wrap: true,
        head: ["Pair", "Ratio", "Normal text at AA"],
        rows: [
          ["`#767676` grey on white", "4.54", "Passes"],
          ["`#777777` grey on white", "4.47", "Fails"],
          ["`#949494` grey on white", "3.03", "Fails. Large text passes."],
          ["White on `#2563eb` blue", "5.16", "Passes"],
          ["White on `#16a34a` green", "3.29", "Fails. Large text passes."],
        ],
      },
      after: "Two greys that look the same can fall on different sides of the line, so check the exact code.",
    },
    {
      h: "When there is no passing colour",
      p: [
        "A middle grey or a middle-toned background limits how high the ratio can go. On `#808080`, neither white nor black text reaches 7 to 1.",
        "Make the background lighter or darker then, and check again.",
      ],
    },
    {
      h: "Text over a picture",
      p: ["The ratio compares two flat colours. For text on a photo or a gradient, check it against the lightest spot and the darkest spot behind it."],
    },
  ],

  "gradient-generator": [
    {
      h: "What the angle means",
      table: {
        wrap: true,
        head: ["Angle", "A linear gradient runs"],
        rows: [
          ["0°", "From the bottom to the top"],
          ["90°", "From left to right"],
          ["135°", "From the top left towards the bottom right"],
          ["180°", "From the top to the bottom"],
        ],
      },
    },
    {
      h: "Sharp edges and stripes",
      p: [
        "Give two colours the same position to get a hard edge in place of a blend. Two colours that both sit at 50% split a box into two halves.",
        "Repeat that with more colours to make stripes, up to the limit of 8.",
      ],
    },
  ],

  "shadow-generator": [
    {
      h: "What the sliders do",
      table: {
        wrap: true,
        head: ["Slider", "What it changes"],
        rows: [
          ["Across", "Moves the shadow right, or left below zero"],
          ["Down", "Moves the shadow down, or up below zero"],
          ["Blur", "How soft the edge is. Zero gives a sharp copy of the box."],
          ["Spread", "Makes the shadow bigger or smaller than the box"],
          ["Opacity", "How strongly the shadow shows"],
        ],
      },
    },
    {
      h: "One light for the whole page",
      p: [
        "Keep **Across** and **Down** pointing the same way on every shadow of a page. Mixed directions look like several lamps.",
        "To show that something is higher, raise **Down** and **Blur** together.",
      ],
    },
  ],

  "css-effects": [
    {
      h: "What each effect needs",
      table: {
        wrap: true,
        head: ["Effect", "Before you use it"],
        rows: [
          ["Glass", "A photo, a gradient or shapes behind the element"],
          ["Soft shadows", "A page in the same colour as the element"],
          ["Gradient border", "One flat colour inside the box, which you pick"],
          ["Gradient text", "Large, bold words, so the colours can be seen"],
          ["Hover lift", "A link or a button, so the keyboard can reach it too"],
        ],
      },
    },
    {
      h: "Putting the class on your page",
      p: ["Paste the code into your stylesheet, then add the class to the element."],
      code: '<div class="glass">\n  Your content\n</div>',
      after: "The class sets the look only. Add your own `padding` and width.",
    },
  ],

  "type-scale": [
    {
      h: "The sizes it starts with",
      p: ["These are the sizes before you change anything: 16px body text on a phone, 18px on a desktop."],
      table: {
        head: ["Name", "Phone", "Desktop"],
        rows: [
          ["xs", "11.1px", "11.5px"],
          ["sm", "13.3px", "14.4px"],
          ["base", "16px", "18px"],
          ["lg", "19.2px", "22.5px"],
          ["xl", "23px", "28.1px"],
          ["2xl", "27.6px", "35.2px"],
          ["3xl", "33.2px", "43.9px"],
          ["4xl", "39.8px", "54.9px"],
          ["5xl", "47.8px", "68.7px"],
        ],
      },
      after: "Use `base` for paragraphs, the smaller names for notes and labels, and the larger ones for headings.",
    },
    {
      h: "Warnings you may see",
      list: [
        "The smallest size is under 11px. Ask for fewer small sizes, or start from bigger body text.",
        "A size grows more than 2.5 times between the two screens. Zooming may then not make it bigger, so bring the two steps closer.",
      ],
    },
  ],

  "pattern-generator": [
    {
      h: "Download sizes",
      table: {
        head: ["Size", "Pixels"],
        rows: [
          ["Desktop", "1920 × 1080"],
          ["Phone", "1080 × 1920"],
          ["Square post", "1080 × 1080"],
          ["Large screen", "2560 × 1440"],
        ],
      },
    },
    {
      h: "On a bigger box",
      p: [
        "A bigger box shows more tiles, not bigger ones, so the CSS looks the same on a phone and a wide screen.",
        "To make the shapes larger, raise the spacing and copy the code again.",
      ],
    },
  ],

  "color-blindness-check": [
    {
      h: "Pairs that catch people out",
      p: ["These were checked at full strength. **Flagged** means the tool lists the two as easy to mix up."],
      table: {
        wrap: true,
        head: ["Colours", "Green-weak", "Red-weak"],
        rows: [
          ["Red `#dc2626` and green `#16a34a`", "Flagged", "Not flagged"],
          ["Orange `#ea580c` and green `#65a30d`", "Flagged", "Not flagged"],
          ["Blue `#2563eb` and purple `#9333ea`", "Flagged", "Flagged"],
          ["Red `#dc2626` and blue `#2563eb`", "Not flagged", "Not flagged"],
        ],
      },
      after: "That red looks much darker to someone red-weak, so it still differs from the green by brightness. Check both kinds, not one.",
    },
  ],

  "link-preview-image": [
    {
      h: "Where the picture goes",
      p: [
        "The tags expect the picture at the top level of your site, under the name you download. If you put it in a folder, add the folder to the address in the `og:image` line.",
        "Fill in **Your site** before you copy the tags. Left empty, they point to `example.com`.",
      ],
    },
    {
      h: "PNG or JPG",
      p: ["A card made of colours and text downloads as a PNG, which keeps letters sharp. With your own picture in it, you get a JPG, which is much smaller for photos."],
    },
  ],

  "svg-optimizer": [
    {
      h: "What you can copy",
      table: {
        wrap: true,
        head: ["Copy as", "What you get"],
        rows: [
          ["SVG", "The cleaned file as code"],
          ["React", "A component named after the file, so `arrow left-2.svg` becomes `ArrowLeft2`"],
          ["CSS", "A `.icon` class with the drawing as its background"],
        ],
      },
      after: "The React version leaves out scripts and event handlers. A `<title>` in the file stays, so screen readers keep the name.",
    },
    {
      h: "Colour in the CSS copy",
      p: ["A background picture can't follow the text colour of the page. For an icon that changes colour, paste the SVG or the React version instead."],
    },
  ],

  "file-hash": [
    {
      h: "How long each checksum is",
      table: {
        head: ["Kind", "Characters"],
        rows: [
          ["MD5", "32"],
          ["SHA-1", "40"],
          ["SHA-256", "64"],
          ["SHA-384", "96"],
          ["SHA-512", "128"],
        ],
      },
      after: "Count the characters when a download page doesn't name the kind.",
    },
    {
      h: "The same check without a website",
      p: ["Your computer can work out SHA-256 by itself. Replace `file.iso` with your file's name."],
      table: {
        mono: true,
        wrap: true,
        head: ["Command", "Where to type it"],
        rows: [
          ["Get-FileHash file.iso", "Windows PowerShell"],
          ["shasum -a 256 file.iso", "Mac Terminal"],
          ["sha256sum file.iso", "Linux terminal"],
        ],
      },
    },
    {
      h: "What a match tells you",
      p: [
        "A match shows your file is the same as the one the checksum was made from.",
        "Someone who can change the download may be able to change the checksum beside it too. Take both from the maker's own site.",
      ],
    },
  ],

  "encrypt-file": [
    {
      h: "What the locked file gives away",
      p: [
        "The download is named after your file, such as `payslip.pdf.locked`. Rename it before sending if the name itself is private.",
        "Unlocking still gives back the first name, because a copy is locked inside. The size of the locked file also shows roughly how big yours is.",
      ],
    },
    {
      h: "Sending a locked file",
      list: [
        "Send the password another way than the file. For a file sent by email, give the password by phone or chat.",
        "Keep your own unlocked copy until the other person has opened theirs.",
        "Use a fresh password for each person. Anyone with a copy of the file can keep guessing at it.",
      ],
    },
  ],

  "batch-rename": [
    {
      h: "Patterns and what they give",
      p: ["For a file called `IMG_4471.JPG`, last changed on 5 March 2026 at 14:05:09:"],
      table: {
        wrap: true,
        head: ["Pattern", "New name"],
        rows: [
          ["`Holiday [Number]`", "`Holiday 01.jpg`"],
          ["`[Date] [Name]`", "`2026-03-05 IMG_4471.jpg`"],
          ["`[Date] [Time]`", "`2026-03-05 14.05.09.jpg`"],
        ],
      },
      after: "The ending turns into small letters unless you switch that off.",
    },
    {
      h: "Before you run the script",
      list: [
        "Put the script in the same folder as the files. It renames only what is beside it.",
        "Copy the folder first if the files matter. The script has no undo.",
        "Run it once. After that, the old names it looks for are gone.",
      ],
    },
  ],

  "what-is-this-file": [
    {
      h: "When the name and the inside differ",
      table: {
        wrap: true,
        head: ["The file", "What the page says"],
        rows: [
          ["A program named `invoice.pdf.exe`", "A warning that it's made to look like a document"],
          ["An iPhone photo named `photo.jpg`", "The ending is wrong. You can save it as `photo.heic`."],
          ["A PDF named `scan`", "The ending is missing. Saving it gives `scan.pdf`."],
        ],
      },
      after: "Renaming never changes what is inside a file. It only helps your computer pick the right app.",
    },
    {
      h: "Kinds it can only guess",
      p: [
        "Text files have no marker, so the words are read instead. A file counts as CSV when its first lines split into the same number of columns.",
        "Word, Excel and PowerPoint files from 2003 or older share one marker, so they show as one kind.",
      ],
    },
  ],

  "duplicate-finder": [
    {
      h: "What counts as a look-alike",
      list: [
        "The two pictures must have nearly the same shape, so a cropped copy is usually missed.",
        "A turned or mirrored photo isn't matched.",
        "Very plain pictures, such as one flat colour, are left out. They would all match each other.",
        "Shots taken a second apart can be grouped together. Look at them before you delete any.",
      ],
    },
  ],

  "csv-to-table": [
    {
      h: "How numbers are written",
      p: ["With the settings you start with:"],
      table: {
        wrap: true,
        head: ["You paste", "The table shows"],
        rows: [
          ["`7.105`", "7.11"],
          ["`8120.95`", "8,120.95"],
          ["`-4.443`", "−4.44"],
          ["`0.004` in a column headed `p`", ".004"],
          ["`0.0003` in a column headed `p`", "< .001"],
        ],
      },
    },
    {
      h: "Years, counts and ID numbers",
      p: [
        "Decimal places and thousands separators apply to every number column. A year then shows as 2,024.00 and a count of 45 as 45.00.",
        "For a table with years or ID numbers, pick **As typed** and switch off **Thousands separators**.",
      ],
    },
  ],

  "citation-generator": [
    {
      h: "One paper in six styles",
      p: ["How to cite a 2024 article by Tan, Lim and Wong that starts on page 45:"],
      table: {
        wrap: true,
        head: ["Style", "In your text"],
        rows: [
          ["APA 7th", "(Tan et al., 2024)"],
          ["MLA 9th", "(Tan et al. 45)"],
          ["Chicago author-date", "(Tan, Lim, and Wong 2024)"],
          ["Harvard", "(Tan, Lim and Wong, 2024)"],
          ["IEEE", "[1]"],
          ["Vancouver", "(1)"],
        ],
      },
    },
    {
      h: "Before you hand it in",
      p: [
        "Compare names, year and page numbers with the paper itself. A record found by DOI can have gaps or mistakes.",
        "Your school or journal may ask for its own changes to a style, so follow its guide where the two differ.",
      ],
    },
  ],

  "bibtex-ris-converter": [
    {
      h: "What to check after converting",
      list: [
        "Keep your old file until the new one opens well in your reference manager.",
        "`@comment` and `@preamble` lines in a BibTeX file are not carried over.",
        "An entry type the tool doesn't know becomes a general item. The page names each one.",
        "If your keys changed, the `\\cite` commands in your paper need the new keys.",
      ],
    },
  ],

  "remove-personal-details": [
    {
      h: "What happens to each column at first",
      p: ["These are only the starting choices. You can change any of them."],
      table: {
        wrap: true,
        head: ["Column holds", "Starts as"],
        rows: [
          ["Names", "Swapped for codes"],
          ["Emails, phone numbers, ID numbers, addresses, links", "Removed"],
          ["Dates of birth and ages", "Made into ten-year groups"],
          ["Postcodes", "Cut to two digits"],
          ["Other dates", "Moved by a secret number of days"],
          ["Comments", "Found details covered"],
          ["Places, sex or gender, jobs, numbers", "Kept as they are"],
        ],
      },
      after: "Dates move back by 30 to 365 days. One person's dates move together, so the gaps stay. That needs an ID number, email, phone or name column to show who is who.",
    },
    {
      h: "What it can miss",
      list: [
        "A name in a comment that isn't in any name column.",
        "A column with an unclear heading, which may be read as the wrong kind. Check every one.",
        "A date written in a way it can't read. It is left blank and counted, so check the count.",
        "Details that only your readers would recognise, such as a nickname or a rare event.",
      ],
    },
  ],

  "journal-figure": [
    {
      h: "What each publisher asks for",
      p: ["Read on 22 December 2026 from each publisher's own page. Sharpness is in dpi."],
      table: {
        wrap: true,
        head: ["Publisher", "Widths", "Photos", "Line art"],
        rows: [
          ["Elsevier", "90, 140, 190 mm", "300", "1000"],
          ["IEEE", "88.9, 182 mm", "300", "600"],
          ["Nature", "89, 183 mm", "450", "450"],
          ["PLOS ONE", "132, 190.5 mm", "300", "600"],
          ["MDPI", "Not given", "300", "300"],
        ],
      },
      after: "Rules change, and single journals can differ. Check the guide for authors before you send.",
    },
    {
      h: "How tall a letter must be",
      p: ["A capital letter is a bit over two thirds of its point size. To print at 7 pt, it needs to be about 1.8 mm tall on the page."],
    },
  ],

  "equation-editor": [
    {
      h: "LaTeX worth knowing",
      table: {
        mono: true,
        head: ["LaTeX", "What it makes"],
        rows: [
          ["\\frac{a}{b}", "A fraction"],
          ["x^{2}", "A power"],
          ["x_{i}", "A lower index"],
          ["\\sqrt{x}", "A square root"],
          ["\\bar{x}", "A bar over a letter"],
          ["\\sum_{i=1}^{n}", "A sum from 1 to n"],
        ],
      },
    },
    {
      h: "Matching your text size",
      p: [
        "The letter size is in points, as in a word processor. Set it to the size of your body text, often 10 or 12 pt.",
        "Then insert the picture without stretching it, so the equation stays the same size as the words around it.",
      ],
    },
  ],
};
