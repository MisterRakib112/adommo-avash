# Real Numbers and Inequalities
This chapter covers the rules of real numbers, absolute value and how to solve inequalities.

## Key ideas
- **Rational numbers** can be written as $\frac{p}{q}$. **Irrational numbers** such as $\sqrt{2}$ and $\pi$ cannot.
- **Absolute value** $|x|$ is the distance of $x$ from zero, so it is never negative.
- Multiplying or dividing an inequality by a **negative** number turns the sign around.
- **Open interval** $(a, b)$ leaves out the ends. **Closed interval** $[a, b]$ includes them.
- **Supremum** is the least upper bound of a set. **Infimum** is the greatest lower bound.

## Formulas
- $|x| < a$ means $-a < x < a$
- $|x| > a$ means $x > a$ or $x < -a$
- $|ab| = |a||b|$
- Triangle inequality: $|a + b| \leq |a| + |b|$ and $|a - b| \geq ||a| - |b||$
- $(x - a)(x - b) < 0$ with $a < b$ means $a < x < b$

## Example
Solve $|2x - 3| < 5$.
$-5 < 2x - 3 < 5$
$-2 < 2x < 8$
$-1 < x < 4$

# Linear Programming
Linear programming finds the best result, such as highest profit or lowest cost, under some limits.

## Key ideas
- **Decision variables** are the unknowns $x$ and $y$. **Objective function** $z = ax + by$ is what you want to maximise or minimise.
- **Constraints** are the limits, written as linear inequalities. Usually $x \geq 0$ and $y \geq 0$ as well.
- **Feasible region** is the area of the graph that satisfies every constraint.
- The best value always occurs at a **corner point** of the feasible region.

## Steps
- Choose the variables and write the objective function.
- Write each limit as an inequality.
- Draw the lines and shade the feasible region.
- Find all the corner points by solving pairs of lines.
- Put each corner into $z$ and pick the largest or smallest value.

## Example
Maximise $z = 3x + 4y$ when $x + y \leq 4$, $\; x + 2y \leq 6$, $\; x \geq 0$, $\; y \geq 0$.
The corners are $(0, 0)$, $(4, 0)$, $(2, 2)$ and $(0, 3)$.
The values of $z$ are 0, 12, 14 and 12.
The maximum is $z = 14$ at $(2, 2)$.

# Complex Numbers
A complex number has a real part and an imaginary part. It lets us solve equations such as $x^2 + 1 = 0$.

## Key ideas
- $i = \sqrt{-1}$, so $i^2 = -1$, $\; i^3 = -i$ and $i^4 = 1$. The powers repeat after every 4.
- **Conjugate** of $z = x + iy$ is $\bar{z} = x - iy$. The product $z\bar{z} = |z|^2$ is real.
- **Argand diagram** shows $x + iy$ as the point $(x, y)$.
- **Argument** depends on the quadrant, so always check where the point lies. The principal value is in $(-\pi, \pi]$.
- **Cube roots of unity** are $1$, $\omega$ and $\omega^2$.

## Formulas
- Modulus: $|z| = \sqrt{x^2 + y^2}$
- Argument: $\tan\theta = \frac{y}{x}$
- Polar form: $z = r(\cos\theta + i\sin\theta) = re^{i\theta}$
- $|z_1z_2| = |z_1||z_2|$ and $\arg(z_1z_2) = \arg z_1 + \arg z_2$
- $\omega = \frac{-1 + \sqrt{-3}}{2}$, $\; 1 + \omega + \omega^2 = 0$, $\; \omega^3 = 1$
- $|z - a| = r$ is a circle with centre $a$ and radius $r$

## Example
Find the square root of $3 + 4i$.
$3 + 4i = 4 + 4i - 1 = 2^2 + 2 \cdot 2 \cdot i + i^2 = (2 + i)^2$
So the square root is $\pm(2 + i)$.

# Polynomials and Polynomial Equations
Here you study the roots of quadratic and cubic equations and how they relate to the coefficients.

