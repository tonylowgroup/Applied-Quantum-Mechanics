"""Everything the site says about the 30 lectures, in one place. After a change here, run  python3 tools/build.py

youtube   the video's id on YouTube (the part after "watch?v="). None shows "Coming soon to YouTube".
homework  one line about the problems. The section shows a set as soon as its PDF lies in the top folder.
"""
PLAYLIST = 'PLb2sANFeU0mM'   # the id of the YouTube playlist
SHOW_SOLUTIONS = True        # shows a button for every *_homework_solutions.pdf in the top folder (Professor Nano, 31 Dec 2026)
LABS = [                     # one dict per lab; its page lies in labs/, its picture in images/
    dict(n=1, file='one-slit-then-both.html', image='lab_01_one_slit_then_both.png', name='One slit, then both', lectures=[1, 24],
         heading='One electron at a time', alt='a wall with two slits, stripes made of single dots, and the number of electrons at each place',
         text='Lab 1, one slit, then both: count the electrons at one place, open the second slit, and nobody comes. Then try to catch the way that each one took, and move the stripes with a field that no electron ever touches. Fifteen short tasks ask for your prediction first.',
         readme='Count single electrons behind two slits, try to catch their way, and move the stripes with a field that they never touch.'),
    dict(n=2, file='ten-nanometre-well.html', image='lab_02_ten_nanometre_well.png', name='The ten-nanometre well', lectures=[6, 21, 22],
         heading='A well of ten nanometres', alt='a well with a tilted floor, its three lowest levels, and the shift of level one against the field',
         text='Lab 2, the ten-nanometre well: hold one electron in a layer of gallium arsenide. Find its levels, move them with one layer of atoms or a voltage, and lift the electron with light. Fourteen short tasks ask for your prediction first.',
         readme='Find the levels of one electron in ten nanometres of gallium arsenide, move them with one layer of atoms or a voltage, and lift the electron with light.'),
    dict(n=3, file='one-wall-then-two.html', image='lab_03_one_wall_then_two.png', name='One wall, then two', lectures=[9, 10, 11, 12],
         heading='How thick is a wall for a wave?', alt='two walls with a tall wave between them, and the sharp peak of the electrons that get through both',
         text='Lab 3, one wall, then two: send electrons through a wall, feel a metal with a tip, tilt the glass of a flash memory, and wait for uranium. One question comes back again and again: how much thicker does a wall have to be to let ten times less through? In the end, you put two walls in a row. Fifteen short tasks ask for your prediction first.',
         readme='Send electrons through a wall, feel a metal with a tip, tilt the glass of a flash memory, wait for uranium, and then put two walls in a row.'),
    dict(n=4, file='one-arrow-two-answers.html', image='lab_04_one_arrow_two_answers.png', name='One arrow, two answers', lectures=[18],
         heading='Does a magnet read or change?', alt='two magnets in a row, two spots of silver atoms on a screen, and the share of the upper spot for every tilt',
         text='Lab 4, one arrow, two answers: send silver atoms through the magnet of 1922, tilt the next magnet, and put several in a row. Then bring two beams back together, and find the arrow of a beam that nobody has told you about. Fifteen short tasks ask for your prediction first.',
         readme='Send silver atoms through the magnet of Stern and Gerlach, tilt it, put several in a row, and find the arrow of an unknown beam.'),
    dict(n=5, file='two-slits-out-of-metal.html', image='lab_05_two_slits_out_of_metal.png', name='Two slits, out of metal', lectures=[24, 26, 27],
         heading='Who runs around the flux?', alt='a loop of superconductor with two junctions, its rows of clocks, and the current that it can carry against the field',
         text='Lab 5, two slits, out of metal: cool a ring until its flux comes in steps, send a current through an insulator without any voltage, and build a loop that feels the field of the Earth. Four times, you find out who runs around the flux: single electrons, or pairs. Fifteen short tasks ask for your prediction first.',
         readme='Find the charge that runs around a magnetic flux, four times: behind a coil, in a cold ring, in a Josephson junction, and in a loop with two of them.'),
]

