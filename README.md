# VA Portfolio (full stack + AI)

Node.js + Express + SQLite. Editorial design with live AI demos for employers.

## Run in VS Code
1. Install Node.js 18+ (nodejs.org).
2. Unzip, then File > Open Folder in VS Code.
3. In the terminal (Ctrl+`): npm install, then npm start
4. Open http://localhost:3000   (inbox: http://localhost:3000/admin.html)

## Make it yours (no coding needed)
Open site.json and replace: name, role, tagline, email, about, services, tools, projects,
experience, testimonials. Save, refresh the browser.
Items marked "sample": true show a "Sample" tag. Delete that line once the content is real.
Do not leave sample testimonials online: replace them with real ones or delete them.

## Turn on live AI (optional)
Without a key the AI demos run in "demo mode" (simple built-in answers).
For real Claude answers, get an API key at console.anthropic.com, then run:
  Windows (PowerShell):  $env:ANTHROPIC_API_KEY="your-key"; npm start
  Mac/Linux:             ANTHROPIC_API_KEY=your-key npm start
The key stays on the server. Visitors are limited to 25 AI requests per hour each.
Optional: ANTHROPIC_MODEL to choose a different model.

## Admin inbox
/admin.html shows contact messages and visit/AI usage counts.
Default password: changeme123. Change it: ADMIN_PASSWORD=yourpassword and SECRET=a-long-random-string

## Put it online
Deploy to Render, Railway or Fly.io as a Node web service (build: npm install, start: npm start).
Set ANTHROPIC_API_KEY, ADMIN_PASSWORD and SECRET as environment variables.
Note: SQLite data lives in data/portfolio.db, so attach a persistent disk on your host.
