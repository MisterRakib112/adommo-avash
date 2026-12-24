# Matrix and Determinant
A matrix is a table of numbers in rows and columns. A determinant is one number found from a square matrix.

## Key ideas
- **Order** of a matrix is rows × columns. You can add two matrices only if their orders are the same.
- **Multiplication** $AB$ is possible only when the columns of $A$ equal the rows of $B$. In general $AB \neq BA$.
- **Identity matrix** $I$ has 1 on the main diagonal and 0 elsewhere, so $AI = IA = A$.
- **Singular matrix** has determinant 0 and has no inverse.
- **Symmetric:** $A^T = A$. **Skew-symmetric:** $A^T = -A$. **Idempotent:** $A^2 = A$. **Nilpotent:** $A^n = 0$. **Involutory:** $A^2 = I$.
- A determinant is 0 if two rows (or columns) are the same or proportional. Swapping two rows changes its sign.

## Formulas
- $\begin{vmatrix} a & b \\ c & d \end{vmatrix} = ad - bc$
- Cofactor: $(-1)^{i+j} \times$ minor
- Inverse: $A^{-1} = \frac{1}{|A|}\,\mathrm{adj}\,A$
- For $2 \times 2$: $\begin{pmatrix} a & b \\ c & d \end{pmatrix}^{-1} = \frac{1}{ad - bc}\begin{pmatrix} d & -b \\ -c & a \end{pmatrix}$
- Cramer's rule: $x = \frac{D_x}{D}$, $\; y = \frac{D_y}{D}$, $\; z = \frac{D_z}{D}$, with $D \neq 0$
- $(AB)^{-1} = B^{-1}A^{-1}$ and $(AB)^T = B^TA^T$

## Example
Find the inverse of $A = \begin{pmatrix} 2 & 1 \\ 5 & 3 \end{pmatrix}$.
$|A| = 2 \times 3 - 1 \times 5 = 1$
$A^{-1} = \begin{pmatrix} 3 & -1 \\ -5 & 2 \end{pmatrix}$

# Vector
Vectors in space are written with the unit vectors $\hat{i}$, $\hat{j}$ and $\hat{k}$. Most questions use the dot and cross products.

## Key ideas
- If $\vec{a} = a_1\hat{i} + a_2\hat{j} + a_3\hat{k}$, then $|\vec{a}| = \sqrt{a_1^2 + a_2^2 + a_3^2}$.
- **Parallel vectors:** $\frac{a_1}{b_1} = \frac{a_2}{b_2} = \frac{a_3}{b_3}$, or $\vec{a} \times \vec{b} = 0$.
- **Perpendicular vectors:** $\vec{a} \cdot \vec{b} = 0$.
- **Coplanar vectors:** three vectors lie in one plane if $\vec{a} \cdot (\vec{b} \times \vec{c}) = 0$.
- **Direction cosines** satisfy $\cos^2\alpha + \cos^2\beta + \cos^2\gamma = 1$.

## Formulas
- $\vec{a}\cdot\vec{b} = |\vec{a}||\vec{b}|\cos\theta = a_1b_1 + a_2b_2 + a_3b_3$
- $\vec{a}\times\vec{b} = \begin{vmatrix} \hat{i} & \hat{j} & \hat{k} \\ a_1 & a_2 & a_3 \\ b_1 & b_2 & b_3 \end{vmatrix}$
- Projection of $\vec{b}$ on $\vec{a}$: $\frac{\vec{a}\cdot\vec{b}}{|\vec{a}|}$
- Unit vector perpendicular to both: $\pm\frac{\vec{a}\times\vec{b}}{|\vec{a}\times\vec{b}|}$
- Area of a triangle: $\frac{1}{2}|\vec{a}\times\vec{b}|$
- Line through $\vec{a}$ parallel to $\vec{b}$: $\vec{r} = \vec{a} + t\vec{b}$

## Example
Find the angle between $\vec{a} = \hat{i} + 2\hat{j} + 3\hat{k}$ and $\vec{b} = 3\hat{i} - 2\hat{j} + \hat{k}$.
$\vec{a}\cdot\vec{b} = 3 - 4 + 3 = 2$ and $|\vec{a}| = |\vec{b}| = \sqrt{14}$
$\cos\theta = \frac{2}{14} = \frac{1}{7}$, so $\theta \approx 81.8^\circ$.

# সরলরেখা (Straight Line)
টাইপ ধরে ধরে ম্যাথ: ৯৮টি টাইপ বুঝিয়ে লেখা, সঙ্গে ২৬৫টি ম্যাথ।

## যেভাবে পড়বে
১. **চেনার উপায়** পড়ে বোঝো, কোন প্রশ্ন এই টাইপে পড়ে।
২. **মূল কথা** আর **সূত্র** পড়ো। সূত্রটি কেন কাজ করে, সেটি বুঝলে মুখস্থ করতে হয় না।
৩. **ধাপে ধাপে** অংশে বাঁ পাশে নিয়ম, ডান পাশে একটি ছোট নমুনা আছে। দুইটি মিলিয়ে পড়ো।
৪. এবার **এই টাইপের ম্যাথ** খাতায় করো।

## সব ভাগ
- [ভাগ ১: বিন্দু ও দূরত্ব](/notes/hsc/higher-math-1st-paper/straight-line/1)
- [ভাগ ২: পোলার স্থানাঙ্ক](/notes/hsc/higher-math-1st-paper/straight-line/2)
- [ভাগ ৩: অন্তর্বিভক্তি ও বহির্বিভক্তি](/notes/hsc/higher-math-1st-paper/straight-line/3)
- [ভাগ ৪: সামান্তরিক ও ভরকেন্দ্র](/notes/hsc/higher-math-1st-paper/straight-line/4)
- [ভাগ ৫: ক্ষেত্রফল](/notes/hsc/higher-math-1st-paper/straight-line/5)
- [ভাগ ৬: সমরেখ ও ক্ষেত্রফলের শর্টকাট](/notes/hsc/higher-math-1st-paper/straight-line/6)
- [ভাগ ৭: সঞ্চারপথ](/notes/hsc/higher-math-1st-paper/straight-line/7)
- [ভাগ ৮: ঢাল ও সরলরেখার সমীকরণ](/notes/hsc/higher-math-1st-paper/straight-line/8)
- [ভাগ ৯: অক্ষের সমান্তরাল ও ছেদক আকার](/notes/hsc/higher-math-1st-paper/straight-line/9)
- [ভাগ ১০: ছেদক অংশের শর্ত ও লম্ব আকার](/notes/hsc/higher-math-1st-paper/straight-line/10)
- [ভাগ ১১: রেখা দিয়ে গঠিত আকৃতি](/notes/hsc/higher-math-1st-paper/straight-line/11)
- [ভাগ ১২: সমান্তরাল ও লম্ব রেখা](/notes/hsc/higher-math-1st-paper/straight-line/12)
- [ভাগ ১৩: কোণ, সমবিন্দু ও ত্রিভুজের কেন্দ্র](/notes/hsc/higher-math-1st-paper/straight-line/13)
- [ভাগ ১৪: লম্ব দূরত্ব](/notes/hsc/higher-math-1st-paper/straight-line/14)
- [ভাগ ১৫: কোণের সমদ্বিখণ্ডক](/notes/hsc/higher-math-1st-paper/straight-line/15)
- [ভাগ ১৬: প্রতিবিম্ব](/notes/hsc/higher-math-1st-paper/straight-line/16)