PARTS = [
    ('A', 'Matter waves', 1, 5, 'What is the state of an electron, and what moves it?'),
    ('B', 'Trapped electrons', 6, 8, 'Why does a trapped electron have only certain energies?'),
    ('C', 'Tunneling', 9, 12, 'How does an electron get through a wall that it can’t climb?'),
    ('D', 'From two wells to a solid', 13, 16, 'How does a row of wells become a metal or an insulator?'),
    ('E', 'Atoms and spin', 17, 20, 'Why do atoms have colours, and why does matter take up space?'),
    ('F', 'Light and matter', 21, 23, 'How does light move an electron, and how does an electron make light?'),
    ('G', 'The phase takes over', 24, 27, 'What can a phase do all by itself?'),
    ('H', 'Qubits', 28, 30, 'How do you make a qubit, and put two of them to work?'),
]

L = {}


def lecture(n, file, name, title, thumb, blurb, idea, tex, cap, youtube=None, homework=None):
    L[n] = dict(n=n, file=f'Video_{n:02d}_{file}', name=name, title=title, thumb=thumb, blurb=blurb, idea=idea, tex=tex, cap=cap,
                youtube=youtube, homework=homework)


lecture(1, 'When_an_Electron_Is_a_Wave', 'When an electron is a wave',
        'Why do single electrons make stripes?', 'One dot at a time',
        'Send electrons one at a time at a wall with two slits. Each one makes a single dot, and still there are stripes after thousands of them. At some places, a hundred electrons land through either slit alone, and none when both are open.',
        'An electron travels as a wave, on both ways at once. It’s found as one dot.',
        r'|\psi|^2=|\psi_1+\psi_2|^2', 'Add, then square')
lecture(2, 'Kets_and_Bras_a_State_Is_an_Arrow', 'Kets and bras: a state is an arrow',
        'Why does a third filter let light through?', 'Add a filter, get light?',
        'Two crossed filters stop every photon. Slide a third one in between, and some of them get through. But a filter can only take light away, so how can one more help? Solve the riddle by hand, with kets and bras.',
        '“Both ways” is a sum of kets, not a mixture of two cases.',
        r'P_n=|\langle n|\psi\rangle|^2', 'The odds of an answer: Born’s rule')
lecture(3, 'What_a_Measurement_Gives_You', 'What a measurement gives you',
        'What can a quantum measurement show? Eigenvalues', '2 or 5? It shows 1',
        'An electron sits in the left of two small boxes. The table of its energy says 2 for the left and 5 for the right, but the meter shows 1, and now and then 6. Get these numbers out of the table by hand.',
        'The readings are the eigenvalues, not the entries of the table.',
        r'A=\sum_n a_n|a_n\rangle\langle a_n|', 'The spectral theorem')
lecture(4, 'The_Equation_That_Moves_the_State', 'The equation that moves the state',
        'What does Schrödinger’s equation actually do?', 'What does it do?',
        'Put one electron into the left of two tiny boxes, and leave it alone. After 0.23 nanoseconds it’s on the right, and after the same time again it’s back. Nobody pushed it. One equation says why, and you use it by hand.',
        'One energy only turns its phase. Two energies together make things move.',
        r'i\hbar\frac{d}{dt}|\psi\rangle=H|\psi\rangle', 'Schrödinger’s equation')
lecture(5, 'How_an_Electron_Travels', 'How an electron travels',
        'Where does the uncertainty principle come from?', 'Squeeze it: what gets wide?',
        'Squeeze an electron into a smaller space, and its momentum spreads out. One electron is two lists, its places and its momenta, and the uncertainty principle follows from how the two belong together.',
        'Momentum moves a state in space, as energy moves it in time.',
        r'D(a)=e^{-ipa/\hbar}', 'The shift operator')
lecture(6, 'An_Electron_in_a_Box', 'An electron in a box',
        'Particle in a box: why only some energies fit', 'Only some energies fit',
        'Why can’t an electron between two walls have just any energy? Solve one differential equation for the box, and from then on every question about it is a bracket. At the end, design a quantum well in a chip.',
        'The walls write the list: a whole number of half waves must fit.',
        r'E_n=\frac{n^2h^2}{8mL^2}', 'Levels of a box with hard walls')
