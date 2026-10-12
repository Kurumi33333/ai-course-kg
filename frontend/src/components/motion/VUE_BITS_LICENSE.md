MIT + Commons Clause License Condition v1.0

Copyright (c) 2025 David Haz

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the “Software”), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

Commons Clause Restriction

You may use this Software, including for any commercial purpose, so long as
you do not sell, sublicense, or redistribute the components themselves—whether
alone, in a bundle, template, or as a ported version.

No Warranty

THE SOFTWARE IS PROVIDED “AS IS”, WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

Source: https://github.com/DavidHDev/vue-bits/blob/main/LICENSE.md

Adapted Vue Bits components in this folder:

- Lightfall: https://vue-bits.dev/backgrounds/lightfall
- Threads: https://vue-bits.dev/backgrounds/threads
- Dome Gallery: https://vue-bits.dev/components/dome-gallery
- Pixel Swap: https://vue-bits.dev/animations/pixel-swap
- Tilted Card: https://vue-bits.dev/components/tilted-card
- Count Up: https://vue-bits.dev/text-animations/count-up
- Fold Text: https://vue-bits.dev/text-animations/fold-text
- Rotating Text: https://vue-bits.dev/text-animations/rotating-text

Lightfall and Threads use the `ogl` package declared by those Vue Bits examples. Their render loops are adapted here to pause when the canvas is offscreen, the document is hidden, or reduced motion is enabled.

Fold Text uses a CSS-only per-character 3D hinge animation, keeps the actual heading text available to assistive technology, and stops moving when reduced motion is requested. The Vue Bits reference uses GSAP; this adaptation avoids adding that runtime to the project.

Rotating Text uses the existing `motion-v` dependency, stops while its search dialog is open, and stays static when reduced motion is requested.
