# Thermodynamics
Thermodynamics studies how heat changes into work and why that change is never complete.

## Key ideas
- **Zeroth law** gives the idea of temperature: two bodies in thermal equilibrium with a third are in equilibrium with each other.
- **First law** is conservation of energy: heat given to a system raises its internal energy and does outside work.
- **Isothermal change:** temperature is constant and the change is slow. **Adiabatic change:** no heat enters or leaves and the change is fast. An adiabatic curve is steeper than an isothermal one.
- **Second law:** heat does not flow from cold to hot by itself, and no engine can turn all its heat into work.
- **Carnot engine** is an ideal reversible engine. Its efficiency depends only on the two temperatures.
- **Entropy** measures disorder. It stays the same in a reversible process and increases in an irreversible one.

## Formulas
- First law: $\Delta Q = \Delta U + \Delta W$, with $\Delta W = P\Delta V$
- Isothermal: $PV = \text{constant}$. Work: $W = nRT\ln\frac{V_2}{V_1}$
- Adiabatic: $PV^\gamma = \text{constant}$ and $TV^{\gamma - 1} = \text{constant}$
- $C_p - C_v = R$, $\; \gamma = \frac{C_p}{C_v}$ (1.67 monatomic, 1.40 diatomic, 1.33 polyatomic)
- Efficiency: $\eta = 1 - \frac{Q_2}{Q_1} = 1 - \frac{T_2}{T_1}$
- Refrigerator: $K = \frac{Q_2}{Q_1 - Q_2} = \frac{T_2}{T_1 - T_2}$
- Entropy change: $\Delta S = \frac{\Delta Q}{T}$

## Example
A Carnot engine works between $227^\circ$C and $27^\circ$C. Find its efficiency.
Change to kelvin first: $T_1 = 500$ K and $T_2 = 300$ K.
$\eta = 1 - \frac{300}{500} = 0.4 = 40\%$

# Static Electricity
Charges at rest create electric fields and potentials around them. Capacitors use this to store charge and energy.

## Key ideas
- Like charges repel and unlike charges attract. Charge is **quantised**: $q = ne$, with $e = 1.6 \times 10^{-19}$ C.
- **Electric field** is the force on a unit positive charge. **Potential** is the work done in bringing a unit positive charge from infinity.
- Inside a charged conductor the field is zero, and the potential is the same everywhere.
- **Gauss's law:** the electric flux through a closed surface depends only on the charge inside it.
- **Electric dipole** is a pair of equal and opposite charges a small distance apart.
- A **dielectric** between the plates of a capacitor increases its capacitance.

## Formulas
- Coulomb's law: $F = \frac{1}{4\pi\varepsilon_0}\frac{q_1q_2}{r^2}$, with $\frac{1}{4\pi\varepsilon_0} = 9 \times 10^9$ N m$^2$ C$^{-2}$
- Field: $E = \frac{F}{q} = \frac{1}{4\pi\varepsilon_0}\frac{q}{r^2}$. Potential: $V = \frac{1}{4\pi\varepsilon_0}\frac{q}{r}$
- Field and potential: $E = -\frac{dV}{dr}$
- Gauss's law: $\oint \vec{E}\cdot d\vec{S} = \frac{q}{\varepsilon_0}$
- Dipole moment: $p = q \times 2l$. Torque on a dipole: $\tau = pE\sin\theta$
- Capacitance: $C = \frac{Q}{V}$. Parallel plates: $C = \frac{K\varepsilon_0 A}{d}$. Sphere: $C = 4\pi\varepsilon_0 r$
- Series: $\frac{1}{C_s} = \frac{1}{C_1} + \frac{1}{C_2}$. Parallel: $C_p = C_1 + C_2$
- Energy: $U = \frac{1}{2}CV^2 = \frac{Q^2}{2C}$

## Example
Find the total capacitance of 2 μF and 3 μF in series and in parallel.
Series: $C_s = \frac{2 \times 3}{2 + 3} = 1.2$ μF
Parallel: $C_p = 2 + 3 = 5$ μF