lecture(7, 'Quantum_Dots', 'Quantum dots: size sets the colour',
        'Quantum dots: why does size set the colour?', 'Size sets the colour',
        'Five vials hold the same crystal, and each one glows in a different colour. Build one ket out of three, find the colour of a dot from its size, and then count states with an operator.',
        'A smaller dot squeezes its electron harder, so its light is bluer.',
        r'E\simeq E_g+\frac{h^2}{8R^2}\left(\frac1{m_e^*}+\frac1{m_h^*}\right)-\frac{1.8\,e^2}{4\pi\varepsilon R}', 'Energy of the light: the Brus formula')
lecture(8, 'The_Spring_That_Never_Rests', 'The spring that never rests',
        'Why a quantum spring never rests: zero-point energy', 'The spring that never rests',
        'Take all the energy you can out of a chemical bond, and it still doesn’t come to rest. Put energy in, and it only goes in steps. Build the whole ladder from one commutator, then read the stiffness of a bond from one colour of infrared light.',
        'The levels have even steps, and the lowest one is half a step above the bottom.',
        r'E_n=\hbar\omega\left(n+\tfrac12\right)', 'Levels of a spring')
lecture(9, 'Through_the_Wall', 'Through the wall',
        'How does an electron get through a wall?', 'Not over. Through.',
        'A ball without enough energy never gets over the hill. An electron at a thin wall does something else: its wave splits, and about one electron in six is found on the far side. See why twice the thickness costs so much.',
        'A wave doesn’t stop at a wall. It fades inside, and what is left goes on.',
        r'T\simeq\frac{16E(V_0-E)}{V_0^2}\,e^{-2\kappa d}', 'The chance to cross a thick wall')
lecture(10, 'Feeling_Atoms_with_a_Current', 'Feeling atoms with a current',
        'The tip is a bra: tunneling in Dirac notation', 'The tip is a bra',
        'Hold a metal tip half a nanometre above a surface. Nothing touches, and still a current flows. Lower it by a tenth of a nanometre, and the current grows almost ninefold. That’s how a microscope feels single atoms.',
        'The crossing is one bracket, and its square is a ruler for distances smaller than an atom.',
        r'I\propto V\,e^{-2\kappa d}', 'The current as a ruler')
lecture(11, 'A_Wall_of_Any_Shape', 'A wall of any shape: uranium and flash memory',
        'Why does uranium wait billions of years?', 'Why does uranium wait?',
        'Give a uranium nucleus ten percent more energy, and it decays two thousand times faster. The same rule keeps your photos on a memory stick. Behind both is a wave that fades inside a wall, and an exponent that is an area.',
        'Cut a hill into thin layers, and the exponent becomes an area.',
        r'T\sim\exp\!\left(-\frac2\hbar\int_{x_1}^{x_2}\!\!\sqrt{2m(V-E)}\,dx\right)', 'Through a wall of any shape (WKB)')
lecture(12, 'Two_Walls_Let_Everything_Through', 'Two walls let everything through',
        'Two walls let everything through: resonant tunneling', 'One wall: 1%. Two walls: 100%',
        'One thin wall lets 1 electron in 100 through. Put a second wall like it behind the first, and at one energy every electron gets through. Add up the echoes, and find out why more voltage can give less current.',
        'When all the echoes between two equal walls line up, everything gets through.',
        r'T(E)=\frac{\Gamma_L\Gamma_R}{(E-E_r)^2+\left(\frac{\Gamma_L+\Gamma_R}{2}\right)^2}', 'The shape of the peak')
lecture(13, 'Two_Wells_Share_an_Electron', 'Two wells share an electron',
        'Two wells share an electron: where hopping comes from', 'One electron, two places',
        'Put two wells next to each other, with one thin wall between them. Where does the electron live now? In both. One level becomes two, a mirror finds the states, and the same two wells explain why atoms bond.',
        'Two wells turn one level into two, one below and one above.',
        r'|\pm\rangle=\frac{|L\rangle\pm|R\rangle}{\sqrt2},\quad E_\pm=E_0\mp t_c', 'Two equal wells')
lecture(14, 'Many_Wells_Make_a_Band', 'Many wells make a band',
        'Many wells make a band: where energy bands and gaps come from', 'Many wells make a band',
        'One well has one level, and two wells have two. What do a billion billion wells have? A band, with a gap above it where no wave can travel. The two explain why copper conducts and diamond doesn’t.',
        'A shift by one cell gives each state its label k, and the label gives the energy.',
        r'E(k)=E_0-2t_c\cos(ka)', 'The band of a chain')