## Key ideas
- **Discriminant** $D = b^2 - 4ac$ tells the nature of the roots of $ax^2 + bx + c = 0$.
- $D > 0$: real and unequal. $D = 0$: real and equal. $D < 0$: complex. If $D$ is a perfect square and the coefficients are rational, the roots are rational.
- **Complex roots** come in conjugate pairs when the coefficients are real. **Surd roots** come in pairs when the coefficients are rational.
- **Remainder theorem:** dividing $f(x)$ by $x - a$ leaves $f(a)$.
- An equation of degree $n$ has exactly $n$ roots, counting repeated ones.

## Formulas
- $x = \frac{-b \pm \sqrt{b^2 - 4ac}}{2a}$
- Quadratic: $\alpha + \beta = -\frac{b}{a}$, $\; \alpha\beta = \frac{c}{a}$
- Equation from its roots: $x^2 - (\alpha + \beta)x + \alpha\beta = 0$
- Cubic $ax^3 + bx^2 + cx + d = 0$: $\sum\alpha = -\frac{b}{a}$, $\; \sum\alpha\beta = \frac{c}{a}$, $\; \alpha\beta\gamma = -\frac{d}{a}$
- $\alpha^2 + \beta^2 = (\alpha + \beta)^2 - 2\alpha\beta$
- $\alpha^3 + \beta^3 = (\alpha + \beta)^3 - 3\alpha\beta(\alpha + \beta)$

## Example
If $\alpha$ and $\beta$ are the roots of $2x^2 - 4x + 1 = 0$, find $\alpha^2 + \beta^2$.
$\alpha + \beta = 2$ and $\alpha\beta = \frac{1}{2}$
$\alpha^2 + \beta^2 = 2^2 - 2 \times \frac{1}{2} = 3$

# Binomial Expansion
The binomial theorem expands $(a + x)^n$ without multiplying it out step by step.

## Key ideas
- For a positive whole number $n$ the expansion has $n + 1$ terms.
- If $n$ is **even** there is one middle term, $\left(\frac{n}{2} + 1\right)$th. If $n$ is **odd** there are two, $\frac{n + 1}{2}$th and $\frac{n + 3}{2}$th.
- **Term independent of x:** write the general term and set the power of $x$ to 0.
- If $n$ is negative or a fraction, the series is **infinite** and holds only when $|x| < 1$.
- The sum of all the coefficients in $(1 + x)^n$ is $2^n$.

## Formulas
- $(a + x)^n = a^n + {}^nC_1a^{n-1}x + {}^nC_2a^{n-2}x^2 + \cdots + x^n$
- General term: $T_{r+1} = {}^nC_r\,a^{n-r}x^r$
- $(1 + x)^n = 1 + nx + \frac{n(n-1)}{2!}x^2 + \frac{n(n-1)(n-2)}{3!}x^3 + \cdots$
- $(1 - x)^{-1} = 1 + x + x^2 + x^3 + \cdots$
- $(1 - x)^{-2} = 1 + 2x + 3x^2 + 4x^3 + \cdots$

## Example
Find the term independent of $x$ in $\left(x + \frac{1}{x}\right)^6$.
$T_{r+1} = {}^6C_r\,x^{6-r}x^{-r} = {}^6C_r\,x^{6-2r}$
$6 - 2r = 0$ gives $r = 3$, so the term is ${}^6C_3 = 20$.

# Conics
Parabola, ellipse and hyperbola are curves cut from a cone. Each one is defined by a focus, a directrix and an eccentricity $e$.

## Key ideas
- A point on a conic moves so that $\frac{\text{distance from focus}}{\text{distance from directrix}} = e$.
- **Parabola:** $e = 1$. **Ellipse:** $0 < e < 1$. **Hyperbola:** $e > 1$.
- For an ellipse, the sum of the distances from the two foci is $2a$. For a hyperbola, the difference is $2a$.
- **Latus rectum** is the chord through the focus perpendicular to the axis.
- If the vertex or centre is moved to $(h, k)$, replace $x$ by $x - h$ and $y$ by $y - k$.