# Current Electricity
Current is the flow of charge. Most questions here come from circuits, Kirchhoff's laws and measuring instruments.

## Key ideas
- **Ohm's law:** at constant temperature, current is proportional to potential difference.
- The resistance of a metal rises with temperature. The resistance of a semiconductor falls.
- **Kirchhoff's first law:** the total current at a junction is zero (charge is conserved). **Second law:** around a closed loop, the sum of $IR$ equals the sum of emf (energy is conserved).
- **Wheatstone bridge** is balanced when no current flows through the galvanometer. The metre bridge and post office box use this.
- **Shunt** is a small resistance in parallel with a galvanometer. It turns the galvanometer into an ammeter. A large resistance in series makes a voltmeter.
- **Potentiometer** compares the emf of cells without drawing current from them.

## Formulas
- $I = \frac{Q}{t} = nAve$, $\; V = IR$, $\; R = \rho\frac{L}{A}$
- Temperature: $R_t = R_0(1 + \alpha t)$
- Cell: $E = V + Ir = I(R + r)$
- $n$ cells in series: $I = \frac{nE}{R + nr}$. $m$ cells in parallel: $I = \frac{mE}{mR + r}$
- Balanced bridge: $\frac{P}{Q} = \frac{R}{S}$
- Shunt: $S = \frac{I_g G}{I - I_g}$
- Heat: $H = I^2Rt$. Power: $P = VI = I^2R = \frac{V^2}{R}$
- Electric energy: 1 unit $= 1$ kWh $= 3.6 \times 10^6$ J

## Example
A galvanometer of 100 Ω gives full deflection at 0.01 A. What shunt lets it measure 1 A?
$S = \frac{0.01 \times 100}{1 - 0.01} = 1.01$ Ω, connected in parallel.

# Magnetic Effect of Current and Magnetism
A moving charge makes a magnetic field, and a magnetic field pushes on a moving charge. Motors and galvanometers work on this.

## Key ideas
- **Oersted's experiment** showed that a current-carrying wire turns a compass needle.
- **Right-hand rule:** if the thumb points along the current, the curled fingers show the direction of the magnetic field.
- The magnetic force is always perpendicular to the velocity, so it changes the direction of a charge but not its speed.
- Parallel wires attract when the currents flow the same way, and repel when they flow opposite ways.
- **Hall effect:** a voltage appears across a conductor placed in a magnetic field. It tells us whether the charge carriers are positive or negative.
- **Diamagnetic** materials are weakly repelled, **paramagnetic** weakly attracted and **ferromagnetic** strongly attracted. Above the **Curie point** a ferromagnet becomes paramagnetic.

## Formulas
- Biot-Savart law: $dB = \frac{\mu_0}{4\pi}\frac{I\,dl\sin\theta}{r^2}$, with $\mu_0 = 4\pi \times 10^{-7}$ T m A$^{-1}$
- Long straight wire: $B = \frac{\mu_0 I}{2\pi r}$. Centre of a coil: $B = \frac{\mu_0 NI}{2r}$. Solenoid: $B = \mu_0 nI$
- Force on a charge: $F = qvB\sin\theta$. Force on a wire: $F = BIL\sin\theta$
- Two parallel wires: $\frac{F}{L} = \frac{\mu_0 I_1 I_2}{2\pi r}$
- Torque on a coil: $\tau = NIAB\sin\theta$
- Hall voltage: $V_H = Bvd$
- Earth's field: $H = B\cos\delta$, $\; V = B\sin\delta$, $\; \tan\delta = \frac{V}{H}$

## Example
Find the magnetic field 10 cm from a long wire carrying 5 A.
$B = \frac{4\pi \times 10^{-7} \times 5}{2\pi \times 0.1} = 1 \times 10^{-5}$ T

# Electromagnetic Induction and Alternating Current
A changing magnetic field produces a voltage. Generators and transformers depend on this fact.

