/** Formati in pixel CSS: [larghezza, altezza]. */
export const PHONES = [
  [320, 568], [344, 882], [360, 640], [360, 800], [375, 667], [375, 812], [384, 832],
  [390, 844], [393, 852], [402, 874], [412, 915], [430, 932], [440, 956],
];
export const LANDSCAPE_AND_TABLETS = [
  [568, 320], [667, 375], [740, 360], [844, 390], [932, 430], [956, 440], [673, 841], [761, 1000], [768, 1024], [820, 1180], [1024, 1366],
];
export const COMPUTERS = [[1100, 800], [1280, 720], [1440, 900], [1728, 1000], [2000, 1100], [2560, 1300]];

/** Safari esiste solo su apparecchi Apple; Firefox conta su Android e computer. */
export const APPLE = [[320, 568], [375, 667], [390, 844], [402, 874], [440, 956], [844, 390], [820, 1180], [1440, 900]];
export const FIREFOX = [[360, 800], [412, 915], [915, 412], [1440, 900]];

/** Con il testo ingrandito contano gli estremi, non ogni modello. */
export const LARGE_TEXT = [[320, 568], [360, 740], [390, 844], [430, 932], [844, 390], [820, 1180], [1280, 720]];

export const MAP = [
  [320, 568], [344, 882], [360, 640], [375, 667], [390, 844], [412, 915], [440, 956], [568, 320],
  [667, 375], [844, 390], [673, 841], [768, 1024], [1024, 768], [1366, 768], [1920, 1080],
];
export const MAP_APPLE = [[375, 667], [390, 844], [844, 390], [820, 1180]];
export const MAP_LARGE_TEXT = [[360, 740], [390, 844], [844, 390], [1280, 720]];

export const isTouch = ([width]) => width < 1100;