## Formulas
- Parabola $y^2 = 4ax$: focus $(a, 0)$, directrix $x + a = 0$, latus rectum $4a$
- Ellipse $\frac{x^2}{a^2} + \frac{y^2}{b^2} = 1$ ($a > b$): $e = \sqrt{1 - \frac{b^2}{a^2}}$, foci $(\pm ae, 0)$, directrices $x = \pm\frac{a}{e}$, latus rectum $\frac{2b^2}{a}$
- Hyperbola $\frac{x^2}{a^2} - \frac{y^2}{b^2} = 1$: $e = \sqrt{1 + \frac{b^2}{a^2}}$, foci $(\pm ae, 0)$, latus rectum $\frac{2b^2}{a}$
- Asymptotes of the hyperbola: $y = \pm\frac{b}{a}x$
- $y = mx + c$ touches $y^2 = 4ax$ if $c = \frac{a}{m}$

## Example
Find the eccentricity and foci of $\frac{x^2}{25} + \frac{y^2}{16} = 1$.
$a = 5$ and $b = 4$, so $e = \sqrt{1 - \frac{16}{25}} = \frac{3}{5}$.
$ae = 3$, so the foci are $(\pm 3, 0)$.

# Inverse Trigonometry and Equations
An inverse trigonometric function gives the angle from the ratio. The second half of the chapter solves equations with trigonometric ratios.

## Key ideas
- $\sin^{-1}x$ means the angle whose sine is $x$. It does not mean $\frac{1}{\sin x}$.
- **Principal values:** $\sin^{-1}x$ lies in $\left[-\frac{\pi}{2}, \frac{\pi}{2}\right]$, $\cos^{-1}x$ in $[0, \pi]$ and $\tan^{-1}x$ in $\left(-\frac{\pi}{2}, \frac{\pi}{2}\right)$.
- When you square both sides of an equation, **check the answers**, because extra roots can appear.
- Do not divide by $\sin\theta$ or $\cos\theta$. Take it as a common factor so that you do not lose roots.

## Formulas
- $\sin^{-1}x + \cos^{-1}x = \frac{\pi}{2}$, $\; \tan^{-1}x + \cot^{-1}x = \frac{\pi}{2}$
- $\tan^{-1}x + \tan^{-1}y = \tan^{-1}\frac{x + y}{1 - xy}$ (for $xy < 1$)
- $2\tan^{-1}x = \sin^{-1}\frac{2x}{1 + x^2} = \tan^{-1}\frac{2x}{1 - x^2}$ (for $|x| < 1$)
- $\sin\theta = \sin\alpha$: $\theta = n\pi + (-1)^n\alpha$
- $\cos\theta = \cos\alpha$: $\theta = 2n\pi \pm \alpha$
- $\tan\theta = \tan\alpha$: $\theta = n\pi + \alpha$
- $\sin\theta = 0$: $\theta = n\pi$. $\cos\theta = 0$: $\theta = (2n + 1)\frac{\pi}{2}$

## Example
Solve $2\sin\theta = 1$.
$\sin\theta = \frac{1}{2} = \sin\frac{\pi}{6}$
$\theta = n\pi + (-1)^n\frac{\pi}{6}$, where $n$ is any integer.

# Statics
Statics studies forces on a body at rest. The main idea is to find the resultant and the condition for balance.

## Key ideas
- **Resultant** is one force that has the same effect as several forces together.
- The resultant is largest ($P + Q$) when the forces act the same way and smallest ($|P - Q|$) when they are opposite.
- **Equilibrium of three forces:** they must meet at one point or be parallel. **Lami's theorem** then applies.
- **Like parallel forces** act in the same direction, so the resultant lies between them. **Unlike** ones act in opposite directions, so it lies outside, on the side of the larger force.
- **Couple** is two equal, opposite and parallel forces. It turns a body but does not move it along.

