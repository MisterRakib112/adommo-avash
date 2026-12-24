# Physical World and Measurement
Physics explains nature through measurement. This chapter covers units, dimensions, errors and the instruments you use in the lab.

## Key ideas
- **Base quantities:** the SI system has seven: length (m), mass (kg), time (s), electric current (A), temperature (K), amount of substance (mol) and luminous intensity (cd). All other units come from these.
- **Dimension** shows how a quantity is built from base quantities. Force is $[MLT^{-2}]$ and energy is $[ML^2T^{-2}]$. Both sides of a correct equation must have the same dimension.
- **Systematic error** pushes every reading the same way, for example a zero error. You remove it by correcting the reading.
- **Random error** changes from reading to reading. You reduce it by taking many readings and using the average.
- **Slide callipers, screw gauge and spherometer** measure length, small thickness or diameter, and the radius of a curved surface.

## Formulas
- Vernier constant: $VC = \frac{s}{n}$, where $s$ is one main scale division and $n$ is the number of vernier divisions
- Slide callipers reading: $L = M + V \times VC - (\pm e)$
- Least count of a screw gauge: $LC = \frac{\text{pitch}}{\text{number of circular divisions}}$
- Radius from a spherometer: $R = \frac{d^2}{6h} + \frac{h}{2}$
- Percentage error: $\frac{\Delta x}{x} \times 100\%$
- Error in $y = a^m b^n$: $\frac{\Delta y}{y} = m\frac{\Delta a}{a} + n\frac{\Delta b}{b}$

## Example
The radius of a sphere is measured with a 2% error. What is the error in its volume?
Volume is $V = \frac{4}{3}\pi r^3$, so the error is multiplied by the power 3.
Error in volume $= 3 \times 2\% = 6\%$.

# Vector
A vector has both size and direction. Displacement, velocity, force and electric field are all vectors, so this chapter is used in almost every later chapter.

## Key ideas
- **Unit vector** has size 1 and only shows direction: $\hat{a} = \frac{\vec{A}}{|\vec{A}|}$.
- **Null vector** has zero size and no fixed direction. **Position vector** gives the place of a point from the origin.
- **Dot product** gives a scalar, such as work. It is zero when the two vectors are perpendicular.
- **Cross product** gives a vector perpendicular to both, such as torque. It is zero when the two vectors are parallel.
- **Gradient** turns a scalar field into a vector field. **Divergence** of a vector field is a scalar. **Curl** of a vector field is a vector and shows rotation.
- A field is **solenoidal** if $\vec{\nabla}\cdot\vec{V} = 0$ and **irrotational** (conservative) if $\vec{\nabla}\times\vec{V} = 0$.

## Formulas
- Resultant: $R = \sqrt{P^2 + Q^2 + 2PQ\cos\alpha}$
- Direction of the resultant: $\tan\theta = \frac{Q\sin\alpha}{P + Q\cos\alpha}$
- Components: $A_x = A\cos\theta$, $A_y = A\sin\theta$
- Dot product: $\vec{A}\cdot\vec{B} = AB\cos\theta = A_xB_x + A_yB_y + A_zB_z$
- Cross product: $|\vec{A}\times\vec{B}| = AB\sin\theta$
- Area of a parallelogram: $|\vec{A}\times\vec{B}|$. Area of a triangle: $\frac{1}{2}|\vec{A}\times\vec{B}|$

## Example
A boat moves at 5 km/h in still water and the river flows at 3 km/h. The boatman wants to land exactly opposite. What is his speed across the river?
He must point upstream so that his 3 km/h upstream component cancels the current.
Speed across $= \sqrt{5^2 - 3^2} = 4$ km/h.

# Dynamics
This chapter describes how things move: along a line, through the air as a projectile, and around a circle.

## Key ideas
- **Instantaneous velocity** is the rate of change of position at one moment, $v = \frac{dx}{dt}$. **Acceleration** is $a = \frac{dv}{dt}$.
- **Slope and area:** the slope of a position-time graph is velocity, the slope of a velocity-time graph is acceleration, and the area under a velocity-time graph is displacement.
- **Projectile:** the horizontal velocity stays constant and the vertical velocity changes because of $g$. The path is a parabola.
- At the highest point the vertical velocity is zero, but the horizontal velocity is not.
- The range is largest at $45^\circ$. Two angles that add up to $90^\circ$ give the same range.
- **Uniform circular motion** has constant speed but changing direction, so there is always an acceleration towards the centre.

