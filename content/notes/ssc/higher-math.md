# Set and Function
A set is a well-defined group of objects. A function connects each member of one set to exactly one member of another.

## Key ideas
- **Subset:** every member of $A$ is also in $B$, written $A \subset B$. A set with $n$ members has $2^n$ subsets.
- **Union** $A \cup B$ has all members of both. **Intersection** $A \cap B$ has the common members.
- **Equivalent sets** can be matched one to one. An **infinite set** is equivalent to one of its own proper subsets.
- **One-one function:** different inputs give different outputs. **Onto function:** every member of the second set is used.
- **Inverse function** exists only if the function is both one-one and onto.
- **Domain** is the set of inputs, and **range** is the set of outputs.

## Formulas
- $n(A \cup B) = n(A) + n(B) - n(A \cap B)$
- $n(A \cup B \cup C) = n(A) + n(B) + n(C) - n(A \cap B) - n(B \cap C) - n(C \cap A) + n(A \cap B \cap C)$
- De Morgan: $(A \cup B)' = A' \cap B'$ and $(A \cap B)' = A' \cup B'$

## Example
In a class of 50, 30 students like maths, 25 like physics and 10 like both. How many like neither?
$n(M \cup P) = 30 + 25 - 10 = 45$
Neither: $50 - 45 = 5$ students

# Algebraic Expressions
This chapter is about polynomials, factors and partial fractions.

## Key ideas
- **Degree** of a polynomial is its highest power. The **leading coefficient** belongs to that term.
- **Remainder theorem:** if $P(x)$ is divided by $x - a$, the remainder is $P(a)$.
- **Factor theorem:** if $P(a) = 0$, then $x - a$ is a factor.
- **Symmetric expression** stays the same when any two variables are swapped. **Cyclic expression** stays the same when $a \to b \to c \to a$.
- **Partial fractions** break one fraction into simpler ones.

## Formulas
- $a^3 + b^3 + c^3 - 3abc = (a + b + c)(a^2 + b^2 + c^2 - ab - bc - ca)$
- If $a + b + c = 0$, then $a^3 + b^3 + c^3 = 3abc$
- $\frac{px + q}{(x - a)(x - b)} = \frac{A}{x - a} + \frac{B}{x - b}$
- $\frac{px + q}{(x - a)^2} = \frac{A}{x - a} + \frac{B}{(x - a)^2}$

## Example
Factorise $x^3 - 6x^2 + 11x - 6$.
$P(1) = 1 - 6 + 11 - 6 = 0$, so $x - 1$ is a factor.
Dividing gives $x^2 - 5x + 6 = (x - 2)(x - 3)$.
Answer: $(x - 1)(x - 2)(x - 3)$

# Geometry
This chapter extends the theorem of Pythagoras and studies special points and circles of a triangle.

## Key ideas
- **Orthogonal projection** is the shadow of a point or line dropped at right angles on another line.
- **Centroid** (medians) divides each median in the ratio 2 : 1. **Circumcentre** is where the perpendicular bisectors meet, and **orthocentre** is where the altitudes meet.
- The circumcentre, centroid and orthocentre lie on one line.
- **Nine-point circle** passes through the midpoints of the sides, the feet of the altitudes and the midpoints between the vertices and the orthocentre. Its radius is half of the circumradius.
- **Similar triangles** have equal angles and proportional sides.

## Theorems
- Obtuse angle at $C$: $AB^2 = AC^2 + BC^2 + 2BC \cdot CD$, where $CD$ is the projection of $AC$ on $BC$
- Acute angle at $C$: $AB^2 = AC^2 + BC^2 - 2BC \cdot CD$
- **Apollonius:** if $AD$ is a median, $AB^2 + AC^2 = 2(AD^2 + BD^2)$
- **Ptolemy:** in a cyclic quadrilateral, $AC \cdot BD = AB \cdot CD + BC \cdot AD$

## Example
In triangle $ABC$, $AB = 6$, $AC = 8$ and $BC = 10$. Find the median $AD$.
$BD = 5$, so $36 + 64 = 2(AD^2 + 25)$.
$AD^2 = 25$, so $AD = 5$.

# Geometric Constructions
Here you draw triangles and circles from given facts, using only a ruler and compass.

