KobraKutz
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



See the Developer Manual below for how to install, run, test, and deploy the app, and for the full list of API endpoints.

Developer Manual

This section is for developers taking over the project. It assumes you know HTML, CSS, JavaScript, and basic web APIs, but haven't seen this codebase before.

Folder layout
index.html            Book page: service -> day -> time -> confirm
dashboard.html        Stylist view: calendar, charts, upcoming, busy season, weather
about.html            The problem, who it's for, data sources
help.html             How to book, and how the stylist sets things up
style.css             Shared styles
js/                   One script per page, plus common.js helpers
api/                  Backend endpoints (Vercel turns each file into a URL)
lib/                  Shared backend code (Supabase client, time math, holiday cache)
supabase/schema.sql   Database tables and sample data
Install

You need Node.js 18 or newer (only to run the app locally and the tests; the site has no build step) and a free Supabase account.

Clone the repo and install dependencies:
    npm install
    npm install -g vercel
In Supabase, create a project. Open SQL Editor, paste all of supabase/schema.sql, and click Run. This creates the tables and sample data.
In Supabase, copy the Project URL (from the Connect dialog) and a secret key that starts with sb_secret_ (from Project Settings -> API Keys).
Copy .env.example to .env.local and paste in those two values:
    SUPABASE_URL=https://your-project-id.supabase.co
    SUPABASE_SERVICE_ROLE_KEY=your-sb_secret-key

.env.local holds real keys, so never commit it. .gitignore already excludes it.

Run the app locally
vercel dev

Then open http://localhost:3000. Double-clicking the HTML files won't work, because the pages call /api/... routes that only exist while Vercel is running.

Run the tests
npm test

This runs lib/time.test.js, which checks the slot-fitting logic: a service is only offered at start times where it fits inside working hours without overlapping another booking.

Deploy
Push the repo to GitHub.
In Vercel, import the repo.
Set Framework Preset to Other and leave the build settings blank.
Under Environment Variables, add SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (the sb_secret_ key), with Production checked.
Deploy. Vercel serves the HTML pages and turns each file in /api into an endpoint.
After changing a variable, redeploy from the Deployments tab. Vercel only reads variables when it deploys.

If /api/services says "Supabase is not configured", a variable is missing or misspelled, or the site wasn't redeployed. If it says "Could not load services", check Vercel's Logs: a permission denied error means the grant lines in schema.sql weren't run.

API endpoints
Method	Endpoint	What it does
GET	/api/holidays?year=2026	US public holidays and long weekends from Nager.Date, cached in the holiday_cache table for a day
GET	/api/weather?lat=38.99&lon=-76.94	14-day rain chance and high temperature from Open-Meteo (defaults to College Park, MD)
GET	/api/services	Active services from Supabase (name, length, price, deposit)
GET	/api/availability	The stylist's weekly working hours
GET	/api/availability?service=1&date=2026-11-24	Open start times that fit that service on that date (none on holidays or days off)
GET	/api/bookings?from=2026-11-01	Bookings on or after a date, with their service
POST	/api/bookings	Creates a booking. Body: { client_name, client_phone, service_id, date, start_time }. Re-checks the slot first and returns 409 if it was just taken
Database
Table	Holds
services	Name, length in minutes, price, deposit, active flag
availability	One row per working day (0 = Sunday ... 6 = Saturday) with start and end time; a missing day means closed
bookings	Client, service, date, start and end time, deposit status, booking status
holiday_cache	Nager.Date results by year, so the API isn't called on every page load

Row Level Security is on for every table, so the public can't read or write them directly. Only the /api functions can, using the secret key. schema.sql also grants the service_role access to the tables, which newer Supabase projects don't do automatically. Never put the secret key in the HTML or js/ files.

Known bugs and limits
No stylist login or admin screen yet. Services, hours, and deposit status are edited in Supabase's Table Editor.

The dashboard and GET /api/bookings are public, so anyone with the link can see client names and appointment times (not phone numbers). Use test data until a login is added.
Supports one stylist. A shared suite would need a stylists table and a stylist column on bookings.

Times assume one time zone (America/New_York).
Future development
Stylist login (Supabase Auth) with screens to manage services, hours, and deposits.
Online deposit payments.

Text or email reminders before appointments to cut down on no-shows.
Support for several stylists in a shared suite.