<div align="center">

# AI Literacy Digital Twin

### A case-based AI literacy platform with personal and campus digital twins

**SDÜ Yapay Zeka Okuryazarlığı: Kampüs İkizi Platformu**<br>
Developed for the Artificial Intelligence Application and Research Center (AIARC / YAZEM), Süleyman Demirel University, Isparta, Türkiye

[![Developed for SDÜ AIARC / YAZEM](https://img.shields.io/badge/Developed%20for-SD%C3%9C%20AIARC%20%2F%20YAZEM-B5121B)](#acknowledgments)
[![License: source-available, view only](https://img.shields.io/badge/License-Source--available%2C%20view%20only-555555)](LICENSE)
[![Interface: Turkish and English](https://img.shields.io/badge/Interface-Turkish%20%C2%B7%20English-1F5F8B)](#overview)
[![Paper: ISAS 2026](https://img.shields.io/badge/Paper-ISAS%202026-5C4B8A)](#paper)
<br>
[![Python 3.12](https://img.shields.io/badge/Python-3.12-3776AB?logo=python&logoColor=white)](https://www.python.org)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.141-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![PostgreSQL 16](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white)](https://www.postgresql.org)
[![React 18](https://img.shields.io/badge/React-18.3-61DAFB?logo=react&logoColor=black)](https://react.dev)

**First version: October 2026. Last update: December 2026.**

**Prof. Dr. Utku Köse**<br>
Department of Computer Engineering, Süleyman Demirel University, Isparta, Türkiye<br>
Founding Director, Artificial Intelligence Application and Research Center (AIARC / YAZEM), Süleyman Demirel University<br>
University of North Dakota, Grand Forks, USA · Universidad Panamericana, Mexico City, Mexico · Vel Tech University, Chennai, India<br>
IEEE Senior Member · ACM Professional Member

[![ORCID](https://img.shields.io/badge/ORCID-0000--0002--9652--6415-A6CE39?logo=orcid&logoColor=white)](https://orcid.org/0000-0002-9652-6415)
[![Web](https://img.shields.io/badge/Web-utkukose.com-1F5F8B)](https://www.utkukose.com)
[![GitHub](https://img.shields.io/badge/GitHub-utkukose-181717?logo=github)](https://github.com/utkukose)

**Enes Şenol**<br>
Research Developer · Undergraduate Student, Süleyman Demirel University, Isparta, Türkiye

[![LinkedIn](https://img.shields.io/badge/LinkedIn-Enes%20%C5%9Eenol-0A66C2)](https://www.linkedin.com/in/enes-senol-aa652b242/)

**[English](#english) · [Türkçe](#turkce)**

</div>

---

<a id="english"></a>

# English

<p align="center">
<img src="docs/screenshots/en/twin-rose.webp" width="900" alt="The My twin screen: a rose chart of the seven areas of AI literacy, each petal with a pale halo for the uncertainty of its estimate"><br>
<sub>The My twin screen. Each petal of the rose is one of the seven areas of AI literacy, and its pale halo shows how certain the twin is of the estimate. The user's avatar and level sit at the center.</sub>
</p>

## Overview

AI Literacy Digital Twin is a web platform that measures and develops the AI literacy of a university campus through realistic cases. It was developed for the Artificial Intelligence Application and Research Center (AIARC / YAZEM) of Süleyman Demirel University (SDÜ) in Isparta, Türkiye, and it addresses students, academic staff and administrative staff alike. The interface is available in Turkish and in English.

Users solve cases drawn from everyday and working life on campus, such as checking a reference list written by a chat model, deciding what may be shared with an AI tool or recognizing a cloned voice. Every answer updates the user's digital twin, a model that estimates the user's competence in seven areas of AI literacy together with the uncertainty of each estimate. Before each step, the twin predicts the chance of a correct answer and seals this prediction with a cryptographic hash, so that anyone can verify afterwards that the prediction was made before the answer. The twin then chooses the next case from what it has learned. The users' twins together form a campus twin, which shows on a live campus map where the campus stands in each area without exposing any individual.

No generative AI runs inside the platform. Every outcome, score and recommendation is computed by explicit rules and formulas that can be traced step by step. This keeps every result explainable, which also matters for the right to object to decisions based solely on automated processing under Article 11 of the Turkish Personal Data Protection Law (KVKK).

## Paper

The paper below introduces the platform's personal and campus digital twins and presents the results of a preliminary evaluation by role and discipline in a synthetic campus. It was presented at ISAS 2026.

> Utku Kose and Enes Senol. *Personal and Campus Digital Twins for AI Literacy: Role and Discipline-Based Preliminary Evaluation in a Synthetic Campus.* 10th International Symposium on Innovative Approaches in Smart Technologies (ISAS 2026), Ankara, Türkiye, December 2026.

Its BibTeX entry is under [Citation](#citation), and the evaluation is summarized under [Evaluation before deployment](#evaluation-before-deployment).

## Screenshots

The screenshots were taken from the platform's demonstration mode, which runs on a separate database filled with synthetic users.

| | |
|---|---|
| <img src="docs/screenshots/en/sign-in.webp" width="430" alt="The sign-in page"><br><sub>Signing in with a six-digit code sent to the university e-mail address. There is no password.</sub> | <img src="docs/screenshots/en/badge.webp" width="430" alt="The badge"><br><sub>The badge: the level, the seven area levels, the rare marks and the medals.</sub> |
| <img src="docs/screenshots/en/cases.webp" width="430" alt="The case list"><br><sub>The case list opens with the case the twin recommends and the reason for it.</sub> | <img src="docs/screenshots/en/step.webp" width="430" alt="A step of a case"><br><sub>A step: the twin's sealed prediction, then the answer and a confidence between 50% and 90%. The case text is blurred here.</sub> |
| <img src="docs/screenshots/en/campus.webp" width="430" alt="The campus map"><br><sub>The campus map under the real sky of Isparta, with participation and the campus twin.</sub> | <img src="docs/screenshots/en/ranking.webp" width="430" alt="The ranking"><br><sub>The optional ranking lists only those who chose to join, by username, and by name only for those who chose that too. It can be narrowed by role and unit.</sub> |
| <img src="docs/screenshots/en/admin.webp" width="430" alt="The administration panel"><br><sub>The administration panel, here adding rare marks and medals with conditions.</sub> | <img src="docs/screenshots/en/how-it-works.webp" width="430" alt="How the platform works"><br><sub>The About page explains the measurement with its formulas and references.</sub> |
| <img src="docs/screenshots/en/contest.webp" width="430" alt="A unit contest"><br><sub>A unit contest: every solve waters the rose garden, the countdown runs and the unit's progress fills toward the goal.</sub> | <img src="docs/screenshots/en/contest-message.webp" width="430" alt="The window shown when a unit reaches the goal"><br><sub>When the goal is reached, a window tells what the scene stands for in real life.</sub> |

## The seven areas and the cases

AI literacy is not a single skill but a combination of different competencies [12, 13]. The platform measures it in seven areas.

| Area | What it covers |
|---|---|
| Task and Prompt Design | Describing the task, the context and the expected output clearly. |
| Verification and Hallucination Detection | Noticing invented facts and sources, and testing a claim against other sources. |
| Citation and Academic Integrity | Citing sources, declaring the use of AI and protecting authorship. |
| Data Privacy | Stopping to think before sharing personal or sensitive data with an AI tool. |
| Manipulation Resistance | Recognizing fake voices and images, and content built to persuade. |
| Institutional Information Security | Using institutional accounts and third-party tools properly, and reporting a security incident. |
| Limits and Bias Awareness | Knowing about bias, the limits of models and the situations where AI should not be used. |

The case bank holds more than 150 cases written in Turkish, 70 of which are also available in English. Each case describes a realistic situation on campus and usually has three steps. A step may ask the user to mark problematic phrases in a text, to decide whether statements or references are true, to rewrite a text so that it follows given rules, to make a reasoned choice or to take a series of decisions. Cases come in several variants in which names and numbers change while the right decision stays the same, and the variant a user sees is set by a number derived from the user's pseudonym. A result and a short explanation follow each step, a solution note closes the case, and the correct answers are revealed to everyone who finished a case once enough people have finished it. The answer key of every step stays on the server, and no part of it reaches the browser before the step is answered.

## The digital twin

A digital twin is a model of a real entity that is updated continuously with the data the entity produces [9]. The twin on this platform models a user's AI literacy. It works in a loop: it predicts and seals, the user answers, it compares and updates, and it chooses what comes next.

Every user has a competence level θ in each area, and every step has a difficulty b. The twin computes the chance of a correct answer from the difference between the two, as the Rasch model of Item Response Theory does [1]:

$$P = \frac{1}{1 + e^{-(\theta - b)}}$$

When an answer arrives, the twin compares the outcome x, a value between 0 and 1 that also credits partly correct answers, with the sealed prediction P. It updates both estimates with the rule of the Elo rating system, which is also widely used in adaptive educational systems [2, 3]:

$$\theta \leftarrow \theta + K\,(x - P), \qquad b \leftarrow b - K_b\,(x - P)$$

The learning rate K is 0.40 for a user's first ten answers in an area and 0.15 afterwards, so the twin learns fast while it knows the user little and carefully once it knows more. The rate for difficulty, K_b = 0.30 · 20 / (20 + n), starts at 0.30 for a new step and halves once the step has been answered 20 times, and difficulty is kept separately for each variant. The uncertainty of an estimate is the error variance V of the Elo estimate. It starts at 1 and is carried from answer to answer as V ← (1 − K w)² V + K² w + η, where w = P(1 − P), and the small term η = 0.008 leaves room for a competence that changes with practice, as in the Glicko system [14]. The rose chart shows θ ± 1.28 √V as a pale halo around each petal, a range meant to contain the true competence four times out of five.

## Confidence, scoring and calibration

In every step except branching decisions, users also state how sure they are of their answer: 50%, 60%, 70%, 80% or 90%. The scale stops short of 100% on purpose, because what is measured is how accurately users weigh their own knowledge. Points follow a proper scoring rule, under which the expected score is highest when users state the confidence they actually hold [4, 6]:

$$\text{points} = v \cdot \left(1 - 4\,(c - s)^2\right)$$

Here v is the value of the step, c is the stated confidence, and s is 1 when the outcome reaches the success threshold of 0.8 and 0 otherwise. An answer given with 50% confidence neither earns nor loses points, while being very sure and wrong costs more than the step is worth. Repeating someone else's answer therefore does not pay.

Calibration is measured with the Brier score, (c − s)², averaged over the last 30 steps [4]. The twin screen sets the user's Brier score beside the twin's own and splits it with Murphy's decomposition into reliability, resolution and uncertainty [5]. For this comparison, the twin's sealed prediction, which is the expected outcome with partial credit, is turned into a chance of full success, q = (k + 20 P) / (n + 20), where n counts the steps of the same kind whose sealed prediction fell into the same tenth on campus and k counts those among them that were fully right. Since 50% is the lowest confidence a user can state and means "I don't know", the mirror that compares confidence with accuracy reads overconfidence only from statements above 50%. The area under the ROC curve (AUROC) shows how well the stated confidence separates right answers from wrong ones, an established measure of metacognitive sensitivity [7]. Points are kept apart from the level and the badge, which depend only on the competence the twin measures.

## Sealed predictions

As each step appears, the twin computes the chance of a correct answer and seals it as SHA-256(attempt : step : P : salt), where P is written to four decimals and the salt is a random string of 32 characters. Before answering, the user sees only the seal. Once the answer is sent, the prediction and the salt are revealed, and the browser computes the seal again and compares the two values. This commitment scheme gives a guarantee similar to preregistration in research, where a hypothesis is recorded before the data are collected [11]. The twin updates itself only from the sealed value.

## Choosing the next case

If the user has asked for an area, the case comes from that area. Otherwise the twin first checks whether an area is due for review. An area answered below the success threshold returns the next day, and successful reviews stretch the interval to three, seven and twenty-one days, following one of the most robust findings of learning research [8]. So that review does not take over every choice, a due area is brought forward only when the number of cases the user has started so far is even, which leaves review at most half of the choices. Otherwise the area set by the administration is chosen unless the user is already strong in it, and failing that, the area the twin knows least about. Within the chosen area, a core case the user has not started comes first, since the three core cases are meant as everyone's starting point. Otherwise the case whose expected outcome P, computed from the mean difficulty of its steps in that area, is closest to 0.65 is recommended, and the case card says why it was chosen.

## Hints and the built-in experiment

When the sealed prediction for a step is below 45%, a strategy hint suited to the kind of step is shown before it. The hint does not give the answer. Whether hints help is tested in a built-in randomized experiment: for every eligible step a coin decides whether the hint is shown, and the decision is stored with the step. For each user, the difference between the mean of x − P on eligible steps with a hint and on those without is computed. The effect is the mean of these differences over users, reported with a 95% confidence interval once at least 20 users have steps of both kinds. Since every user experiences both conditions, the later influence of a hint on the twin falls equally on both. A user whose confidence in an area, in statements above 50%, has stayed clearly above their accuracy also sees a short warning when choosing a confidence of 80% or more.

## The badge

The badge shows a user's progress in four parts. The level (Newcomer, Practiced, Reviewer, Capable and Guide) and the area levels (Basic, Solid and Expert in each of the seven areas) are read from the twin's current estimates, so they follow competence rather than the number of cases solved. A level requires, all at once, a minimum chance of success on a step of average difficulty in enough areas, a number of finished cases and, from the third level on, a good enough calibration. Rare marks reward a way of working, for example sensing ten wrong answers in advance with a low confidence, and medals in the Super, Mega and Ultra groups are added by the administration with conditions or granted by hand. Marks and medals are checked whenever a case is finished and, once earned, are kept. The only exception is an attempt that the administration sets aside for breaking the rules, which takes back only what that attempt earned.

A level, an area level, a mark or a medal reached at the end of a case is celebrated on that screen, and a mark, medal or contest badge given while the person was away is celebrated the next time they open the platform, once. Anything earned, and the person's digital twin, can be shared on social media as a card of 1200 by 630 pixels, from the celebration or at any time from a Social media tab that gathers everything the person can share. The card is drawn in the person's browser and carries the names of the center and the platform and the platform's address; the person's name is on it only if they ask for it, and the platform keeps no copy and opens no public page about anyone. The text of the post is written for LinkedIn, X, Instagram and Facebook one by one. Its sentences, the accounts of the university and the center on X and Instagram, and its tags, common to all platforms or for one platform, are set by the administration in the panel. LinkedIn and Facebook do not turn an account name written in the text into a link, so their texts carry tags in place of accounts. LinkedIn, X, Facebook and WhatsApp take no picture through a share link. On a computer, their buttons copy the card to the clipboard and open the platform, where the card is pasted into the post. On a phone, the buttons open the phone's share menu, which takes the card and the text to the chosen app. The Instagram button downloads the card and copies the text for the caption.

## The campus twin and privacy

The campus map shows participation on campus, the campus twin's standing in the seven areas and each unit's position against the campus. A building's panel names the other units in the same building: those the printed campus map draws with it and those the administration places there. A unit's level in an area is estimated from all the answers its members gave in that area with the same Rasch model, by solving Σ [x − σ(θ_unit − b)] = λ (θ_unit − θ_campus), where b is the difficulty each step had when it was answered and the small weight λ = 1 keeps a unit with few answers close to the campus. Personal twins are not averaged for this, because a twin built from a few answers reaches its owner's level only partly, and their average would shrink the differences between units. A figure broken down by unit, area or day is published only when it rests on at least ten people, following the principle of k-anonymity [10]. Units never receive numeric scores or a ranking: a unit appears in only one of three bands, above, level with or below the campus. It is shown above or below only when the difference exceeds 0.1 and its 95% confidence interval, which accounts for the answers of one person not being independent [15], lies entirely on one side of zero. The time and the unit of a single answer appear on no screen.

The sky above the map is Isparta's real sky, with the actual positions of the sun and the moon and the current weather, while the snow on Mount Davraz, the pines and the rose gardens follow the season. Around sunrise and sunset the page turns between its day and night colours, and at no moment of the turn is its text harder to read than by day or by night. The map also marks where cases are set and where events take place, shows the step the campus has found hardest lately among cases whose answers have been revealed, and offers a time bar for going back to earlier days. Every day the campus twin forecasts the number of answers the campus will give, from the mean of the last seven days and the mean of the same weekday over the last four weeks. The forecast is sealed in the same way as the personal predictions and is revealed and checked against the actual count when the day is over. The administration can open the campus page to visitors who have not signed in.

## Contests

Contests are time-limited games that the administration opens for chosen units and roles, such as the students of one faculty or the academic staff of the whole university. A contest is played between units, where the people of a unit form a team, or individually. While it is open, a contest can greet the people it is open to with a window when they sign in, and it counts down the time left until its end. Its cases are solved step by step and graded by the platform's own graders, but no confidence is asked. Each case can be tried a set number of times and counts with its best try, which earns P · s · (1 − r)^(k − 1) points. Here P is the value of the case, s the mean outcome of the steps of the try, r the share that each later try loses and k the number of the try. A try whose s is at least 0.80 solves the case.

Contest answers are kept apart from the measurement. They change neither the digital twin nor the difficulty of the steps, the confidence measures, the campus twin, the platform's points or the ranking, because a case solved against the clock, and possibly more than once, would distort the twin's estimates.

Every solve moves a scene drawn in code. A rose garden comes into bloom, the sky over the campus clears, Eğirdir Lake comes back to life, a party climbs to the top of Mount Davraz, the bees of the lavender field of Kuyucak are fed or a forest grows on the slope above Gölcük. In a unit contest a scene is complete after ⌈g · V · max(n, n_min)⌉ solves, where g is the goal set by the administration, V the number of cases, n the number of people in the unit to whom the contest is open and n_min the smallest team size. A large unit therefore cannot get ahead by its size alone, nor a small unit with a handful of people. When no solve comes for a while, the scene starts to fade. A contest may also have no scene, and then a still ring fills toward the goal. A contest can carry a badge of its own, given to everyone who completes the contest, to those who finish at the top alone or with their unit, or to those who helped a unit reach the goal. The badge then appears next to the medals on the person's badge.

So that a contest is more than a game, every scene carries a message about its counterpart in real life, such as the energy that AI consumes, the water of Eğirdir Lake or forest fires. A short line follows each try, whether the case is solved or not, and the message itself is given after a person's first solve. Those who reach the goal see a message of success, and when a contest ends short of its goal, those who took part see a message of encouragement. A window shows this message once more the next time they sign in. The administration can also write these messages for each contest, in Turkish and in English.

## Signing in and personal data

The platform has no passwords. Users sign in with a six-digit code, valid for fifteen minutes, which is sent to their university e-mail address (@ogr.sdu.edu.tr or @stud.sdu.edu.tr for students and @sdu.edu.tr for staff), and personal e-mail addresses are refused. If the university's mail server turns a code back for the moment, the platform sends it again a little later. Every request for a code gets a request number, which the sign-in page shows and the e-mail's subject repeats, and only the latest code of an address signs in. Since some mail systems hold back the first e-mail to a new address for a few minutes, a code that is still unused five minutes after it went out is sent once more, unchanged. Each request and what became of it is kept for thirty days, with the address encrypted and without the code, so that full administrators can solve sign-in problems, and people find the requests for their own address in the copy of their data. E-mail addresses are stored encrypted in the database, and what users write about themselves is approved by the administration before others can see it. Until a profile is approved, a notice above every screen tells the person so, with the reason if it was turned down: they are not on the ranking or on a contest's list of people, while the results of the cases they solve are recorded. On the ranking people appear by username, and a name shows only for those who choose that separately. The summary beside the list shows how the overall levels and the area levels are spread and how many people hold each mark and medal, and it says that the area levels are separate from the overall level. Users can download everything the platform holds about them as a single file and can close their own account, in line with the rights set out in Article 11 of the KVKK. Closing an account ends all of its sessions at once. A session lasts a week, but the administration panel asks for a new code twelve hours after the last sign-in with a code, and sends it to the administrator's own university address without the address being typed. The e-mail address and the profile are deleted at the end of the retention period, while the pseudonymous record is kept so that past figures do not change. Under the sign-in panel, the sign-in page shows how many people have visited today and in all. A visitor is an IP address and a browser together, counted once a day, so nothing is stored in the browser for it. For security, every opening of a page is recorded with the IP address, the time, the country found from the address, the page and the name the browser gives itself. The record is tied to no account, is kept for a year and is seen by full administrators alone. The country is read from DB-IP's free country database in a file on the server, so the address is sent nowhere else for it. The fonts are served by the platform itself, so opening a page sends no request to third parties. Every result can be explained step by step, as described above.

## Administration and case authoring

The administration panel covers publishing, announcements, e-mail to the people on the platform, the rule for revealing correct answers, a review list, people and profile approvals, problem reports from users (a writer's name is shown only if they tick a box on the report form, and a writer who shared their name can be given the Contribution medal once, when their report is closed as fixed, without any effect on points, the twin or the ranking), marks and medals, contests, the university's units (each unit shows how many sub-units it has and opens them beneath it, a search finds a unit by its name or short code, units are added one at a time or as a list, and a unit's names, kind and place on the campus map can be edited), access rights and participation reports. Beside the unit they are counted in, people may name up to three extra units, such as a unit a member of staff is also assigned to or a student's second programme. Like the rest of the profile they go through approval, and a full administrator can correct them. These are shown on the profile and in the panel's list of people, and no figure counts them. A Social media tab holds the accounts of the university and the center on X and Instagram, the tags of a shared post in each language and for each platform, and the sentences of the text, whose names in braces, such as {n} for a level's number and {name} for what was earned, are filled in when a card is shared. Before saving, a preview shows the card and the text a person will see, for each kind of achievement, platform and language, and the text's length on X. A Special opening tab sets a window that greets people as they open the platform, for a special day such as Republic Day or for a critical matter everyone should know about: a title and a text in Turkish and English, one of seven animations (confetti, fireworks, rose petals, snow, a ring of light, a solemn window for days of remembrance and a critical notice) drawn in one of four sets of colours, a picture shown inside the animation, an optional button with a link, a time window, an audience (everyone, visitors included; everyone signed in; chosen roles within chosen units and the units under them; or chosen people) and how often it comes (once, once a day or at each visit). A notice can ask each person to confirm that they have read it, and then comes at each visit until they do. The panel previews an opening as people will see it and counts how many people saw and confirmed it, without naming anyone. Who saw what is part of the person's own data file and is deleted a year after it was last seen. A visitor's browser keeps what it has shown, and the server only counts. Solving limits per session and per week can be set from the panel, and an attempt that breaks the rules can be set aside. The panel then lists only the person's own attempts, by case and date, without their points, times or answers. Full administrators also have a log of the last thirty days: who finished which case and when, how many steps of an unfinished one were answered, the attempts set aside and the test runs, again without points, times or answers. Above it, each petal of the campus rose shows how many people have answered in its area and how many more it needs to open. Administrators, editors and case authors can read the answer keys, so they stay off the ranking and out of every figure the platform shares, and what they solve is a test run: it is graded and kept with its attempt, but it builds no points, twin, calibration, marks or medals and moves no step's difficulty. Their screens show their role where the points would be, and a finished test run can be started over. Roles are given and taken back in the panel by a single super administrator named in the server's settings. Giving a role deletes the person's earlier points, twin, marks and medals, and taking every role back deletes their test runs, so that the person starts afresh. Cases waiting to be published are shown as cards with their picture and the first lines of their opening text, and can be published in waves: the chosen cases open and close at set times, so a wave or the case of a week can be set up days ahead and opens by itself. A wave can also be limited to chosen units, such as one faculty or a department. Staff cases are written for academic or administrative staff, and each case reaches the groups its file names unless other groups are chosen on its card before it is published. An unread announcement opens in a small window when a person arrives. Full administrators can also e-mail everyone on the platform, the people in chosen roles and units, or people chosen from a list that a search and filters by role, unit and profile state narrow down, one by one or everyone found at once. Each row of the list of people also has a button that starts an e-mail to that person. An optional English version goes to those whose interface is in English. The e-mails go out in the background through the university's mail server, a few a minute and within their own share of the day, and the sign-in codes always go first. People can turn these e-mails off in their profile, and their sign-in codes still arrive. Editors write cases in a dedicated editor, which checks a case against the case schema, solves every variant with the best and the worst answers and keeps every published version. A rewritten text is graded by rules written as regular expressions. A rule written for Turkish has to accept the forms that a correct answer takes, such as a negated warning or the passive voice, and must not match inside another word. Case-insensitive matching treats the Turkish letters ı and i as the same letter, which the rules also take into account. Every rule in the case bank is tested against answers that careful readers would write and against answers that break it. The platform also has a demonstration mode with synthetic users on a separate database, protected by its own password. The demo opens in each visitor's own language, and a visitor with an English interface is offered the cases written in English.

## Architecture

```mermaid
flowchart LR
    subgraph B["Browser"]
        UI["React 18 interface<br/>my twin · cases · campus · ranking · contests<br/>case editor · administration · about"]
    end
    subgraph S["Python 3.12 · FastAPI"]
        API["REST API"]
        TWIN["Digital twin<br/>Rasch probability · Elo update<br/>sealed predictions"]
        SCORE["Scoring and grading<br/>proper scoring rule · calibration"]
        NEXT["Case selection<br/>spaced review · 0.65 target"]
        BADGE["Badge<br/>levels · area levels · marks · medals"]
        CAMPUS["Campus twin<br/>unit levels · k-anonymous figures<br/>daily sealed forecast"]
        CONTEST["Contests<br/>teams · tries · scenes<br/>contest badges"]
    end
    DB[("PostgreSQL 16<br/>identity · app · audit")]
    MAIL["University mail server<br/>one-time sign-in codes<br/>e-mails from the administration"]
    WX["Open-Meteo<br/>weather at the campus"]
    UI -->|"HTTPS, JSON"| API
    API --> TWIN
    API --> SCORE
    API --> NEXT
    API --> BADGE
    API --> CAMPUS
    API --> CONTEST
    TWIN --> DB
    SCORE --> DB
    NEXT --> DB
    BADGE --> DB
    CAMPUS --> DB
    CONTEST --> DB
    API --> MAIL
    CAMPUS --> WX
```

The server is a FastAPI application in Python 3.12 that uses psycopg 3 to talk to PostgreSQL 16. The database keeps identities, the platform's data and the audit trail in separate schemas. The interface is a React 18 application built with esbuild into a single bundle. The platform runs in containers, and an automated test suite of more than 3,000 checks, including end-to-end tests in a real browser, accompanies every change.

## Evaluation before deployment

Before the platform was opened to real users, its rules were evaluated in a simulation environment that runs the platform's own scoring, estimation and selection code with synthetic users on a synthetic campus modeled on the university. The same synthetic users were also run through the real server, and the two gave identical results step by step. Several of the rules described above came out of this evaluation: the schedule of the difficulty rate, the error variance behind the halo, the alternating review, the reading of confidence that allows for the 50% floor, the step-level hint experiment and the estimation of units from all of their answers. The case bank was reviewed before deployment as well. The Turkish of every case was revised for clarity, and the rules that grade rewritten texts were tested against answers written in natural Turkish and corrected wherever they marked a correct answer down. The evaluation is reported in the paper *Personal and Campus Digital Twins for AI Literacy: Role and Discipline-Based Preliminary Evaluation in a Synthetic Campus*, presented at the 10th International Symposium on Innovative Approaches in Smart Technologies (ISAS 2026), Ankara, Türkiye, December 2026 (see [Citation](#citation)). The simulation environment is not part of this repository.

## About this repository

This repository publishes the platform's source code for visibility and as a record of its authorship. It contains the server (`server/`), the interface (`ui/`), the interface translations (`i18n/`) and the build script (`build.mjs`). It does not contain the case bank, the database schema and its migrations, the country database used by the visit record, the deployment configuration, the operational documentation, the test suite, the internal tools, the generator of synthetic users or the visual assets. The platform therefore cannot be run from this repository, and running it in any form requires written permission (see [License](#license)).

## How the platform was developed

The platform was developed through human-AI collaboration. Human intellectual knowledge and expertise are its fundamental starting point. The developers set its educational design, the seven-area framework, the measurement model and every decision about privacy, and they guided and supervised every stage of the work. Code, case texts and images were produced with the help of AI tools under the developers' direction and were reviewed and tested by them. The images of the platform, such as the badge emblems, the avatars and the case illustrations, were made with generative image models, and some of them were drawn in code. The final version is presented only after the developers' review and approval. The platform itself contains no generative AI.

## License

This repository is source-available. It is not open source. The code may be viewed, read and cited, but installing, running, hosting, copying, modifying or distributing the platform, using its content elsewhere or using it to train AI models requires the prior written permission of the copyright holders. The full terms are in [LICENSE](LICENSE), in English and in Turkish. Requests can be sent to Prof. Dr. Utku Köse (utkukose@sdu.edu.tr).

Copyright © 2026 Utku Köse and Enes Şenol. All rights reserved.

## Citation

If you refer to the platform, please cite it as follows. A machine-readable citation is in `CITATION.cff`. The paper that reports the platform's evaluation, presented at ISAS 2026, follows.

```bibtex
@software{kose_senol_2026_ai_literacy_digital_twin,
  author    = {K{\"o}se, Utku and {\c{S}}enol, Enes},
  title     = {{AI Literacy Digital Twin: A Case-Based AI Literacy Platform with Personal and Campus Digital Twins}},
  year      = {2026},
  month     = dec,
  version   = {1.2.18},
  publisher = {GitHub},
  url       = {https://github.com/utkukose/AI-Literacy-Digital-Twin}
}
```

```bibtex
@inproceedings{kose_senol_2026_isas,
  author    = {Kose, Utku and Senol, Enes},
  title     = {{Personal and Campus Digital Twins for AI Literacy: Role and Discipline-Based Preliminary Evaluation in a Synthetic Campus}},
  booktitle = {10th International Symposium on Innovative Approaches in Smart Technologies (ISAS 2026)},
  address   = {Ankara, T{\"u}rkiye},
  year      = {2026},
  month     = dec,
  note      = {Presented at ISAS 2026}
}
```

## References

[1] Rasch, G. (1960). *Probabilistic models for some intelligence and attainment tests*. Danish Institute for Educational Research.

[2] Elo, A. E. (1978). *The rating of chessplayers, past and present*. Arco Publishing.

[3] Pelánek, R. (2016). Applications of the Elo rating system in adaptive educational systems. *Computers & Education*, *98*, 169–179. https://doi.org/10.1016/j.compedu.2016.03.017

[4] Brier, G. W. (1950). Verification of forecasts expressed in terms of probability. *Monthly Weather Review*, *78*(1), 1–3. https://doi.org/10.1175/1520-0493(1950)078<0001:VOFEIT>2.0.CO;2

[5] Murphy, A. H. (1973). A new vector partition of the probability score. *Journal of Applied Meteorology*, *12*(4), 595–600. https://doi.org/10.1175/1520-0450(1973)012<0595:ANVPOT>2.0.CO;2

[6] Gneiting, T., & Raftery, A. E. (2007). Strictly proper scoring rules, prediction, and estimation. *Journal of the American Statistical Association*, *102*(477), 359–378. https://doi.org/10.1198/016214506000001437

[7] Fleming, S. M., & Lau, H. C. (2014). How to measure metacognition. *Frontiers in Human Neuroscience*, *8*, Article 443. https://doi.org/10.3389/fnhum.2014.00443

[8] Cepeda, N. J., Pashler, H., Vul, E., Wixted, J. T., & Rohrer, D. (2006). Distributed practice in verbal recall tasks: A review and quantitative synthesis. *Psychological Bulletin*, *132*(3), 354–380. https://doi.org/10.1037/0033-2909.132.3.354

[9] Grieves, M., & Vickers, J. (2017). Digital twin: Mitigating unpredictable, undesirable emergent behavior in complex systems. In F.-J. Kahlen, S. Flumerfelt, & A. Alves (Eds.), *Transdisciplinary perspectives on complex systems: New findings and approaches* (pp. 85–113). Springer International Publishing. https://doi.org/10.1007/978-3-319-38756-7_4

[10] Sweeney, L. (2002). k-anonymity: A model for protecting privacy. *International Journal of Uncertainty, Fuzziness and Knowledge-Based Systems*, *10*(5), 557–570. https://doi.org/10.1142/S0218488502001648

[11] Nosek, B. A., Ebersole, C. R., DeHaven, A. C., & Mellor, D. T. (2018). The preregistration revolution. *Proceedings of the National Academy of Sciences*, *115*(11), 2600–2606. https://doi.org/10.1073/pnas.1708274114

[12] Long, D., & Magerko, B. (2020). What is AI literacy? Competencies and design considerations. In *Proceedings of the 2020 CHI Conference on Human Factors in Computing Systems* (pp. 1–16). Association for Computing Machinery. https://doi.org/10.1145/3313831.3376727

[13] Köse, U. (2026). *Yapay Zekâ Okuryazarlığı Eğitimi*. SDÜ Süleyman Demirel Üniversitesi Uzaktan Eğitim Uygulama ve Araştırma Merkezi. https://uzem.sdu.edu.tr/tr/haber/yapay-zek-okuryazarligi-egitimi-erisime-acildi-62530h.html

[14] Glickman, M. E. (1999). Parameter estimation in large dynamic paired comparison experiments. *Journal of the Royal Statistical Society: Series C (Applied Statistics)*, *48*(3), 377–394. https://doi.org/10.1111/1467-9876.00159

[15] Liang, K.-Y., & Zeger, S. L. (1986). Longitudinal data analysis using generalized linear models. *Biometrika*, *73*(1), 13–22. https://doi.org/10.1093/biomet/73.1.13

## Acknowledgments

The platform was developed for the Artificial Intelligence Application and Research Center (AIARC / YAZEM) of Süleyman Demirel University. The developers thank Süleyman Demirel University for its support of the center's work on AI literacy on campus.

---

<a id="turkce"></a>

# Türkçe

<p align="center">
<img src="docs/screenshots/tr/twin-rose.webp" width="900" alt="İkizim ekranı: Yapay zekâ okuryazarlığının yedi alanını gösteren gül grafiği ve her yaprağın çevresinde tahminin belirsizliğini belirten açık renkli hâle"><br>
<sub>İkizim ekranı. Gülün her yaprağı yapay zekâ okuryazarlığının yedi alanından birini gösterir. Yaprağın çevresindeki açık renkli hâle ise ikizin o alandaki tahmininden ne kadar emin olduğunu belirtir. Gülün ortasında kullanıcının avatarı ve seviyesi yer alır.</sub>
</p>

## Genel bakış

AI Literacy Digital Twin, bir üniversite kampüsünün yapay zekâ okuryazarlığını gerçekçi vakalar üzerinden ölçen ve geliştiren bir web platformudur. Platform, Isparta'daki Süleyman Demirel Üniversitesi (SDÜ) Yapay Zeka Uygulama ve Araştırma Merkezi (YAZEM) için geliştirilmiştir ve öğrencilere, akademik ve idari personele birlikte hitap etmektedir. Arayüz Türkçe ve İngilizce olarak kullanılabilmektedir.

Kullanıcılar, kampüsteki gündelik hayattan ve çalışma hayatından alınmış vakaları çözer. Bu vakalarda örneğin bir sohbet modelinin yazdığı kaynakçanın denetlenmesi, bir yapay zekâ aracıyla neyin paylaşılabileceğine karar verilmesi ya da taklit edilmiş bir sesin fark edilmesi gerekir. Her cevap kullanıcının dijital ikizini günceller. Dijital ikiz, kullanıcının yapay zekâ okuryazarlığının yedi alanındaki yetkinliğini tahmin eden ve bu tahminlerin ne kadar belirsiz olduğunu izleyen bir modeldir. İkiz her adımdan önce kullanıcının o adımı doğru çözme olasılığını tahmin eder ve bu tahmini kriptografik bir özetle mühürler. Böylece tahminin cevaptan önce yapıldığını herkes sonradan doğrulayabilir. Ardından ikiz, öğrendiklerine göre sıradaki vakayı seçer. Kullanıcıların ikizleri bir araya gelerek kampüs ikizini oluşturur. Kampüs ikizi, kampüsün her alandaki durumunu canlı bir kampüs haritasında, hiç kimseyi tek başına görünür kılmadan göstermektedir.

Platformun içinde üretken yapay zekâ çalışmamaktadır. Bütün sonuçlar, puanlar ve öneriler adım adım izlenebilen açık kurallar ve formüllerle hesaplanır, bu sayede her sonuç açıklanabilir. Bu özellik, 6698 sayılı Kişisel Verilerin Korunması Kanunu'nun (KVKK) 11. maddesinde tanınan, verilerin yalnızca otomatik sistemlerle analiz edilmesi sonucunda kişinin aleyhine ortaya çıkan bir sonuca itiraz etme hakkı bakımından da önem taşımaktadır.

## Bildiri

Aşağıdaki bildiride platformun kişisel ve kampüs dijital ikizleri tanıtılmakta, sentetik bir kampüste rol ve disipline göre yapılan ön değerlendirmenin sonuçları sunulmaktadır. Bildiri ISAS 2026'da sunulmuştur.

> Utku Kose ve Enes Senol. *Personal and Campus Digital Twins for AI Literacy: Role and Discipline-Based Preliminary Evaluation in a Synthetic Campus.* 10th International Symposium on Innovative Approaches in Smart Technologies (ISAS 2026), Ankara, Türkiye, Aralık 2026.

Bildirinin BibTeX kaydına İngilizce bölümdeki [Citation](#citation) başlığından ulaşılabilir. Değerlendirmenin özeti [Kullanıma açılmadan önce yapılan değerlendirme](#kullanıma-açılmadan-önce-yapılan-değerlendirme) başlığı altındadır.

## Ekran görüntüleri

Ekran görüntüleri, platformun sentetik kullanıcıların yer aldığı ayrı bir veritabanıyla çalışan demo kipinden alınmıştır.

| | |
|---|---|
| <img src="docs/screenshots/tr/sign-in.webp" width="430" alt="Giriş sayfası"><br><sub>Sisteme giriş, üniversite e-posta adresine gönderilen altı haneli kodla yapılır. Parola kullanılmaz.</sub> | <img src="docs/screenshots/tr/badge.webp" width="430" alt="Rozet"><br><sub>Rozet: Seviye, yedi alanın seviyeleri, nadir işaretler ve madalyalar.</sub> |
| <img src="docs/screenshots/tr/cases.webp" width="430" alt="Vaka listesi"><br><sub>Vaka listesi, ikizin önerdiği vaka ve önerinin gerekçesiyle açılır.</sub> | <img src="docs/screenshots/tr/step.webp" width="430" alt="Bir vakanın adımı"><br><sub>Bir adım: Önce ikizin mühürlü tahmini, ardından cevap ve %50 ile %90 arasında seçilen güven düzeyi. Vaka metni bu görselde bulanıklaştırılmıştır.</sub> |
| <img src="docs/screenshots/tr/campus.webp" width="430" alt="Kampüs haritası"><br><sub>Isparta'nın gerçek gökyüzü altında, kampüsteki katılımı ve kampüs ikizini gösteren kampüs haritası.</sub> | <img src="docs/screenshots/tr/ranking.webp" width="430" alt="Sıralama"><br><sub>Sıralamaya katılmak isteğe bağlıdır. Sıralamada yalnızca katılmayı seçenler kullanıcı adlarıyla yer alır, ad ve soyad ise yalnızca bunu ayrıca seçenlerde görünür. Liste rol ve birime göre daraltılabilir.</sub> |
| <img src="docs/screenshots/tr/admin.webp" width="430" alt="Yönetim paneli"><br><sub>Yönetim panelinde koşullu nadir işaretlerin ve madalyaların eklendiği bölüm.</sub> | <img src="docs/screenshots/tr/how-it-works.webp" width="430" alt="Platform nasıl çalışıyor"><br><sub>Hakkında sayfası, ölçmenin nasıl yapıldığını formülleri ve kaynaklarıyla anlatır.</sub> |
| <img src="docs/screenshots/tr/contest.webp" width="430" alt="Birim yarışması"><br><sub>Birim yarışması: Her çözüm gül bahçesini sular, geri sayım sürerken birimin ilerleme göstergesi hedefe doğru dolar.</sub> | <img src="docs/screenshots/tr/contest-message.webp" width="430" alt="Birim hedefe ulaştığında açılan pencere"><br><sub>Hedefe ulaşıldığında açılan pencere, sahnenin gerçek hayattaki karşılığını anlatır.</sub> |

## Yedi alan ve vakalar

Yapay zekâ okuryazarlığı tek bir beceriden ibaret değildir, birbirinden farklı yetkinlikleri bir arada içerir [12, 13]. Platform bu yetkinlikleri yedi alanda ölçmektedir.

| Alan | Kapsamı |
|---|---|
| Görev ve Prompt (İstem) Tasarımı | Görevi, bağlamı ve beklenen çıktıyı açık biçimde tarif etmek. |
| Doğrulama ve Halüsinasyon Tespiti | Uydurma bilgiyi ve uydurma kaynağı fark etmek, bir iddiayı başka kaynaklarla sınamak. |
| Atıf ve Akademik Dürüstlük | Kaynak göstermek, yapay zekâ kullanımını beyan etmek ve yazarlığı korumak. |
| Veri Mahremiyeti | Kişisel ya da hassas bir veriyi bir yapay zekâ aracıyla paylaşmadan önce durup düşünmek. |
| Manipülasyon Direnci | Sahte ses ve görüntüleri, ikna amacıyla kurgulanmış içerikleri tanımak. |
| Kurumsal Bilgi Güvenliği | Kurum hesaplarını ve üçüncü taraf araçlarını doğru kullanmak, bir güvenlik olayını bildirmek. |
| Sınır ve Yanlılık Bilinci | Yanlılığı fark etmek, modellerin sınırlarını ve yapay zekânın kullanılmaması gereken durumları bilmek. |

Vaka bankasında Türkçe yazılmış 150'den fazla vaka bulunmaktadır. Bunlardan 70'inin İngilizcesi de vardır. Her vaka kampüste yaşanabilecek gerçekçi bir durumu anlatır ve genellikle üç adımdan oluşur. Adımlarda bir metindeki sorunlu ifadeleri işaretlemek, ifadelerin ya da künyelerin doğru olup olmadığına karar vermek, bir metni belirli kurallara uyacak biçimde yeniden yazmak, gerekçeli bir seçim yapmak ya da birbirini izleyen kararlar vermek gerekir. Vakaların birden fazla çeşidi vardır. Çeşitler arasında adlar ve sayılar değişir, doğru karar ise aynı kalır. Kullanıcının hangi çeşidi göreceği, takma kimliğinden türetilen bir sayıyla belirlenir. Her adımın ardından bir sonuç ve kısa bir açıklama gelir, vaka bir çözüm notuyla kapanır. Bir vakanın doğru cevapları, vakayı yeterli sayıda kişi bitirdiğinde onu bitirmiş olan herkese açıklanır. Her adımın cevap anahtarı sunucuda kalır ve adım cevaplanmadan önce hiçbir parçası tarayıcıya gönderilmez.

## Dijital ikiz

Dijital ikiz, gerçek bir varlığı temsil eden ve o varlıktan gelen verilerle sürekli güncellenen bir modeldir [9]. Bu platformdaki ikiz, kullanıcının yapay zekâ okuryazarlığını modellemektedir. İkiz bir döngü içinde çalışır: Önce tahminini yapıp mühürler, kullanıcı cevap verir, ikiz cevabı tahminiyle karşılaştırıp kendini günceller ve ardından sıradaki vakayı seçer.

Her kullanıcının her alanda bir yetkinlik düzeyi (θ), her adımın da bir zorluk düzeyi (b) vardır. İkiz, doğru cevap olasılığını Madde Tepki Kuramı'ndaki Rasch modelinde olduğu gibi bu iki değer arasındaki farktan hesaplar [1]:

$$P = \frac{1}{1 + e^{-(\theta - b)}}$$

Cevap geldiğinde ikiz, kısmen doğru cevapları da hesaba katan ve 0 ile 1 arasında değer alan sonucu (x) mühürlediği tahminle (P) karşılaştırır. Ardından yetkinlik ve zorluk tahminlerini, uyarlanabilir eğitim sistemlerinde yaygın olarak kullanılan Elo derecelendirme sisteminin kuralıyla günceller [2, 3]:

$$\theta \leftarrow \theta + K\,(x - P), \qquad b \leftarrow b - K_b\,(x - P)$$

Öğrenme katsayısı K, kullanıcının bir alandaki ilk on cevabında 0,40, sonrasında 0,15'tir. Böylece ikiz kullanıcıyı az tanırken hızlı, tanıdıkça daha temkinli öğrenir. Zorluk için kullanılan K_b = 0,30 · 20 / (20 + n) katsayısı yeni bir adımda 0,30'dan başlar ve adım 20 kez cevaplandığında yarıya iner. Zorluk vakanın her çeşidi için ayrı tutulur. Bir tahminin belirsizliği, Elo kestiriminin hata varyansıyla (V) ifade edilir. V 1'den başlar ve her cevapta V ← (1 − K w)² V + K² w + η kuralıyla güncellenir. Burada w = P(1 − P)'dir. Küçük η = 0,008 terimi ise Glicko sisteminde olduğu gibi yetkinliğin pratikle değişebileceğini hesaba katar [14]. Gül grafiği her yaprağın çevresinde θ ± 1,28 √V aralığını açık renkli bir hâle olarak gösterir. Bu aralık gerçek yetkinliği beş durumdan dördünde kapsayacak biçimde tasarlanmıştır.

## Güven, puan ve kalibrasyon

Birbirini izleyen kararlardan oluşan adımlar dışındaki her adımda kullanıcı, cevabından ne kadar emin olduğunu da belirtir: %50, %60, %70, %80 ya da %90. Ölçeğin %90'da bitmesi bilinçli bir tercihtir, çünkü ölçülmek istenen, kullanıcının kendi bilgisini ne kadar doğru tarttığıdır. Puan, uygun puanlama kuralı olarak bilinen bir kuralla hesaplanır. Bu kuralda beklenen puan, kullanıcı gerçekte duyduğu güveni belirttiğinde en yüksek değerini alır [4, 6]:

$$\text{puan} = v \cdot \left(1 - 4\,(c - s)^2\right)$$

Burada v adımın değeri, c belirtilen güvendir. s ise sonuç 0,8 olan başarı eşiğine ulaştığında 1, ulaşmadığında 0 değerini alır. %50 güvenle verilen bir cevap ne puan kazandırır ne de kaybettirir, çok emin olup yanılmak ise adımın değerinden fazla puan kaybettirir. Bu nedenle başkasından alınmış bir cevabı tekrarlamak kazançlı değildir.

Kalibrasyon, (c − s)² olarak hesaplanan Brier puanının son 30 adımdaki ortalamasıyla ölçülür [4]. İkiz ekranı kullanıcının Brier puanını ikizinkiyle yan yana koyar ve Murphy ayrıştırmasıyla güvenilirlik, çözünürlük ve belirsizlik bileşenlerine böler [5]. Bu karşılaştırma için ikizin mühürlü tahmini, yani kısmi puanı da içeren beklenen sonuç, q = (k + 20 P) / (n + 20) ile tam başarı olasılığına çevrilir. Burada n, aynı türden olup mühürlü tahmini aynı onluk dilime düşen adımların kampüsteki sayısı, k de bunlardan tam doğru cevaplananların sayısıdır. Kullanıcının seçebileceği en düşük güven olan %50 “bilmiyorum” anlamına geldiğinden, güveni isabetle karşılaştıran ayna grafiği aşırı güveni yalnızca %50'nin üzerindeki beyanlara bakarak değerlendirir. ROC eğrisi altında kalan alan (AUROC) ise belirtilen güvenin doğru cevapları yanlışlardan ne kadar iyi ayırdığını gösterir ve üstbilişsel duyarlılığın yaygın kabul gören bir ölçüsüdür [7]. Puan, seviyeden ve rozetten ayrı tutulmaktadır. Seviye ve rozet yalnızca ikizin ölçtüğü yetkinliğe bağlıdır.

## Mühürlü tahmin

Her adım ekrana gelirken ikiz, doğru cevap olasılığını hesaplar ve bunu SHA-256(deneme : adım : P : r) biçiminde mühürler. Burada P dört ondalık basamakla yazılır, r ise 32 karakterlik rastgele bir dizidir. Kullanıcı cevap vermeden önce yalnızca mührü görür. Cevap gönderildikten sonra tahmin ve rastgele dizi açıklanır, tarayıcı mührü yeniden hesaplayıp iki değeri karşılaştırır. Kriptografide taahhüt şeması olarak bilinen bu yöntem, bilimsel araştırmalarda hipotezin veriler toplanmadan önce kayda geçirildiği ön kayda benzer bir güvence vermektedir [11]. İkiz kendini yalnızca mühürlediği değerle günceller.

## Sıradaki vakanın seçimi

Kullanıcı bir alan seçtiyse vaka o alandan gelir. Aksi hâlde ikiz önce tekrar zamanı gelmiş bir alan olup olmadığına bakar. Başarı eşiğinin altında kalınan bir alan ertesi gün kullanıcının karşısına yeniden çıkar. Başarılı tekrarlarla aralık üç, yedi ve yirmi bir güne uzar. Bu düzen, öğrenme araştırmalarının en sağlam bulgularından birine dayanmaktadır [8]. Tekrarın bütün seçimleri belirlemesini önlemek için tekrar zamanı gelmiş alan yalnızca kullanıcının o ana kadar başladığı vaka sayısı çift olduğunda öne alınır, böylece tekrar seçimlerin en fazla yarısını belirler. Tekrar öne alınmadığında ise yönetimin öne çıkardığı alan, kullanıcı o alanda zaten güçlü değilse seçilir. O da yoksa ikizin kullanıcıyı en az tanıdığı alan seçilir. Seçilen alanda kullanıcının henüz başlamadığı bir temel vaka varsa önce o önerilir, çünkü üç temel vaka herkes için başlangıç vakasıdır. Böyle bir vaka yoksa, o alandaki adımlarının ortalama zorluğundan hesaplanan beklenen sonucu (P) 0,65'e en yakın olan vaka önerilir ve vaka kartında vakanın neden seçildiği de belirtilir.

## İpucu ve platformun içindeki deney

Bir adım için mühürlenen tahmin %45'in altında kaldığında, adımdan önce adımın türüne uygun bir strateji ipucu gösterilir. İpucu cevabı vermez. İpuçlarının işe yarayıp yaramadığı platformun içindeki seçkisiz bir deneyle sınanmaktadır: Uygun her adımda ipucunun gösterilip gösterilmeyeceği yazı tura atılır gibi rastgele belirlenir ve bu karar adımın kaydıyla birlikte saklanır. Her kullanıcı için ipucu gösterilen ve gösterilmeyen uygun adımlardaki x − P değerlerinin ortalamaları arasındaki fark hesaplanır. İpucunun etkisi, bu farkların kullanıcılar arasındaki ortalamasıdır ve her iki türden adımı bulunan en az 20 kullanıcı olduğunda %95 güven aralığıyla raporlanır. Her kullanıcı her iki koşulla da karşılaştığından, ipucunun ikiz üzerindeki sonraki etkileri iki koşula eşit dağılır. Bir alanda %50'nin üzerindeki beyanlarında güveni isabetinin belirgin biçimde üstünde kalan kullanıcı, %80 ya da daha yüksek bir güven seçtiğinde kısa bir uyarı da görür.

## Rozet

Rozet, kullanıcının ilerlemesini dört parçada gösterir. Seviye (Başlangıç, Uygulayıcı, Denetleyen, Yetkin ve Rehber) ve alan seviyeleri (yedi alanın her birinde Temel, Sağlam ve Usta) ikizin o anki tahminlerinden okunur. Bu nedenle çözülen vaka sayısını değil, yetkinliği izler. Bir seviyeye ulaşmak için yeterli sayıda alanda orta zorluktaki bir adımı doğru çözme olasılığının belirli bir değere ulaşması, belirli sayıda vakanın bitirilmesi ve üçüncü seviyeden itibaren kalibrasyonun yeterince iyi olması birlikte gerekir. Nadir işaretler belirli bir çalışma biçimini, örneğin yanılacağı on adımı önceden sezip düşük güven seçmeyi ödüllendirir. Süper, Mega ve Ultra gruplarındaki madalyaları ise yönetim, koşullarını belirleyerek ekler ya da elle verir. İşaretler ve madalyalar her vaka bitirildiğinde denetlenir ve kazanıldıktan sonra kalıcıdır. Tek istisna, yönetimin kurallara aykırı bulup geçersiz saydığı bir denemedir: Yalnızca o denemeyle kazanılanlar geri alınır.

Vakanın sonunda ulaşılan bir seviye, alan seviyesi, işaret ya da madalya o ekranda kutlanır. Kişi uzaktayken verilen bir işaret, madalya ya da yarışma rozeti ise kişi platformu bir sonraki açışında bir kez kutlanır. Kazanılan her şey ve kişinin dijital ikizi, kutlamadan ya da paylaşılabilecek her şeyi bir arada sunan Sosyal medya sekmesinden istendiği zaman, 1200 × 630 piksellik bir kartla sosyal medyada paylaşılabilir. Kart kişinin tarayıcısında çizilir, merkezin ve platformun adı ile platformun adresini taşır. Kişinin adı yalnızca kişi isterse karta yazılır. Platform kartın bir kopyasını tutmaz ve kimse için herkese açık bir sayfa açmaz. Gönderinin metni LinkedIn, X, Instagram ve Facebook için ayrı ayrı hazırlanır. Metnin cümlelerini, üniversitenin ve merkezin X ve Instagram hesaplarını ve bütün platformlarda ya da yalnızca bir platformda kullanılan etiketleri yönetim panelden girer. LinkedIn ve Facebook metne yazılan hesap adını bağlantıya dönüştürmediği için bu platformların metninde hesap yerine etiketler yer alır. LinkedIn, X, Facebook ve WhatsApp paylaşım bağlantısıyla görsel almaz. Bilgisayarda bu platformların düğmeleri kartı panoya kopyalar ve platformu açar, kart gönderiye yapıştırılır. Telefonda düğmeler telefonun paylaşım menüsünü açar ve kart, seçilen uygulamaya metinle birlikte gider. Instagram düğmesi kartı indirir ve açıklama için metni kopyalar.

## Kampüs ikizi ve mahremiyet

Kampüs haritası kampüsteki katılımı, kampüs ikizinin yedi alandaki durumunu ve her birimin kampüse göre konumunu göstermektedir. Bir binanın bölümünde aynı binadaki öteki birimler adlarıyla yazar: Basılı kampüs haritasının o binayla birlikte çizdikleri ve yönetimin o binaya yerleştirdikleri. Bir birimin bir alandaki düzeyi, birimdeki kişilerin o alandaki bütün cevaplarından aynı Rasch modeliyle, Σ [x − σ(θ_birim − b)] = λ (θ_birim − θ_kampüs) eşitliğinin çözümüyle kestirilir. Burada b, adımın cevaplandığı andaki zorluğudur. λ = 1 ise az cevabı olan bir birimi kampüs düzeyine yakın tutan küçük bir ağırlıktır. Birimin düzeyi için kişisel ikizlerin ortalaması alınmaz, çünkü az cevapla kurulan bir ikiz sahibinin düzeyine ancak kısmen yaklaşır ve ikizlerin ortalaması birimler arasındaki farkları olduğundan küçük gösterir. Birime, alana ya da güne göre ayrılmış bir bilgi, k-anonimlik ilkesine uygun olarak ancak en az on kişiye dayandığında yayımlanır [10]. Birimlere sayısal puan verilmez ve birimler sıralanmaz. Bir birim yalnızca üç gruptan birinde gösterilir: Kampüsün üstünde, kampüsle aynı düzeyde ya da kampüsün altında. Bir birim, fark 0,1'i aştığında ve aynı kişinin cevaplarının birbirinden bağımsız olmadığını hesaba katan %95 güven aralığı [15] bütünüyle sıfırın bir yanında kaldığında kampüsün üstünde ya da altında gösterilir. Tek bir cevabın saati ve birimi hiçbir ekranda yer almaz.

Haritanın üstündeki gökyüzü Isparta'nın gerçek gökyüzüdür. Güneş'in ve Ay'ın konumu ile hava durumu gerçektir. Davraz'daki kar, çamlar ve gül bahçeleri ise mevsime göre değişir. Gün doğumunda ve gün batımında sayfanın renkleri gündüzden geceye ya da geceden gündüze döner. Bu dönüşün hiçbir anında yazılar, gündüz ya da gece görünümündekinden daha zor okunmaz. Haritada vakaların geçtiği yerler ve etkinlikler işaretlidir, doğru cevapları açıklanmış vakalar arasında kampüsün son günlerde en çok zorlandığı adım gösterilir ve zaman çubuğuyla geçmiş günlere gidilebilir. Kampüs ikizi her gün, son yedi günün ortalamasından ve son dört haftada haftanın aynı gününün ortalamasından yararlanarak o gün kampüste kaç cevap verileceğini tahmin eder. Bu tahmin de kişisel tahminler gibi mühürlenir, gün bittiğinde açıklanır ve gerçekleşen sayıyla karşılaştırılır. Yönetim, kampüs sayfasını sisteme girmemiş ziyaretçilere de açabilir.

## Yarışmalar

Yarışmalar, yönetimin seçilen birimler ve roller için belirli bir süreliğine açtığı oyunlardır. Bir fakültenin öğrencileri ya da üniversitenin bütün akademik personeli için açılan yarışmalar buna örnektir. Yarışma birimler arasında ya da bireysel olarak oynanır. Birim yarışmasında her birimin kişileri bir takım oluşturur. Yarışma açık olduğu sürece katılabilecek kişileri girişte bir pencereyle karşılayabilir ve bitişine kalan süreyi geri sayar. Yarışmanın vakaları her zamanki gibi adım adım çözülür ve platformun kendi değerlendiricileriyle puanlanır, ancak güven sorulmaz. Her vaka belirli sayıda denenebilir ve en iyi denemesiyle sayılır. Bir deneme P · s · (1 − r)^(k − 1) puan kazandırır. Burada P vakanın değeri, s denemedeki adım sonuçlarının ortalaması, r sonraki her denemede düşülen pay, k de denemenin sırasıdır. s değeri en az 0,80 olan bir deneme vakayı çözmüş sayılır.

Yarışmadaki cevaplar ölçmeden ayrı tutulmaktadır. Bu cevaplar dijital ikizi, adımların zorluğunu, güven ölçümlerini, kampüs ikizini, platform puanını ve sıralamayı değiştirmez, çünkü zamana karşı ve kimi zaman birden çok kez çözülen bir vaka ikizin tahminlerini bozabilir.

Her çözüm kodla çizilmiş bir sahneyi ilerletir. Gül bahçesi yeşerir, kampüsün göğü temizlenir, Eğirdir Gölü canlanır, bir ekip Davraz'ın zirvesine tırmanır, Kuyucak'ın lavanta tarlasında arılar beslenir ya da Gölcük'e bakan yamaçta bir orman büyür. Birim yarışmasında sahne ⌈g · V · max(n, n_en az)⌉ çözümle tamamlanır. Burada g yönetimin belirlediği hedef, V vaka sayısı, n yarışmanın o birimde açık olduğu kişi sayısı, n_en az da en küçük takım büyüklüğüdür. Böylece kalabalık bir birim yalnızca kalabalık olduğu için, küçük bir birim de birkaç kişiyle öne geçemez. Bir süre çözüm gelmezse sahne solmaya başlar. Yarışma sahnesiz de açılabilir, bu durumda sahnenin yerinde hareketsiz bir halka hedefe doğru dolar. Yarışmanın kendine ait bir rozeti de olabilir. Bu rozet yarışmayı tamamlayan herkese, tek başına ya da birimiyle ilk sıralara yerleşenlere ya da bir birimin hedefe ulaşmasına katkıda bulunanlara verilir ve kişinin rozetinde madalyaların yanında görünür.

Yarışmanın yalnızca bir oyun olarak kalmaması için her sahne, gerçek hayattaki karşılığına dair bir mesaj taşımaktadır. Bu mesajlar örneğin yapay zekânın tükettiği enerjiyi, Eğirdir Gölü'nün suyunu ya da orman yangınlarını konu alır. Her denemenin ardından, vaka çözülse de çözülmese de kısa bir satır gösterilir. Mesajın kendisi kişinin ilk çözümünden sonra verilir. Hedefe ulaşanlar bir başarı mesajı görür, hedefine ulaşamadan biten bir yarışmada ise katılanlara bir teselli mesajı gösterilir. Bu mesaj, kişinin platforma bir sonraki girişinde bir pencereyle bir kez daha gösterilir. Yönetim bu mesajları her yarışma için Türkçe ve İngilizce olarak kendisi de yazabilir.

## Sisteme giriş ve kişisel veriler

Platformda parola kullanılmaz. Sisteme giriş, kullanıcının üniversite e-posta adresine (öğrenciler için @ogr.sdu.edu.tr ya da @stud.sdu.edu.tr, personel için @sdu.edu.tr) gönderilen ve on beş dakika geçerli olan altı haneli bir kodla yapılır. Kişisel e-posta adresleri kabul edilmez. Üniversitenin posta sunucusu bir kodu geçici olarak geri çevirirse platform kodu kısa bir süre sonra yeniden gönderir. Her kod isteğine bir talep numarası verilir. Bu numara giriş sayfasında görünür, e-postanın konusunda da yer alır. Bir adres için yalnızca en son gönderilen kod geçerlidir. Bazı posta sistemleri yeni bir adrese gelen ilk e-postayı birkaç dakika beklettiğinden, gönderildikten beş dakika sonra hâlâ kullanılmamış bir kod aynı hâliyle bir kez daha gönderilir. Her istek ve sonucu, tam yetkili yöneticilerin sisteme giriş sorunlarını giderebilmesi için adres şifrelenerek ve kod çıkarılarak otuz gün saklanır. Kişiler, kendi adreslerine ait istekleri kendi verilerinin kopyasında görebilir. E-posta adresleri veritabanında şifreli olarak saklanır ve kullanıcıların kendileri hakkında yazdıkları bilgiler, başkalarına görünmeden önce yönetimin onayından geçer. Profil onaylanana kadar her ekranın üstündeki bir uyarı, kişiye bu sürede sıralamada ve yarışmaların kişi listelerinde yer almadığını, çözdüğü vakaların sonuçlarının ise kaydedildiğini bildirir. Profil reddedildiyse uyarıda gerekçe de yer alır. Sıralamada kişiler kullanıcı adlarıyla yer alır, ad ve soyad ise yalnızca bunu ayrıca seçenlerde görünür. Listenin yanındaki özet, genel seviyelerin ve alan seviyelerinin dağılımını ve her işaretle madalyanın kaç kişide olduğunu gösterir, alan seviyelerinin genel seviyeden ayrı olduğunu da yazar. Kullanıcılar, platformun kendileri hakkında tuttuğu bütün bilgileri tek bir dosya olarak indirebilir ve KVKK'nın 11. maddesinde tanınan haklar doğrultusunda hesaplarını kendileri kapatabilir. Hesap kapatıldığında bütün oturumlar hemen sona erer. Oturum bir hafta sürer. Yönetim paneli ise kodla sisteme girişin üzerinden on iki saat geçince yeni bir kod ister ve bu kodu, adresin yeniden yazılması gerekmeden yöneticinin kendi üniversite e-posta adresine gönderir. E-posta adresi ve profil saklama süresinin sonunda silinir, geçmiş bilgilerin değişmemesi için takma kimlikli kayıt ise korunmaktadır. Giriş sayfasında, sisteme giriş panelinin altında bugünkü ve toplam ziyaretçi sayısı yazar. Bir IP adresi ile bir tarayıcı bir günde bir kez sayılır, bu yüzden bunun için tarayıcıya hiçbir şey yazılmaz. Güvenlik amacıyla platformun bir sayfası her açıldığında IP adresi, zaman, IP adresinden bulunan ülke, açılan sayfa ve tarayıcının kendini tanıttığı ad kaydedilir. Bu kayıt hiçbir hesaba bağlanmaz, bir yıl saklanır ve yalnızca tam yetkili yöneticiler tarafından görülür. Ülke, sunucudaki bir dosyada bulunan DB-IP ülke veritabanından okunmaktadır, IP adresi bunun için başka bir yere gönderilmez. Yazı tipleri platformun kendi sunucusundan yüklenir, bu nedenle bir sayfa açılırken üçüncü taraflara hiçbir istek gönderilmez. Yukarıda anlatıldığı gibi her sonuç adım adım açıklanabilmektedir.

## Yönetim ve vaka yazımı

Yönetim panelinden vakaların yayımlanması, duyurular, platformdaki kişilere gönderilen e-postalar, doğru cevapların hangi koşulda açıklanacağı, inceleme listesi, kişiler ve profil onayları, kullanıcılardan gelen sorun bildirimleri (bildirenin adı yalnızca bildirim formundaki kutuyu işaretlediyse görünür, adını paylaşan bir bildirene bildirimi düzeltildi olarak kapatılırken puanı, ikizi ve sıralamayı etkilemeyen Katkı madalyası bir kez verilebilir), işaret ve madalyalar, yarışmalar, üniversitenin birimleri (her birim alt birimlerinin sayısını gösterir ve onları altında açar, arama kutusu bir birimi adıyla ya da kısa koduyla bulur, birimler tek tek ya da liste halinde eklenir, bir birimin adları, türü ve kampüs haritasındaki yeri düzenlenebilir), erişim yetkileri ve katılım raporları yönetilir. Kişiler sayıldıkları birimin yanına en çok üç ek birim yazabilir: Personel görevlendirildiği bir birimi, öğrenci aynı anda okuduğu ikinci programı. Ek birimler profilin öteki bilgileri gibi onaydan geçer ve tam yetkili bir yönetici tarafından düzeltilebilir. Profilde ve paneldeki kişi listesinde görünürler, hiçbir hesaba katılmazlar. Sosyal medya sekmesinde üniversitenin ve merkezin X ve Instagram hesapları, paylaşımların her dildeki ve her platformdaki etiketleri ve metnin cümleleri girilir. Cümlelerdeki seviyenin numarası için {n}, kazanılanın adı için {name} gibi süslü parantezli adlar paylaşım sırasında doldurulur. Sekmenin önizlemesi, kaydetmeden önce kişinin göreceği kartı ve metni her başarı türü, platform ve dil için gösterir ve metnin X'teki uzunluğunu sayar. Özel açılış sekmesinde, Cumhuriyet Bayramı gibi özel günler ya da herkesin bilmesi gereken kritik konular için platform açılırken görünen bir pencere hazırlanır: Türkçe ve İngilizce başlık ve metin, dört renk takımından biriyle çizilen yedi animasyondan biri (konfeti, havai fişek, gül yaprakları, kar, ışık halkası, anma günleri için ağır ve sade bir pencere, kritik uyarı), animasyonun ortasında gösterilen bir görsel, isteğe bağlı bir düğme ve bağlantı, gösterim zamanı, kitle (ziyaretçiler dâhil herkes, giriş yapan herkes, alt birimleriyle birlikte seçilen birimlerdeki seçilen roller ya da seçilen kişiler) ve sıklık (bir kez, günde bir kez ya da her ziyarette). Bir bildirim, okunduğunun onaylanmasını isteyebilir ve kişi onaylayana kadar her ziyarette gelir. Panel açılışı kişilerin göreceği gibi önizler, kaç kişinin gördüğünü ve onayladığını kimseyi adıyla göstermeden sayar. Kimin neyi gördüğü kişinin kendi veri dosyasında yer alır ve son görülmesinden bir yıl sonra silinir. Ziyaretçinin tarayıcısı gösterilenleri kendinde tutar, sunucu yalnızca sayar. Oturum ve hafta başına çözme sınırları panelden ayarlanabilir, kurallara aykırı bir deneme de geçersiz sayılabilir. Bu işlem için panel o kişinin denemelerini yalnızca vaka adı ve tarihiyle listeler, puanını, süresini ve cevaplarını göstermez. Tam yetkili yöneticiler ayrıca son otuz günün vaka çözüm kaydını görür: Kimin hangi vakayı ne zaman bitirdiği, yarıda kalan bir vakada kaç adımın cevaplandığı, geçersiz sayılan denemeler ve test çözümleri. Bu kayıtta da puan, süre ve cevaplar yer almaz. Kaydın başında kampüs gülünün her yaprağı için o alanda kaç kişinin cevap verdiği ve yaprağın açılması için kaç kişinin daha gerektiği yazar. Yöneticiler, editörler ve vaka yazarları cevap anahtarlarını görebildiği için sıralamada yer almaz ve platformun ortak sayılarının hiçbirine katılmaz. Çözdükleri vakalar test çözümüdür: Notlandırılır ve denemeyle birlikte saklanır, ancak puan, ikiz, kalibrasyon, işaret ya da madalya oluşturmaz ve adımların zorluğunu değiştirmez. Ekranlarında puan yerine rolleri yazar ve bitirdikleri bir test çözümünü baştan başlatabilirler. Rolleri sunucu ayarlarında adı geçen tek bir süper yönetici panelden verir ve kaldırır. Rol verilen kişinin önceki puanı, ikizi, işaretleri ve madalyaları silinir. Bütün rolleri kaldırılan kişinin test çözümleri silinir ve kişi sıfırdan başlar. Henüz yayımlanmamış vakalar, görselleri ve açılış metinlerinin ilk satırlarıyla kartlar hâlinde gösterilir ve dalgalar hâlinde yayımlanabilir: Seçilen vakalar belirlenen zamanlarda açılır ve kapanır, böylece bir dalga ya da haftanın vakası günler öncesinden hazırlanıp kendiliğinden açılır. Bir dalga yalnızca seçilen birimlere, örneğin bir fakülteye ya da bölüme de açılabilir. Personel vakaları akademik ya da idari personel için yazılmıştır. Her vaka, yayından önce kartında başka gruplar seçilmedikçe dosyasında yazan gruplara ulaşır. Okunmamış bir duyuru, kişi platforma girdiğinde küçük bir pencerede açılır. Tam yetkili yöneticiler ayrıca platformu kullanan herkese, seçilen rol ve birimlerdeki kişilere ya da arama ile görev, birim ve profil durumu süzgeçlerinin daralttığı bir listeden tek tek ya da bulunanların hepsi birden seçilen kişilere e-posta gönderebilir. Kişi listesinin her satırında da o kişiye e-posta yazmayı başlatan bir düğme bulunur. E-postanın isteğe bağlı İngilizce sürümü, arayüzü İngilizce olan kişilere gönderilir. E-postalar arka planda, üniversitenin posta sunucusu üzerinden dakikada birkaç tane olmak üzere ve günlük gönderim sınırı aşılmadan gönderilir, giriş kodlarına ise her zaman öncelik verilir. Kişiler bu e-postaları profillerinden kapatabilir, giriş kodları bundan etkilenmez. Editörler vakaları ayrı bir vaka editöründe yazar. Vaka editörü bir vakayı vaka şemasına göre denetler, her çeşidini en iyi ve en kötü cevaplarla çözer ve yayımlanan her sürümü saklar. Yeniden yazılan bir metin, düzenli ifade olarak yazılmış kurallarla puanlanır. Türkçe için yazılan bir kural, doğru bir cevabın alabileceği biçimleri, örneğin olumsuz bir uyarıyı ya da edilgen çatıyı kabul etmeli ve başka bir kelimenin içinde eşleşmemelidir. Büyük-küçük harfe duyarsız eşleştirme Türkçedeki ı ile i harflerini aynı harf saydığından kurallar bunu da hesaba katmaktadır. Vaka bankasındaki her kural, dikkatli bir okurun yazacağı cevaplarla ve kuralı çiğneyen cevaplarla sınanmaktadır. Platformun ayrıca kendi parolasıyla korunan ve ayrı bir veritabanında sentetik kullanıcılarla çalışan bir demo kipi bulunmaktadır. Demo her ziyaretçiye kendi tarayıcısının dilinde açılır ve İngilizce arayüzle girene İngilizce yazılmış vakaları gösterir.

## Mimari

```mermaid
flowchart LR
    subgraph B["Tarayıcı"]
        UI["React 18 arayüzü<br/>ikizim · vakalar · kampüs · sıralama · yarışmalar<br/>vaka editörü · yönetim · hakkında"]
    end
    subgraph S["Python 3.12 · FastAPI"]
        API["REST API"]
        TWIN["Dijital ikiz<br/>Rasch olasılığı · Elo güncellemesi<br/>mühürlü tahminler"]
        SCORE["Puanlama ve değerlendirme<br/>uygun puanlama kuralı · kalibrasyon"]
        NEXT["Vaka seçimi<br/>aralıklı tekrar · 0,65 hedefi"]
        BADGE["Rozet<br/>seviyeler · alan seviyeleri · işaretler · madalyalar"]
        CAMPUS["Kampüs ikizi<br/>birim düzeyleri · k-anonim bilgiler<br/>mühürlü günlük tahmin"]
        CONTEST["Yarışmalar<br/>takımlar · denemeler · sahneler<br/>yarışma rozetleri"]
    end
    DB[("PostgreSQL 16<br/>identity · app · audit")]
    MAIL["Üniversite posta sunucusu<br/>tek kullanımlık giriş kodları<br/>yönetimin e-postaları"]
    WX["Open-Meteo<br/>kampüsteki hava durumu"]
    UI -->|"HTTPS, JSON"| API
    API --> TWIN
    API --> SCORE
    API --> NEXT
    API --> BADGE
    API --> CAMPUS
    API --> CONTEST
    TWIN --> DB
    SCORE --> DB
    NEXT --> DB
    BADGE --> DB
    CAMPUS --> DB
    CONTEST --> DB
    API --> MAIL
    CAMPUS --> WX
```

Sunucu, PostgreSQL 16 ile psycopg 3 üzerinden çalışan, Python 3.12 ile yazılmış bir FastAPI uygulamasıdır. Veritabanı kimlik bilgilerini, platformun verilerini ve denetim kayıtlarını ayrı şemalarda tutar. Arayüz, esbuild ile tek bir pakete derlenen bir React 18 uygulamasıdır. Platform konteynerlerde çalışmaktadır. Her değişiklik, gerçek bir tarayıcıda yürütülen uçtan uca testler dâhil 3.000'den fazla denetimden oluşan otomatik bir test paketiyle sınanır.

## Kullanıma açılmadan önce yapılan değerlendirme

Platformun kuralları, gerçek kullanıcılara açılmadan önce bir simülasyon ortamında değerlendirilmiştir. Bu ortam, platformun kendi puanlama, kestirim ve seçim kodunu sentetik kullanıcılarla ve üniversite örnek alınarak kurulmuş sentetik bir kampüsle çalıştırmaktadır. Aynı sentetik kullanıcılar gerçek sunucu üzerinden de çalıştırılmış ve iki ortam adım adım aynı sonucu vermiştir. Yukarıda anlatılan kuralların bir bölümü bu değerlendirmenin sonucunda belirlenmiştir: Zorluk katsayısının düzeni, hâlenin dayandığı hata varyansı, tekrarın yalnızca sırası geldiğinde öne alınması, güven beyanlarının %50'lik alt sınır hesaba katılarak yorumlanması, ipucu deneyinin adım düzeyinde yapılması ve birimlerin bütün cevaplardan kestirilmesi. Vaka bankası da kullanıma açılmadan önce gözden geçirilmiştir. Her vakanın Türkçesi anlaşılırlık açısından yeniden düzenlenmiş, yeniden yazılan metinleri puanlayan kurallar da doğal Türkçeyle yazılmış cevaplarla sınanarak doğru bir cevaba eksik puan verdikleri her yerde düzeltilmiştir. Değerlendirme, ISAS 2026'da sunulan *Personal and Campus Digital Twins for AI Literacy: Role and Discipline-Based Preliminary Evaluation in a Synthetic Campus* başlıklı bildiride anlatılmaktadır (10th International Symposium on Innovative Approaches in Smart Technologies, Ankara, Türkiye, Aralık 2026). Simülasyon ortamı bu depoda yer almaz.

## Bu depo hakkında

Platformun kaynak kodu bu depoda, görünürlük sağlamak ve yazarlığını kayıt altına almak amacıyla yayımlanmaktadır. Depoda sunucu (`server/`), arayüz (`ui/`), arayüz çevirileri (`i18n/`) ve derleme betiği (`build.mjs`) yer alır. Vaka bankası, veritabanı şeması ve geçişleri, ziyaret kaydının kullandığı ülke veritabanı, kurulum yapılandırması, işletme belgeleri, test paketi, iç araçlar, sentetik kullanıcı üreticisi ve görseller ise depoda yer almaz. Bu nedenle platform bu depodan çalıştırılamaz. Platformun herhangi bir biçimde çalıştırılması yazılı izne bağlıdır (bkz. [Lisans](#lisans)).

## Platformun geliştirilme süreci

Platform, insan ile yapay zekânın işbirliğiyle geliştirilmiştir. Platformun temel çıkış noktası insan entelektüel birikimi ve uzmanlığıdır. Eğitsel tasarımı, yedi alanlı çerçeveyi, ölçme modelini ve mahremiyetle ilgili her kararı geliştiriciler belirlemiş, çalışmanın her aşamasını yönlendirmiş ve denetlemiştir. Kod, vaka metinleri ve görseller, geliştiricilerin yönlendirmesiyle yapay zekâ araçlarının yardımıyla üretilmiş, geliştiriciler tarafından gözden geçirilmiş ve sınanmıştır. Rozet amblemleri, avatarlar ve vaka görselleri gibi görseller üretken görsel modellerle hazırlanmış, bir bölümü de kodla çizilmiştir. Nihai hâl, ancak geliştiricilerin incelemesinden ve onayından sonra sunulmaktadır. Platformun kendisi üretken yapay zekâ içermez.

## Lisans

Bu depo açık kaynaklı değildir, yalnızca kaynağı görülebilir bir depodur. Kod görüntülenebilir ve okunabilir, koda atıf yapılabilir. Buna karşılık platformun kurulması, çalıştırılması, barındırılması, kopyalanması, değiştirilmesi ya da dağıtılması, içeriğinin başka yerde kullanılması ve yapay zekâ modellerinin eğitiminde kullanılması hak sahiplerinin önceden vereceği yazılı izne bağlıdır. Koşulların tamamı İngilizce ve Türkçe olarak [LICENSE](LICENSE) dosyasında yer almaktadır. Talepler Prof. Dr. Utku Köse'ye (utkukose@sdu.edu.tr) iletilebilir.

Telif Hakkı © 2026 Utku Köse ve Enes Şenol. Tüm hakları saklıdır.

## Atıf

Platformdan söz edilirken platforma atıf yapılmasını rica ederiz. Makinece okunabilir atıf bilgileri `CITATION.cff` dosyasında yer almaktadır. Platformun değerlendirmesini anlatan bildiri ISAS 2026'da sunulmuştur. Platformun ve bildirinin BibTeX kayıtlarına İngilizce bölümdeki [Citation](#citation) başlığından ulaşılabilir.

## Kaynakça

Kaynakların tam listesi İngilizce bölümdeki [References](#references) başlığı altında yer almaktadır. Metinde köşeli parantez içinde verilen numaralar bu listedeki kaynaklara karşılık gelir.

## Teşekkür

Platform, Süleyman Demirel Üniversitesi Yapay Zeka Uygulama ve Araştırma Merkezi (YAZEM) için geliştirilmiştir. Geliştiriciler, YAZEM'in kampüste yapay zekâ okuryazarlığına yönelik çalışmalarına verdiği destek için Süleyman Demirel Üniversitesi'ne teşekkür eder.

---

<div align="center">

**Prof. Dr. Utku Köse · Enes Şenol**<br>
Artificial Intelligence Application and Research Center (AIARC / YAZEM) · Süleyman Demirel University · Isparta, Türkiye<br>
[utkukose.com](https://www.utkukose.com) · [ORCID 0000-0002-9652-6415](https://orcid.org/0000-0002-9652-6415) · [github.com/utkukose](https://github.com/utkukose)

<sub>Copyright © 2026 Utku Köse and Enes Şenol. All rights reserved. Source-available, view only.</sub>

</div>