## Key ideas
- **Faraday's law:** the induced emf equals the rate of change of magnetic flux linked with the coil.
- **Lenz's law:** the induced current always opposes the change that causes it. This follows from conservation of energy.
- **Self-induction:** a changing current in a coil induces an emf in the same coil. **Mutual induction:** it induces an emf in a nearby coil.
- **Transformer** changes AC voltage. It does not work with DC because the flux must keep changing.
- **AC** changes size and direction regularly. The frequency in Bangladesh is 50 Hz.
- **RMS value** of AC is the steady current that would give the same heat. 220 V mains is an rms value, and its peak is about 311 V.

## Formulas
- Flux: $\Phi = BA\cos\theta$
- Induced emf: $\varepsilon = -N\frac{d\Phi}{dt}$. Moving rod: $\varepsilon = Blv$
- Self-induction: $\varepsilon = -L\frac{dI}{dt}$. Mutual induction: $\varepsilon = -M\frac{dI}{dt}$
- Energy in an inductor: $U = \frac{1}{2}LI^2$
- AC: $I = I_0\sin\omega t$, $\; I_{rms} = \frac{I_0}{\sqrt{2}} = 0.707I_0$
- Average over half a cycle: $\bar{I} = \frac{2I_0}{\pi} = 0.637I_0$
- Transformer: $\frac{V_p}{V_s} = \frac{N_p}{N_s} = \frac{I_s}{I_p}$

## Example
A transformer changes 220 V to 11 V. The primary coil has 1000 turns. How many turns are in the secondary?
$N_s = \frac{V_s}{V_p} \times N_p = \frac{11}{220} \times 1000 = 50$ turns

# Geometrical Optics
Here light is treated as straight rays. The main topics are lenses, prisms, microscopes and telescopes.

## Key ideas
- **Fermat's principle:** light takes the path whose travel time is stationary, usually the shortest time. The laws of reflection and refraction follow from it.
- **Total internal reflection** needs light going from a denser to a rarer medium at more than the critical angle. Optical fibre uses it.
- **Convex lens** brings rays together and has positive power. **Concave lens** spreads rays and has negative power.
- **Minimum deviation:** in a prism this happens when the ray passes symmetrically, so the angles of incidence and emergence are equal.
- **Dispersion** splits white light into seven colours. Violet bends most and red least.
- **Microscope** shows tiny close objects larger. **Telescope** makes distant objects look nearer.

## Formulas
- Refractive index: $\mu = \frac{\sin i}{\sin r} = \frac{1}{\sin\theta_c}$
- Lens: $\frac{1}{v} + \frac{1}{u} = \frac{1}{f}$ (real is positive). Magnification: $m = -\frac{v}{u}$
- Lens maker's formula: $\frac{1}{f} = (\mu - 1)\left(\frac{1}{r_1} - \frac{1}{r_2}\right)$
- Power: $P = \frac{1}{f}$ with $f$ in metres. Lenses in contact: $P = P_1 + P_2$
- Prism: $\mu = \frac{\sin\frac{A + \delta_m}{2}}{\sin\frac{A}{2}}$. Thin prism: $\delta = (\mu - 1)A$
- Simple microscope: $M = 1 + \frac{D}{f}$. Astronomical telescope: $M = \frac{f_o}{f_e}$, length $L = f_o + f_e$

## Example
A prism has an angle of $60^\circ$ and a minimum deviation of $30^\circ$. Find its refractive index.
$\mu = \frac{\sin 45^\circ}{\sin 30^\circ} = 1.414$

# Physical Optics
Here light is treated as a wave. Interference, diffraction and polarisation can only be explained this way.

## Key ideas
- **Electromagnetic waves** are transverse, need no medium and travel at $3 \times 10^8$ m/s in vacuum.
- **Wavefront** is a surface where all points are in the same phase. **Huygens' principle:** each point on a wavefront acts as a new source of small waves.
- **Interference** needs coherent sources, which means the same frequency and a constant phase difference.
- **Diffraction** is the bending of light around an edge or through a narrow slit.
- **Polarisation** limits the vibration to one plane. It proves that light is a transverse wave, since sound cannot be polarised.
- In a double-slit pattern all fringes have equal width. In a single-slit pattern the central bright band is the widest.