lecture(15, 'A_Crystal_Changes_the_Electrons_Mass', 'A crystal changes the electron’s mass',
        'Push an electron in a crystal and it comes back', 'Push it. It comes back.',
        'Push an electron in a perfect crystal, steadily, always to the right. It gets faster, slows down, stops, and comes back. So how heavy is it? The bend of its band says so, and an empty place in a full band acts like a positive charge.',
        'The bend of the band sets the mass, and a small gap makes a light electron.',
        r'\frac1{m^*}=\frac1{\hbar^2}\frac{d^2E}{dk^2}', 'Effective mass')
lecture(16, 'Conductance_Comes_in_Steps', 'Conductance comes in steps',
        'Conductance comes in steps: 2e²/h, wave by wave', 'Conductance in steps',
        'Take a perfect, very cold wire. Nothing in it can stop an electron, and the meter still shows 12,906 ohms. Make it wider, and for a while nothing happens. Then the resistance drops to one half, in one jump.',
        'Each wave that fits across a perfect wire carries the same current per volt.',
        r'G=\frac{2e^2}{h}\sum_nT_n', 'Landauer’s conductance')
lecture(17, 'Why_Atoms_Have_Colours', 'Why atoms have colours',
        'Why atoms have colours: hydrogen from scratch', 'Why atoms have colours',
        'A lamp with hydrogen shines in four colours, always the same four. Nobody built the atom, and there’s no knob on it. So who chose its size, and who chose its colours? Solve hydrogen, and read the red line of the lamp.',
        'Squeezing costs energy and the nucleus pulls. The balance sets the size of an atom.',
        r'E_n=-\frac{13.6\ \text{eV}}{n^2}', 'Levels of hydrogen')
lecture(18, 'Spin_an_Arrow_with_Two_Answers', 'Spin: an arrow with two answers',
        'Turn an electron once around, and it isn’t the same', 'Turn it 360°. Not the same!',
        'Ask an electron for its direction, along any axis you like, and it gives one of two answers. Turn it by 360 degrees, and its state has a minus sign. Then use the two answers for a secret key, and for a bit on a hard disk.',
        'The direction is in the question. The answers are always two.',
        r'P(\uparrow)=\cos^2\frac\theta2', 'The odds of “up”')
lecture(19, 'Turning_a_Spin', 'Turning a spin: how MRI sees inside you',
        'How MRI sees inside you: turning a spin', 'How MRI sees inside you',
        'A proton in your head points up, along the field of a big magnet. A second field, a hundred thousand times weaker, can turn it all the way over, if it keeps time with the spin. Then the coil goes quiet, and the spins sing back.',
        'A weak field that keeps time with a spin can turn it all the way over.',
        r'\omega_0=\gamma B', 'How fast a spin goes round')
lecture(20, 'Why_Matter_Takes_Up_Space', 'Why matter takes up space',
        'Why matter takes up space: the Pauli exclusion principle', 'What pushes back?',
        'Press your hand on a table. What pushes back? The answer starts with two electrons that nobody can tell apart, and one minus sign. The same rule stacks up the table of the elements, and holds up a dead star.',
        'Swap two electrons, and the state changes its sign. So no two of them share one state.',
        r'P_{12}|\Psi\rangle=-|\Psi\rangle', 'Two electrons, swapped')
lecture(21, 'A_Small_Push_Shifts_the_Levels', 'A small push shifts the levels',
        'Why does a tilted box always lower its level? Perturbation theory', 'Tilt it left or right: it always drops',
        'Tilt the floor of a tiny box, and its lowest level goes down. Tilt it the other way, and it goes down again. Find out why, and use it for the switches that write messages into the glass fibres of data centres.',
        'Levels push each other apart, so the lowest one goes down whichever way you tilt.',
        r"E_n'\simeq E_n+\langle n|H'|n\rangle+\sum_{m\ne n}\frac{|\langle m|H'|n\rangle|^2}{E_n-E_m}", 'The shifted level')
