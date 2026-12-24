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

# Straight Line
Coordinate geometry turns shapes into equations. The straight line is the simplest and most used one.

## Key ideas
- **Slope** $m = \tan\theta$ is the tangent of the angle the line makes with the positive x-axis.
- **Parallel lines** have equal slopes. **Perpendicular lines** have $m_1m_2 = -1$.
- A line parallel to $ax + by + c = 0$ is $ax + by + k = 0$. A perpendicular line is $bx - ay + k = 0$.
- Three points are on one line if the area of the triangle they form is zero.
- **Locus** is the path of a point that moves under a given condition.

## Formulas
- Distance: $\sqrt{(x_1 - x_2)^2 + (y_1 - y_2)^2}$
- Internal division in the ratio $m_1 : m_2$: $x = \frac{m_1x_2 + m_2x_1}{m_1 + m_2}$, $\; y = \frac{m_1y_2 + m_2y_1}{m_1 + m_2}$
- Area of a triangle: $\frac{1}{2}|x_1(y_2 - y_3) + x_2(y_3 - y_1) + x_3(y_1 - y_2)|$
- Slope form: $y = mx + c$. Two-point form: $\frac{y - y_1}{y_1 - y_2} = \frac{x - x_1}{x_1 - x_2}$
- Intercept form: $\frac{x}{a} + \frac{y}{b} = 1$. Perpendicular form: $x\cos\alpha + y\sin\alpha = p$
- Angle between two lines: $\tan\phi = \pm\frac{m_1 - m_2}{1 + m_1m_2}$
- Distance from a point to a line: $\frac{|ax_1 + by_1 + c|}{\sqrt{a^2 + b^2}}$
- Polar coordinates: $x = r\cos\theta$, $\; y = r\sin\theta$

## Example
Find the distance from the point $(2, 1)$ to the line $3x + 4y - 5 = 0$.
$d = \frac{|3 \times 2 + 4 \times 1 - 5|}{\sqrt{3^2 + 4^2}} = \frac{5}{5} = 1$ unit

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