## Formulas
- Speed of light: $c = \frac{1}{\sqrt{\mu_0\varepsilon_0}} = \frac{E_0}{B_0}$
- Bright fringe: path difference $= n\lambda$. Dark fringe: path difference $= (2n + 1)\frac{\lambda}{2}$
- Distance between two neighbouring bright (or dark) fringes: $\beta = \frac{\lambda D}{d}$
- Single slit, dark bands: $a\sin\theta = n\lambda$
- Diffraction grating, bright lines: $d\sin\theta = n\lambda$, with $d = \frac{1}{N}$
- Brewster's law: $\mu = \tan\theta_p$

## Example
Light of 600 nm falls on two slits 0.5 mm apart. The screen is 1 m away. Find the distance between two bright fringes.
$\beta = \frac{600 \times 10^{-9} \times 1}{0.5 \times 10^{-3}} = 1.2 \times 10^{-3}$ m $= 1.2$ mm

# Introduction to Modern Physics
Around 1900, classical physics failed for very fast and very small things. Relativity and quantum theory replaced it there.

## Key ideas
- **Special relativity** rests on two postulates: the laws of physics are the same in all inertial frames, and the speed of light in vacuum is the same for every observer.
- For a moving object, time runs slow, length shrinks along the motion and mass increases.
- **Photoelectric effect:** light above a threshold frequency knocks electrons out of a metal. Brighter light gives more electrons, not faster ones.
- **Photon:** light comes in packets of energy $E = hf$.
- **Matter waves:** every moving particle has a wavelength. This matters only for tiny particles such as electrons.
- **Uncertainty principle:** the position and momentum of a particle cannot both be known exactly at the same time.
- **Compton effect:** the wavelength of an X-ray increases when it is scattered by an electron.

## Formulas
- Time dilation: $t = \frac{t_0}{\sqrt{1 - \frac{v^2}{c^2}}}$
- Length contraction: $L = L_0\sqrt{1 - \frac{v^2}{c^2}}$
- Mass: $m = \frac{m_0}{\sqrt{1 - \frac{v^2}{c^2}}}$. Energy: $E = mc^2$
- Photoelectric equation: $hf = W_0 + \frac{1}{2}mv_{max}^2$, with $W_0 = hf_0$ and $eV_s = \frac{1}{2}mv_{max}^2$
- de Broglie wavelength: $\lambda = \frac{h}{mv}$
- Compton shift: $\Delta\lambda = \frac{h}{m_0c}(1 - \cos\phi)$
- Uncertainty: $\Delta x\,\Delta p \geq \frac{h}{4\pi}$

## Example
A rocket moves at $0.8c$. When 6 years pass on the rocket, how many years pass on Earth?
$t = \frac{6}{\sqrt{1 - 0.8^2}} = \frac{6}{0.6} = 10$ years

# Atomic Model and Nuclear Physics
This chapter looks inside the atom and then inside the nucleus, where radioactivity and nuclear energy come from.

## Key ideas
- **Rutherford's model** came from alpha scattering: the atom has a tiny, heavy, positive nucleus. It could not explain why the atom is stable.
- **Bohr's model:** electrons move in fixed orbits with $mvr = \frac{nh}{2\pi}$ and give out light only when they jump to a lower orbit.
- **Radioactivity** is the natural breaking of unstable nuclei. Heat, pressure or chemicals do not affect it.
- **Alpha** is a helium nucleus, with the highest ionising and lowest penetrating power. **Beta** is a fast electron. **Gamma** is an electromagnetic wave with the highest penetrating power.
- **Mass defect:** a nucleus has less mass than its separate parts. The missing mass is the binding energy.
- **Fission** splits a heavy nucleus (nuclear reactors). **Fusion** joins light nuclei (the Sun).

