# CRAFTD: FigJam notes

## 1. THE PROBLEM

- **Who:** Nigerians who need a skilled service, and the providers who offer one.
- **Problem:** Finding a trusted provider nearby and agreeing a job is slow and informal.
- **Solution:** One app to browse gigs, send a booking request, then chat.

## 2. HOME SCREEN

**Home** · `app/home.tsx`

- **Designed:** Greeting, two stat cards and five quick actions on one dark screen.
- **Why:** Every main task is one tap away, for clients and providers.
- **Decision:** Stats show jobs done and reviews, never earnings. Denied location opens manual entry.

Caption: Home puts every task one tap away.

## 3. GIG BROWSING

**Gig list** · `app/gigs.tsx` (categories: `app/categories.tsx`)

- **Designed:** Gig cards with photo, title, provider name and star rating.
- **Why:** Users judge trust at a glance before opening a profile.
- **Decision:** Cards open the provider profile. Providers are capped at three gigs (`app/add-skill.tsx`).

Caption: Browsing gigs inside one category.

## 4. BOOKING FLOW

**Booking** · `app/booking/[gigId].tsx` (entered from `app/gig/[id].tsx`)

- **Designed:** A short request form: proposed date and an optional message.
- **Why:** Two fields keep sending a request quick.
- **Decision:** Price is labelled negotiable. The date is typed as text, with no picker.

Caption: A booking request in two fields.

## 5. CHAT

**Conversation** · `app/conversation/[id].tsx`

- **Designed:** Message bubbles with timestamps, read ticks and a profile link in the header.
- **Why:** Both sides confirm details and see when messages are read.
- **Decision:** Chat unlocks only after the provider accepts. Earlier attempts show "Can't message yet".

Caption: Chat opens once a booking is accepted.

## Screens to screenshot

1. Home: stats loaded, unread badge on the messages icon.
2. Home: "Set your location" modal (deny the location permission).
3. Browse Categories: the full grid.
4. Gig list: one category with several rated gigs.
5. Gig detail: "Book This Gig" button visible.
6. Booking: date and message filled in.
7. My Bookings: an accepted booking showing the Message button.
8. Conversation: sent and received bubbles with read ticks.
9. Add skill: "You've reached your skill limit" banner.

## Design system

- **Colours:** `#1C1C1E` background, `#2C2C2E` cards, `#F5A623` amber accent, `#FAF7F2` cream text and light screens, `#999` muted text, `#E74C3C` red.
- **Fonts:** system default (no custom font set); weights 500 to 800.
