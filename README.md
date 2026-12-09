# Realty Team CRM — Learning Demo

**Live demo:** https://leaves32.github.io/realty-crm-demo/ · **中文版:** https://leaves32.github.io/realty-crm-demo/?lang=zh

A small CRM for a real-estate team, built to learn how CRMs like Lofty, BoldTrail and HubSpot are organised. It is one `index.html` file: plain HTML, CSS and JavaScript, with no framework and no server.

> All clients, phone numbers (604-555-01xx) and emails are fictional. This is not an official tool of any brokerage.

## Features

| Feature | What it does |
|---|---|
| **Contacts** | Add, edit and delete clients: name, phone, email, Buyer / Seller / Investor, budget, preferred area, language (中文 / English), lead source |
| **Pipeline** | Kanban board: New Lead → Contacted → Showing → Offer → Subject Removal → Completed. Drag cards between stages (on a phone, change the stage in the contact window) |
| **Activity log** | Log calls, emails, WeChat messages and showings for each client, with the date added automatically. Stage changes are recorded too |
| **Follow-ups** | Set a next follow-up date. The dashboard lists overdue (red), due-today and next-7-days follow-ups |
| **Search & filters** | Search by name, phone or email. Filter by area, stage and type |
| **CSV export** | Export the filtered list to a CSV file that opens in Excel, including Chinese characters |
| **English / 中文** | Switch the whole interface between English and Chinese with the button in the header. Add `?lang=zh` to the link to open it in Chinese |

Data is saved in the browser's `localStorage`, so it survives a page refresh. Use **Reset sample data** at the bottom of the page to restore the 8 sample clients.

## How it is built

The code in `index.html` is commented section by section (§1–§11):

- **Storage**: the contacts array is saved to `localStorage` as JSON
- **Rendering**: every change saves the data and then redraws the views
- **Event delegation**: one click handler reads the `data-action` attribute on each button
- **Drag & drop**: uses the HTML5 drag-and-drop API
- **Mobile**: on narrow screens the table turns into stacked cards with CSS
- **Translation**: a dictionary holds every interface text in both languages. Data is always stored in English (for example the stage `Showing`) and translated only for display (看房中)

## Run locally

Download `index.html` and open it in Chrome or Safari. Nothing needs to be installed.