## Formulas
- $v = u + at$, $\; s = ut + \frac{1}{2}at^2$, $\; v^2 = u^2 + 2as$
- Distance in the $t$-th second: $s_t = u + \frac{1}{2}a(2t - 1)$
- Time of flight: $T = \frac{2u\sin\theta}{g}$
- Maximum height: $H = \frac{u^2\sin^2\theta}{2g}$
- Range: $R = \frac{u^2\sin 2\theta}{g}$
- Path: $y = x\tan\theta - \frac{gx^2}{2u^2\cos^2\theta}$
- Circular motion: $v = \omega r$ and $a = \frac{v^2}{r} = \omega^2 r$

## Example
A ball is thrown at 20 m/s at $30^\circ$ to the ground. Find its range and time of flight.
$R = \frac{20^2 \times \sin 60^\circ}{9.8} = 35.3$ m
$T = \frac{2 \times 20 \times \sin 30^\circ}{9.8} = 2.04$ s

# Newtonian Mechanics
Newton's laws connect force and motion. The same ideas are then applied to rotating objects through torque and moment of inertia.

## Key ideas
- **First law** defines inertia, **second law** measures force ($\vec{F} = \frac{d\vec{p}}{dt}$), and **third law** says forces come in equal and opposite pairs that act on different bodies.
- **Impulse** is force multiplied by a short time. It equals the change in momentum.
- **Momentum is conserved** when no external force acts. Gun recoil and rocket motion follow from this.
- **Moment of inertia** plays the role of mass in rotation. It depends on how far the mass lies from the axis.
- **Angular momentum is conserved** when no external torque acts. A skater spins faster on pulling the arms in.
- **Banking:** the outer edge of a curved road is raised so that part of the normal force supplies the centripetal force.

## Formulas
- $F = ma$, $\;$ impulse $J = Ft = mv - mu$
- Torque: $\tau = rF\sin\theta = I\alpha$
- Angular momentum: $L = I\omega$. Rotational kinetic energy: $E = \frac{1}{2}I\omega^2$
- Moment of inertia: thin rod about its centre $\frac{ML^2}{12}$, rod about one end $\frac{ML^2}{3}$, disc $\frac{MR^2}{2}$, ring $MR^2$, solid sphere $\frac{2}{5}MR^2$
- Parallel axis theorem: $I = I_G + Mh^2$. Perpendicular axis theorem: $I_z = I_x + I_y$
- Centripetal force: $F = \frac{mv^2}{r}$. Banking angle: $\tan\theta = \frac{v^2}{rg}$

## Example
A road bends with a radius of 50 m. At what angle must it be banked for a car moving at 10 m/s?
$\tan\theta = \frac{10^2}{50 \times 9.8} = 0.204$, so $\theta \approx 11.5^\circ$.

# Work, Energy and Power
Work is done when a force moves its point of application. Energy is the ability to do work, and power is how fast work is done.

## Key ideas
- Work is positive when force and displacement point the same way, negative when they are opposite, and zero when they are perpendicular. Centripetal force does no work.
- **Work-energy theorem:** the work done by the net force equals the change in kinetic energy.
- **Conservative force:** the work does not depend on the path, and it is zero around a closed path. Gravity, spring force and electric force are conservative. Friction is not.
- **Conservation of mechanical energy:** if only conservative forces act, kinetic energy plus potential energy stays constant.
- **Efficiency** is always less than 100% in a real machine because some energy is lost to friction and heat.

## Formulas
- $W = \vec{F}\cdot\vec{s} = Fs\cos\theta$
- Work by a variable force: $W = \int F\,dx$
- Kinetic energy: $E_k = \frac{1}{2}mv^2 = \frac{p^2}{2m}$
- Potential energy: $E_p = mgh$. Spring: $U = \frac{1}{2}kx^2$
- Power: $P = \frac{W}{t} = Fv$
- Efficiency: $\eta = \frac{\text{useful output}}{\text{total input}} \times 100\%$

## Example
A pump lifts 1000 kg of water to a height of 10 m in 1 minute. What is its useful power?
$P = \frac{mgh}{t} = \frac{1000 \times 9.8 \times 10}{60} = 1633$ W, about 1.63 kW.

# Gravitation and Gravity
Every mass attracts every other mass. This one law explains falling objects, the motion of planets and the working of satellites.

