export const tools = [
  [
    "image-compressor",
    "Image Compressor",
    "Reduce image file size while keeping your original dimensions. Set an upper limit and check the result.",
  ],
  [
    "image-resizer",
    "Image Resizer",
    "Enter a width or height to scale proportionally, or set both dimensions to crop or pad your image.",
  ],
  [
    "signature-resizer",
    "Signature Resizer",
    "Trim the paper around your signature, clean up the background and set the required size.",
  ],
  [
    "image-format-converter",
    "Image Format Converter",
    "Convert between JPG, PNG and WebP. Set a background colour for transparent images going to JPG.",
  ],
  [
    "document-checker",
    "Application Document Checker",
    "Enter the rules from your application and check each file against its size, dimensions and format.",
  ],
  [
    "target-kb-compressor",
    "Target KB Compressor",
    "Choose a minimum and maximum in KB. MitchForm checks the encoded file against both limits.",
  ],
];
export const guides = [
  [
    "compress-image-to-50-kb",
    "How to compress an image to 50 KB",
    "target-kb-compressor",
    "Read the size rule carefully. “Up to 50 KB” is a ceiling, so leave the minimum blank. If the site also says “at least 20 KB”, enter both numbers. MitchForm uses 1 KB = 1,024 bytes. For a portal that counts 50,000 bytes, use a maximum of 48.8 KB.",
    "Select your image and the required format. For a photograph, JPG usually leaves more room for detail than PNG at this size. Enter any mandatory pixel dimensions first. Choose Fix Document and compare the result with the original, especially around the eyes and hair.",
    "If the output is too large even at low quality, check whether the portal permits fewer pixels. Only then allow automatic reduction under Advanced options. If the output is below the minimum, try a higher-resolution source or a larger allowed size. Adding filler bytes cannot restore detail.",
  ],
  [
    "resize-a-signature",
    "How to resize a signature for an online application",
    "signature-resizer",
    "Photograph your own signature on plain paper in even light. Keep the camera parallel to the paper. Shadows near the edges make it harder to separate empty margins from pen strokes.",
    "Open Edit and use Trim margins. Check the edges for dots, short strokes and flourishes. Drag the crop outwards if anything is missing. Increase white cleanup gradually and zoom in on the faintest line before applying changes.",
    "Enter both required pixel dimensions and keep the aspect ratio on. Fit with padding preserves long signatures. Choose a white background for JPG. Use transparent PNG only when the form accepts it. Check the saved file at its actual display size.",
  ],
  [
    "change-image-dimensions",
    "How to change image dimensions",
    "image-resizer",
    "Pixels describe the image grid. A 600 × 400 photo has 600 columns and 400 rows. Changing a print setting such as DPI alone will not satisfy a width check.",
    "To keep the original proportions, enter one dimension and leave the other blank. For example, a 600 × 400 photo resized to 300 pixels wide becomes 200 pixels high. Enlarging a small image cannot recover missing detail.",
    "When both values are fixed, decide which area matters. Fit with padding keeps the whole picture. Crop to fit fills the frame and removes the outer edges. For an off-centre subject, use Edit with the target ratio to choose the visible area yourself.",
  ],
  [
    "prepare-application-photo",
    "How to prepare a photograph for an application",
    "image-resizer",
    "Copy the requirements from the current form. Separate its technical limits from appearance rules such as background colour, head position, recent capture or permitted clothing. Example presets only cover common size ranges.",
    "Choose a clear original with even lighting. Use Edit to rotate the image upright, select a crop matching the requested width and height, and leave room around the head. Avoid repeated JPG exports while experimenting.",
    "Set the file limits and format, then review the result at full size. Check the face is sharp, the background meets the instructions and no edges are clipped. The green checks cover measurable file properties only.",
  ],
  [
    "convert-png-to-jpg",
    "How to convert PNG to JPG",
    "image-format-converter",
    "PNG can store transparent pixels. JPG stores opaque colour, so decide what should appear behind transparent edges. Choose the required colour in Advanced options before converting.",
    "Select JPG as the output format. Leave width and height blank to preserve the image dimensions. Choose Fix Document and open the output preview. Inspect text and line edges against the new background.",
    "If the form also sets a file limit, add it and process again from the source. Renaming a PNG does not change its encoding. Keep your PNG for future edits because the JPEG copy discards transparency and can introduce compression artifacts.",
  ],
  [
    "rejected-images",
    "Why online applications reject uploaded images",
    "document-checker",
    "Check the exact file you selected in the upload dialog. It is easy to pick the camera original instead of the prepared copy. Compare the byte count, actual format, width and height with the current instructions. Some portals use 1,000 bytes per KB.",
    "Check whether a minimum applies. A perfectly readable 9 KB signature can fail a 10–20 KB rule. A file called photo.jpg can still contain PNG data. Re-encode it instead of editing the extension.",
    "If every technical check passes, review the content rules and filename. Try a simple name without special characters. Confirm that the form wants an image rather than a PDF. For a persistent error, note the exact message and consult the application provider without sharing sensitive files publicly.",
  ],
];
export const faq = [
  [
    "Do my files leave my device?",
    "MitchForm reads and processes images in your browser. Files and filenames are never sent to our servers. Clear All Files or close this tab to release the workspace. Downloads remain on your device.",
  ],
  [
    "Which image formats are supported?",
    "You can add JPG, JPEG, PNG and WebP files. Output support depends on your browser’s encoders. Animated images are processed as still frames when re-encoded.",
  ],
  [
    "Can I prepare several documents at once?",
    "Yes. Choose multiple files, then select a file to adjust its requirements. Apply settings to all if the same rules apply, use Fix All, then download the ready files in a ZIP.",
  ],
  [
    "Why can’t I reach a specific file size?",
    "The pixel count, image detail and format limit the sizes an encoder can produce. PNG is lossless. Tiny images may fall below a minimum even at maximum quality. Try an allowed alternative format or different dimensions.",
  ],
  [
    "Does “Ready to upload” guarantee acceptance?",
    "It means the selected technical checks passed. Check the application’s own instructions for appearance, framing, filename and other requirements. Presets are generic examples.",
  ],
  [
    "Is MitchForm free?",
    "Yes. Version 1.0 is open source under the MIT license. No account, subscriptions, ads or watermarks are required.",
  ],
];
export const info = [
  [
    "about",
    "About MitchForm",
    "MitchForm is a free document preparation tool by MitchStudio. Use it to make application photos, signatures and scanned images fit the rules on a form.",
    "Start with the specifications on your form. MitchForm checks technical file properties and never assesses identity, handwriting or eligibility. Example presets are independent of any institution.",
  ],
  [
    "privacy",
    "Privacy Policy",
    "MitchForm processes images in this tab using browser image decoders and Canvas. It does not upload images or filenames, store document history, or use analytics or advertising. The hosting provider handles normal page requests and may record connection details such as IP addresses.",
    "Only theme and saved preset preferences use local storage. Presets exclude filenames and image data. Use generic preset names. Clear browser site data to erase preferences. Clear All Files removes the workspace from the app. Files saved to your downloads folder remain there until you remove them.",
    "Files downloaded unchanged can retain metadata such as camera location. Re-encoding creates a new image. Always inspect the file before sharing it. On shared computers, remove downloaded copies and close the tab.",
  ],
  [
    "open-source",
    "Open source",
    "MitchForm 1.0.0 by MitchStudio is licensed under the MIT License. You may use, modify and redistribute the original code, including commercially, with its copyright and permission notice. The software is provided without warranty.",
    "The project uses React, TypeScript, Vite, Tailwind CSS, Lucide, Inter, React Image Crop, fflate and JSZip. Third-party packages retain their own licenses. The source package includes setup instructions, a lockfile and browser tests.",
  ],
];
