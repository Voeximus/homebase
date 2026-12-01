// The release changelog. To roll out an update: add a NEW entry at the TOP with
// a fresh `version` + plain-English bullets. APP_VERSION is derived from the top
// entry, so bumping the changelog IS bumping the version. After a user updates,
// WhatsNew shows the notes for any version they haven't seen yet (compared to the
// `hb-seen-version` they last acknowledged), then records the new one.

export interface Release {
  version: string; // stable id, newest first — also the app version key
  date: string; // human label, e.g. "July 2026"
  notes: string[]; // simple "what's new" bullets shown to the user
}

export const CHANGELOG: Release[] = [
  {
    version: "2026.12.01d",
    date: "December 1, 2026",
    notes: [
      "When a checking account would run short before payday and Joint has money to spare above its bills, the Plan's next move says how much to move from Joint. The month-end Joint top-up puts it back.",
      "The Heads up now appears only when an account would go below $0 even after the plan's moves.",
    ],
  },
  {
    version: "2026.12.01c",
    date: "December 1, 2026",
    notes: [
      "The Plan now reads the weekly plan we set, so it says $35 a day. It was falling back to an older budget and showing $53.33. The debt-free date and the next money move use the $35 too.",
    ],
  },
  {
    version: "2026.12.01b",
    date: "December 1, 2026",
    notes: [
      "Finance is one screen now, the Plan, built on one rule: spend $35 a day. Whatever we don't spend goes to the cards.",
      "It shows today against $35, the week one day at a time, whether we are over or under so far, and what each charge was. Tap a charge to open it.",
      "Below that are the card debt left, the date it reaches $0, and the next money move. A warning appears only when an account is about to run low.",
      "The Spending tab is gone. What it showed is on the Plan, stated the same way everywhere, Profile included.",
    ],
  },
  {
    version: "2026.12.01a",
    date: "December 1, 2026",
    notes: [
      "Finance is rebuilt around one goal: both credit cards to $0, safely but quickly.",
      "Plan (the first tab) shows the card debt left, which card is being paid now, the date each one reaches $0, and the next money move: who sends how much, to which card or to Joint, and when. It works the moves out from your real balances, bills and paydays, keeping the cushion in each checking account.",
      "Spending (was Insights) shows this week against the weekly target in four groups: groceries, gas, puppy and household, and eating out and fun. It also shows the charges that made it and how each past week went.",
      "Activity names every card payment and has a Card payments filter. Its header shows the week against the target and what has gone to the cards since the plan started.",
      "Profile lists the plan's settings: the weekly target, the cushion, the payoff order and how rent money is split.",
    ],
  },
  {
    version: "2026.11.01a",
    date: "November 1, 2026",
    notes: [
      "Payoff shows a date again: the month you're debt-free if you stay on budget. If spending has run over budget lately, a line under it says by how much a month. Insights and the debt list say the same.",
    ],
  },
  {
    version: "2026.10.31b",
    date: "October 31, 2026",
    notes: [
      "Payoff no longer shows a blank \"—\". When the plan can't clear the debt at the current spending pace, it says \"No date yet\" and how much a month it falls short. Insights says the same.",
      "The Bills tile shows what's left to pay before the next payday and which bill is next, even when that bill falls in next month, like rent on the 1st. The Bills sheet lists all of them.",
      "\"This week\" is the same Sunday-to-Saturday week as your weekly plan. On Mine it is your share of the household number, refunds included.",
      "Activity now shows rent, card payments and the other bills, marked \"not in budget\". Each row shows its date. There is a Last cycle section and an \"All activity · Search\" link.",
      "Insights: \"Where every dollar goes\" shows the real amount going to debt. The debt list is in the order we pay, with paid-off loans left out. A category over its goal shows its real percentage.",
      "Profile no longer flags a bill as short when one of its two monthly payments was paid in full. It counts the accounts correctly. Variable bills no longer show a switch that does nothing.",
      "A fresh look on the same screens: solid, flat colors with no glows; numbers that line up; one label style; slightly deeper header colors so the white text is easier to read; and one style for all the tab switches.",
    ],
  },
  {
    version: "2026.10.31a",
    date: "October 31, 2026",
    notes: [
      "Finance is back to the look it had before Aurora: the same Home, Insights, Activity and Profile tabs, cleaner and straight to the point.",
      "The Mine / All switch is back at the top, next to Finance and Health.",
      "Two small fixes from the Aurora work stay: what was sent at the debts this pay cycle now counts payments the bank names, not only ones tagged in the app, and the \"not in budget\" labels are translated in Chinese.",
    ],
  },
  {
    version: "2026.10.26a",
    date: "October 26, 2026",
    notes: [
      "Finance has a new look: Aurora, the design Gino made — dark glass cards, soft glows and big thin numbers.",
      "Home shows the money in checking (all three accounts together), a line of where it is heading over the next 30 days, what is left of this week's spending plan, the next payday and the next two bills. Tap the balance to see the accounts behind it.",
      "The line counts the money that moves on its own: every bill and autopay (an overdue one too, and the card minimum and payment plans), your paychecks, and this week's plan for everyday spending. It leaves out the extra you choose to put on the debts each payday — the jump the line makes on a payday is how much there is to put on them. The pill under the balance turns pink if the line drops below $100 in the next seven days.",
      "There are four tabs at the bottom: Home, Activity, Goals and Health. Goals is your debts — how much of each is paid off, and the payday the plan clears it. The round button at the top right of Home opens Profile and settings.",
      "Activity lists every charge for both of you by day, with this week's spending on top — tap that card to see the pay cycle's budget as a ring. The refresh button at the top asks the bank for anything new.",
      "Every money screen now shows the two of you together, so the Mine / Household switch is gone from Profile.",
      "Profile opens from the round button on Home, in the new look on the outside; its rows and the pop-up sheets still look the old way inside. They are next.",
    ],
  },
  {
    version: "2026.09.26a",
    date: "September 26, 2026",
    notes: [
      "Activity has a new card: \"Worth a look\". It is the app telling you what it noticed about your bills and charges — a bill that now costs more than the app plans for, a bill nothing has been charged for in months, a charge that looks like a bill nothing connected, money that may be in twice.",
      "These are not the same as the checks in Profile. Those are the app disagreeing with itself: certain, and always a real mistake. These are guesses with the evidence attached, and every single one of them can be wrong — so each card says what it noticed, what it would do about it, and has a \"Looks fine — dismiss\" next to the fix. Dismissing sticks until the facts change.",
      "Each fix is one tap on one thing, and the card shows both numbers first. It will never delete a charge that came from your bank, never delete a bill, and never mark anything paid — a bill it thinks is finished gets turned off, and your history keeps every payment you made.",
      "One of them can be fixed with a tap today: a charge still attached to a bill that was deleted. That is the thing Profile's last check has been reporting — there were four of them, $165 in all, when this shipped, and taking one off turns it back into ordinary spending. The other kinds show you what they found and say so when the one-tap fix is not ready; changing the bill itself is still something you do on the Bills screen, and a bill's amount cannot be changed in the app yet.",
      "If nothing is worth a look, the card is not there at all.",
    ],
  },
  {
    version: "2026.09.14a",
    date: "September 14, 2026",
    notes: [
      "Workouts has four tabs now: Today, Progress, Exercises and Together.",
      "Logging a set is one tap. Last time's weight and reps are already in each row — tap the tick to log them, or type over them first. Tap the set number to mark a warm-up. A rest timer starts on its own and keeps the right time if the screen sleeps; it beeps when rest is over, and the screen stays on while you train.",
      "Tap any exercise to see which muscles it works (solid = main, striped = helps), what studies actually found about it — each note marked as tested over weeks, measured in one workout, or reasoned only — and your best weights for it.",
      "Progress shows hard sets per muscle for the last 7 days, next to the ranges studies found, plus your recent records. Warm-ups never count.",
      "The \"vol\" number is gone — it was adding pounds to plain rep counts, so it meant nothing. And a workout left unfinished on an earlier day now says so, instead of pretending to be today's.",
      "Sets are much harder to lose: the running workout is kept on the phone as you log, and saves keep retrying with no signal. This is new code — if a set ever goes missing or shows up twice, tell me right away.",
    ],
  },
  {
    version: "2026.09.12c",
    date: "September 12, 2026",
    notes: [
      "You can photograph a nutrition label now. In the meal builder, tap \"Scan a nutrition label\" — or, when a barcode isn't in any database, \"Scan the nutrition label\". The phone reads the panel itself; the photo never leaves it.",
      "It checks the label against itself before it trusts it. A label prints most numbers twice — the grams and the % Daily Value, the calories and the fat/carbs/protein they come from — so a misread digit usually disagrees with its other copy. Those rows get a green tick. A number that disagrees is flagged red, and nothing saves until you decide it.",
      "Three things it always asks you: the serving size (a wrong serving scales every number, and nothing on the label can catch it), anything it couldn't read, and the few numbers with no second copy to check against, like total sugars.",
      "The first scan downloads the reader — about 20 MB, once — so do it on Wi-Fi. It needs iOS 16.4 or newer. It's been tested on the FDA's sample labels, including a tilted photo, but not yet on your real groceries or your phones — if a label reads wrong, that's exactly what I need to hear.",
    ],
  },
  {
    version: "2026.09.12b",
    date: "September 12, 2026",
    notes: [
      "Back to how it looked before. The new palette, the reworked Home screen, the five-tab bar and the tab animation are all reverted — you said the original was better, so it's the original again rather than a compromise between the two.",
      "Three things stayed, because they were bugs rather than looks: the Forecast tab is still gone, Pets and Kids no longer share the exact same colour, and the controls that were a few pixels too small to hit reliably still have a full-size touch area.",
      "Nothing was lost on the way. The mockups and the working prototype are still at /_mockup.html and /_proto.html if you want to pull single pieces out of them later.",
    ],
  },
  {
    version: "2026.09.11e",
    date: "September 11, 2026",
    notes: [
      "The look is back to what it was. The warm brown repaint, the new typefaces and the rebuilt intro screen are all reverted — you didn't like the direction, so it's gone rather than tweaked.",
      "Three things stayed, because none of them were about the look. The Forecast tab is removed and the bottom bar is four tabs. Pets and Kids had the SAME colour — not similar, the identical value — so a dog expense and a child expense were indistinguishable on every chart; Pets is its own colour now. And a handful of controls that were a few pixels too small to hit reliably (the Activity filters, Refresh, the language switch, the day arrows, Copy day) now have a full-size touch area without looking any bigger.",
      "There's a style chooser to look at when you have a minute: open /_stylelab.html on your phone. Six different directions for the app, all rendered on the real Home screen with the same numbers, so you can pick one before I build anything. Nothing in it is wired into the app.",
    ],
  },
  {
    version: "2026.09.11c",
    date: "September 11, 2026",
    notes: [
      "New logo. It's a home plate — literally \"home base\" — split into two halves that join before the point: two people, two instruments, one place. It's the first mark the app has had that isn't a stock icon, and it still reads at 16 pixels.",
      "The app had TWO logos and neither of us noticed: a house in the browser tab and a wallet on the sign-in screen. Now there's one, everywhere — tab, home screen, app icon, and the cold-launch screen, which had been using the character \"▣\" as a stand-in.",
      "The sign-in screen is rebuilt around it — the mark at size over a slow drifting aurora, glass over the light instead of a flat card, and the whole thing arriving in sequence. All of it turns off if your phone is set to reduce motion.",
      "It also used to say it was for \"your shared finances\", which stopped being true the day Health shipped.",
    ],
  },
  {
    version: "2026.09.11b",
    date: "September 11, 2026",
    notes: [
      "Finance got the same treatment as Health, but a much lighter touch — Home passed every check it was put through, so it wasn't touched. The changes are in the places that actually failed.",
      "The \"where every dollar goes\" bar wasn't reading your numbers. Its three widths were fixed values that happened to match the demo data, so the picture and the four figures printed under it disagreed for every real month. It's computed now.",
      "Misc and Gas were nearly the same colour — close enough that colour-blind readers can't separate them at all, and hard even with full colour vision. They're the 3rd and 4th biggest categories and they sit one row apart on the budget chart. Misc moved.",
      "The Forecast equation had invisible operators. The minus and equals signs were painted in the hairline-border colour, so \"income − bills − spending = surplus\" showed up as four unexplained numbers.",
      "The Home screen said your debt twice — the big number at the top and the tile right below it were the same two facts. That tile now shows when the debt is gone and what leaves on payday, which weren't anywhere.",
      "The bottom tabs were only as wide as their own words, with dead space between them. Each one now owns a fifth of the bar.",
      "A pass for readability and thumb-size across every tab: 8 pieces of text that were too faint to meet the standard, and 17 buttons that were too small to hit reliably — including your account initial, which was the least readable thing on the Profile screen.",
    ],
  },
  {
    version: "2026.09.11a",
    date: "September 11, 2026",
    notes: [
      "Health mode has been rebuilt. The short version: one colour used to do every job — it was the hero background, the labels, the buttons, the weight line AND the protein colour, so nothing stood out because everything did.",
      "Now there's one accent, and it only ever means \"you can tap this\". Protein, carbs and fat have their own three colours that never change between themes, and those three were checked with a colour-blindness simulator against the actual screen rather than picked by eye.",
      "Meals and Workouts are a labelled bar at the bottom of the screen instead of two tiny unlabelled icons at the top next to the log-out button. Language, appearance and sign-out moved into one Settings button.",
      "\"Just me\" and \"Together\" say so in words now, instead of being a person icon and a two-person icon.",
      "Fixed: on a phone, \"PROTEIN 111 /130\" was wrapping onto two lines while carbs and fat stayed on one.",
      "Fixed: the week tile said \"0 of 4 on plan\" directly above four squares that looked filled in. A day you logged but came in under target is now a half-filled square, so the picture and the number agree.",
      "The workouts screen had two big buttons of the same width doing different things. There's one now, and tapping a routine anywhere starts it.",
    ],
  },
  {
    version: "2026.09.10d",
    date: "September 10, 2026",
    notes: [
      "The scanner was firing on things that aren't barcodes. It was set to also read ITF, a shipping-carton format with no real start or end pattern — so any set of roughly parallel lines could satisfy it: printed text, a shelf edge, the stripes on the packaging. It now reads only the four codes that are actually product identity on a grocery shelf.",
      "It also now needs three frames IN A ROW to agree, not just three sightings. A run that resets the moment a different number appears is a much stronger claim that the camera is looking at one steady thing.",
      "New: a Copy button on every meal, and Copy day on the whole day. It puts the day on your clipboard as plain text — target, totals, what's left, and every food with its weight and its own macros — so you can paste it straight into a chat and ask about it.",
    ],
  },
  {
    version: "2026.09.10c",
    date: "September 10, 2026",
    notes: [
      "The barcode scanner now uses your phone's own barcode hardware where it has it, instead of decoding in software. On Android that's the difference between a scan that works and one you have to fight.",
      "It won't accept a number until two camera frames agree on it AND the barcode's own built-in checksum passes. A misread doesn't fail loudly — it quietly looks up a different food — so it's worth the extra fifteenth of a second.",
      "There's a flashlight button. Shelves are dark and your phone shades the package it's pointed at.",
      "The camera used to restart itself mid-scan, over and over. That's the real reason a scan sometimes took several tries.",
      "Scans now check USDA's branded-food database too, not just Open Food Facts. On a test of 61 real US grocery products, Open Food Facts had 57 and USDA covered the other 4.",
      "A product with a name but no nutrition data used to come back as a real food with 0 calories and go straight into your day. It now says it doesn't have it — while still handling the things that genuinely ARE zero, like Diet Coke and black coffee.",
      "Every product either of you scans gets remembered, so the second time is instant and neither phone has to ask the internet again.",
      "Typing a barcode by hand tells you if you've fat-fingered a digit, instead of searching for a number that can't exist.",
    ],
  },
  {
    version: "2026.09.10a",
    date: "September 10, 2026",
    notes: [
      "The review list was mostly rows that already had the right category. It only asked because you'd never tapped \"remember this merchant\" on that name — which isn't a question about anything. 98 rows down to 41, and the 41 left are real: almost all of them are \"Sam's Club — pump or aisle?\"",
      "Charges still processing no longer land in the review list. The bank can still reverse them and they'll ask again when they settle, so asking now is asking twice.",
      "Travel and Education existed as categories but nothing could ever put money in them — so the whole Vegas trip and the ASU fee read as \"Misc\". Hotels, airlines, travel plazas and tuition now land where they belong.",
      "\"Remember this merchant\" could learn Misc as the answer — which quietly told the app to stop trying on that merchant forever. Google One, Grok and Southwest each had one. It can't learn Misc any more.",
      "Circle K and QuikTrip had been taught \"dining\", so every fill-up was filed as a meal. Both taught rules are gone; those charges ask once instead of guessing.",
      "A $39 transfer between your own two accounts was counted as income while it was processing — the same dollars twice for a day.",
      "When a labelling rule improves, it now goes back and fixes charges already in your ledger instead of only helping future ones.",
    ],
  },
  {
    version: "2026.09.08a",
    date: "September 8, 2026",
    notes: [
      "Your budget was ignoring anything the bank hadn't finished processing — $1,005 of it this cycle. Dining showed $111 of $125 when it was really $432. Pending charges count now, and each bar says how much of it is still settling.",
      "Money coming IN never showed up until the bank finished settling it — so a Zelle someone sends you back is invisible for a day or two, and the app tells you you're still owed it. Pending deposits show now.",
      "The money you sent your mom and got back the same day was counted as spending AND as income. It's a round trip now — both sides cancel.",
      "Vegas and the ASU fee were blowing your Misc line to 255%. A booked trip isn't week-to-week spending, so they sit outside the budget like the car does — still real money, still off what can go at the card.",
      "The app stops asking to remember Sam's Club. One rule can't be right for a shop with a pump and an aisle, and a $130 grocery run was being filed as gas.",
      "The $1,100 insurance check is in the forecast, dated the 30th — if it lands sooner that's upside.",
    ],
  },
  {
    version: "2026.08.25a",
    date: "August 25, 2026",
    notes: [
      "September's rent was showing as PAID. A $6 charge at the parking garage matched the rent bill, because the garage and the landlord share a name — so September read $1,732 lighter than it is, going into the tightest month of the year. September now says what it costs: $2,979.70, low point $325 on the 3rd.",
      "Then it hid the evidence. When a bill got paid twice in a month, the second payment was thrown away instead of recorded — $108.27 of real spending was missing from the ledger, including a $93.03 Verizon bill. Those charges are back and it can't happen again.",
      "Seven merchant rules you'd taught the app could never fire — including the one for that parking garage, which would have stopped all of this. They work now.",
      "Tap any charge that's marking a bill paid and you can see which bill, what it costs, and put it back if it's wrong.",
    ],
  },
  {
    version: "2026.08.18a",
    date: "August 18, 2026",
    notes: [
      "Home was showing about $1,000 less available than you actually had, every month — it counted bills that hadn't started yet. Bills and Forecast were right all along.",
      "Closed a security hole that could have let someone outside the household delete your data.",
      "Your phone stops reminding you about bills that aren't due, and rent finally gets its day-before warning.",
      "New: \"Does this add up?\" in Profile — the app checks its own numbers and tells you if they disagree.",
    ],
  },
  {
    version: "2026.08.17a",
    date: "August 17, 2026",
    notes: [
      "New Car category, and it doesn't count against your budget. The down payment and the inspection landed in your spending lines when they synced, which made August look like a blown month over a decision you'd already made. Buying the car isn't the same kind of spending as buying groceries, so it now sits outside the envelope — still visible, still real money, still coming off what can go at the card.",
      "Gas stays where it was. Filling the tank is ongoing spending and it should still count every cycle — the new category is for owning the car, not driving it: the down payment, the inspection, registration, repairs.",
      "You assign it by hand on purpose. The app won't guess a charge is a car cost, because if it did, every oil change would quietly slip out of your budget.",
    ],
  },
  {
    version: "2026.08.16b",
    date: "August 16, 2026",
    notes: [
      "The Update button actually updates now. It could quietly fail two different ways — the new version never took over, or it took over and the page still loaded the old one from cache — and both looked the same from your side: a flicker and nothing changed. It now clears the cache and re-registers as a guaranteed fallback, so tapping it always lands you on the new version.",
      "It also tells you it's working. The button spins and says \"Updating…\" instead of sitting there looking ignored for three seconds.",
      "Electric reads $100 instead of $83 — it was averaging old bills because August's $132 hadn't synced from the bank yet.",
    ],
  },
  {
    version: "2026.08.16a",
    date: "August 16, 2026",
    notes: [
      "The Civic is in the app. The car payment ($232.67, first one Sept 30) and the rewritten insurance are both bills now, each with its own start date — so they stay out of August and show up on their own when they begin.",
      "Forecast is down to the two dials you actually decide each cycle: what you spend, and what goes at the card. The car payment came off the dials because it's a real bill now, not a what-if.",
      "Insurance is modelled the way it's actually billed — three installments finishing the current term, nothing in December and January, then the new rate from February. The empty months are real, not a mistake.",
      "Verizon reads $93 instead of $130. The app was averaging in a catch-up payment that covered two months, so you can now tell it what a bill actually is.",
    ],
  },
  {
    version: "2026.08.15b",
    date: "August 15, 2026",
    notes: [
      "New Forecast tab. It runs your bills forward twelve months instead of showing one, so you can see that support payments restart in November, the dental plan ends in January, and two months a year carry a third paycheck. Tap any month to see the bills behind it.",
      "Three dials on it: how much goes at the card, a car payment you don't have yet, and your spending per cycle. Drag them and every month re-runs. It also pays the card down as it walks forward, so the month the balance hits zero is the month its payment disappears and your surplus jumps. Nothing you drag is saved — they're what-ifs.",
      "Bills can now have a start and end date. That's how a payment paused until November turns itself back on with nobody remembering, and how a dental plan with six payments left knows to stop. It replaces switching a bill off and leaving a note.",
      "You can tell the app what a variable bill actually is. Verizon was projecting $130 because it was averaging in a $209 catch-up payment that covered two months. Now a bill you've actually read beats the estimate.",
    ],
  },
  {
    version: "2026.08.15a",
    date: "August 15, 2026",
    notes: [
      "Xinyan's paycheck now lands on the days it actually lands. The app had her on the 15th and 29th; she's really paid every 14 days — Aug 7, Aug 21, Sep 4 — so every forecast was off by up to six days. It also now shows the months that carry a THIRD paycheck (October has one). Your budget still plans on two checks a month on purpose, so the extra one shows up as upside instead of getting spent in advance.",
      "Two charges that never happened are off your books. The car insurance and one Cherry payment were each counted twice — once as the real bank charge, once as a manual \"already paid\" note on top of it. That was $791.14 of spending that never left your account. The real bank charge now marks the bill paid on its own, so it can't happen again.",
      "Rent reads $1,732.16 instead of $1,715 — the actual amount for the last two months.",
      "Verizon moved to the 24th, Claude Max is switched off, payments to your mom are paused through October, and the ALEKS math subscription is tracked at $21.57.",
    ],
  },
  {
    version: "2026.08.08b",
    date: "August 8, 2026",
    notes: [
      "Tapping a budget category now shows the same period the bar is measuring. Dining read \"$80\" on the summary but \"$44.13 of $250\" when you opened it — the bar was grading your pay cycle while the list underneath was still on the calendar month, and showing the monthly target instead of the per-cycle one.",
    ],
  },
  {
    version: "2026.08.08a",
    date: "August 8, 2026",
    notes: [
      "Activity now opens on THIS CYCLE, not the calendar month. A purchase on the 31st counts toward the current cycle’s budget but used to file under last month — so the dining total included charges you couldn’t find in the list. Now the list matches the number.",
      "Insights shows the pay cycle it’s grading: the dates, the days left, and which day of the cycle you’re on. It used to just say \"June\".",
      "Bills shows the cycle dates, days left, and how much is still due before your next check lands. The bill list itself stays monthly — rent really is due on the 1st.",
    ],
  },
  {
    version: "2026.08.06a",
    date: "August 6, 2026",
    notes: [
      "Notifications are fixed. Both phones had quietly fallen off the notification list — the switch still read On, but nothing could actually be delivered. The app now re-registers your phone every time you open it, so it can't silently drop off again.",
      "Bill reminders stop nagging about bills that aren't due. The car insurance was going to remind you every month instead of every six, and the paid-off card was still asking for its $35 minimum.",
      "A store that sells both gas and groceries now always asks which one it was, even if you've answered for that store before — one answer can't be right for both the pump and the aisles.",
    ],
  },
  {
    version: "2026.08.05b",
    date: "August 5, 2026",
    notes: [
      "The budget now runs on your PAY CYCLE instead of the calendar month. It resets on payday — the 15th and the last day — because that's when money actually arrives, and rent hits the 1st.",
      "Home shows which cycle you're in and how far through it, so you can see you're at 51% spent with 8 days left instead of finding out at month end.",
      "Each line is now a per-cycle allowance: $800 total, groceries $300, household $175, dining $125, gas $100, misc $63, pets $38.",
      "Bills stay monthly — rent really is due on the 1st.",
    ],
  },
  {
    version: "2026.08.05a",
    date: "August 5, 2026",
    notes: [
      "Gas at Sam's Club now lands in the gas line and groceries at Sam's Club land in groceries. Your bank labels which pump-vs-store a charge was, and the app was throwing that label away — it had put $143 of July groceries into gas, making gas read $402 instead of $259.",
      "When a store sells both fuel and food and the bank doesn't say which, the app now asks you instead of quietly guessing.",
      "Tap any transaction to see exactly what the bank wrote — handy when a category looks wrong.",
      "Your dental plan and the two new Affirm plans are tracked now, and the card minimum is corrected to $134.",
    ],
  },
  {
    version: "2026.07.28a",
    date: "July 28, 2026",
    notes: [
      "Monthly budget re-based from $1,250 to $1,600 — the old number was never once hit in five months, so every month read as a failure. Each line is now set from what you actually spend: groceries $600, household $350, dining $250, gas $200, misc $125, pets $75.",
      "Dining now covers coffee and boba explicitly, and Misc covers business costs — the Knotted Studios filings were landing there anyway.",
      "Your dental plan is tracked: Cherry, $1,062 at 0%, $151.72 on the 24th through January.",
      "Claude Max now settles as a bill instead of eating $108 of your variable budget every month.",
    ],
  },
  {
    version: "2026.07.15d",
    date: "July 15, 2026",
    notes: [
      "Pay off a card and its monthly payment disappears from your bills on its own — no cleanup. Charge the card again and it comes back.",
    ],
  },
  {
    version: "2026.07.15c",
    date: "July 15, 2026",
    notes: [
      "Electronics no longer counts against your $1,250 — it sits outside the budget the way you set it up, and still comes off what's available for debt.",
      "New \"Misc / uncategorized\" line ($50) catches purchases from merchants the app has never seen, so your budget lines finally add up to your budget total. Gas moves $250 → $200 to make room (you're running ~$95/mo since the Sam's Club card).",
      "Fixing a merchant's category now also fixes the older purchases it got wrong — anything you set by hand is left alone.",
    ],
  },
  {
    version: "2026.07.15b",
    date: "July 15, 2026",
    notes: [
      "New \"Interest + Fees\" category — card interest and late fees have their own line now instead of hiding in Other. You've paid $465 to carry debt since March.",
      "It stays out of your $1,250 budget on purpose: it isn't spending you chose, and it's already counted inside the card balance your debt total reads from.",
    ],
  },
  {
    version: "2026.07.15a",
    date: "July 15, 2026",
    notes: [
      "Yearly and 6-month bills now land only in the month they're actually due — your Sam's Club membership no longer shows up as a bill every single month.",
      "Xinyan's car insurance is tracked now: $639.42 every 6 months, due Aug 1 and again Feb 1.",
      "Fixed a hole where some purchases didn't count toward your budget at all — anything you buy now lands on a budget line, so a mislabel can shift a category but can never make money disappear.",
      "Retired the Subscriptions budget line — every live subscription is already a bill, so its $50 moved to Household + Hygiene (now $250). Your monthly total is still $1,250.",
      "Xinyan's card now shows its real 27.49% interest rate instead of looking free.",
    ],
  },
  {
    version: "2026.07.04c",
    date: "July 4, 2026",
    notes: [
      "Health has a whole new look — a cleaner layout led by a calories-left hero with a colored protein / carbs / fat counter, plus glanceable This-week and Weight tiles you tap to expand.",
      "Pick your Health style — tap the palette icon up top for Original, Instrument, or Bold. It's saved per device, so you and Xinyan can each choose your own.",
      "The new look is consistent everywhere — meals, workouts, Together, and every pop-up.",
      "Tidier header — the Meal/Workout and Just-me/Together switches are compact icons now, and saved meals collapse to one line so long names don't crowd the screen.",
    ],
  },
  {
    version: "2026.07.04b",
    date: "July 4, 2026",
    notes: [
      "Health has a fresh look — a cleaner layout led by a calories-left hero with a colored protein / carbs / fat counter, and consistent styling on every screen (meals, workouts, and all the pop-ups).",
      "Choose your Health style — tap the palette icon up top to pick Original, Instrument, or Bold. It's saved per device, so you and Xinyan can each pick your own.",
      "Fixed weekly adherence — a week with only a day or two logged no longer reads as nearly 100%; days you didn't log now count against that week.",
    ],
  },
  {
    version: "2026.07.04a",
    date: "July 4, 2026",
    notes: [
      "Saved meals keep their name when you add them to a day — no more \"Meal 1, Meal 2, Meal 3\".",
      "Tap a saved meal to edit it in place — rename it or change its ingredients — without logging it and re-bookmarking.",
      "Meal cards now show calories and each macro (P / C / F) in its own color, so the breakdown reads at a glance.",
      "Plan adherence is now weekly: a fresh \"this week\" that resets every Monday, with a recent-weeks trend below it.",
      "New \"Electronics\" category for one-off tech buys (monitors, etc.) — it sits outside the monthly budget but still counts against debt.",
    ],
  },
  {
    version: "2026.07.01b",
    date: "July 1, 2026",
    notes: [
      "Bills now show when you actually paid them — pay early and it still lands on the right bill, on its due date.",
      "Bills sheet: a Paid and an Unpaid · posting list you expand, plus a flippable month calendar.",
      "Activity: flip back through previous months, not just this one.",
      "Meal builder decluttered — saved meals and each meal's ingredients collapse into dropdowns, the daily macro counter scrolls instead of covering the screen, and the keyboard no longer pops up on its own.",
      "Preview a saved meal before adding it, and save a meal to your library without logging it to today.",
      "Set your own daily calorie + macro targets.",
      "Together: see what each of you ate today, and split each ingredient of a shared meal individually (in 10% steps) instead of a flat 50/50.",
      "Edit or delete a shared meal after logging it — in case a split came out wrong.",
      "Notifications now arrive right away, even with the app closed (no more waiting until you open it).",
      "This 'What's new' card + a clearer, distinct update button, and the Activity + button pinned to the bottom so it stops covering the list.",
    ],
  },
];

export const APP_VERSION = CHANGELOG[0].version;
