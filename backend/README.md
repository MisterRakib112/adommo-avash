# Adommo Avash backend (Django REST Framework + PostgreSQL)

The API for the Adommo Avash website. The Next.js frontend (the folder above this one) talks to it.

## Apps

| App | What it holds |
|---|---|
| `accounts` | Users (phone login, role: admin / teacher / student), teacher and student profiles, login / register / me |
| `academics` | Batches, subjects, rooms |
| `routine` | Weekly class sessions (the admin's draft), published copies, clash check (`routine/clash.py`) |
| `availability` | Availability requests, one reply per teacher, free time slots |
| `questions` | Question bank (MCQ and CQ, versions, SSC/HSC sections, measured difficulty) |
| `exams` | Exams built from the bank, published to batches; students' attempts, CQ papers as PDF, marks, ranks and leaderboard (rules in `exams/services.py`) |
| `notifications` | In-app notifications (bell icon) |
| `progress` | Daily goals, streaks, study time, focus timer, practice, mistake book, bookmarks |
| `videos` | YouTube videos for students and how much each one watched |
| `doubts` | Questions students ask teachers |
| `website` | Courses and fees, and the teachers shown on the public website |

## First-time setup (Windows, PowerShell)

1. Install **Python 3.12+** and **PostgreSQL 16+** (remember the password you give the `postgres` user).
2. Create the database (in pgAdmin, or in "SQL Shell (psql)"):
   ```sql
   CREATE DATABASE adommo_avash;
   ```
3. In this `backend` folder:
   ```powershell
   python -m venv venv
   .\venv\Scripts\Activate.ps1
   pip install -r requirements.txt
   copy .env.example .env
   ```
   Open `.env` and put your PostgreSQL password into `DATABASE_URL`.
4. Create the tables and load the demo data:
   ```powershell
   python manage.py migrate
   python manage.py seed_demo
   ```
5. Start the API:
   ```powershell
   python manage.py runserver
   ```
   It runs at http://localhost:8000/api/ . The Django admin site is at http://localhost:8000/django-admin/ (log in with 01700000001 / admin123).

## Every day

```powershell
cd backend
.\venv\Scripts\Activate.ps1
python manage.py runserver
```

## Useful commands

| Command | What it does |
|---|---|
| `python manage.py test` | Runs the API tests (`tests/`) |
| `python manage.py seed_demo --reset` | Deletes ALL data and loads the demo data again. Only on a database on this computer |
| `python manage.py seed_activity_demo` | 60 days of made-up study activity for the demo students. Local SQLite only |
| `python manage.py seed_exam_demo --minutes 10` | Made-up exams and marks for the demo students, one running now. After `seed_activity_demo`. Local SQLite only |
| `python manage.py cq_trial` | Compares AI marks with a teacher's marks on real CQ answers, see below |
| `python manage.py makemigrations` then `migrate` | After changing a model |

## Question bank (`seed/questions.json`, `seed/hsc-straight-line.json`, `seed/hsc-circle.json`, `seed/hsc-complex-numbers.json`, `seed/ssc-general-math.json`, `seed/hsc-ict-number-systems-cq.json`)

One question per line; an MCQ has the letter of the correct option in `answer`, a CQ has `parts`. `seed_demo` loads the files, and the migrations
`questions/0002` to `0009` put them on the live site. New questions go in a new file with its own migration. Math goes between `$` signs. A figure is a file in the frontend's
`public/question-figures/`, written in a question or an option as `![what it shows](/question-figures/ssc-higher-math/49.png)`.

A CQ has a stem and 3 or 4 parts. Each part has its marks and a model answer, and the marks add up to 10. Students get
them only in CQ exams, never in practice.

## CQ exams

An exam has only MCQs or only CQs. In a CQ exam the student reads the questions on the site and writes on paper. They can send photos until
15 minutes after the end (`UPLOAD_TIME` in `exams/models.py`), 3 per question at most. `exams/pdf.py` makes one PDF of them when somebody opens it.
A teacher of the subject, the one who made the exam or the admin gives marks for every part under **CQ review**, for a paper that is handed in
also before the exam is over. The student sees the marks and the model answers when the time for photos is over for everyone. CQ marks have no rank and do not count for the leaderboard, the mistake book or question numbers.

The photos are in the database, up to 300 KB each. When all papers of an exam are marked, the admin can delete its photos in CQ review; the marks stay.
Neon's free database holds 1 GB, so no new CQ exam can be published while photos fill more than 600 MB (`MAX_PHOTO_MB` in `exams/models.py`).

### AI suggestions

With `GROQ_API_KEY` set (on Render under **Environment**, locally in `.env`), CQ review has a button **Ask the AI**. Groq reads the photos and
suggests marks with a reason for every part (`exams/ai.py`). The teacher decides: nothing counts until they save the marks, and students never see
the suggestions. The photos, questions and model answers are sent, but no name, phone number or id. Students are told not to write those on the paper.

- Groq's free plan allows 100 requests and 200,000 tokens a day, 8,000 tokens a minute. A paper needs one request per photo, one per question, and one to
  find out which question each answer belongs to, when the student did not write every number.
  When the minute is used up the page waits and goes on; what is done is kept.
- Turn on **Zero Data Retention** in Groq's Data Controls, because these are papers of students.
- The model `qwen/qwen3.8-27b` is a preview model. Groq can stop it at short notice; then change `MODEL`.

## CQ marking trial

Before AI helps with the marks, `cq_trial` shows how close three Claude models come to a teacher's marks. It reads the CQs from the
database in `.env` and changes nothing there.

1. `pip install -r requirements-trial.txt`
2. Add the CQs to the question bank. The number of a CQ is in its address in `/django-admin/questions/question/`.
3. Run `python manage.py cq_trial`. The first time it makes `cq_trial/marks.csv`. Write one row per answer with the teacher's marks. Leave
   `d` empty for a CQ with 3 parts:
   ```
   answer,question,a,b,c,d
   1,1334,1,2,2,3
   2,1335,2,3,4,
   ```
4. Put the photos of answer 1 in the folder `cq_trial/1/`, up to 3 JPG or PNG files, named in page order. **Cover the student's name,
   roll and phone number first**: the photos go to Anthropic, the company that makes Claude.
5. Put `ANTHROPIC_API_KEY=` and the key in `.env`. The key must have credit.
6. Run `python manage.py cq_trial` again. It checks the files and says roughly what it will cost. Then add `--run` to start.

It prints how often each model gave the teacher's marks. `cq_trial/results.csv` has every mark, comment and what the AI read. Answers in
that file are not paid for again: delete it to start over, for example after changing a model answer. The folder is never put in git.

## Keeping the live API awake

Render's free plan stops the API after 15 minutes without visitors, and the next visitor then waits about a minute. To prevent that, let a free
service such as [cron-job.org](https://cron-job.org) open `https://adommo-avash-api.onrender.com/api/health/` every 10 minutes. (A GitHub Actions
schedule did not work: GitHub ran it about 4 times a day.) That address does not use the database, so Neon can still sleep and its free hours last.
Render gives 750 free hours a month, enough for one API that is always awake.

## Demo accounts (from `seed_demo`)

| Role | Phone | Password |
|---|---|---|
| Admin | 01700000001 | admin123 |
| Teachers | 01700000002 (Mr. Karim), 04, 05, 06 | teacher123 |
| Students | 01700000003 (HSC 26-A), 07, 08 (SSC Bangla), 09 (SSC English), 10 | student123 |

## Main API addresses

All start with `/api/`. Every request except login, register and the batch list needs the header
`Authorization: Bearer <access token>`.

| Address | Who | What |
|---|---|---|
| `POST auth/login/`, `POST auth/register/`, `GET auth/me/`, `POST auth/refresh/` | anyone / logged in | Login with phone + password, JWT tokens. 429 after too many wrong passwords (`accounts/login_limit.py`). A new password logs out every device |
| `health/` | anyone | "ok" while the server runs, without using the database |
| `students/`, `teachers/` | admin | List, add, edit; DELETE deactivates |
| `public/teachers/`, `public/fees/` | anyone | What the website shows |
| `fees/` (+ `reorder/`, `{id}/duplicate/`) | admin | Courses and fees on the website |
| `batches/`, `subjects/`, `rooms/` | read: logged in, change: admin | Academic setup |
| `routine/sessions/` | admin | The draft routine (server checks clashes) |
| `routine/status/`, `routine/publish/`, `routine/discard/` | admin | Draft vs published |
| `routine/published/` | logged in | Published routine, filtered for the user |
| `availability/requests/` (+ `{id}/close/`, `{id}/respond/`) | admin / teachers | Availability |
| `questions/` | admin + teachers | Question bank (teachers edit only their own) |
| `exams/` (+ `{id}/publish/`) | admin + teachers | Exams |
| `notifications/`, `notifications/read-all/` | logged in | Bell icon |
| `dashboard/` | logged in | Numbers for the dashboard |
| `student/overview/` | students | Everything on the student home page |
| `student/activity/?days=7` or `30` | students | Daily rows for the charts |
| `student/goals/` | students | Read and change daily goals |
| `student/heartbeat/` | students | Adds active study time, sent every 30 seconds |
| `student/focus/`, `student/focus/log/` | students | Focus timer: start, see, throw away; add its time to the day |
| `student/badges/` | students | Badges and how far each one is |
| `student/practice/` | students | Subjects and chapters to practise |
| `student/practice/sets/` | students | POST: a new set of up to 10 questions, without answers |
| `student/practice/sets/{id}/answer/` | students | POST one answer, get the correct option and explanation |
| `student/mistakes/` | students | Mistake book: in after a wrong answer, out after one correct answer |
| `student/bookmarks/`, `student/bookmarks/{question id}/` | students | List; PUT adds, DELETE removes |
| `videos/` | admin | The YouTube videos for students |
| `student/videos/`, `student/videos/{id}/watch/` | students | Videos of the own level and version; POST what was played |
| `doubts/`, `doubts/{id}/photo/`, `doubts/{id}/answer/` | by role | Questions to teachers. Students ask and see their own, teachers answer for their subjects, admin all |
| `student/exams/`, `student/exams/{id}/` | students | Exams of the own batch; one exam, with its questions (no answers) while the student takes it |
| `student/exams/{id}/start/`, `student/exams/{id}/submit/` | students | POST: start or go on; hand in |
| `student/exams/{id}/answers/` | students | PUT `{answers: [{question, option}]}`: save. 409 = not open any more |
| `student/results/`, `student/results/{exam id}/` | students | Marks and rank in batch, after the exam is over; one result with the correct answers |
| `student/leaderboard/?period=daily`, `weekly` or `monthly` | students | Exam marks added up: first name, batch, marks |

## Online exams: the rules

- When the correct option of a question is changed, the marks, ranks and leaderboard of its exams change too.
- One try per exam. It ends at `start_at` + `duration_minutes` for everyone, also for a student who starts late.
- The server keeps the time. Answers are still taken 30 seconds after the end (`GRACE` in `exams/models.py`), for slow networks.
  Marks, ranks and correct answers are sent only after that.
- Every answer is saved at once. An attempt that was never handed in counts with its saved answers.
- There is no background worker. Finished attempts are added to activity, mistake book and question numbers when a student
  opens a page (`count_finished_exams`): their own first, then up to 20 in total.
- They count for the Dhaka day the exam started on. A past day can become a goal-met day this way, but never loses it.
- A question without an answer gets 0 marks. It is not counted as answered and does not go into the mistake book.
- Rank in batch: equal marks share a rank and the next one is skipped (1, 1, 3). Only students who took the exam are ranked.
- Leaderboard: marks of all finished exams that started today, this week (from Saturday) or this month, for students of the
  same level and version. Top 10 and the student's own place. Students with 0 marks are not listed.
- The questions of an exam that is not over, drafts too, are left out of practice, mistake book and bookmarks.