## Key ideas
- **Gravitation** is the attraction between any two masses. **Gravity** is the attraction of the Earth on an object.
- The value of $g$ is highest at the poles and lowest at the equator, because of the shape and rotation of the Earth.
- $g$ decreases both when you go up and when you go down. At the centre of the Earth $g = 0$.
- **Kepler's laws:** planets move in ellipses with the Sun at one focus, sweep equal areas in equal times, and follow $T^2 \propto r^3$.
- **Escape velocity** does not depend on the mass or direction of the object. For the Earth it is about 11.2 km/s.
- **Geostationary satellite:** it has a period of 24 hours, stays above the equator at a height of about 36,000 km and looks still from the ground.

## Formulas
- $F = \frac{GMm}{r^2}$, $\; g = \frac{GM}{R^2}$
- At height $h$: $g' = g\left(\frac{R}{R+h}\right)^2$. For small $h$: $g' \approx g\left(1 - \frac{2h}{R}\right)$
- At depth $d$: $g' = g\left(1 - \frac{d}{R}\right)$
- Gravitational potential: $V = -\frac{GM}{r}$
- Escape velocity: $v_e = \sqrt{\frac{2GM}{R}} = \sqrt{2gR}$
- Orbital speed: $v = \sqrt{\frac{GM}{R+h}}$. Period: $T = 2\pi\sqrt{\frac{(R+h)^3}{GM}}$

## Example
What is $g$ at a height equal to the radius of the Earth?
$g' = g\left(\frac{R}{2R}\right)^2 = \frac{g}{4} = 2.45$ m/s$^2$

# Structural Properties of Matter
Why does a wire stretch, a drop stay round and honey flow slowly? The answers come from the forces between molecules.

## Key ideas
- **Hooke's law:** within the elastic limit, stress is proportional to strain.
- **Elastic limit** is the largest stress a body can take and still return to its original shape. Steel is more elastic than rubber because it needs more stress for the same strain.
- **Surface tension** makes a liquid surface behave like a stretched sheet. It falls when temperature rises, and soap also reduces it.
- **Capillarity:** water rises in a thin glass tube (angle of contact below $90^\circ$) and mercury falls (angle above $90^\circ$).
- **Viscosity** is the internal friction of a fluid. In liquids it falls with temperature, and in gases it rises.
- **Terminal velocity** is the constant speed reached when weight is balanced by upthrust and viscous force.

## Formulas
- Young's modulus: $Y = \frac{FL}{A\,l}$. Bulk modulus: $K = \frac{PV}{\Delta V}$. Rigidity modulus: $n = \frac{F}{A\theta}$
- Poisson's ratio: $\sigma = \frac{\text{lateral strain}}{\text{longitudinal strain}}$
- Energy stored per unit volume: $\frac{1}{2} \times \text{stress} \times \text{strain}$
- Surface tension: $T = \frac{F}{L}$. Capillary rise: $h = \frac{2T\cos\theta}{r\rho g}$
- Extra pressure inside a liquid drop: $\frac{2T}{r}$. Inside a soap bubble: $\frac{4T}{r}$
- Stokes' law: $F = 6\pi\eta r v$. Terminal velocity: $v = \frac{2r^2(\rho - \sigma)g}{9\eta}$

## Example
A force of 100 N stretches a 2 m wire of cross-section $10^{-6}$ m$^2$ by 1 mm. Find Young's modulus.
$Y = \frac{FL}{A\,l} = \frac{100 \times 2}{10^{-6} \times 10^{-3}} = 2 \times 10^{11}$ N/m$^2$

# Periodic Motion
A motion that repeats after a fixed time is periodic. The most important kind is simple harmonic motion (SHM), seen in springs and pendulums.

## Key ideas
- **SHM condition:** the acceleration is proportional to the displacement and always points to the middle position, $a = -\omega^2 x$.
- Speed is highest at the middle and zero at the ends. Acceleration is zero at the middle and highest at the ends.
- Total energy stays constant while kinetic and potential energy keep changing into each other.
- **Pendulum laws:** the period does not depend on the mass of the bob, nor on the amplitude if the angle is small (below about $4^\circ$).
- **Second's pendulum** has a period of 2 s and a length of about 0.993 m where $g = 9.8$ m/s$^2$.
- A pendulum clock runs slow on a mountain and in summer, because $g$ is smaller or the length is greater.