## Before you draw
- Write the given facts, draw a rough figure, then find which part you can draw first.
- Keep the construction arcs on the page. They carry marks.
- Write the steps in order and add a short proof if the question asks for it.

## Triangles
- **Base, vertical angle and sum of the other sides:** draw half of the vertical angle at the end of the sum line, cut it with the base, then use a perpendicular bisector.
- **Base, vertical angle and difference of the other sides:** use an angle of $90^\circ + \frac{1}{2}$ of the vertical angle.
- **Base, vertical angle and median:** draw the arc that contains the angle on the base, then cut it from the midpoint with the median.
- **Three medians:** first draw a triangle with sides equal to two-thirds of the medians.

## Circles
- **Circle through a point that touches a line at a given point:** the centre is where the perpendicular at the point of contact meets the perpendicular bisector of the two points.
- **Circle touching another circle:** the two centres and the point of contact lie on one line.
- **Angle in an arc:** angles on the same arc are equal. Use this to draw the arc for a given vertical angle.

# Equations
This chapter solves quadratic, exponential and simultaneous equations.

## Key ideas
- **Discriminant** $D = b^2 - 4ac$ gives the nature of the roots.
- $D > 0$: two different real roots. $D = 0$: two equal roots. $D < 0$: no real root.
- **Equations with roots:** square both sides to remove the root sign, then **check every answer** in the original equation.
- **Exponential equations:** make the bases equal, then compare the powers.
- **Graph method:** the roots are the points where $y = ax^2 + bx + c$ cuts the x-axis.

## Formulas
- $x = \frac{-b \pm \sqrt{b^2 - 4ac}}{2a}$
- If $a^x = a^y$, then $x = y$ ($a > 0$, $a \neq 1$)
- If $a^x = b^x$, then $x = 0$ ($a \neq b$)

## Example
Solve $4^x - 3 \cdot 2^x + 2 = 0$.
Let $y = 2^x$. Then $y^2 - 3y + 2 = 0$, so $y = 1$ or $y = 2$.
$2^x = 1$ gives $x = 0$, and $2^x = 2$ gives $x = 1$.

# Inequalities
An inequality compares two things that are not equal. Its solution is usually a range of values.

## Key ideas
- You may add or subtract the same number on both sides. The sign does not change.
- Multiplying or dividing by a **positive** number keeps the sign. A **negative** number **turns it around**.
- Show the solution on a number line: an open circle for $<$ or $>$, and a filled circle for $\leq$ or $\geq$.
- **Two variables:** draw the line $ax + by + c = 0$ first. The solution is one side of it.
- **To find the correct side,** test the point $(0, 0)$ in the inequality.

## Example
Solve $5 - 2x > 11$.
$-2x > 6$
$x < -3$ (the sign turned because we divided by $-2$)

# Infinite Series
A series that never ends can still have a fixed sum if its terms become smaller fast enough.

## Key ideas
- **Sequence** is a list of numbers in order. **Series** is their sum.
- **Geometric series** has a common ratio $r$.
- An infinite geometric series has a sum only when $|r| < 1$.
- If $|r| \geq 1$, there is no fixed sum.
- **Recurring decimals** are infinite geometric series, so they can be written as fractions.

## Formulas
- $n$-th term: $ar^{n-1}$
- Sum of $n$ terms: $S_n = \frac{a(1 - r^n)}{1 - r}$, for $r \neq 1$
- Infinite sum: $S_\infty = \frac{a}{1 - r}$, for $|r| < 1$

## Example
Write $0.333\ldots$ as a fraction.
$0.3 + 0.03 + 0.003 + \cdots$ has $a = 0.3$ and $r = 0.1$.
$S_\infty = \frac{0.3}{1 - 0.1} = \frac{1}{3}$

# Trigonometry
Trigonometry now goes beyond right triangles to angles of any size, measured in degrees and radians.

## Key ideas
- **Radian** is the angle at the centre made by an arc equal to the radius. $\pi$ radians $= 180^\circ$.
- **Anticlockwise** angles are positive, and **clockwise** angles are negative.
- **Signs:** all positive in the first quadrant, sin in the second, tan in the third and cos in the fourth.
- **For $n \times 90^\circ \pm \theta$:** if $n$ is even the ratio stays the same. If $n$ is odd, sin and cos change places, and so do tan and cot.