## এক নজরে মূল কথা
- রেখাটি x অক্ষের ধনাত্মক দিকের সঙ্গে $\theta$ কোণ করলে তার **ঢাল** $m = \tan\theta$।
- **সমান্তরাল রেখার** ঢাল সমান। **লম্ব রেখার** ক্ষেত্রে $m_1m_2 = -1$।
- $ax + by + c = 0$ এর সমান্তরাল রেখা $ax + by + k = 0$, আর লম্ব রেখা $bx - ay + k = 0$।
- তিনটি বিন্দু দিয়ে গঠিত ত্রিভুজের ক্ষেত্রফল শূন্য হলে বিন্দু তিনটি একই সরলরেখায় থাকে।
- কোনো শর্ত মেনে চলা বিন্দুর চলার পথকে **সঞ্চারপথ** বলে।

## সূত্র
- দুই বিন্দুর দূরত্ব: $\sqrt{(x_1 - x_2)^2 + (y_1 - y_2)^2}$
- $m_1 : m_2$ অনুপাতে অন্তর্বিভক্তি: $x = \frac{m_1x_2 + m_2x_1}{m_1 + m_2}$, $\; y = \frac{m_1y_2 + m_2y_1}{m_1 + m_2}$
- ত্রিভুজের ক্ষেত্রফল: $\frac{1}{2}|x_1(y_2 - y_3) + x_2(y_3 - y_1) + x_3(y_1 - y_2)|$
- ঢাল আকার: $y = mx + c$। দুই বিন্দু দিয়ে যাওয়া রেখা: $\frac{y - y_1}{y_1 - y_2} = \frac{x - x_1}{x_1 - x_2}$
- ছেদক আকার: $\frac{x}{a} + \frac{y}{b} = 1$। লম্ব আকার: $x\cos\alpha + y\sin\alpha = p$
- দুই রেখার মাঝের কোণ: $\tan\phi = \pm\frac{m_1 - m_2}{1 + m_1m_2}$
- বিন্দু থেকে রেখার লম্ব দূরত্ব: $\frac{|ax_1 + by_1 + c|}{\sqrt{a^2 + b^2}}$
- পোলার স্থানাঙ্ক: $x = r\cos\theta$, $\; y = r\sin\theta$

## উদাহরণ
$(2, 1)$ বিন্দু থেকে $3x + 4y - 5 = 0$ রেখার দূরত্ব নির্ণয় কর।
$d = \frac{|3 \times 2 + 4 \times 1 - 5|}{\sqrt{3^2 + 4^2}} = \frac{5}{5} = 1$ একক

