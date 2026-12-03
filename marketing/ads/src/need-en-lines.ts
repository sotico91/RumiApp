// Narration of the English need reels built on src/NeedEn.tsx (one line per scene, in order).
// voice/need-en.ts speaks them into public/voice/<id>/<n>.mp3. `drip` is the line whose
// sentences pop cards one by one (one item per sentence). Numbers in words for the voice.
// Amounts on screen and in the lines must agree; Rumi's answers copy the app's English text.
export const NEED_EN: Record<string, { lines: string[]; drip?: number; voice?: string }> = {
  // "It's just $5": small spends that add up. $310 a month × 12 = $3,720 a year.
  'small-en': {
    drip: 1,
    lines: [
      'It’s just five dollars. That’s nothing, right?',
      'Coffee. A snack. A soda. A delivery fee. An app you forgot to cancel. Another coffee.',
      'Five dollars here, three dollars there. By the end of the month, that’s three hundred ten dollars.',
      'And in a year? Over three thousand seven hundred dollars. A whole vacation, gone in little pieces.',
      'Small spends aren’t small. They’re just invisible.',
      'I’ll make them visible!',
      'Log every little spend in seconds.',
      'I add up your small spends, so you see exactly where they go.',
      'Ask me, and I’ll tell you which ones cost you the most.',
      'Rumi. Free on the App Store and Google Play. No bank link.',
    ],
  },
  // "The card that never goes down": $3,200 at about 22% a year (1.83% a month), $95 minimum.
  // Six months: $570 paid, about $2,970 still owed. At the minimum: ~53 months, ~$1,800 interest.
  // With $50 extra ($145): ~29 months (24 sooner), ~$900 less interest.
  'card-en': {
    lines: [
      'You pay your credit card every month. So why does the balance never go down?',
      'You owe three thousand two hundred dollars. You pay the minimum, ninety-five. But interest adds fifty-eight.',
      'Month after month, it barely moves. Six months and five hundred seventy dollars later, you still owe almost three thousand.',
      'At the minimum, it takes over four years, and about eighteen hundred dollars in interest.',
      'It’s not that you don’t pay. You just can’t see the way out.',
      'Let me show you the way out!',
      'I tell you the day you’ll be debt-free.',
      'Add fifty dollars a month, and you’re out two years sooner, with about nine hundred dollars less in interest.',
      'And I remind you the day before every payment, so you’re never late.',
      'Rumi. Free on the App Store and Google Play. No bank link.',
    ],
  },
  // "Forgot a bill again?": rent due on the 1st, paid on the 6th, $75 late fee; four times a year = $300.
  'bills-en': {
    lines: [
      'Forgot a bill again?',
      'Rent was due on the first. You paid it on the sixth.',
      'Late fee: seventy-five dollars. For money you already had.',
      'Four times a year, and that’s three hundred dollars, for nothing.',
      'The money was there. The reminder wasn’t.',
      'I never forget!',
      'I notice what you pay every month, and suggest a reminder for each one.',
      'The day before, I remind you, with the usual amount.',
      'And if you already paid, I stay quiet.',
      'Rumi. Free on the App Store and Google Play. No bank link.',
    ],
  },
  // "January broke": December with no limits, then a $2,100 card bill.
  'january-en': {
    drip: 1,
    lines: [
      'December. Gifts, parties, a trip home. It’s the holidays!',
      'Gifts. Dinner out. Flights. Decorations. The ugly sweater party.',
      'Then January comes, with a two thousand one hundred dollar card bill.',
      'The holidays aren’t the problem. Spending with no limit is.',
      'Let’s plan it!',
      'Put a monthly limit on gifts, going out and travel.',
      'And ask me how you’re doing. I warn you before you go over.',
      'Rumi. Free on the App Store and Google Play. No bank link.',
    ],
  },
  // "Saving for something?": a year of saving on and off, $340 of a $2,000 trip.
  // ($2,000 − $340) / 10 months ≈ $166 a month, by September 2027.
  'goal-en': {
    drip: 1,
    lines: [
      'You’ve been saving for a trip for a whole year.',
      'Some months, a hundred. Some months, nothing. Some months, you take it back.',
      'A year later: three hundred forty dollars. The trip costs two thousand.',
      'It’s not that you can’t save. You just don’t have a plan.',
      'Let’s make a plan!',
      'Tell me what it’s for, how much, and by when.',
      'I tell you exactly how much to put in each month.',
      'Then watch it grow, until you get there.',
      'Rumi. Free on the App Store and Google Play. No bank link.',
    ],
  },
  // "Black Friday": a $720 cart with $640 free this month (bills still to come already out).
  // TV $499 → $141 left; the whole cart is $80 more than what is free. Male narrator (owner's pick).
  'bf-en': {
    voice: 'en-US-BrianNeural',
    drip: 1,
    lines: [
      'Black Friday. Everything is half off!',
      'A TV. Headphones. Sneakers. A jacket.',
      'Your cart: seven hundred twenty dollars. And payday is still two weeks away.',
      'A deal isn’t a deal if it leaves you short.',
      'Ask me first!',
      'Before you buy, ask Rumi. It checks the bills you still have to pay, and tells you what’s left.',
      'The whole cart? That’s eighty dollars more than you have free. Now you know, before you pay.',
      'Rumi. On the App Store and Google Play. No bank link.',
    ],
  },
  // "Where is my money, actually?": checking, savings, Venmo, cash; a $100 move to savings that
  // other apps count as spending. Rumi: moving isn't spending; ask.payFromUsual answers which pays.
  'transfer-en': {
    voice: 'en-US-BrianNeural',
    drip: 1,
    lines: [
      'You have money. But where is it, exactly?',
      'Checking. Savings. Venmo. Cash in your wallet.',
      'You move a hundred dollars to savings, and your budget counts it as spending.',
      'Now the numbers are wrong, and you stop trusting them.',
      'Moving money isn’t spending. Your app should know that.',
      'I know the difference!',
      'Move money between accounts in one tap. It’s not a spend, and it’s not income.',
      'Your total stays the same. You just see where every dollar is.',
      'Ask me which account can pay a bill, and I’ll tell you.',
      'Rumi. On the App Store and Google Play. No bank link.',
    ],
  },
  // "Gave up on your budget app?": typing every spend kills the habit by day four.
  // Rumi: dictate it (voice.example / voice.heard), it fills amount, category, account and date.
  'voice-en': {
    voice: 'en-US-BrianNeural',
    drip: 1,
    lines: [
      'You downloaded a budget app. You used it for three days.',
      'Type the amount. Pick a category. Choose the account. Every. Single. Time.',
      'By day four, you stop. And a budget with missing spends is useless.',
      'Budgeting doesn’t fail. Logging does.',
      'Just tell me!',
      'Tap the mic and say it. Twenty dollars on lunch, cash.',
      'I fill in the amount, the category, the account and the date. You just check it.',
      'Got paid? Moved money? Say that too.',
      'Rumi. On the App Store and Google Play. No bank link.',
    ],
  },
  // "Still budgeting in a spreadsheet?": an hour every Sunday = 52 hours a year.
  // Rumi: log on the phone, monthly totals by category, Export to Excel (Pro, excel.rowHintPro).
  'sheet-en': {
    voice: 'en-US-BrianNeural',
    drip: 1,
    lines: [
      'Still tracking your money in a spreadsheet?',
      'Find the receipt. Find the row. Fix the formula. Fix it again.',
      'An hour every Sunday. That’s fifty-two hours a year, just typing.',
      'You don’t need a spreadsheet. You need the numbers.',
      'I’ll make the spreadsheet!',
      'Log a spend on your phone, in seconds.',
      'I add up every month for you, by category.',
      'And when you want the file, export it to Excel. A summary sheet, and one sheet per month.',
      'Rumi. On the App Store and Google Play. No bank link.',
    ],
  },
  // "Can I afford to fly home for Christmas?": flight $450 + gifts $200 + dinner $80 = $730;
  // $900 free this month (bills already out) → $170 left (search.answerAffordRoom). Rent on the 1st.
  'home-en': {
    voice: 'en-US-BrianNeural',
    drip: 1,
    lines: [
      'Can I afford to fly home for Christmas?',
      'The flight. Gifts for everyone. Christmas dinner.',
      'Seven hundred thirty dollars. And rent is due on the first.',
      'Going home should feel good. Not like a gamble.',
      'Ask me!',
      'I check the bills you still have to pay this month. After the trip, you’d still have one hundred seventy dollars.',
      'Then give the trip a limit, and I’ll tell you how it’s going.',
      'Rumi. On the App Store and Google Play. No bank link.',
    ],
  },
  // "Sending money home?": rent, phone, groceries and $300 for family; $520 free → $220 left
  // (search.answerAffordRoom); a monthly reminder with the usual amount (reminder.pushBodyAmount).
  'family-en': {
    voice: 'en-US-BrianNeural',
    drip: 1,
    lines: [
      'You send money home every month. And every month, you’re not sure you can.',
      'Rent. The phone. Groceries. And three hundred dollars for your family.',
      'You send it first, and hope the rest is enough.',
      'Helping your family is a promise. It needs a plan.',
      'Let’s plan it!',
      'Ask me before you send it. I count the bills still to come, and tell you what’s left.',
      'Every month, I remind you, with the usual amount.',
      'So you take care of them, and of you.',
      'Rumi. On the App Store and Google Play. No bank link.',
    ],
  },
};
