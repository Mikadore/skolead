/* global Reveal, RevealNotes */
Reveal.initialize({
  width: 1280,
  height: 720,
  margin: 0.04,
  center: false,
  hash: true,
  slideNumber: 'c/t',
  transition: 'fade',
  transitionSpeed: 'fast',
  backgroundTransition: 'none',
  // Keep the 16:9 layout on narrow windows instead of switching to scroll view.
  scrollActivationWidth: 0,
  showNotes: false,
  pdfSeparateFragments: false,
  pdfMaxPagesPerSlide: 1,
  plugins: [RevealNotes],
})