## Formulas
- $1^\circ = \frac{\pi}{180}$ radian
- Arc: $s = r\theta$ ($\theta$ in radians)
- $\sin^2\theta + \cos^2\theta = 1$, $\; \sec^2\theta - \tan^2\theta = 1$, $\; \mathrm{cosec}^2\theta - \cot^2\theta = 1$
- $\sin(-\theta) = -\sin\theta$, $\; \cos(-\theta) = \cos\theta$, $\; \tan(-\theta) = -\tan\theta$
- $\sin(180^\circ - \theta) = \sin\theta$, $\; \cos(180^\circ - \theta) = -\cos\theta$

## Example
Find $\cos 120^\circ$.
$\cos 120^\circ = \cos(180^\circ - 60^\circ) = -\cos 60^\circ = -\frac{1}{2}$

# Exponential and Logarithmic Functions
Exponents show repeated multiplication. Logarithms are the reverse and turn multiplication into addition.

## Key ideas
- $\log_a M = x$ means $a^x = M$, with $a > 0$, $a \neq 1$ and $M > 0$.
- The log of zero or a negative number does not exist in real numbers.
- **Common log** has base 10. **Natural log** has base $e \approx 2.718$.
- $y = a^x$ has domain all real numbers and range $y > 0$. It passes through $(0, 1)$.
- $y = \log_a x$ has domain $x > 0$ and range all real numbers. It passes through $(1, 0)$.
- The two graphs are reflections of each other in the line $y = x$.

## Formulas
- $a^m \cdot a^n = a^{m+n}$, $\; \frac{a^m}{a^n} = a^{m-n}$, $\; (a^m)^n = a^{mn}$, $\; a^0 = 1$
- $\log_a(MN) = \log_a M + \log_a N$
- $\log_a\frac{M}{N} = \log_a M - \log_a N$
- $\log_a M^r = r\log_a M$
- Change of base: $\log_a M = \frac{\log_b M}{\log_b a}$

## Example
Find $\log_2 48 - \log_2 3$.
$\log_2\frac{48}{3} = \log_2 16 = \log_2 2^4 = 4$

# Binomial Expansion
The binomial theorem expands $(x + y)^n$ quickly without long multiplication.

## Key ideas
- The expansion of $(x + y)^n$ has $n + 1$ terms.
- In every term, the powers of $x$ and $y$ add up to $n$.
- **Pascal's triangle** gives the coefficients: 1, then 1 1, then 1 2 1, then 1 3 3 1, and so on.
- To find a term without $x$, write the general term and make the power of $x$ equal to 0.

## Formulas
- $(1 + x)^n = 1 + \binom{n}{1}x + \binom{n}{2}x^2 + \cdots + x^n$
- $\binom{n}{r} = \frac{n!}{r!(n - r)!}$
- General term of $(x + y)^n$: $T_{r+1} = \binom{n}{r}x^{n-r}y^r$
- $\binom{n}{0} = \binom{n}{n} = 1$, $\; 0! = 1$

## Example
Expand $(1 + 2x)^4$.
$= 1 + 4(2x) + 6(2x)^2 + 4(2x)^3 + (2x)^4$
$= 1 + 8x + 24x^2 + 32x^3 + 16x^4$

# Coordinate Geometry
Points, lines and shapes can be studied with numbers once you place them on the x-axis and y-axis.

## Key ideas
- **Slope** tells how steep a line is. A rising line has positive slope and a falling line has negative slope.
- A line parallel to the x-axis has slope 0. A line parallel to the y-axis has no defined slope.
- Three points are on one line if the slopes between them are equal, or if the triangle area is 0.
- When you find an area, take the points in **anticlockwise** order so that the answer is positive.

## Formulas
- Distance: $\sqrt{(x_2 - x_1)^2 + (y_2 - y_1)^2}$
- Slope: $m = \frac{y_2 - y_1}{x_2 - x_1}$
- Line: $y = mx + c$, or $y - y_1 = m(x - x_1)$
- Area of a triangle: $\frac{1}{2}|x_1(y_2 - y_3) + x_2(y_3 - y_1) + x_3(y_1 - y_2)|$