## Formulas
- Bohr radius: $r_n = 0.53n^2$ Å. Energy: $E_n = -\frac{13.6}{n^2}$ eV
- Photon from a jump: $hf = E_2 - E_1$
- Decay law: $N = N_0e^{-\lambda t}$
- Half-life: $T_{1/2} = \frac{0.693}{\lambda}$. Mean life: $\tau = \frac{1}{\lambda}$
- Mass defect: $\Delta m = Zm_p + (A - Z)m_n - M$
- Binding energy: $E = \Delta m\,c^2$. For 1 u the energy is 931.5 MeV

## Example
The half-life of a sample is 5 days. What fraction is left after 15 days?
15 days is 3 half-lives, so $\frac{N}{N_0} = \left(\frac{1}{2}\right)^3 = \frac{1}{8}$.

# Semiconductor and Electronics
Diodes, transistors and logic gates are the building blocks of every electronic device, from chargers to computers.

## Key ideas
- **Energy bands:** a conductor has overlapping bands, a semiconductor has a small gap (about 1 eV) and an insulator has a large one.
- **Doping** adds impurity to a pure semiconductor. Group 15 atoms give **n-type** (electrons carry the charge), and Group 13 atoms give **p-type** (holes carry the charge).
- **p-n junction diode** conducts in forward bias and almost blocks current in reverse bias, so it is used as a **rectifier** to change AC into DC.
- **Zener diode** works in reverse breakdown and keeps a voltage steady.
- **Transistor** (npn or pnp) has an emitter, base and collector. It works as an amplifier or a switch.
- **Universal gates:** NAND and NOR can each build every other gate.

## Formulas
- Transistor currents: $I_E = I_B + I_C$
- Current gain: $\alpha = \frac{I_C}{I_E}$, $\; \beta = \frac{I_C}{I_B} = \frac{\alpha}{1 - \alpha}$
- AND: $Y = A \cdot B$. OR: $Y = A + B$. NOT: $Y = \overline{A}$
- NAND: $Y = \overline{A \cdot B}$. NOR: $Y = \overline{A + B}$
- XOR: $Y = \overline{A}B + A\overline{B}$
- De Morgan: $\overline{A + B} = \overline{A}\cdot\overline{B}$ and $\overline{A \cdot B} = \overline{A} + \overline{B}$

## Example
For a transistor $\alpha = 0.98$. Find $\beta$.
$\beta = \frac{0.98}{1 - 0.98} = 49$

# Astronomy
Astronomy studies the universe: how it began, how stars live and die, and how we observe them.

## Key ideas
- **Big Bang theory:** the universe began from a very hot and dense state about 13.8 billion years ago and has been expanding since then.
- **Evidence for the Big Bang:** the red shift of galaxies and the cosmic microwave background radiation (about 2.7 K).
- **Hubble's law:** the farther a galaxy is, the faster it moves away from us.
- **Life of a star:** a gas cloud forms a main-sequence star, then a red giant. A small star ends as a **white dwarf**. A massive star explodes as a **supernova** and leaves a **neutron star** or a **black hole**.
- **Chandrasekhar limit:** a white dwarf cannot have more than about 1.4 times the mass of the Sun.
- **Black hole:** its gravity is so strong that even light cannot escape from inside the event horizon.
- **Dark matter and dark energy** make up most of the universe but cannot be seen directly.

## Formulas
- Hubble's law: $v = H_0d$
- Schwarzschild radius: $R_s = \frac{2GM}{c^2}$
- Kepler's third law: $T^2 \propto r^3$
- 1 light year $= 9.46 \times 10^{15}$ m. 1 parsec $= 3.26$ light years

## Example
How small must the Sun ($2 \times 10^{30}$ kg) become to turn into a black hole?
$R_s = \frac{2 \times 6.67 \times 10^{-11} \times 2 \times 10^{30}}{(3 \times 10^8)^2} \approx 2960$ m, about 3 km.
