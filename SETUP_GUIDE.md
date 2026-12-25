# Placewell Service Manager: Setup Guide (v2, about 20 minutes)

## 1. Create the Sheet and paste the backend
1. Go to sheets.google.com, create a blank sheet, name it **Placewell Service Manager**.
2. Extensions > Apps Script. Delete the default code. Paste the whole of `Code.gs`. Save.

## 2. Set access codes (once)
1. In `setAccessCodes()` type three different codes (8+ characters) between the quotes: owner, staff (front desk), technician.
2. Select `setAccessCodes` in the function dropdown, click Run, and approve the permissions.
3. **Delete the codes from the quotes again and Save.** Only scrambled versions are stored.
4. Select `setupSheets` and Run. Four tabs are created (ServiceJobs, Challans, VendorJobs, ActivityLog). No sample data is added.

## 3. Deploy
Deploy > New deployment > Web app. Execute as: **Me**. Who has access: **Anyone** (every request still needs a valid code). Deploy, then copy the URL ending in `/exec`.
After any later edit of Code.gs: Deploy > Manage deployments > Edit > New version.

## 4. Put the URL in the app
Open `Placewell Service Manager App.html` in a text editor. Find `var SHEET_API_FIXED = '';` and paste the URL between the quotes. Save.
Check these lines in `COMPANY` just below: phone numbers, email, address and the tax line. The tax line currently shows the VAT/CST numbers read from your 2017 challan; replace with your GSTIN if that is what you now print.
Edit `KNOWN_TECHS` / `KNOWN_VENDORS` if you want names pre-suggested (new names you type are remembered automatically).

## 5. Host it so phones can open it
Free option: create a GitHub account, a new public repository, upload the file renamed to `index.html`, then Settings > Pages > deploy from main branch. You get a link like `https://yourname.github.io/repo/`.
(The page contains no customer data; data is only fetched after login.)
Phones: open the link, then Android Chrome: menu > Add to Home screen. iPhone Safari: Share > Add to Home Screen.

## 6. Who gets which code
| Role | Can do |
|---|---|
| Owner | Everything, including delete |
| Staff | View, add, edit, mark delivered. No delete |
| Technician | View; change status (not Delivered) and remarks only |

If a code is shared or a phone is lost: run `setAccessCodes()` again with new codes. Old codes stop working at once.

## 7. Pilot first
For 1 to 2 weeks run 2 or 3 staff on the app **alongside** the paper register. Compare daily. Print a challan and a job card and check the layout on your printer.

## Honest limits
Tested with a simulated Sheet and simulated browser (85 automated checks), **not** yet on a real Google Sheet, real phones or your printer. Expect small fixes during the pilot. Code guessing is only slowed (1.5 s per wrong try), not locked out.

## Upgrading an existing Sheet to the Store field
1. Paste the new `backend/Code.gs` into Apps Script and Save (your saved access codes are kept; no need to run `setAccessCodes` again).
2. Run `setupSheets` once. It adds a **Store** column at the end of each tab and a dropdown. Existing data is not touched.
3. Run `fillBlankStores` once. Old rows with no store are set to Hill Cart Road.
4. Deploy > Manage deployments > pencil icon > New version > Deploy.
5. Store names live in `STORES` (Code.gs) and `PICKUP_POINTS` (index.html). Keep the spelling identical in both.

## Owner settings and daily report email
1. Paste the new `backend/Code.gs` into Apps Script and Save.
2. Run `authorizeEmail` once and approve the permissions (Google will ask again because this version can send email).
3. Deploy > Manage deployments > pencil icon > New version > Deploy.
4. In the app, log in with the owner code and tap the settings (sliders) button in the top bar. Set the backup time, turn on the daily report, enter up to 3 email addresses, and press Save settings. Use "Send test report now" to check it.
Times are whole hours, India time; Google runs the job somewhere inside that hour.