lecture(22, 'How_Light_Moves_an_Electron', 'How light moves an electron',
        'No battery, half a volt: how light moves an electron', 'No battery. Half a volt.',
        'In 1940, a flashlight on a bar of silicon made a voltmeter jump to almost half a volt. A weak green lamp drives a current, and an infrared lamp a thousand times brighter drives none. Why does the colour decide?',
        'A push in step adds up, and a crowd of final levels makes the jump one-way.',
        r"W=\frac{2\pi}\hbar|\langle f|H'|i\rangle|^2\rho(E_f)", 'Fermi’s golden rule')
lecture(23, 'The_Laser', 'The laser: photons that copy each other',
        'How a laser works: photons that copy each other', 'Photons that copy each other',
        'A small green laser pointer gives one milliwatt of light, and its beam is brighter than the Sun. It doesn’t have more light. It has more light in one wave. Find out how the photons get there, and build a real laser.',
        'With n photons in a wave, an atom falls into it n + 1 times as often as in the dark.',
        r'\frac{W_{\text{stimulated}}}{W_{\text{spontaneous}}}=n', 'Copies against chance')
lecture(24, 'A_Magnetic_Field_You_Never_Touch', 'A magnetic field you never touch',
        'The magnetic field an electron never touches', 'It never touches the field',
        'Put a thin coil between two slits, and shut its magnetic field in completely. No electron ever meets the field, and no force acts. Still, when you switch on the current, the stripes on the screen slide.',
        'The flux between two ways turns one phase against the other, although no force acts.',
        r'\Delta\varphi=2\pi\frac{\Phi}{\Phi_0},\quad \Phi_0=\frac he', 'The angle between the two ways')
lecture(25, 'Resistance_to_Nine_Digits', 'Resistance to nine digits',
        'The quantum Hall effect: resistance to nine digits', 'Resistance to nine digits',
        'In a strong magnetic field, a chip full of dirt shows 12,906.4037 ohms. A chip of another shape, from another crystal, shows the same nine digits. How can a dirty chip beat a perfect wire?',
        'At the edges of a chip, electrons run in one-way lanes. The dirt keeps the steps flat.',
        r'R_{xy}=\frac h{\nu e^2}', 'The steps of the Hall resistance')
lecture(26, 'Superconductors', 'Superconductors: billions of electrons, one phase',
        'Superconductors: billions of electrons, one phase', 'Billions of electrons, one phase',
        'The magnet of a hospital scanner is a coil with a current of about 500 ampères. Engineers close it into a ring and take the power supply away. The current runs on, for years. What keeps it going?',
        'All the pairs share one wave, and a twist of its phase is a current.',
        r'\psi(\mathbf r)=\sqrt{n_s}\,e^{i\theta(\mathbf r)}', 'One wave for all the pairs')
lecture(27, 'The_Josephson_Junction', 'The Josephson junction: a phase you can wire up',
        'The Josephson junction: a current without a voltage', 'A current without a voltage',
        'Two strips of metal cross on a chip, with a skin of oxide between them. Cool it down, and a current flows through this wall without any voltage. From one line of Schrödinger’s equation to a sensor for the brain, and to the world’s volt.',
        'The phase drives a current, and a voltage turns the phase.',
        r'I=I_c\sin\varphi,\quad \frac{d\varphi}{dt}=\frac{2eV}\hbar', 'Josephson’s equations')
lecture(28, 'An_Atom_Made_from_a_Circuit', 'An atom made from a circuit',
        'How a qubit works: can you stop at one?', 'Can you stop at one?',
        'On a chip lies a circuit that you can see with your bare eyes: two plates of metal and one tiny junction. Cool it down, and it has levels, like an atom. But a qubit needs two levels of its own. Can you stop at one?',
        'A junction bends the ladder of levels, so a push can stop at the first one.',
        r'\hbar\omega_{01}\simeq\sqrt{8E_JE_C}-E_C', 'The first step of the ladder')
lecture(29, 'One_Qubit_at_Work', 'One qubit at work: gates, clocks and fading',
        'One qubit at work: two slits made of time', 'Two slits made of time',
        'Send a short pulse to a qubit, wait, and send a second one. The longer you wait, the more the answer swings, although nobody touches the qubit. And slowly, the swing dies away. What runs in there, and who makes it fade?',
        'Two short pulses with a wait between them are two slits in time.',
        r'P_1=\tfrac12\left[1+\cos(\Delta\,T_R)\right]', 'Ramsey’s stripes')
