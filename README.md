##KobraKutz
Description

KobraKutz is a booking web app that helps independent hair braiders and barbers schedule clients without the back-and-forth of Instagram DMs and texts.

Hair services vary a lot in length: a fade takes about 45 minutes, while small knotless braids can take 7 hours. When booking happens over DMs, stylists end up double-booked, stuck with dead gaps they can't fill, losing track of deposits, and caught off guard by rushes before holidays.

The app gives every service a set length, price, and deposit:

Clients pick a service and only see start times long enough to finish it. Public holidays are closed automatically, and each day shows the rain chance so clients can plan their trip.
Stylists get a dashboard with a calendar of appointments, charts of bookings per weekday and booked vs. open hours, unpaid deposits, and the holidays and long weekends coming up in the next 90 days.

It is built with HTML, CSS, and vanilla JavaScript on the front end (with FullCalendar and Chart.js), a JavaScript backend running as Vercel serverless functions, and a Supabase database. It pulls public data from the Nager.Date holiday API and the Open-Meteo weather API.

Target Browsers

The app targets current versions of modern browsers on desktop and mobile:

Platform	Browsers
Desktop (Windows, macOS)	Google Chrome, Microsoft Edge, Mozilla Firefox, Apple Safari
iOS (iPhone, iPad)	Safari and Chrome for iOS
Android	Google Chrome and Samsung Internet

Clients mostly book from their phones, so every page is responsive down to phone width: the service cards and day picker stack, and the dashboard calendar switches to a list view on small screens. The stylist dashboard is designed mainly for a laptop or tablet, but it also works on a phone.

The app relies on fetch, async/await, CSS Grid, and the HTML date picker, so Internet Explorer is not supported.