## Upgrading to v7 (product lists, warranty, GST, part check, job sheet rule)
Do this **before** the new `index.html` goes live, otherwise the new fields are not saved.
1. Run `backupNow` in Apps Script.
2. Paste the new `backend/Code.gs` and Save.
3. Run `setupSheets` once. It adds the new columns at the end of ServiceJobs and Challans. Existing data is not touched.
4. Deploy > Manage deployments > pencil icon > New version > Deploy.
5. Merge the change on GitHub so the new app is published.

Product, brand and part lists are at the top of `index.html` (`PRODUCTS`, `BRANDS`, `PART_LISTS`). The GST rate is `GST_RATE` in both files.


## Upgrading to v8 (address, email, model dropdown)
1. Run `backupNow` once.
2. Paste the new `Code.gs`, Save, run `setupSheets` (adds 6 columns at the end: Landmark, City, District, State, Pincode, Email).
3. Deploy > Manage deployments > pencil > New version > Deploy (same URL).
4. Open `/exec`: it must show `v8 address-email 2026-12-24`.
5. Reload the app fully.


## Upgrading to v9 (follow-up card, customer history, update notice)
1. Run `backupNow`.
2. Paste the new `Code.gs`, Save, run `setupSheets` (adds 2 columns at the end of ServiceJobs: ReadyDate, LastReminder).
3. Deploy > Manage deployments > pencil > New version > Deploy (same URL).
4. Open `/exec`: it must show `v9 followup 2026-12-24`.
5. Reload the app. The bottom of the Home page shows `App v9 2026-12-24`.


## Upgrade to v10.1 (intake photos + one customer per phone/email)

1. Run `backupNow` first.
2. Paste the new `Code.gs` over the old one. Put your three codes back (private file) or leave `setAccessCodes` blank, since codes are already stored.
3. Run `setupSheets` (adds the `PhotoFolder` column to ServiceJobs and Challans).
4. Run any function that touches Drive once if Google asks for permission (for example `backupNow`), then approve.
5. Deploy > Manage deployments > pencil > New version > Deploy (keep the same URL).
6. Open the `/exec` link: it must show `"version":"v10.1 photos-challan 2026-12-24"`.
7. Fully reload the app. The bottom of Home must say `App v10.1`.

What it does
- New Job and New Challan need 4 photos (front, back, left, right). They are saved in Drive, in a folder called **Placewell Service Photos** next to your Sheet, one sub-folder per job.
- Everyone can view the photos from the job screen. The owner also gets an "Open in Drive" link.
- A phone number or email belongs to ONE customer name. Repeat jobs for the same customer are fine. The same number with another name is refused. Only the owner can allow a shared number (for example family members).

## v10.2: photos on the printed challan
The 4 intake photos (Front, Back, Left, Right) now print on the Service Challan under "Problem Reported". They are loaded from Drive just before printing. No backend change is needed (backend stays v10.1). Fully reload the app so the bottom of Home says `App v10.2`.

## Upgrade to v11 (warranty bill, no charge in warranty, amount in words)

1. Run `backupNow`, paste the new `Code.gs`, run `setupSheets` (adds `PurchaseBillNo` and `PurchaseDate` to ServiceJobs).
2. Deploy > Manage deployments > pencil > New version. Check that `/exec` shows `"version":"v11 warranty-bill 2026-12-25"`.
3. Fully reload the app. The bottom of Home must say `App v11`.

What it does
- Warranty = **In Warranty** needs the Purchase Bill No. and Purchase Date (job cannot be saved without them).
- The challan then shows the bill no. and date, **NO CHARGE (In Warranty)** as the diagnosis charge, and "No Charge (In Warranty)" in the amount in words.
- **Out of Warranty** gets the product's diagnosis charge, and the amount in words is printed automatically.
- Term 5 is now "Post Repair Warranty Check": no warranty is given on products once repaired and delivered.
- The Delivery Receipt also prints the total amount in words.