lecture(30, 'Two_Electrons_in_Two_Boxes', 'Two electrons in two boxes',
        'Two electrons, one state: entanglement and the two-qubit gate', 'Two electrons, one state',
        'Two boxes on a chip, with one electron in each. Lower the wall between them for a few nanoseconds, and the two swap their spins. Stop halfway, and neither has an arrow of its own any more. They share one state.',
        'Stop a swap halfway, and the two electrons share one state.',
        r'J\simeq\frac{4t_c^2}U', 'The exchange energy')

# what the eight problems of each homework set are about
for _n, _line in {
    1: 'Eight problems: hands that add up or cancel, three slits instead of two, a voltage that sets the width of the stripes, the fast electrons of a microscope, two waves that meet head on, and the chance to land in the middle of a stripe.',
    2: 'Eight problems: two states with the same odds, the table of any filter, light that turns step by step, a filter for circular light, a change of axes, two plates in two orders, and the riddle of the three filters at any angle.',
    3: 'Eight problems: what a meter can show and how often, two states with the same reading, the spread of an electron in one box, why readings are real, a question that spoils an earlier answer, and a listener who gives herself away.',
    4: 'Eight problems: how long an electron stays on the left, the exponential of a table, a state that is half and half but still moves, brackets that become integrals, a long row of boxes, averages that move and one that never does, and how watching holds an electron back.',
    5: 'Eight problems: reading a landscape from a wave, three spots behind a grating, shifts and kicks, the two bell curves, the price for any two questions, the fastest electron in a crystal, and the shortest pulse.',
    6: 'Eight problems: reading the levels of a quantum well from a graph, an electron that pushes on a wall, the integral behind the swing, what a jump in a wave costs, how many levels fit, a layer right under the surface of a chip, and why a box brings every state back.',
    7: 'Eight problems: reading the stairs of states in a sheet, a flat dot seen from above, ordering green dots, wire, sheet and block, a round wave as a wave on a line, where the number 1.8 comes from, and what the diagonal of a table knows.',
    8: 'Eight problems: reading ladders of levels, weighing an atom with light, an ion that is wider than an atom, the factor in front of the bell curve, why things grow when they get warm, and a wave that swings and breathes in a trap.',
    9: 'Eight problems: reading a hidden wall from the stripes in front of it, why chips changed their oxide, a wall that sorts electrons by energy, the current through the middle of a box, and when a wall lets everything through.',
    10: 'Eight problems: how sharp the edge of a filled metal is, a tip that shows every atom twice, reading a whole table with three spectra, two ways that add or cancel, the note of one molecule, and where the sixteen comes from.',
    11: 'Eight problems: a wall without a formula, how often an electron knocks, the battery of the Voyager probes, why an atom doesn’t age, an oxide too thin for a triangle, and why half-lives lie on a line.',
    12: 'Eight problems: reading a diode curve, adding up echoes, how wide a soft well really is, where the first reflection goes, reading a lifetime from a peak, the two square roots, and how a little heat grows into a microwave.',
    13: 'Eight problems: reading how two levels turn away from each other, a wall twice as thick, the molecule behind the first maser, sharing against not knowing, one arrow for any two levels, why one electron holds two protons together, and a switch for light.',
    14: 'Eight problems: reading the bands of a crystal, the speed of an electron in a band, rings of four, six and eight atoms, a row of gold atoms, walls in pairs that turn a metal into an insulator, and a gap that takes two kicks.',
    15: 'Eight problems: two valleys in one crystal, once around the band and the ladder behind it, weighing electrons with a magnet, the mass as an operator, why the heat frees the extra electron, counting electrons and holes, and a flash of light across the gap.',
    16: 'Eight problems: reading the shape of a wire from its staircase, counting the modes of a sheet, the best wave through a bump, an electron in two modes at once, ten bumps with and without the phase, and the way from ten modes to a metre of copper.',
    17: 'Eight problems: unknown lines from a hot star, a hydrogen atom as large as a bacterium and one 186 times too small, the ladder of angular momentum, turning an atom, and why hydrogen has no other levels.',
    18: 'Eight problems: four beams in a turning magnet, the silver plate of 1922, a bit read by two currents, the averages along x and y, a turn that only a second way can show, a listener who tries to be clever, and one arrow for many lists.',
    19: 'Eight problems: two tubes of water found from their voltage, a brain scan in which the water turns black, why no pulse can make the arrow longer, a pulse that flips water and leaves fat alone, three pulses that repair each other, an echo that measures the flow of blood, and the step onto the merry-go-round.',
    20: 'Eight problems: an atom that loses its electrons one by one, who may share a state, seven electrons in a box and the sea in sodium, two electrons that meet at a wall, a hop that a spin can block, and the average over the ball that holds up a white dwarf.',
    21: 'Eight problems: a layer of atoms that reads a wave, how close two levels may be, a switch for light, what a mirror knows, a stiffer spring, one other atom in a ring, and why two atoms attract each other from far.',
    22: 'Eight problems: a flash that lifts an electron, from Schrödinger’s equation to a steady rate, jumps that stay dark, the light that a crystal swallows, a solar cell read from a drawing, an eye for a glass fibre, and the rate behind the microscope.',
    23: 'Eight problems: reading a laser’s data sheet, why heat and a lamp can’t make a laser, a spy who copies photons, how a laser starts, a message of ones and zeros, and how long a laser remembers its phase.',
    24: 'Eight problems: reading the size of a ring from its resistance, counting flux in stripes, a field that touches the electron and one that doesn’t, the old sideways force out of H, clocks that you may set as you like, and a current that a tiny bump can stop.',
    25: 'Eight problems: reading a staircase of resistance, the heat in two corners, a map of hills and lakes, the stripe of one electron, the light that a sheet swallows, and one electron across a ring for each flux quantum.',
    26: 'Eight problems: the flux that stays in a tube and proves the pairs, what can break a pair, three kets that all pull on each other, a field that fades in a thin film, a coil without a field, and why even a weak pull is enough.',
    27: 'Eight problems: what an ohmmeter says about a superconducting junction, a field read from two loops, pairs that are shared, a ball in a tilted valley, a volt made from a clock, and how two hops make one.',
    28: 'Eight problems: what one stray electron does to three circuits, a qubit built to order, a pair that hops onto an island, why every step of the ladder is shorter than the last, and how fast a qubit can be before it gets noisy.',
    29: 'Eight problems: reading a qubit’s note from two fading curves, a wire that turns a qubit and drains it, small and tall clocks, a box that hides a phase, how good a stripe is, a resonator that counts photons, and what makes the stripes fade.',
    30: 'Eight problems: a wall that you lower and raise by a program, two atoms that change places, a meter that tells a singlet from a triplet, a CNOT from two half swaps, why no list and no message can explain the link, and a helper that finds a mistake without learning the state.',
}.items():
    L[_n]['homework'] = _line
