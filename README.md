# Telan

A daily dose companion for people on tuberculosis treatment, and for the treatment supporter who stands beside them.

Live demo: https://gianneangely.github.io/telan/

![Ayu's pill pack, day 34 of 168](docs/patient.png)

![The treatment supporter's table, with the packs that need attention lifted to the front](docs/supporter.png)

*Telan* is the Indonesian word for "swallow". In Indonesia a treatment supporter is called a PMO, *Pengawas Menelan Obat*.

## The problem

About 10.6 million people fell ill with TB in 2025 and 1.13 million died. Indonesia carries about 10% of the world's cases, second only to India [1][2]. TB is curable, but the medicine must be taken every day for four to six months, and stopping early can make the bacteria resistant [1].

WHO guidance relies on a treatment supporter who sees the patient daily and passes concerns to the clinician. Video-supported treatment makes this possible from a distance [3]. Telan is a small, offline-ready take on that idea that uses a photo instead of a video.

## How it works

The interface is a pill pack, drawn in 3D on one table. A dose that was taken leaves torn foil. A dose nobody confirmed is a pill still sitting in the pack.

**Patient**

- Holds today's pill or uses the button, photographs the pills in the hand, swallows them, and watches today's pill leave the pack. Undo puts it back
- Reports a symptom in two taps and gets wording taken from published patient leaflets
- Adds a daily alarm to the phone's own calendar. It only says "Daily reminder", because stigma can keep people from finishing treatment [6]

**Treatment supporter**

- Sees everybody's current pack on the table, with the people who need attention lifted to the front: urgent symptom first, then two or more missed days in a row
- Opens one person to see all 168 days, recent photos, symptom reports and contacts
- Logs a call, a visit or a clinic trip, or sends a nudge

One switch moves between the two sides. Two windows in the same browser stay in step.

### Without 3D

Devices without WebGL 2, or too slow for it, get a plain design with the same features. Add `?simple` to the address to see it. On wide screens it shows both sides at once. The 3D scene also follows the reduced motion setting. Every day of every pack is in the page as text, and everything works from the keyboard.

## No real patient data

All eight patients are invented and dated relative to today. There is no server, no account and no analytics. Records stay in the browser's local storage. Photos are shrunk on the device, which also removes their metadata, including any GPS position.

This also means that both sides run on one device. A real service would need a backend, patient consent, encryption and a clinic partner. None of that exists here.

## Safety

Telan records and reminds. It gives no medical advice, and does not diagnose or change treatment. Urgent symptoms always lead to "contact your clinic right away". A photo shows the pills, not the swallow, and the supporter board says so.

The 168-day plan (six packs of 28) is a sample of the common six-month course. Real plans come from a clinic. Telan has not been tested with patients or health workers.

## Run it

Needs Node.js 22 or newer.

```bash
npm install
npm run dev
npm test
npm run build
```

| File | Role |
|---|---|
| `src/plan.ts` | Dose rules, status rules and the calendar file. No browser code |
| `src/plan.test.ts` | Tests for those rules |
| `src/symptoms.ts` | Symptom wording with its source |
| `src/store.ts` | Sample data and local storage |
| `src/PatientView.tsx`, `src/SupporterView.tsx` | The two sides |
| `src/scene.ts`, `src/Table.tsx` | The 3D packs, fitted into the page layout and loaded on demand |
| `src/Pill.tsx` | The pill pack of the plain design, and the text version of each pack |

## Built with

React, three.js, TypeScript, Vite, Vitest, GitHub Pages. Typefaces: Bricolage Grotesque and Atkinson Hyperlegible Next, through Fontsource. The 3D packs, textures, icons and pill graphics were made in code for this project.

## Sources

1. [WHO fact sheet, Tuberculosis, 12 November 2026](https://www.who.int/news-room/fact-sheets/detail/tuberculosis)
2. [WHO, Global tuberculosis report 2026](https://www.who.int/teams/global-programme-on-tuberculosis-and-lung-health/tb-reports/global-tuberculosis-report-2026)
3. [WHO operational handbook on tuberculosis, Module 4: drug-susceptible TB treatment](https://iris.who.int/server/api/core/bitstreams/6726d650-9a19-46b4-8dbb-3ea8108f60fe/content)
4. [WHO-recommended patient information, isoniazid/rifampicin tablets, September 2025](https://extranet.who.int/prequal/key-resources/documents/tb085-75mg150mg-tablet-who-recommended-text-pil) (symptom wording)
5. [University Hospitals Dorset NHS, Tuberculosis and your treatment](https://www.uhd.nhs.uk/uploads/about/docs/our_publications/patient_information_leaflets/respiratory/Tuberculosis-and-your-treatment.pdf) (vision symptoms)
6. [WHO TB Knowledge Sharing Platform, Social support in TB management](https://tbksp.who.int/en/node/2315)
