# Hearty v9.7: settings

Hearty works without any of these. Each one switches on one more thing.
Do them one at a time. Render settings are in: Render > pachapp-ai-1 > Environment.

## 1. Alerts to the owner by email (Render)
1. The Google account needs 2-Step Verification switched on.
2. Open https://myaccount.google.com/apppasswords , create an app password named `Hearty`, and copy the 16 letters.
3. In Render add `OWNER_EMAIL` = the Gmail address, and `GMAIL_APP_PASSWORD` = the 16 letters. Never put them in GitHub or in a chat.

The Render log then shows `EMAIL ALERTS READY`. To stop it at any time, delete the app password on the same Google page.

### WhatsApp instead or as well
`OWNER_PHONE` = the owner's WhatsApp number, digits only with country code, e.g. 9198XXXXXXXX.
Switches on: new booking alerts, wrong date warnings and the 9 AM payment reminder on WhatsApp. Leave it out if email is enough.

## 2. Owner page (Render)
`OWNER_PASSWORD` = a password of 8 or more characters. Do not share it in chat.
Then open https://pachapp-ai-1.onrender.com/owner

## 3. Airtable columns (Bookings table)
Add: `Guests` (long text), `Total` (number), `Advance` (number), `Breakfast` (single line text), `Notes` (long text), `Source` (single line text).
If one is missing, the booking is still saved, only without that detail.

## 4. WhatsApp templates (Meta > WhatsApp Manager > Message templates)
WhatsApp delivers normal text only to someone who wrote to Hearty in the last 24 hours. For everyone else an approved template is needed.
Category: Utility. Language: English (code `en`).

**hearty_alert** (for the owner and the caretaker)

> Hearty alert from Pachapp Pool Villa. Details: {{1}} Please check this and contact the guest if needed.

Sample for {{1}}: New booking request | Anu | 919800000000 | 10 Jan 2027 to 12 Jan 2027

**booking_received** (for the guest)

> Hello {{1}}, we received your booking request at Pachapp Pool Villa, Wayanad. Your check-in date is {{2}} and your check-out date is {{3}}. We will check the advance payment and then confirm your stay. For help, call our caretaker Sreejith at +91 89436 66911.

Samples: Anu / 10 Jan 2027 / 12 Jan 2027

When Meta approves them, add in Render:
`ALERT_TEMPLATE` = hearty_alert
`GUEST_TEMPLATE` = booking_received

If Meta shows the language as English (US), also add `ALERT_TEMPLATE_LANG` = en_US and `GUEST_TEMPLATE_LANG` = en_US.

## 5. Airbnb calendar (both ways)
**Airbnb to Hearty.** In Airbnb, open the listing's calendar, choose to connect to another website, and copy Airbnb's calendar link. In Render add:
- `AIRBNB_ICAL_URL` = the link of the full villa (4 BHK). Bookings and dates you closed there both close the villa in Hearty.
- `AIRBNB_ROOMS_ICAL_URL` = the links of the 2 BHK and 3 BHK listings, with a comma between them. Only real bookings close the villa. Weekends you closed by hand are ignored.

The links are private: do not put them in GitHub.

**Hearty to Airbnb.** On the same Airbnb screen of each listing, import this link:
https://pachapp-ai-1.onrender.com/pachapp-calendar.ics
It holds only booked dates, no names or phone numbers.

Hearty looks at Airbnb about every 15 minutes, and again when someone books. Airbnb looks at Hearty only every few hours, so a double booking is still possible in between. Bookings waiting for a payment check also close the dates on Airbnb. Set Status to `Cancelled` in Airtable to open them again.

## 6. Optional
`YOUTUBE_ALBUM_LINK` = another YouTube link for the music albums.
`ALERT_PHONE` = another caretaker number (now Sreejith, 918943666911).

## Which version is live?
Open https://pachapp-ai-1.onrender.com/ . It should end with the version named at the top of this page.

## For developers
`npm test` runs all checks without internet. The Dockerfile starts `pachapp-ai-clean.js`; `render.yaml` still names the old `pachapp-ai-cloud.js` and was left as it is. Old backup copies are in `old/`.

## 7. Expense form for the caretaker (Render)
`EXPENSE_KEY` = 12 or more letters and numbers, no spaces. It is the secret part of the link, so do not put it in GitHub.
The link for the caretaker is then https://pachapp-ai-1.onrender.com/expenses#KEY (with your own key after the #).
In Airtable, table Expenses, add the columns `Maintenance details`, `Grocery details` and `Veg details` (long text). Without them the amounts are still saved, only the descriptions are not.
To stop an old link, change the key.

### Nightly WhatsApp message at 10:30 PM (India)
Needs one more approved template (Meta > WhatsApp Manager > Message templates). Category: Utility. Language: English (code `en`).

**expense_form** (for the caretaker)

> Hello Sreejith, today's expense form for Pachapp Pool Villa is ready. Open this link to fill it in: {{1}} If there were no expenses today, you can ignore this message.

Sample for {{1}}: https://pachapp-ai-1.onrender.com/expenses#SAMPLE (never the real key)

When Meta approves it, add in Render: `EXPENSE_TEMPLATE` = expense_form
If Meta shows English (US), also add `EXPENSE_TEMPLATE_LANG` = en_US. To stop the nightly message, remove `EXPENSE_TEMPLATE`.