# the videos on YouTube: the part of each address after "watch?v="
for _n, _id in {
    1: 'Wx28ReZeU3M', 2: '2ycrH-TIBrQ', 3: '_M8cm0L7_gE', 4: 'eiTRatCxrc0', 5: 'Vdil7tdg0nQ',
    6: 'wn-V5g0dB6c', 7: 'N4FXyN0PQI0', 8: 'VZZVfLYWpIU', 9: 'YoM6YLM-KrQ', 10: 'CH9NPbgTNvA',
    11: 'rGVJtV_GJgU', 12: 'XbFMCNQmcos', 13: 'HPbM9atEn7U', 14: 'Pt0xCZ3NMiY', 15: 'X5sGQ2_WqlI',
    16: 'ECJxKDzQJ1s', 17: 'Q2PDgFZvbmA', 18: '3oMz4ctBLn4', 19: '1F9X1wayZew', 20: 'x73gX5n9WbY',
    21: '2n64G-_OgZI', 22: 'cgkgoe5BHdw', 23: 'IsETpicuC04', 24: 'kpcuPxt_iJA', 25: 'NAHg5OEGDII',
    26: 'xlMyvb__dJ4', 27: 'UCf6w8qjHSI', 28: 'ewFvcuDBwlM', 29: '3eH5QiuzUb8', 30: 'xv9q8-wXcSs',
}.items():
    L[_n]['youtube'] = _id
assert list(L) == list(range(1, 31)) and [n for p in PARTS for n in range(p[2], p[3] + 1)] == list(range(1, 31))
