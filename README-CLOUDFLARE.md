# JLJ website — Cloudflare Pages migration

This branch prepares the existing JLJ static website for Cloudflare Pages.

## Build settings
- Framework preset: None
- Build command: leave empty
- Build output directory: /
- Root directory: /

## Current state
The site is a static brand preview with Home, Menu, Franchise, JLJ Connect, Account and a draft Privacy page. The menu and franchise content are informational. Account creation, private messaging, uploads, payments, contributor wallets, payouts and admin workflows are NOT implemented or live.

## Before any public launch
1. Review the site on mobile and desktop.
2. Replace preview-only labels and draft legal copy only after the relevant services and policies are actually ready.
3. Add a secure backend for accounts, enquiry storage, private messaging and admin review.
4. Keep payments and payouts disabled until an adult/guardian has completed merchant and legal verification with a supported provider.
5. Do not collect Aadhaar, PAN, bank details, passwords, OTPs or UPI PINs through this static site.

## PWA
The existing manifest and service worker provide a basic installable-web-app scaffold. Verify icons, offline behavior and install prompts on the deployed HTTPS domain before describing it as installable.
