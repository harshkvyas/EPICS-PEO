# Engineer Quest

[Open the website](https://harshkvyas.github.io/EPICS-PEO/) · [Browse the live website source](docs/)

Engineer Quest is a K–12 engineering exploration website built by the Purdue Engineering Outreach team in Purdue EPICS. Students in grades K–5 can play engineering games. The grades 6–8 quiz explores engineering interests, and the grades 9–12 quiz suggests engineering pathways.

## Edit the website

| What you want to change | File on GitHub |
| --- | --- |
| Homepage text and navigation | [Edit the homepage](https://github.com/harshkvyas/EPICS-PEO/edit/main/docs/index.html) |
| K–5 arcade landing page | [Edit the arcade page](https://github.com/harshkvyas/EPICS-PEO/edit/main/docs/elementary.html) |
| Grades 6–8 quiz questions | [Edit the middle school quiz](https://github.com/harshkvyas/EPICS-PEO/edit/main/docs/middle.js) |
| Grades 9–12 quiz logic and questions | [Edit the high school quiz](https://github.com/harshkvyas/EPICS-PEO/edit/main/docs/app.js) |

Sign in to GitHub, open an edit link, and select **Commit changes** when you're done. Collaborators can commit to a branch and open a pull request. Other contributors can use GitHub's fork and pull request flow. GitHub Pages publishes changes when they reach the `docs/` folder on `main`.

To preview locally, run `python3 -m http.server 8000 --directory docs` from the repository root and open `http://localhost:8000/`.

## Earlier version

The files at the repository root contain the earlier version. The email delivery notes below apply to that version.

## Results email delivery

The Grades 6–8 and Grades 9–12 quizzes show an **Email these results to yourself** form after the results. The browser does not use cookies, `localStorage`, analytics, or a database for this flow. With no server endpoint configured, it opens a prefilled message in the visitor's email app and clears the address from the page immediately. The visitor then sends the message from their email app.

Email cannot be sent automatically and securely from a static GitHub Pages site because an email-provider key must never be shipped to the browser. To enable automatic sending, deploy the route at `api/send-results.js` as a Cloudflare Worker endpoint, configure `window.ENGINEER_QUEST_EMAIL_ENDPOINT` to its URL, and set these runtime secrets in the endpoint's environment:

- `RESEND_API_KEY` — a Resend API key
- `RESEND_FROM_EMAIL` — a verified sender address, for example `Engineer Quest <results@example.org>`

The endpoint sends a transactional email and intentionally does not log or persist recipient addresses or quiz results. Do not add the API key to a JavaScript, HTML, or committed environment file. Confirm the selected email provider's retention settings and privacy terms before production use.