## Formulas
- Displacement: $x = A\sin(\omega t + \delta)$, with $\omega = \frac{2\pi}{T} = 2\pi f$
- Velocity: $v = \omega\sqrt{A^2 - x^2}$, $\; v_{max} = \omega A$
- Maximum acceleration: $a_{max} = \omega^2 A$
- Spring: $T = 2\pi\sqrt{\frac{m}{k}} = 2\pi\sqrt{\frac{e}{g}}$, where $e$ is the extension caused by the load
- Pendulum: $T = 2\pi\sqrt{\frac{L}{g}}$
- Total energy: $E = \frac{1}{2}kA^2$

## Example
A particle in SHM has an amplitude of 5 cm and a period of 2 s. Find its maximum speed.
$\omega = \frac{2\pi}{2} = 3.14$ rad/s
$v_{max} = \omega A = 3.14 \times 0.05 = 0.157$ m/s

# Waves
A wave carries energy from one place to another without carrying matter. Sound and light are both waves.

## Key ideas
- **Transverse wave:** particles move at right angles to the wave, as on a string. **Longitudinal wave:** particles move along the wave, as in sound.
- **Progressive wave** moves forward and carries energy. **Stationary wave** forms when two equal waves meet from opposite directions. It has nodes (no motion) and antinodes (most motion).
- The distance between two neighbouring nodes is $\frac{\lambda}{2}$, and from a node to the next antinode it is $\frac{\lambda}{4}$.
- **Beats** are the rise and fall in loudness heard when two sounds of nearly equal frequency play together.
- **Resonance** happens when the applied frequency equals the natural frequency, so the amplitude becomes very large.
- An open pipe gives all harmonics. A pipe closed at one end gives only the odd ones.

## Formulas
- $v = f\lambda$
- Progressive wave: $y = A\sin\frac{2\pi}{\lambda}(vt - x)$
- Phase difference $= \frac{2\pi}{\lambda} \times$ path difference
- Beats per second: $N = |f_1 - f_2|$
- String: $f = \frac{1}{2L}\sqrt{\frac{T}{\mu}}$
- Open pipe: $f = \frac{v}{2L}$. Closed pipe: $f = \frac{v}{4L}$
- Sound level: $\beta = 10\log_{10}\frac{I}{I_0}$ dB, with $I_0 = 10^{-12}$ W/m$^2$

## Example
A wave is $y = 0.2\sin 2\pi(50t - 0.5x)$ in SI units. Find its frequency, wavelength and speed.
Compare with $y = A\sin 2\pi\left(ft - \frac{x}{\lambda}\right)$.
$f = 50$ Hz, $\lambda = \frac{1}{0.5} = 2$ m and $v = f\lambda = 100$ m/s.

# Ideal Gas and Kinetic Theory of Gases
Pressure and temperature come from the random motion of gas molecules. This chapter links what we measure to what molecules do.

## Key ideas
- **Ideal gas** follows $PV = nRT$ at all pressures and temperatures. A real gas comes close to it at low pressure and high temperature.
- **Kinetic theory assumes** that molecules are tiny, move randomly, collide elastically and do not attract each other.
- **Temperature** measures the average kinetic energy of the molecules. At absolute zero this energy is zero.
- **Degrees of freedom:** 3 for a monatomic gas, 5 for a diatomic gas and 6 for a non-linear polyatomic gas. Each one carries $\frac{1}{2}kT$ of energy per molecule.
- **Mean free path** is the average distance a molecule travels between two collisions.
- **Relative humidity** compares the water vapour in the air with the most it could hold. At the **dew point** the air becomes saturated.

## Formulas
- $PV = nRT$, $\; \frac{P_1V_1}{T_1} = \frac{P_2V_2}{T_2}$
- Pressure: $P = \frac{1}{3}\rho\overline{c^2}$
- Root mean square speed: $c_{rms} = \sqrt{\frac{3RT}{M}} = \sqrt{\frac{3P}{\rho}}$
- Average kinetic energy: $\frac{3}{2}kT$ per molecule, $\frac{3}{2}RT$ per mole
- Mean free path: $\lambda = \frac{1}{\sqrt{2}\,\pi\sigma^2 n}$
- Relative humidity: $R = \frac{f}{F} \times 100\%$, where $f$ and $F$ are the saturated vapour pressures at the dew point and at room temperature

## Example
Find the rms speed of oxygen molecules at $27^\circ$C. ($M = 0.032$ kg/mol)
$c_{rms} = \sqrt{\frac{3 \times 8.314 \times 300}{0.032}} \approx 484$ m/s