## Example
Find the length and slope of the line joining $A(1, 2)$ and $B(4, 6)$.
$AB = \sqrt{3^2 + 4^2} = 5$ units
$m = \frac{6 - 2}{4 - 1} = \frac{4}{3}$

# Planar Vectors
A vector has size and direction. Vectors give short proofs for many geometry problems.

## Key ideas
- **Equal vectors** have the same length and direction, even if they start at different points.
- **Triangle law:** $\vec{AB} + \vec{BC} = \vec{AC}$.
- **Parallelogram law:** the diagonal from the common point is the sum of the two sides.
- **Zero vector** has no length. **Opposite vector:** $\vec{BA} = -\vec{AB}$.
- If $\vec{a} = m\vec{b}$, then $\vec{a}$ and $\vec{b}$ are parallel.
- **Position vector** of $A$ is $\vec{OA}$, so $\vec{AB} = \vec{OB} - \vec{OA}$.

## Formulas
- $\vec{a} + \vec{b} = \vec{b} + \vec{a}$
- $m(\vec{a} + \vec{b}) = m\vec{a} + m\vec{b}$
- Internal division in the ratio $m : n$: $\vec{c} = \frac{n\vec{a} + m\vec{b}}{m + n}$
- Midpoint: $\vec{c} = \frac{\vec{a} + \vec{b}}{2}$

## Example
$D$ and $E$ are midpoints of $AB$ and $AC$. Show that $DE$ is half of $BC$.
$\vec{DE} = \vec{AE} - \vec{AD} = \frac{1}{2}\vec{AC} - \frac{1}{2}\vec{AB} = \frac{1}{2}(\vec{AC} - \vec{AB}) = \frac{1}{2}\vec{BC}$
So $DE$ is parallel to $BC$ and half as long.

# Solid Geometry
Solid shapes have length, width and height. This chapter gives their surface areas and volumes.

## Key ideas
- **Prism** has two equal, parallel ends and flat sides. **Pyramid** has one base, and its sides meet at a point.
- **Cylinder, cone and sphere** are made by turning a rectangle, a right triangle and a half circle.
- **Slant height** $l$ of a cone is measured along its side, not straight up.
- For a mixed solid, find each part separately and then add.

## Formulas
- Rectangular solid: volume $abc$, surface $2(ab + bc + ca)$, diagonal $\sqrt{a^2 + b^2 + c^2}$
- Prism: volume = base area × height
- Pyramid: volume $= \frac{1}{3}$ × base area × height
- Cylinder: volume $\pi r^2h$, curved surface $2\pi rh$, whole surface $2\pi r(r + h)$
- Cone: volume $\frac{1}{3}\pi r^2h$, curved surface $\pi rl$, whole surface $\pi r(r + l)$, $\; l = \sqrt{r^2 + h^2}$
- Sphere: volume $\frac{4}{3}\pi r^3$, surface $4\pi r^2$

## Example
A cone has a radius of 3 cm and a height of 4 cm. Find its volume and curved surface.
$l = \sqrt{3^2 + 4^2} = 5$ cm
Volume $= \frac{1}{3}\pi \times 9 \times 4 = 12\pi \approx 37.7$ cm$^3$
Curved surface $= \pi \times 3 \times 5 = 15\pi \approx 47.1$ cm$^2$

# Probability
Probability tells how likely something is, from 0 (impossible) to 1 (certain).

## Key ideas
- **Random experiment:** you know all the possible results but not which one will come.
- **Sample space** is the set of all results. **Event** is any part of it.
- **Equally likely events** have the same chance. **Mutually exclusive events** cannot happen together.
- **Probability tree** shows the results of two or more steps. Multiply along the branches.
- $n$ coins give $2^n$ results, and $n$ dice give $6^n$ results.

## Formulas
- $P(A) = \frac{\text{favourable results}}{\text{all possible results}}$
- $0 \leq P(A) \leq 1$
- $P(\text{not } A) = 1 - P(A)$

## Example
Two coins are tossed. What is the probability of at least one head?
Sample space: HH, HT, TH, TT.
Three of the four have a head, so $P = \frac{3}{4}$.