## কোন প্রশ্ন কোন টাইপে
প্রশ্নে কী লেখা আছে দেখে টাইপ খুঁজে নাও। টাইপের নম্বরে চাপ দিলে সেই টাইপটি খুলবে।
### [ভাগ ১: বিন্দু ও দূরত্ব](/notes/hsc/higher-math-1st-paper/straight-line/1)
| টাইপ | প্রশ্নে যা লেখা থাকে | প্রথম কাজ |
| [১](/notes/hsc/higher-math-1st-paper/straight-line/1#টাইপ-১) | x অক্ষ বা y অক্ষ থেকে বিন্দুর দূরত্ব | কোটি বা ভুজের পরমমান নাও |
| [২](/notes/hsc/higher-math-1st-paper/straight-line/1#টাইপ-২) | দুইটি বিন্দুর মধ্যকার দূরত্ব | দূরত্বের সূত্র বসাও |
| [৩](/notes/hsc/higher-math-1st-paper/straight-line/1#টাইপ-৩) | তিনটি বিন্দু একই সরলরেখায় | AB, BC, AC বের করো |
| [৪](/notes/hsc/higher-math-1st-paper/straight-line/1#টাইপ-৪) | সমদ্বিবাহু, সমবাহু বা সমকোণী ত্রিভুজের শীর্ষ | তিন বাহু বের করো |
| [৫](/notes/hsc/higher-math-1st-paper/straight-line/1#টাইপ-৫) | সামান্তরিক, আয়ত, রম্বস বা বর্গের শীর্ষ | চার বাহু ও দুই কর্ণ বের করো |
| [৬](/notes/hsc/higher-math-1st-paper/straight-line/1#টাইপ-৬) | বিন্দুগুলো একটি বৃত্তের উপর, কেন্দ্র দেওয়া | কেন্দ্র থেকে প্রতিটির দূরত্ব বের করো |
| [৭](/notes/hsc/higher-math-1st-paper/straight-line/1#টাইপ-৭) | ব্যাসার্ধ, কেন্দ্র ও জ্যা এর মধ্যবিন্দু দেওয়া | কেন্দ্র থেকে মধ্যবিন্দুর দূরত্ব বের করো |
| [৮](/notes/hsc/higher-math-1st-paper/straight-line/1#টাইপ-৮) | সমবাহু ত্রিভুজের দুই শীর্ষ দেওয়া, তৃতীয়টি চাই | তৃতীয় শীর্ষ $(x,y)$ ধরো |
| [৯](/notes/hsc/higher-math-1st-paper/straight-line/1#টাইপ-৯) | একটি বিন্দু দুইটি বিন্দু থেকে সমদূরবর্তী | দুই দূরত্ব সমান লেখো |
| [১০](/notes/hsc/higher-math-1st-paper/straight-line/1#টাইপ-১০) | দূরত্ব দেওয়া, ভুজ বা কোটি অজানা | বিন্দুটি এক চলকে ধরো |
| [১১](/notes/hsc/higher-math-1st-paper/straight-line/1#টাইপ-১১) | অক্ষ থেকে দূরত্ব ও বিন্দু থেকে দূরত্ব সমান | পরমমান = দূরত্বের সূত্র |
### [ভাগ ২: পোলার স্থানাঙ্ক](/notes/hsc/higher-math-1st-paper/straight-line/2)
| টাইপ | প্রশ্নে যা লেখা থাকে | প্রথম কাজ |
| [১২](/notes/hsc/higher-math-1st-paper/straight-line/2#টাইপ-১২) | $(r,\theta)$ বিন্দু দেওয়া, কার্তেসীয় স্থানাঙ্ক চাই | $x=r\cos\theta,~y=r\sin\theta$ |
| [১৩](/notes/hsc/higher-math-1st-paper/straight-line/2#টাইপ-১৩) | $(x,y)$ বিন্দু দেওয়া, পোলার স্থানাঙ্ক চাই | $r$ বের করো, তারপর চতুর্ভাগ দেখো |
| [১৪](/notes/hsc/higher-math-1st-paper/straight-line/2#টাইপ-১৪) | $x,y$ এর সমীকরণ দেওয়া, পোলার সমীকরণ চাই | $x,y$ এর জায়গায় $r,\theta$ বসাও |
| [১৫](/notes/hsc/higher-math-1st-paper/straight-line/2#টাইপ-১৫) | $r,\theta$ এর সমীকরণ দেওয়া, কার্তেসীয় সমীকরণ চাই | $r\cos\theta,~r\sin\theta$ বা $r^{2}$ তৈরি করো |
| [১৬](/notes/hsc/higher-math-1st-paper/straight-line/2#টাইপ-১৬) | দুইটি পোলার বিন্দুর মধ্যবর্তী দূরত্ব | পোলার দূরত্বের সূত্র বসাও |
### [ভাগ ৩: অন্তর্বিভক্তি ও বহির্বিভক্তি](/notes/hsc/higher-math-1st-paper/straight-line/3)
| টাইপ | প্রশ্নে যা লেখা থাকে | প্রথম কাজ |
| [১৭](/notes/hsc/higher-math-1st-paper/straight-line/3#টাইপ-১৭) | রেখাংশকে দেওয়া অনুপাতে অন্তর্বিভক্ত করে | যোগের সূত্র বসাও |
| [১৮](/notes/hsc/higher-math-1st-paper/straight-line/3#টাইপ-১৮) | রেখাংশকে সমান তিন ভাগে ভাগ করে | অনুপাত $1:2$ ও $2:1$ নাও |
| [১৯](/notes/hsc/higher-math-1st-paper/straight-line/3#টাইপ-১৯) | রেখাংশকে বহির্বিভক্ত করে, বা বর্ধিত করা হয় | বিয়োগের সূত্র বসাও |
| [২০](/notes/hsc/higher-math-1st-paper/straight-line/3#টাইপ-২০) | একটি বিন্দু রেখাংশকে কী অনুপাতে বিভক্ত করে | অনুপাত $k:1$ ধরো |
| [২১](/notes/hsc/higher-math-1st-paper/straight-line/3#টাইপ-২১) | x অক্ষ বা y অক্ষ রেখাংশকে কী অনুপাতে বিভক্ত করে | কোটির বা ভুজের অনুপাত নাও |
| [২২](/notes/hsc/higher-math-1st-paper/straight-line/3#টাইপ-২২) | $ax+by+c=0$ রেখা কী অনুপাতে বিভক্ত করে | বিভাজন বিন্দু $k$ দিয়ে লিখে রেখায় বসাও |
### [ভাগ ৪: সামান্তরিক ও ভরকেন্দ্র](/notes/hsc/higher-math-1st-paper/straight-line/4)
| টাইপ | প্রশ্নে যা লেখা থাকে | প্রথম কাজ |
| [২৩](/notes/hsc/higher-math-1st-paper/straight-line/4#টাইপ-২৩) | সামান্তরিকের তিনটি শীর্ষ দেওয়া, চতুর্থটি চাই | পাশের দুই শীর্ষ যোগ, বিপরীতটি বিয়োগ |
| [২৪](/notes/hsc/higher-math-1st-paper/straight-line/4#টাইপ-২৪) | রম্বস বা বর্গের তিন শীর্ষ দেওয়া, ক্ষেত্রফলও চাই | চতুর্থ শীর্ষ বের করো, তারপর ক্ষেত্রফল |
| [২৫](/notes/hsc/higher-math-1st-paper/straight-line/4#টাইপ-২৫) | প্রশ্নে “ভরকেন্দ্র” বা সমান ক্ষেত্রফলের তিন ত্রিভুজ | তিন শীর্ষের গড় নাও |
| [২৬](/notes/hsc/higher-math-1st-paper/straight-line/4#টাইপ-২৬) | ত্রিভুজের তিন বাহুর মধ্যবিন্দু দেওয়া, শীর্ষ চাই | পাশের দুই মধ্যবিন্দু যোগ, বিপরীতটি বিয়োগ |
| [২৭](/notes/hsc/higher-math-1st-paper/straight-line/4#টাইপ-২৭) | MCQ: মধ্যবিন্দু, সমান ভাগ বা অনুপাত থেকে বিন্দু | ভুজ ও কোটি কত বদলায়, বের করো |
### [ভাগ ৫: ক্ষেত্রফল](/notes/hsc/higher-math-1st-paper/straight-line/5)
| টাইপ | প্রশ্নে যা লেখা থাকে | প্রথম কাজ |
| [২৮](/notes/hsc/higher-math-1st-paper/straight-line/5#টাইপ-২৮) | ত্রিভুজের তিন শীর্ষ দেওয়া, ক্ষেত্রফল চাই | শীর্ষগুলো পাশাপাশি লিখে আড়াআড়ি গুণ |
| [২৯](/notes/hsc/higher-math-1st-paper/straight-line/5#টাইপ-২৯) | শীর্ষ থেকে বিপরীত বাহুর উপর লম্বের দৈর্ঘ্য চাই | ক্ষেত্রফল ও ভূমি, দুইটিই বের করো |
| [৩০](/notes/hsc/higher-math-1st-paper/straight-line/5#টাইপ-৩০) | চতুর্ভুজের চার শীর্ষ দেওয়া, ক্ষেত্রফলের কথা আছে | শীর্ষগুলো ঘুরে আসার ক্রমে সাজাও |
| [৩১](/notes/hsc/higher-math-1st-paper/straight-line/5#টাইপ-৩১) | ত্রিভুজের ক্ষেত্রফল দেওয়া, শীর্ষে x, y বা t আছে | ক্ষেত্রফলের সূত্র = দেওয়া মান |
| [৩২](/notes/hsc/higher-math-1st-paper/straight-line/5#টাইপ-৩২) | “p বর্জিত” বা “সবচেয়ে বড় মান” প্রমাণ | সারি বিয়োগ করে নির্ণায়ক ছোট করো |
### [ভাগ ৬: সমরেখ ও ক্ষেত্রফলের শর্টকাট](/notes/hsc/higher-math-1st-paper/straight-line/6)
| টাইপ | প্রশ্নে যা লেখা থাকে | প্রথম কাজ |
| [৩৩](/notes/hsc/higher-math-1st-paper/straight-line/6#টাইপ-৩৩) | MCQ: তিন শীর্ষ থেকে দ্রুত ক্ষেত্রফল চাই | একটি শীর্ষ সব শীর্ষ থেকে বিয়োগ |
| [৩৪](/notes/hsc/higher-math-1st-paper/straight-line/6#টাইপ-৩৪) | ত্রিভুজের শীর্ষ পোলার স্থানাঙ্কে দেওয়া | দুই বাহু ও মাঝের কোণ বের করো |
| [৩৫](/notes/hsc/higher-math-1st-paper/straight-line/6#টাইপ-৩৫) | “সমরেখ হবে” বা “সমরেখ হলে”, সঙ্গে a বা t | নির্ণায়ক = 0, অথবা ঢাল সমান |
| [৩৬](/notes/hsc/higher-math-1st-paper/straight-line/6#টাইপ-৩৬) | বাহু বা মধ্যমার মধ্যবিন্দু দেওয়া, ক্ষেত্রফল চাই | ছোট ত্রিভুজ বের করে 4 বা 16 গুণ |
| [৩৭](/notes/hsc/higher-math-1st-paper/straight-line/6#টাইপ-৩৭) | চার বিন্দু দেওয়া, AB রেখা CD কে বিভক্ত করে | ছেদবিন্দু k দিয়ে লিখে সমরেখের শর্ত |
### [ভাগ ৭: সঞ্চারপথ](/notes/hsc/higher-math-1st-paper/straight-line/7)
| টাইপ | প্রশ্নে যা লেখা থাকে | প্রথম কাজ |
| [৩৮](/notes/hsc/higher-math-1st-paper/straight-line/7#টাইপ-৩৮) | একটি বিন্দু থেকে দূরত্ব সব সময় একই | P(x, y) ধরে দূরত্ব = দেওয়া মান |
| [৩৯](/notes/hsc/higher-math-1st-paper/straight-line/7#টাইপ-৩৯) | “অক্ষ থেকে দূরত্ব … এর তিন গুণ, অর্ধেক, সমান” | প্রশ্নের বাক্যটি সমীকরণে লেখো |
| [৪০](/notes/hsc/higher-math-1st-paper/straight-line/7#টাইপ-৪০) | দুই বিন্দু থেকে দূরত্বের অনুপাত বা বর্গের অন্তর | PA ও PB দিয়ে শর্তটি লেখো |
| [৪১](/notes/hsc/higher-math-1st-paper/straight-line/7#টাইপ-৪১) | চলমান বিন্দু দিয়ে তৈরি ত্রিভুজের ক্ষেত্রফল স্থির | ক্ষেত্রফলের সূত্রে (x, y) বসাও |
| [৪২](/notes/hsc/higher-math-1st-paper/straight-line/7#টাইপ-৪২) | চলমান বিন্দুতে সমকোণ বা সমকোণী ত্রিভুজ | পিথাগোরাস: AB² = PA² + PB² |
| [৪৩](/notes/hsc/higher-math-1st-paper/straight-line/7#টাইপ-৪৩) | একটি বিন্দু ও একটি রেখা থেকে সমান দূরে | বিন্দুর দূরত্ব = রেখার লম্ব দূরত্ব |
| [৪৪](/notes/hsc/higher-math-1st-paper/straight-line/7#টাইপ-৪৪) | “t পরিবর্তনশীল হলে” বিন্দুটির সঞ্চারপথ | x = …, y = … লিখে t সরাও |
| [৪৫](/notes/hsc/higher-math-1st-paper/straight-line/7#টাইপ-৪৫) | x, y তে cos θ, sin θ, sec θ বা tan θ আছে | অনুপাত দুইটি একা করে বর্গ করো |
### [ভাগ ৮: ঢাল ও সরলরেখার সমীকরণ](/notes/hsc/higher-math-1st-paper/straight-line/8)
| টাইপ | প্রশ্নে যা লেখা থাকে | প্রথম কাজ |
| [৪৬](/notes/hsc/higher-math-1st-paper/straight-line/8#টাইপ-৪৬) | “ঢাল কত” বা “x অক্ষের সাথে কত কোণ” | কী দেওয়া দেখে তিন সূত্রের একটি |
| [৪৭](/notes/hsc/higher-math-1st-paper/straight-line/8#টাইপ-৪৭) | ঢাল ও অক্ষের ছেদক অংশ, বা মূলবিন্দুগামী | y = mx + c তে বসাও |
| [৪৮](/notes/hsc/higher-math-1st-paper/straight-line/8#টাইপ-৪৮) | একটি বিন্দু দিয়ে যায়, ঢাল বা কোণ দেওয়া | y − y₁ = m(x − x₁) |
| [৪৯](/notes/hsc/higher-math-1st-paper/straight-line/8#টাইপ-৪৯) | দুইটি বিন্দু দিয়ে যায়, সমীকরণ চাই | দুই বিন্দুর সূত্র, বা আগে ঢাল |
| [৫০](/notes/hsc/higher-math-1st-paper/straight-line/8#টাইপ-৫০) | তিন শীর্ষ দেওয়া, মধ্যমার সমীকরণ চাই | বিপরীত বাহুর মধ্যবিন্দু বের করো |
| [৫১](/notes/hsc/higher-math-1st-paper/straight-line/8#টাইপ-৫১) | A(h, k) ও B(k, h) দুই রেখার উপর, AB চাই | AB: x + y = h + k |
### [ভাগ ৯: অক্ষের সমান্তরাল ও ছেদক আকার](/notes/hsc/higher-math-1st-paper/straight-line/9)
| টাইপ | প্রশ্নে যা লেখা থাকে | প্রথম কাজ |
| [৫২](/notes/hsc/higher-math-1st-paper/straight-line/9#টাইপ-৫২) | “x অক্ষের সমান্তরাল” বা “y অক্ষের সমান্তরাল” | x অক্ষ হলে y = b, y অক্ষ হলে x = a |
| [৫৩](/notes/hsc/higher-math-1st-paper/straight-line/9#টাইপ-৫৩) | দুই রেখার ছেদবিন্দুগামী ও অক্ষের সমান্তরাল | আগে দুই সমীকরণ সমাধান |
| [৫৪](/notes/hsc/higher-math-1st-paper/straight-line/9#টাইপ-৫৪) | রেখা দুই অক্ষকে কোথায় ছেদ করে | ডান পাশে 1 বানাও |
| [৫৫](/notes/hsc/higher-math-1st-paper/straight-line/9#টাইপ-৫৫) | “অক্ষদ্বয়ের মধ্যবর্তী খণ্ডিত অংশ” | ছেদক আকার থেকে A(a, 0), B(0, b) |
| [৫৬](/notes/hsc/higher-math-1st-paper/straight-line/9#টাইপ-৫৬) | মূলবিন্দু ও খণ্ডিত অংশের ত্রিখণ্ডন বিন্দু | A, B, তারপর ত্রিখণ্ডন বিন্দু দুইটি |
### [ভাগ ১০: ছেদক অংশের শর্ত ও লম্ব আকার](/notes/hsc/higher-math-1st-paper/straight-line/10)
| টাইপ | প্রশ্নে যা লেখা থাকে | প্রথম কাজ |
| [৫৭](/notes/hsc/higher-math-1st-paper/straight-line/10#টাইপ-৫৭) | অক্ষ হতে সমমানের বা বিপরীত চিহ্নের অংশ ছেদ | x + y = a অথবা x − y = a |
| [৫৮](/notes/hsc/higher-math-1st-paper/straight-line/10#টাইপ-৫৮) | OA ও OB এর যোগফল, অন্তর বা সম্পর্ক দেওয়া | শর্ত থেকে একটিকে অন্যটি দিয়ে লেখো |
| [৫৯](/notes/hsc/higher-math-1st-paper/straight-line/10#টাইপ-৫৯) | অক্ষদ্বয়ের সাথে ত্রিভুজের ক্ষেত্রফল ও একটি বিন্দু | ½ab = ক্ষেত্রফল লেখো |
| [৬০](/notes/hsc/higher-math-1st-paper/straight-line/10#টাইপ-৬০) | খণ্ডিত অংশ একটি বিন্দুতে সমদ্বিখণ্ডিত বা বিভক্ত | A(a, 0), B(0, b) নিয়ে বিভক্তির সূত্র |
| [৬১](/notes/hsc/higher-math-1st-paper/straight-line/10#টাইপ-৬১) | মূলবিন্দু থেকে লম্বের দৈর্ঘ্য বা কোণ দেওয়া | x cos α + y sin α = p |
| [৬২](/notes/hsc/higher-math-1st-paper/straight-line/10#টাইপ-৬২) | “একই সরলরেখা প্রকাশ বা নির্দেশ করলে” | তিন জোড়া সহগের অনুপাত সমান |
| [৬৩](/notes/hsc/higher-math-1st-paper/straight-line/10#টাইপ-৬৩) | রেখা বদলায়, AB এর মধ্যবিন্দুর সঞ্চারপথ চাই | মধ্যবিন্দু (x, y) ধরে a = 2x, b = 2y |
### [ভাগ ১১: রেখা দিয়ে গঠিত আকৃতি](/notes/hsc/higher-math-1st-paper/straight-line/11)
| টাইপ | প্রশ্নে যা লেখা থাকে | প্রথম কাজ |
| [৬৪](/notes/hsc/higher-math-1st-paper/straight-line/11#টাইপ-৬৪) | তিনটি রেখার সমীকরণ, ত্রিভুজের ক্ষেত্রফল চাই | দুইটি করে সমাধান করে তিন শীর্ষ |
| [৬৫](/notes/hsc/higher-math-1st-paper/straight-line/11#টাইপ-৬৫) | চতুর্ভুজের বাহুর সমীকরণ দেওয়া, কর্ণ চাই | বাহুর সমীকরণ থেকে শীর্ষ বের করো |
| [৬৬](/notes/hsc/higher-math-1st-paper/straight-line/11#টাইপ-৬৬) | ঢাল ও একটি বিন্দু দেওয়া, r একক দূরের বিন্দু | tan θ থেকে cos θ ও sin θ |
### [ভাগ ১২: সমান্তরাল ও লম্ব রেখা](/notes/hsc/higher-math-1st-paper/straight-line/12)
| টাইপ | প্রশ্নে যা লেখা থাকে | প্রথম কাজ |
| [৬৭](/notes/hsc/higher-math-1st-paper/straight-line/12#টাইপ-৬৭) | “সমান্তরাল হবে” k চাই, বা “সমান্তরাল দেখাও” | ঢাল দুইটি সমান |
| [৬৮](/notes/hsc/higher-math-1st-paper/straight-line/12#টাইপ-৬৮) | একটি বিন্দু দিয়ে যায় ও দেওয়া রেখার সমান্তরাল | ax + by + k = 0 ধরো |
| [৬৯](/notes/hsc/higher-math-1st-paper/straight-line/12#টাইপ-৬৯) | সামান্তরিকের দুই বাহু দেওয়া, অপর দুই বাহু চাই | বিপরীত শীর্ষ বের করো |
| [৭০](/notes/hsc/higher-math-1st-paper/straight-line/12#টাইপ-৭০) | “পরস্পর লম্ব হবে”, k বা a এর মান চাই | a₁a₂ + b₁b₂ = 0 |
| [৭১](/notes/hsc/higher-math-1st-paper/straight-line/12#টাইপ-৭১) | একটি বিন্দু দিয়ে যায় ও দেওয়া রেখার উপর লম্ব | bx − ay + k = 0 ধরো |
| [৭২](/notes/hsc/higher-math-1st-paper/straight-line/12#টাইপ-৭২) | “লম্ব সমদ্বিখণ্ডক” বা “সমকোণে সমদ্বিখণ্ডিত” | মধ্যবিন্দু ও ঢাল বের করো |
| [৭৩](/notes/hsc/higher-math-1st-paper/straight-line/12#টাইপ-৭৩) | বিন্দু থেকে রেখার উপর লম্বের পাদবিন্দু চাই | লম্ব রেখার সমীকরণ, তারপর সমাধান |
| [৭৪](/notes/hsc/higher-math-1st-paper/straight-line/12#টাইপ-৭৪) | “… রেখার সমান্তরাল বা লম্ব দিকে” দূরত্ব | বিন্দুগামী দিক রেখা, তারপর ছেদবিন্দু |
| [৭৫](/notes/hsc/higher-math-1st-paper/straight-line/12#টাইপ-৭৫) | “অঙ্কিত সকল রেখাংশকে সমদ্বিখণ্ডিত করে” দেখাও | রেখার উপর Q(α, β) ধরো |
### [ভাগ ১৩: কোণ, সমবিন্দু ও ত্রিভুজের কেন্দ্র](/notes/hsc/higher-math-1st-paper/straight-line/13)
| টাইপ | প্রশ্নে যা লেখা থাকে | প্রথম কাজ |
| [৭৬](/notes/hsc/higher-math-1st-paper/straight-line/13#টাইপ-৭৬) | “k এর সকল মানের জন্য নির্দিষ্ট বিন্দুগামী” | k যুক্ত ও k ছাড়া পদ আলাদা করো |
| [৭৭](/notes/hsc/higher-math-1st-paper/straight-line/13#টাইপ-৭৭) | দুই রেখার অন্তর্ভুক্ত কোণ বা সূক্ষ্মকোণ চাই | দুই ঢাল, তারপর tan θ এর সূত্র |
| [৭৮](/notes/hsc/higher-math-1st-paper/straight-line/13#টাইপ-৭৮) | একটি রেখার সাথে 45° বা 60° কোণ করে | ঢাল m ধরে tan θ এর সূত্র |
| [৭৯](/notes/hsc/higher-math-1st-paper/straight-line/13#টাইপ-৭৯) | বর্গের একটি শীর্ষ ও একটি কর্ণ দেওয়া | কর্ণ ও বাহুর কোণ 45° ধরো |
| [৮০](/notes/hsc/higher-math-1st-paper/straight-line/13#টাইপ-৮০) | লম্বকেন্দ্র চাই, বা লম্বকেন্দ্র দিয়ে শীর্ষ চাই | দুই শীর্ষ থেকে লম্বের সমীকরণ |
| [৮১](/notes/hsc/higher-math-1st-paper/straight-line/13#টাইপ-৮১) | অন্তঃকেন্দ্র বা বহিঃকেন্দ্র চাই | তিন বাহু a, b, c বের করো |
| [৮২](/notes/hsc/higher-math-1st-paper/straight-line/13#টাইপ-৮২) | পরিকেন্দ্র চাই | P(x, y) ধরে PA = PB = PC |
| [৮৩](/notes/hsc/higher-math-1st-paper/straight-line/13#টাইপ-৮৩) | “সমবিন্দু” বা “একটি সাধারণ বিন্দু” | সহগের নির্ণায়ক = 0 |
### [ভাগ ১৪: লম্ব দূরত্ব](/notes/hsc/higher-math-1st-paper/straight-line/14)
| টাইপ | প্রশ্নে যা লেখা থাকে | প্রথম কাজ |
| [৮৪](/notes/hsc/higher-math-1st-paper/straight-line/14#টাইপ-৮৪) | বিন্দু থেকে রেখার দূরত্ব, বা “সমদূরবর্তী” দেখাও | সমীকরণ = 0 আকারে এনে সূত্রে বসাও |
| [৮৫](/notes/hsc/higher-math-1st-paper/straight-line/14#টাইপ-৮৫) | লম্ব দূরত্ব দেওয়া বা সমান, অজানা মান চাই | দূরত্বের সূত্র লিখে $|\;\;|$ তুলে ± |
| [৮৬](/notes/hsc/higher-math-1st-paper/straight-line/14#টাইপ-৮৬) | একটি বিন্দু থেকে d একক দূরে এমন রেখা চাই | শর্ত মেনে রেখা ধরো, দূরত্ব = d |
| [৮৭](/notes/hsc/higher-math-1st-paper/straight-line/14#টাইপ-৮৭) | রেখায় cos θ, sin θ আছে, “θ বর্জিত” দেখাও | দুই লম্বের দৈর্ঘ্য আলাদা করে লেখো |
| [৮৮](/notes/hsc/higher-math-1st-paper/straight-line/14#টাইপ-৮৮) | দুইটি সমান্তরাল রেখা, মধ্যবর্তী দূরত্ব চাই | x, y এর সহগ দুই রেখায় সমান করো |
| [৮৯](/notes/hsc/higher-math-1st-paper/straight-line/14#টাইপ-৮৯) | দেওয়া রেখার সমান্তরাল ও তা থেকে d একক দূরে | ax + by + k = 0 ধরো |
| [৯০](/notes/hsc/higher-math-1st-paper/straight-line/14#টাইপ-৯০) | বর্গের পাশাপাশি দুই শীর্ষ দেওয়া, অন্যটি চাই | ভুজ ও কোটির বদল অদলবদল করো |
### [ভাগ ১৫: কোণের সমদ্বিখণ্ডক](/notes/hsc/higher-math-1st-paper/straight-line/15)
| টাইপ | প্রশ্নে যা লেখা থাকে | প্রথম কাজ |
| [৯১](/notes/hsc/higher-math-1st-paper/straight-line/15#টাইপ-৯১) | দুই রেখার কোণের সমদ্বিখণ্ডকসমূহ চাই | দুই রেখার লম্ব দূরত্ব সমান, ± সহ |
| [৯২](/notes/hsc/higher-math-1st-paper/straight-line/15#টাইপ-৯২) | “সূক্ষ্মকোণের” বা “স্থূলকোণের” সমদ্বিখণ্ডক | a₁a₂ + b₁b₂ এর চিহ্ন দেখো |
| [৯৩](/notes/hsc/higher-math-1st-paper/straight-line/15#টাইপ-৯৩) | “বিন্দুধারী” বা “মূলবিন্দুধারী” কোণ | বিন্দুটি দুই রেখায় বসিয়ে চিহ্ন দেখো |
| [৯৪](/notes/hsc/higher-math-1st-paper/straight-line/15#টাইপ-৯৪) | বিন্দুটি সূক্ষ্মকোণে নাকি স্থূলকোণে | তিনটি রাশির গুণফলের চিহ্ন |
### [ভাগ ১৬: প্রতিবিম্ব](/notes/hsc/higher-math-1st-paper/straight-line/16)
| টাইপ | প্রশ্নে যা লেখা থাকে | প্রথম কাজ |
| [৯৫](/notes/hsc/higher-math-1st-paper/straight-line/16#টাইপ-৯৫) | x অক্ষ, y অক্ষ বা y = x এর সাপেক্ষে | চিহ্ন বদলাও বা x, y অদলবদল |
| [৯৬](/notes/hsc/higher-math-1st-paper/straight-line/16#টাইপ-৯৬) | একটি বিন্দুর সাপেক্ষে আরেকটি বিন্দুর প্রতিবিম্ব | আয়না বিন্দুটি মধ্যবিন্দু |
| [৯৭](/notes/hsc/higher-math-1st-paper/straight-line/16#টাইপ-৯৭) | যেকোনো রেখার সাপেক্ষে বিন্দু বা বৃত্তের প্রতিবিম্ব | লম্বের পাদবিন্দু M বের করো |
| [৯৮](/notes/hsc/higher-math-1st-paper/straight-line/16#টাইপ-৯৮) | রেখার প্রতিবিম্ব, বা প্রতিফলিত আলোক রশ্মি | দেখো: সমান্তরাল, লম্ব না ছেদ করে |

# Circle
A circle is the set of points at a fixed distance from the centre. Learn to read the centre and radius from the equation.

## Key ideas
- In the general equation the coefficients of $x^2$ and $y^2$ are equal and there is no $xy$ term.
- A circle **touches the x-axis** if $g^2 = c$ and **touches the y-axis** if $f^2 = c$.
- A line is a **tangent** if its distance from the centre equals the radius.
- Two circles **touch externally** if the distance between the centres is $r_1 + r_2$, and **internally** if it is $|r_1 - r_2|$.
- **Common chord** of circles $S_1 = 0$ and $S_2 = 0$ is $S_1 - S_2 = 0$.

## Formulas
- Centre $(h, k)$: $(x - h)^2 + (y - k)^2 = r^2$
- General form: $x^2 + y^2 + 2gx + 2fy + c = 0$, centre $(-g, -f)$, radius $\sqrt{g^2 + f^2 - c}$
- Circle on a diameter: $(x - x_1)(x - x_2) + (y - y_1)(y - y_2) = 0$
- Tangent at $(x_1, y_1)$ to $x^2 + y^2 = r^2$: $xx_1 + yy_1 = r^2$
- $y = mx + c$ touches $x^2 + y^2 = r^2$ if $c = \pm r\sqrt{1 + m^2}$
- Length of a tangent from $(x_1, y_1)$: $\sqrt{x_1^2 + y_1^2 + 2gx_1 + 2fy_1 + c}$

## Example
Find the centre and radius of $x^2 + y^2 - 4x + 6y - 12 = 0$.
$2g = -4$ and $2f = 6$, so $g = -2$ and $f = 3$.
Centre is $(2, -3)$ and radius is $\sqrt{4 + 9 + 12} = 5$.

# Permutations and Combinations
A permutation is an arrangement, where order matters. A combination is a selection, where order does not matter.

## Key ideas
- **Multiplication rule:** if one job can be done in $m$ ways and the next in $n$ ways, both can be done in $m \times n$ ways.
- **Keep items together:** treat them as one item, then multiply by the ways to arrange them among themselves.
- **Keep items apart:** arrange the other items first, then place these in the gaps.
- **At least one:** count everything and subtract the case with none.
- Use a permutation for words, numbers and seats. Use a combination for teams, committees and handshakes.

## Formulas
- $^nP_r = \frac{n!}{(n - r)!}$ and $^nC_r = \frac{n!}{r!(n - r)!}$
- $^nC_r = {}^nC_{n-r}$ and $^nC_r + {}^nC_{r-1} = {}^{n+1}C_r$
- Repeated items: $\frac{n!}{p!\,q!\,r!}$
- Around a circle: $(n - 1)!$. Necklace or garland: $\frac{(n - 1)!}{2}$
- Selecting one or more from $n$ different things: $2^n - 1$
- Diagonals of an $n$-sided polygon: $\frac{n(n - 3)}{2}$

## Example
In how many ways can the letters of ENGINEERING be arranged?
There are 11 letters: E 3 times, N 3 times, G 2 times, I 2 times and R once.
$\frac{11!}{3!\,3!\,2!\,2!} = 277200$ ways

# Trigonometric Ratios
This chapter covers angles in radians, the six ratios and their graphs.

## Key ideas
- **Radian** is the angle at the centre of a circle made by an arc as long as the radius. $\pi$ radians $= 180^\circ$.
- **Signs by quadrant:** all are positive in the first, sin and cosec in the second, tan and cot in the third, cos and sec in the fourth.
- $\sin\theta$ and $\cos\theta$ always lie between $-1$ and $1$.
- **Period:** $\sin$ and $\cos$ repeat after $2\pi$. $\tan$ repeats after $\pi$.
- $\sin$ and $\tan$ are odd functions, and $\cos$ is an even function.

## Formulas
- $D^\circ = D \times \frac{\pi}{180}$ radians
- Arc length: $s = r\theta$. Area of a sector: $A = \frac{1}{2}r^2\theta$ ($\theta$ in radians)
- $\sin^2\theta + \cos^2\theta = 1$
- $1 + \tan^2\theta = \sec^2\theta$
- $1 + \cot^2\theta = \mathrm{cosec}^2\theta$
- $\sin(-\theta) = -\sin\theta$, $\; \cos(-\theta) = \cos\theta$

## Example
An arc makes an angle of $60^\circ$ at the centre of a circle of radius 6 cm. Find its length.
$\theta = 60 \times \frac{\pi}{180} = \frac{\pi}{3}$
$s = r\theta = 6 \times \frac{\pi}{3} = 2\pi \approx 6.28$ cm

# Associated and Compound Angles
These formulas let you break up, join and simplify trigonometric expressions. Memorise them well, because calculus uses them too.

## Key ideas
- For $n \times 90^\circ \pm \theta$: if $n$ is **even** the ratio stays the same, and if $n$ is **odd** it changes (sin to cos, tan to cot, sec to cosec).
- The sign comes from the quadrant and the original ratio.
- In a triangle $A + B + C = \pi$, so $\sin(A + B) = \sin C$ and $\cos(A + B) = -\cos C$.

## Formulas
- $\sin(A \pm B) = \sin A\cos B \pm \cos A\sin B$
- $\cos(A \pm B) = \cos A\cos B \mp \sin A\sin B$
- $\tan(A \pm B) = \frac{\tan A \pm \tan B}{1 \mp \tan A\tan B}$
- $\sin 2A = 2\sin A\cos A = \frac{2\tan A}{1 + \tan^2 A}$
- $\cos 2A = \cos^2 A - \sin^2 A = 2\cos^2 A - 1 = 1 - 2\sin^2 A$
- $\sin 3A = 3\sin A - 4\sin^3 A$, $\; \cos 3A = 4\cos^3 A - 3\cos A$
- $\sin C + \sin D = 2\sin\frac{C + D}{2}\cos\frac{C - D}{2}$
- $\cos C - \cos D = 2\sin\frac{C + D}{2}\sin\frac{D - C}{2}$
- Sine rule: $\frac{a}{\sin A} = \frac{b}{\sin B} = \frac{c}{\sin C} = 2R$
- Cosine rule: $\cos A = \frac{b^2 + c^2 - a^2}{2bc}$

## Example
Find the value of $\sin 75^\circ$.
$\sin(45^\circ + 30^\circ) = \sin 45^\circ\cos 30^\circ + \cos 45^\circ\sin 30^\circ$
$= \frac{1}{\sqrt{2}} \cdot \frac{\sqrt{3}}{2} + \frac{1}{\sqrt{2}} \cdot \frac{1}{2} = \frac{\sqrt{3} + 1}{2\sqrt{2}}$

# Functions and Graphs
A function gives exactly one output for each input. This chapter is about domain, range, inverse and the shape of graphs.

## Key ideas
- **Domain** is the set of allowed inputs. **Range** is the set of outputs that actually occur.
- For the domain, a denominator cannot be 0, a square root needs a value of 0 or more, and a log needs a value above 0.
- **One-one:** different inputs give different outputs. **Onto:** the range equals the codomain.
- **Inverse** $f^{-1}$ exists only if $f$ is one-one and onto. Its graph is the reflection of $f$ in the line $y = x$.
- **Even function:** $f(-x) = f(x)$, symmetric about the y-axis. **Odd function:** $f(-x) = -f(x)$, symmetric about the origin.
- **Vertical line test:** a graph is a function if no vertical line cuts it more than once.

## Formulas
- Composite: $(f \circ g)(x) = f(g(x))$
- $f(x) + c$ moves the graph up by $c$. $f(x - c)$ moves it right by $c$
- $-f(x)$ reflects it in the x-axis. $f(-x)$ reflects it in the y-axis
- Domain of $\sqrt{a^2 - x^2}$: $-a \leq x \leq a$. Range: $[0, a]$

## Example
Find the inverse of $f(x) = \frac{2x + 1}{x - 3}$.
Let $y = \frac{2x + 1}{x - 3}$. Then $xy - 3y = 2x + 1$, so $x(y - 2) = 3y + 1$.
$f^{-1}(x) = \frac{3x + 1}{x - 2}$, for $x \neq 2$

# Differentiation
A derivative is the rate of change of a function. It also gives the slope of the curve at a point.

## Key ideas
- **First principle:** $f'(x) = \lim_{h \to 0}\frac{f(x + h) - f(x)}{h}$.
- **Chain rule** is for a function inside another function. Differentiate the outside first, then multiply by the derivative of the inside.
- **Implicit functions:** differentiate both sides with respect to $x$ and then solve for $\frac{dy}{dx}$.
- **Logarithmic differentiation:** take $\ln$ first when the power has a variable, as in $x^x$.
- **Increasing** if $f'(x) > 0$, **decreasing** if $f'(x) < 0$.
- **Maximum or minimum:** solve $f'(x) = 0$. It is a maximum if $f''(x) < 0$ and a minimum if $f''(x) > 0$.

## Formulas
- Limits: $\lim_{x \to 0}\frac{\sin x}{x} = 1$, $\; \lim_{x \to 0}\frac{e^x - 1}{x} = 1$, $\; \lim_{x \to a}\frac{x^n - a^n}{x - a} = na^{n-1}$
- $\frac{d}{dx}(x^n) = nx^{n-1}$, $\; \frac{d}{dx}(e^x) = e^x$, $\; \frac{d}{dx}(\ln x) = \frac{1}{x}$, $\; \frac{d}{dx}(a^x) = a^x\ln a$
- $\frac{d}{dx}(\sin x) = \cos x$, $\; \frac{d}{dx}(\cos x) = -\sin x$, $\; \frac{d}{dx}(\tan x) = \sec^2 x$
- $\frac{d}{dx}(\sin^{-1}x) = \frac{1}{\sqrt{1 - x^2}}$, $\; \frac{d}{dx}(\tan^{-1}x) = \frac{1}{1 + x^2}$
- Product: $(uv)' = uv' + vu'$. Quotient: $\left(\frac{u}{v}\right)' = \frac{vu' - uv'}{v^2}$
- Tangent: $y - y_1 = \frac{dy}{dx}(x - x_1)$

## Example
Find the maximum and minimum values of $f(x) = x^3 - 3x$.
$f'(x) = 3x^2 - 3 = 0$ gives $x = \pm 1$, and $f''(x) = 6x$.
At $x = -1$, $f'' < 0$, so the maximum is $f(-1) = 2$.
At $x = 1$, $f'' > 0$, so the minimum is $f(1) = -2$.

# Integration
Integration is the reverse of differentiation. A definite integral gives the area under a curve.

## Key ideas
- An **indefinite integral** always has a constant $c$. A **definite integral** gives a number.
- **Substitution:** use it when the derivative of one part is also present in the integral.
- **By parts:** choose $u$ in the order log, inverse trig, algebraic, trigonometric, exponential (**LIATE**).
- **Partial fractions:** use them when the denominator can be factorised.
- For area, draw a rough graph first. Area below the x-axis comes out negative, so take its positive value.

## Formulas
- $\int x^n\,dx = \frac{x^{n+1}}{n + 1} + c$ ($n \neq -1$), $\; \int \frac{1}{x}\,dx = \ln|x| + c$
- $\int e^x\,dx = e^x + c$, $\; \int \sin x\,dx = -\cos x + c$, $\; \int \cos x\,dx = \sin x + c$
- $\int \sec^2 x\,dx = \tan x + c$, $\; \int \frac{f'(x)}{f(x)}\,dx = \ln|f(x)| + c$
- $\int \frac{dx}{x^2 + a^2} = \frac{1}{a}\tan^{-1}\frac{x}{a} + c$, $\; \int \frac{dx}{\sqrt{a^2 - x^2}} = \sin^{-1}\frac{x}{a} + c$
- By parts: $\int uv\,dx = u\int v\,dx - \int\left(\frac{du}{dx}\int v\,dx\right)dx$
- Area: $A = \int_a^b y\,dx$. Between two curves: $A = \int_a^b (y_1 - y_2)\,dx$

## Example
Find the area under $y = x^2$ from $x = 0$ to $x = 3$.
$A = \int_0^3 x^2\,dx = \left[\frac{x^3}{3}\right]_0^3 = 9$ square units