## Formulas
- $R = \sqrt{P^2 + Q^2 + 2PQ\cos\alpha}$
- $\tan\theta = \frac{Q\sin\alpha}{P + Q\cos\alpha}$
- Lami's theorem: $\frac{P}{\sin\alpha} = \frac{Q}{\sin\beta} = \frac{R}{\sin\gamma}$
- Like parallel forces: $R = P + Q$ and $P \cdot AC = Q \cdot BC$
- Unlike parallel forces: $R = P - Q$ and $P \cdot AC = Q \cdot BC$
- Moment $=$ force $\times$ perpendicular distance

## Example
Forces of 3 N and 5 N act at an angle of $60^\circ$. Find the resultant.
$R^2 = 3^2 + 5^2 + 2 \times 3 \times 5 \times \cos 60^\circ = 49$
$R = \sqrt{49} = 7$ N

# Motion of Particles in a Plane
This chapter applies the equations of motion to falling bodies, river crossing and projectiles.

## Key ideas
- **Relative velocity** of $A$ with respect to $B$ is $\vec{v}_A - \vec{v}_B$.
- **River crossing:** for the shortest time, row straight across. For the shortest path, point upstream so that the current is cancelled.
- A body thrown up takes equal time to rise and to fall, and returns with the same speed.
- **Projectile:** treat the horizontal and vertical motions separately. Only the vertical one has acceleration $g$.
- Two angles $\alpha$ and $90^\circ - \alpha$ give the same range for the same speed.

## Formulas
- $v = u + ft$, $\; s = ut + \frac{1}{2}ft^2$, $\; v^2 = u^2 + 2fs$
- Distance in the $t$-th second: $s_t = u + \frac{1}{2}f(2t - 1)$
- Shortest time to cross a river: $t = \frac{d}{v}$. Shortest path: $t = \frac{d}{\sqrt{v^2 - u^2}}$, where $u$ is the current
- Projectile: $T = \frac{2u\sin\alpha}{g}$, $\; H = \frac{u^2\sin^2\alpha}{2g}$, $\; R = \frac{u^2\sin 2\alpha}{g}$
- Greatest range: $R_{max} = \frac{u^2}{g}$ at $\alpha = 45^\circ$

## Example
A stone dropped from the top of a tower hits the ground in 4 s. How high is the tower?
$h = \frac{1}{2}gt^2 = \frac{1}{2} \times 9.8 \times 4^2 = 78.4$ m

# Dispersion and Probability
Dispersion shows how spread out the data are. Probability measures how likely an event is.

## Key ideas
- **Range** is the largest value minus the smallest. **Standard deviation** is the most used measure of spread.
- Adding the same number to all data does not change the standard deviation. Multiplying all data by $k$ multiplies it by $|k|$.
- **Coefficient of variation** compares two data sets. The one with the smaller value is more consistent.
- **Mutually exclusive events** cannot happen together, so $P(A \cap B) = 0$.
- **Independent events** do not affect each other, so $P(A \cap B) = P(A)P(B)$.

## Formulas
- Variance: $\sigma^2 = \frac{\sum(x - \bar{x})^2}{n} = \frac{\sum x^2}{n} - \left(\frac{\sum x}{n}\right)^2$
- With frequency: $\sigma^2 = \frac{\sum fx^2}{N} - \left(\frac{\sum fx}{N}\right)^2$
- Standard deviation: $\sigma = \sqrt{\text{variance}}$
- Coefficient of variation: $CV = \frac{\sigma}{\bar{x}} \times 100\%$
- $P(A) = \frac{\text{favourable outcomes}}{\text{all outcomes}}$, $\; P(A') = 1 - P(A)$
- $P(A \cup B) = P(A) + P(B) - P(A \cap B)$
- Conditional: $P(A|B) = \frac{P(A \cap B)}{P(B)}$

## Example
Two dice are rolled. What is the probability that the sum is 7?
There are 36 outcomes, and 6 of them give 7: (1,6), (2,5), (3,4), (4,3), (5,2), (6,1).
$P = \frac{6}{36} = \frac{1}{6}$
