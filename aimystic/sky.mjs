// The plate turns with the hour: the northern stars as they stand now over the visitor's own time zone.
const sky = document.querySelector('#sky'), turn = () => {
  const d = Date.now() / 864e5 + 2440587.5 - 2451545, sidereal = (18.697374558 + 24.06570982441908 * d) % 24, east = -new Date().getTimezoneOffset() / 60;
  sky.setAttribute('transform', `rotate(${(((sidereal + east) % 24) * 15).toFixed(2)} 500 500)`); // the meridian's hour at the top of the plate
};
turn(); setInterval(turn, 60000);
