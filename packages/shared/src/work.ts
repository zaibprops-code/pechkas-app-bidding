/**
 * How the customer finds the work (the owner's choice, 24 November 2026):
 * home shows every kind of work with the things it covers under its name,
 * a kind of work's page shows its jobs in small groups, and search finds a
 * job in any of them. The jobs themselves — their names, their usual prices
 * — are the database's (`public.job_types`, read through `app_lists()`);
 * this file only says how to SHOW them.
 *
 * Every job named here must be a real job of that trade, or a group would
 * quietly lose it: `supabase/tests/jobs.test.mjs` checks every name against
 * the migrations and fails on one that is not there. A job not in any group
 * is never hidden — the page puts it under "More jobs" — so a new job added
 * by migration appears the day it is added.
 *
 * Standalone on purpose (no imports), so the database tests can read it.
 */

/** The line under each kind of work's name on home: what it covers, in the things people see. */
export const WORK_THINGS: Record<string, string> = {
  ac: 'Service, gas, fitting, leaks',
  electrician: 'Fans, lights, switches, wiring',
  plumber: 'Taps, toilet, geyser, motor',
  ups: 'UPS or inverter trouble',
  solar: 'Panel cleaning, inverter faults',
  appliances: 'Fridge, washing machine, microwave',
  cctv: 'Cameras, door phones, smart locks',
  wifi: 'Router, weak signal, cables',
  carpentry: 'Doors, locks, cupboards',
  painting: 'Rooms, texture, polish, gates',
  computers: 'Slow, virus, Windows, repairs',
  tank: 'Roof tank cleaning',
  cleaning: 'Sofa, carpet, bathroom, kitchen',
  mason: 'Tiles, plaster, small cement work',
  garden: 'Grass, hedges, plants',
  welding: 'Gates, grills, railings',
  helper: 'Lifting, moving, carrying',
};

/**
 * `art` names the group's drawing (TradeArt in the app); a group without one
 * shows its trade's. `also` adds another trade's job to the group, shown with
 * that trade's name and posted as that trade (the same as WORK_ALSO on a page
 * without groups): a smart lock is CCTV and door security's job, and a
 * customer may look for it under Carpentry's doors.
 */
export type WorkGroup = { title: string; art?: string; jobs: string[]; also?: { trade: string; job: string }[] };

/**
 * The groups on a long list. A trade with five jobs or fewer needs none: its
 * page is one short list. The order is the order on the page.
 */
/**
 * How many there may be before a list changes shape (the owner's rule, 3
 * December 2026: every design must still work with more kinds of work and
 * more jobs, so these screens go by count, never by a layout made for one
 * kind of work):
 *  - a kind of work with `SHORT_WORK_JOBS` jobs or fewer shows them at once,
 *    with no groups to choose first; one more job and its groups appear;
 *  - a group with one job is that job's own card; a second job makes it a
 *    group again;
 *  - a group, or a kind of work with no groups, holds `GROUP_JOBS_MAX` jobs
 *    at most: `work.test.ts` and `jobs.test.mjs` fail on one more, and the
 *    answer is another group, not a longer page;
 *  - home shows `HOME_KINDS` kinds of work at most (`homeKinds()`); past
 *    that, the first ones in the trades' own order and "All kinds of work".
 */
export const SHORT_WORK_JOBS = 6;
export const GROUP_JOBS_MAX = 10;
export const HOME_KINDS = 24;

/** The kinds of work home draws, and whether the rest are behind "All kinds of work". */
export function homeKinds<T>(kinds: T[]): { shown: T[]; more: boolean } {
  if (kinds.length <= HOME_KINDS) return { shown: kinds, more: false };
  // One place is the "All kinds of work" card, so the last row is still full.
  return { shown: kinds.slice(0, HOME_KINDS - 1), more: true };
}

export const WORK_GROUPS: Record<string, WorkGroup[]> = {
  ac: [
    { title: 'Service and repair', art: 'ac-service', jobs: ['AC not cooling', 'Noisy or shaking AC', 'General service (both units)', 'Gas top-up', 'Water leaking from indoor unit', 'PCB or electrical fault diagnosis', 'AC chemical wash', 'Window AC service'] },
    { title: 'Fitting and moving', art: 'ac-fitting', jobs: ['Split AC installation', 'Split AC uninstallation', 'Dismantle and refit (shifting house)', 'Outdoor unit stand or bracket', 'Stabiliser fitting'] },
  ],
  electrician: [
    { title: 'Fans and lights', art: 'fan', jobs: ['Ceiling fan installation', 'Ceiling fan repair', 'Exhaust fan fitting', 'Light or chandelier fitting'] },
    { title: 'TV', art: 'tv', jobs: ['TV wall mounting'] },
    { title: 'Switches and sockets', art: 'socket', jobs: ['Switch or socket replacement', 'New socket or light point', 'Doorbell or intercom fitting'] },
    { title: 'Power and wiring', art: 'breaker', jobs: ['DB or breaker fault', 'New DB or breaker board', 'Earthing', 'Wiring fault tracing', 'Rewiring a room or a house', 'UPS or inverter connection', 'Generator or solar changeover switch', 'Water motor automatic switch'] },
  ],
  plumber: [
    { title: 'Taps, sinks and showers', art: 'taps', jobs: ['Leaking tap repair or replacement', 'Wash basin or kitchen sink fitting', 'Shower, mixer or bathroom fittings', 'Silicone sealing (bath, basin or sink)', 'Bathroom accessory fitting', 'Low water pressure in taps or shower', 'Water filter fitting', 'Water purifier (RO) filter change'] },
    { title: 'Toilet', art: 'toilet', jobs: ['Flush tank repair', 'Flush tank float valve replacement', 'Commode or toilet fitting'] },
    { title: 'Geyser', art: 'geyser', jobs: ['Geyser installation', 'Instant electric geyser fitting', 'Geyser service and descaling', 'Geyser repair'] },
    { title: 'Water motor and tank', art: 'motor', jobs: ['Water motor or pump fitting', 'Water motor repair', 'Water tank installation'] },
    { title: 'Pipes, drains and leaks', art: 'drain', jobs: ['Burst or leaking pipe repair', 'Hidden pipe leak', 'New water pipe line', 'Blocked drain clearing', 'Main sewerage line blockage'] },
  ],
  appliances: [
    { title: 'Washing machines and dryers', art: 'washers', jobs: ['Washing machine repair', 'Washing machine service and clean', 'Clothes dryer repair', 'Appliance installation or fitting'] },
    { title: 'Fridges and water dispensers', art: 'cold', jobs: ['Fridge or freezer repair', 'Water dispenser repair'] },
    { title: 'Kitchen', art: 'kitchen', jobs: ['Microwave or electric oven repair', 'Electric stove or hob repair', 'Dishwasher repair', 'Kitchen hood (chimney) cleaning', 'Kitchen hood (chimney) installation'] },
  ],
  cleaning: [
    { title: 'Furniture and carpets', art: 'furnish', jobs: ['Sofa cleaning', 'Carpet or rug cleaning', 'Mattress cleaning'] },
    { title: 'Rooms', art: 'rooms', jobs: ['Bathroom deep cleaning', 'Kitchen deep cleaning'] },
  ],
  mason: [
    { title: 'Tiles', art: 'mtiles', jobs: ['Broken floor tile replaced', 'Broken wall tile replaced', 'Loose or hollow tile fixed', 'Tile gaps re-filled (grout)'] },
    { title: 'Walls and plaster', art: 'mwalls', jobs: ['Fallen or broken plaster repaired', 'Hole in a wall closed (after a pipe or wire)', 'Small brick wall repair'] },
    { title: 'Floors and steps', art: 'mfloors', jobs: ['Broken step or floor patch repaired', 'Marble or granite counter chip repaired'] },
  ],
  garden: [
    { title: 'Lawn', art: 'glawn', jobs: ['Grass cutting', 'Weeding and lawn clean-up', 'New grass laid (a small lawn)'] },
    { title: 'Hedges and trees', art: 'ghedges', jobs: ['Hedge or bush trimming', 'Small tree pruned from the ground'] },
    { title: 'Plants and pots', art: 'gplants', jobs: ['Plants potted or re-potted', 'New plants planted', 'Flower bed or kitchen garden prepared'] },
  ],
  welding: [
    { title: 'Gates and grills', art: 'wgates', jobs: ['Gate hinge or latch welded', 'Window grill repaired', 'Railing or stair rail repaired'], also: [{ trade: 'painting', job: 'Gate or grill painting' }] },
    { title: 'Other metal', art: 'wmetal', jobs: ['Metal chair or bed frame welded', 'Water tank stand repaired'] },
  ],
  helper: [
    { title: 'Moving things', art: 'hmoving', jobs: ['Furniture moved within the house', 'Things carried up or down stairs', 'Loading or unloading a vehicle'] },
    { title: 'Clearing', art: 'hclearing', jobs: ['Storeroom or roof cleared'] },
  ],
  carpentry: [
    { title: 'Doors and windows', art: 'door', jobs: ['Door lock or handle fitting', 'Door hinge repair or replacement', 'Door sticking or not closing', 'Hanging a new door', 'Window repair', 'Mosquito mesh (jaali) for a window or door'], also: [{ trade: 'cctv', job: 'Smart door lock fitting' }] },
    { title: 'Cupboards and furniture', art: 'cupboard', jobs: ['Cupboard or wardrobe repair', 'Kitchen cabinet fitting', 'Drawer or channel repair', 'Flat-pack furniture assembly', 'Furniture repair'] },
    { title: 'On the wall', art: 'shelf', jobs: ['Shelf or wall bracket fitting', 'Curtain rod or blind fitting', 'Mirror, picture or frame hanging'] },
  ],
};

/**
 * The words Search offers before anything is typed: things people say, to
 * tap rather than spell. Every one must find at least one job through
 * findJobs() — `jobs.test.mjs` checks them against the real list.
 */
export const WORK_SUGGESTIONS = ['Geyser', 'Ceiling fan', 'AC service', 'Leaking tap', 'Fridge', 'Door lock', 'Wi-Fi signal', 'CCTV camera', 'Water motor', 'Paint a room'];

/**
 * A job of another trade that belongs on this trade's page too, because it
 * is the same thing in the customer's eyes. Shown with its own trade's name
 * and posted as that trade: UPS and inverter has no list of its own yet,
 * and connecting one is the electrician's job.
 */
export const WORK_ALSO: Record<string, { trade: string; job: string }[]> = {
  ups: [{ trade: 'electrician', job: 'UPS or inverter connection' }],
  tank: [{ trade: 'plumber', job: 'Water tank installation' }],
};

/**
 * One short line under each job's name on its card (the owner's choice of
 * design B, 28 November 2026): what the job covers, as she would see it at
 * home, so two pictures that look alike can still be told apart. Plain
 * words only — never a price, a time or a promise. `jobs.test.mjs` fails if
 * a real job has no line or a line names no real job.
 */
export const JOB_LINES: Record<string, Record<string, string>> = {
  plumber: {
    'Leaking tap repair or replacement': 'A dripping or broken tap, fixed or changed',
    'Wash basin or kitchen sink fitting': 'A basin or kitchen sink put in, with its pipes',
    'Shower, mixer or bathroom fittings': 'Showers, mixers and fittings put in or fixed',
    'Water filter fitting': 'A water filter fitted under the sink or on the wall',
    'Flush tank repair': 'A flush that keeps running, leaks or will not flush',
    'Flush tank float valve replacement': 'The valve that stops the tank filling, changed',
    'Commode or toilet fitting': 'A commode or toilet put in, or refitted',
    'Geyser installation': 'A new geyser put in and joined to the water pipes',
    'Geyser service and descaling': 'Scale cleaned out and the geyser checked',
    'Geyser repair': 'A geyser that will not heat, leaks or keeps stopping',
    'Water motor or pump fitting': 'A water motor or pump put in for the tank',
    'Water motor repair': 'A motor that hums, will not start or does not lift water',
    'Blocked drain clearing': 'A sink, shower or floor drain that will not empty',
    'Main sewerage line blockage': 'The main line out of the house blocked',
    'Hidden pipe leak': 'A leak in a wall or floor, found and fixed',
    'Water purifier (RO) filter change': 'New filters or membrane for your water purifier',
    'Silicone sealing (bath, basin or sink)': 'Old or black sealing removed and done again',
    'Bathroom accessory fitting': 'A towel rail, soap dish, holder or shelf put up',
    'Burst or leaking pipe repair': 'A pipe you can see that has burst or drips, fixed',
    'New water pipe line': 'A short new water pipe run inside the house',
    'Instant electric geyser fitting': 'A small electric water heater put in at a tap',
    'Water tank installation': 'A new roof tank put up and joined to the pipes',
    'Low water pressure in taps or shower': 'Weak flow at the taps or shower, found and fixed',
  },
  ac: {
    'General service (both units)': 'Indoor and outdoor units cleaned and checked',
    'Gas top-up': 'Gas filled when the AC runs but cools poorly',
    'Water leaking from indoor unit': 'Water dripping from the indoor unit, stopped',
    'PCB or electrical fault diagnosis': 'An AC that will not start or shows a fault, checked',
    'Split AC installation': 'A split AC put up, piped and connected',
    'Split AC uninstallation': 'A split AC taken down safely',
    'Dismantle and refit (shifting house)': 'Taken down at the old house, put up at the new',
    'Outdoor unit stand or bracket': 'A stand or wall bracket for the outdoor unit',
    'Stabiliser fitting': 'A voltage stabiliser fitted for the AC',
    'AC chemical wash': 'A deep clean of the coils with a cleaning solution',
    'Window AC service': 'A window AC cleaned and checked',
    'AC not cooling': 'The fault found and fixed, whether gas, a part or dirt',
    'Noisy or shaking AC': 'A rattle, hum or shake found and fixed',
  },
  electrician: {
    'Ceiling fan installation': 'A ceiling fan hung and connected',
    'Exhaust fan fitting': 'An exhaust fan fitted in a kitchen or bathroom',
    'Light or chandelier fitting': 'Lights or a chandelier put up and connected',
    'Switch or socket replacement': 'A broken, loose or burnt switch or socket changed',
    'New socket or light point': 'A new socket or light point where you need one',
    'Doorbell or intercom fitting': 'A doorbell or intercom put in',
    'DB or breaker fault': 'A tripping breaker or a fault in the board',
    'Wiring fault tracing': 'Power gone in part of the house, and the fault found',
    'Rewiring a room or a house': 'Old or unsafe wiring replaced',
    'UPS or inverter connection': 'A UPS or inverter wired into the house',
    'Generator or solar changeover switch': 'A switch between mains and generator or solar',
    'Water motor automatic switch': 'Starts and stops the water motor by itself',
    'TV wall mounting': 'A TV put up on the wall on a bracket',
    'Ceiling fan repair': 'A fan that runs slow, hums or will not start',
    'Earthing': 'A proper earth for the house or a socket',
    'New DB or breaker board': 'A new board of breakers fitted and wired',
  },
  solar: {
    'Panel cleaning (up to 5kW)': 'Dust and dirt washed off a system of up to 5kW',
    'Panel cleaning (5kW to 10kW)': 'Dust and dirt washed off a system of 5 to 10kW',
    'System check and written report': 'Panels, inverter and wiring checked, report given',
    'Full maintenance service': 'The whole system cleaned and checked',
    'Inverter or wiring fault': 'An inverter fault, or no power coming through',
    'Solar inverter fitted or replaced': 'A solar inverter fitted and set up',
    'Solar battery replacement': 'Old solar batteries swapped for new ones',
    'Solar producing less power': 'A sudden drop in output, the cause found and fixed',
  },
  appliances: {
    'Washing machine service and clean': 'Drum, filter and pipes cleaned and checked',
    'Appliance installation or fitting': 'A washing machine, oven or other appliance fitted',
    'Washing machine repair': 'A machine that will not start, spin or drain',
    'Fridge or freezer repair': 'A fridge or freezer that will not cool',
    'Microwave or electric oven repair': 'A microwave or oven that will not heat or start',
    'Water dispenser repair': 'A dispenser that will not cool, will not heat or leaks',
    'Clothes dryer repair': 'A dryer that will not turn, heat or dry',
    'Dishwasher repair': 'A dishwasher that will not start, drain or clean',
    'Kitchen hood (chimney) cleaning': 'Grease cleaned from the hood and its filters',
    'Kitchen hood (chimney) installation': 'A new hood put up, with its duct fitted',
    'Electric stove or hob repair': 'An electric or induction cooktop that will not heat',
  },
  cctv: {
    'Fitting a camera': 'One camera put up and connected',
    'Fitting a set of four, with the recorder': 'Four cameras and the recorder put in',
    'Moving or re-aiming a camera': 'A camera moved or turned to the right place',
    'Setting it up on your phone': 'Cameras on your phone, passwords changed',
    'Camera or recorder not working': 'No picture, a dead camera or a recorder fault',
    'CCTV check-up and cleaning': 'Lenses cleaned, cameras and recording tested',
    'Video door phone fitting': 'A camera doorbell at the gate and a screen inside',
    'Smart door lock fitting': 'A fingerprint or PIN lock fitted to a door',
  },
  wifi: {
    'Setting up a new router': 'A new router connected and its Wi-Fi set up',
    'Getting the signal to a room it does not reach': 'Wi-Fi brought to a room where it is weak or missing',
    'Running a network cable point': 'A network cable run to where you need it',
    'Office or shop network': 'Wi-Fi and cables for an office or shop',
    'Internet keeps dropping': 'Wi-Fi that cuts out or is slow, checked',
    'Printer, TV or other device not connecting': 'A printer or smart TV put on your Wi-Fi',
  },
  painting: {
    'Single room repaint': 'One room painted again',
    'Touch-up and patch work': 'Cracks and holes filled, and marks painted over',
    'Damp or seepage patch treatment': 'A damp or seepage patch scraped back and sealed',
    'Full flat or house repaint': 'A whole flat or house painted again',
    'Feature wall texture (one wall)': 'One wall given a textured plaster finish',
    'Door or furniture polish': 'A wooden door, table or bed polished again',
    'Gate or grill painting': 'A metal gate or grills scraped and repainted',
  },
  computers: {
    'A slow machine, cleaned up': 'A slow computer cleared of clutter and checked',
    'Windows reinstall': 'Windows put on again, fresh',
    'Virus or pop-up trouble': 'Viruses and pop-ups removed',
    'Will not start, or a hardware fault': 'A computer that will not start, or has a faulty part',
    'Screen, keyboard or battery replacement': 'A new laptop screen, keyboard or battery',
    'Laptop or computer overheating': 'Dust cleaned out, fan and cooling paste seen to',
    'Broken laptop hinge': 'A broken hinge changed, so the screen holds again',
  },
  carpentry: {
    'Door lock or handle fitting': 'A lock or handle fitted or changed',
    'Door hinge repair or replacement': 'A loose or broken hinge fixed or changed',
    'Door sticking or not closing': 'A door that sticks, drags or will not close, adjusted',
    'Hanging a new door': 'A new door hung in its frame',
    'Window repair': 'A window handle, hinge or sliding track fixed',
    'Cupboard or wardrobe repair': 'Doors, shelves or hinges fixed',
    'Drawer or channel repair': 'A sticking drawer or its runners fixed',
    'Flat-pack furniture assembly': 'Furniture that came in a box, put together',
    'Furniture repair': 'A broken chair, table or bed fixed',
    'Shelf or wall bracket fitting': 'Shelves or brackets put up on a wall',
    'Curtain rod or blind fitting': 'Curtain rods or blinds put up',
    'Mirror, picture or frame hanging': 'Hung straight and firm on the wall',
    'Mosquito mesh (jaali) for a window or door': 'A new mesh fitted, or a torn one replaced',
    'Kitchen cabinet fitting': 'One cabinet or a wall unit put up',
  },
  tank: {
    'Overhead water tank cleaning': 'A roof tank emptied, scrubbed and rinsed',
  },
  ups: {
    'UPS battery replacement': 'Old UPS batteries swapped for new ones',
  },
  cleaning: {
    'Sofa cleaning': 'Seats and cushions washed with a machine',
    'Carpet or rug cleaning': 'A carpet or rug washed and dried on the spot',
    'Mattress cleaning': 'A mattress cleaned of dust and stains',
    'Bathroom deep cleaning': 'One bathroom: tiles, toilet, hard-water marks',
    'Kitchen deep cleaning': 'One kitchen: tiles, counters and grease',
  },
  mason: {
    'Broken floor tile replaced': 'A broken floor tile taken out and a new one laid',
    'Broken wall tile replaced': 'A cracked or broken wall tile changed',
    'Loose or hollow tile fixed': 'A loose or hollow tile set firm again',
    'Tile gaps re-filled (grout)': 'Old or dirty grout between tiles replaced',
    'Fallen or broken plaster repaired': 'Fallen or cracked plaster redone',
    'Hole in a wall closed (after a pipe or wire)': 'A hole left by a pipe or wire filled and plastered',
    'Small brick wall repair': 'Loose or broken bricks in a low wall reset',
    'Broken step or floor patch repaired': 'A broken step or floor patch redone',
    'Marble or granite counter chip repaired': 'A chip or crack in a kitchen or bathroom counter filled',
  },
  garden: {
    'Grass cutting': 'The lawn mowed and its edges trimmed',
    'Weeding and lawn clean-up': 'Weeds pulled, leaves and rubbish cleared',
    'New grass laid (a small lawn)': 'Ground prepared and new grass laid',
    'Hedge or bush trimming': 'Hedges and bushes cut back into shape',
    'Small tree pruned from the ground': 'Low branches cut back, without climbing',
    'Plants potted or re-potted': 'Plants moved into new pots with fresh soil',
    'New plants planted': 'New plants put in the ground or in pots',
    'Flower bed or kitchen garden prepared': 'A bed dug, fed and made ready for planting',
  },
  welding: {
    'Gate hinge or latch welded': 'A broken gate hinge or latch welded back',
    'Window grill repaired': 'A broken or loose window grill welded',
    'Railing or stair rail repaired': 'A broken or loose railing welded firm',
    'Metal chair or bed frame welded': 'A cracked metal chair, table or bed welded',
    'Water tank stand repaired': 'A rusted or broken tank stand welded',
  },
  helper: {
    'Furniture moved within the house': 'Beds, sofas or cupboards moved between rooms',
    'Things carried up or down stairs': 'Heavy things carried between floors',
    'Loading or unloading a vehicle': 'Carried to or from a pick-up at your gate',
    'Storeroom or roof cleared': 'Old things carried out and left at the street for you',
  },
};

/** A job's short line, if it has one. */
export const jobLine = (trade: string, job: string): string | undefined => JOB_LINES[trade]?.[job];

/**
 * Pictures (the owner's decision A121): the jobs that have a picture of their
 * own, by name, and the drawings (`art` keys, above) that have a picture in
 * place of the line drawing. The pictures themselves are in
 * apps/mobile/assets/work and are named there (`WorkArt.tsx`). A job with no
 * picture of its own shows its group's, and a group with none its drawing.
 * `jobs.test.mjs` fails if a name here is not a real job, so renaming a job
 * cannot quietly lose its picture. Every job has one now, and home and
 * search use them too (the line drawings in TradeArt stay only as the
 * fallback for a trade or job added before its picture is made).
 */
export const JOB_PICTURES: Record<string, Record<string, string>> = {
  plumber: {
    'Leaking tap repair or replacement': 'plumber-leak',
    'Wash basin or kitchen sink fitting': 'plumber-sink',
    'Shower, mixer or bathroom fittings': 'plumber-shower',
    'Water filter fitting': 'plumber-filter',
    'Flush tank repair': 'plumber-flushtank',
    'Flush tank float valve replacement': 'plumber-float',
    'Commode or toilet fitting': 'plumber-commode',
    'Geyser installation': 'plumber-geyserfit',
    'Geyser service and descaling': 'plumber-descale',
    'Geyser repair': 'plumber-geyserrepair',
    'Water motor or pump fitting': 'plumber-motorfit',
    'Water motor repair': 'plumber-motorrepair',
    'Blocked drain clearing': 'plumber-blocked',
    'Main sewerage line blockage': 'plumber-sewer',
    'Hidden pipe leak': 'plumber-hiddenleak',
    'Water purifier (RO) filter change': 'plumber-ro',
    'Silicone sealing (bath, basin or sink)': 'plumber-silicone',
    'Bathroom accessory fitting': 'plumber-accessory',
    'Burst or leaking pipe repair': 'plumber-pipe',
    'New water pipe line': 'plumber-newpipe',
    'Instant electric geyser fitting': 'plumber-instant',
    'Water tank installation': 'plumber-tankfit',
    'Low water pressure in taps or shower': 'plumber-pressure',
  },
  ac: {
    'General service (both units)': 'ac-general',
    'Gas top-up': 'ac-gas',
    'Water leaking from indoor unit': 'ac-leak',
    'PCB or electrical fault diagnosis': 'ac-pcb',
    'Split AC installation': 'ac-install',
    'Split AC uninstallation': 'ac-uninstall',
    'Dismantle and refit (shifting house)': 'ac-shifting',
    'Outdoor unit stand or bracket': 'ac-stand',
    'Stabiliser fitting': 'ac-stabiliser',
    'AC chemical wash': 'ac-wash',
    'Window AC service': 'ac-window',
    'AC not cooling': 'ac-notcooling',
    'Noisy or shaking AC': 'ac-noisy',
  },
  electrician: {
    'Ceiling fan installation': 'el-ceilingfan',
    'Exhaust fan fitting': 'el-exhaust',
    'Light or chandelier fitting': 'el-chandelier',
    'Switch or socket replacement': 'el-switch',
    'New socket or light point': 'el-newsocket',
    'Doorbell or intercom fitting': 'el-doorbell',
    'DB or breaker fault': 'el-breaker',
    'Wiring fault tracing': 'el-tracing',
    'Rewiring a room or a house': 'el-rewiring',
    'UPS or inverter connection': 'el-ups',
    'Generator or solar changeover switch': 'el-changeover',
    'Water motor automatic switch': 'el-motorswitch',
    'TV wall mounting': 'el-tv',
    'Ceiling fan repair': 'el-fanrepair',
    'Earthing': 'el-earthing',
    'New DB or breaker board': 'el-db',
  },
  solar: {
    'Panel cleaning (up to 5kW)': 'solar-clean5',
    'Panel cleaning (5kW to 10kW)': 'solar-clean10',
    'System check and written report': 'solar-check',
    'Full maintenance service': 'solar-service',
    'Inverter or wiring fault': 'solar-fault',
    'Solar inverter fitted or replaced': 'solar-inverter',
    'Solar battery replacement': 'solar-battery',
    'Solar producing less power': 'solar-lowpower',
  },
  appliances: {
    'Washing machine service and clean': 'app-wmservice',
    'Appliance installation or fitting': 'app-install',
    'Washing machine repair': 'app-wmrepair',
    'Fridge or freezer repair': 'app-fridge',
    'Microwave or electric oven repair': 'app-microwave',
    'Water dispenser repair': 'app-dispenser',
    'Clothes dryer repair': 'app-dryer',
    'Dishwasher repair': 'app-dishwasher',
    'Kitchen hood (chimney) cleaning': 'app-hoodclean',
    'Kitchen hood (chimney) installation': 'app-hoodfit',
    'Electric stove or hob repair': 'app-stove',
  },
  cctv: {
    'Fitting a camera': 'cctv-camfit',
    'Fitting a set of four, with the recorder': 'cctv-camset',
    'Moving or re-aiming a camera': 'cctv-camaim',
    'Setting it up on your phone': 'cctv-camphone',
    'Camera or recorder not working': 'cctv-camfault',
    'CCTV check-up and cleaning': 'cctv-checkup',
    'Video door phone fitting': 'cctv-doorphone',
    'Smart door lock fitting': 'cctv-smartlock',
  },
  wifi: {
    'Setting up a new router': 'wifi-router',
    'Getting the signal to a room it does not reach': 'wifi-extend',
    'Running a network cable point': 'wifi-cable',
    'Office or shop network': 'wifi-office',
    'Internet keeps dropping': 'wifi-dropping',
    'Printer, TV or other device not connecting': 'wifi-device',
  },
  painting: {
    'Single room repaint': 'paint-room',
    'Touch-up and patch work': 'paint-touchup',
    'Damp or seepage patch treatment': 'paint-damp',
    'Full flat or house repaint': 'paint-house',
    'Feature wall texture (one wall)': 'paint-texture',
    'Door or furniture polish': 'paint-polish',
    'Gate or grill painting': 'paint-grill',
  },
  computers: {
    'A slow machine, cleaned up': 'pc-slow',
    'Windows reinstall': 'pc-windows',
    'Virus or pop-up trouble': 'pc-virus',
    'Will not start, or a hardware fault': 'pc-nostart',
    'Screen, keyboard or battery replacement': 'pc-parts',
    'Laptop or computer overheating': 'pc-overheat',
    'Broken laptop hinge': 'pc-hinge',
  },
  mason: {
    'Broken floor tile replaced': 'mason-floortile',
    'Broken wall tile replaced': 'mason-walltile',
    'Loose or hollow tile fixed': 'mason-loosetile',
    'Tile gaps re-filled (grout)': 'mason-grout',
    'Fallen or broken plaster repaired': 'mason-plaster',
    'Hole in a wall closed (after a pipe or wire)': 'mason-hole',
    'Small brick wall repair': 'mason-brick',
    'Broken step or floor patch repaired': 'mason-step',
    'Marble or granite counter chip repaired': 'mason-counter',
  },
  garden: {
    'Grass cutting': 'garden-grass',
    'Weeding and lawn clean-up': 'garden-weeding',
    'New grass laid (a small lawn)': 'garden-newgrass',
    'Hedge or bush trimming': 'garden-hedge',
    'Small tree pruned from the ground': 'garden-tree',
    'Plants potted or re-potted': 'garden-repot',
    'New plants planted': 'garden-planting',
    'Flower bed or kitchen garden prepared': 'garden-bed',
  },
  welding: {
    'Gate hinge or latch welded': 'weld-gate',
    'Window grill repaired': 'weld-grill',
    'Railing or stair rail repaired': 'weld-railing',
    'Metal chair or bed frame welded': 'weld-furniture',
    'Water tank stand repaired': 'weld-tankstand',
  },
  helper: {
    'Furniture moved within the house': 'helper-furniture',
    'Things carried up or down stairs': 'helper-stairs',
    'Loading or unloading a vehicle': 'helper-vehicle',
    'Storeroom or roof cleared': 'helper-clear',
  },
  carpentry: {
    'Door lock or handle fitting': 'carp-lock',
    'Door hinge repair or replacement': 'carp-hinge',
    'Door sticking or not closing': 'carp-adjust',
    'Hanging a new door': 'carp-newdoor',
    'Window repair': 'carp-window',
    'Cupboard or wardrobe repair': 'carp-wardrobe',
    'Drawer or channel repair': 'carp-drawer',
    'Flat-pack furniture assembly': 'carp-flatpack',
    'Furniture repair': 'carp-furniture',
    'Shelf or wall bracket fitting': 'carp-shelffit',
    'Curtain rod or blind fitting': 'carp-curtain',
    'Mirror, picture or frame hanging': 'carp-mirror',
    'Mosquito mesh (jaali) for a window or door': 'carp-mesh',
    'Kitchen cabinet fitting': 'carp-cabinet',
  },
  tank: {
    'Overhead water tank cleaning': 'tank-clean',
  },
  ups: {
    'UPS battery replacement': 'ups-battery',
  },
  cleaning: {
    'Sofa cleaning': 'clean-sofa',
    'Carpet or rug cleaning': 'clean-carpet',
    'Mattress cleaning': 'clean-mattress',
    'Bathroom deep cleaning': 'clean-bathroom',
    'Kitchen deep cleaning': 'clean-kitchen',
  },
};
export const ART_PICTURES: Record<string, string> = {
  plumber: 'plumber-leak',
  taps: 'plumber-taps',
  toilet: 'plumber-toilet',
  geyser: 'plumber-geyser',
  motor: 'plumber-motor',
  drain: 'plumber-drain',
  ac: 'ac-ac',
  'ac-service': 'ac-service',
  'ac-fitting': 'ac-fitting',
  electrician: 'el-electrician',
  fan: 'el-fans',
  socket: 'el-switches',
  breaker: 'el-power',
  ups: 'ups-ups',
  solar: 'solar-solar',
  appliances: 'app-appliances',
  cctv: 'cctv-cctv',
  wifi: 'wifi-wifi',
  painting: 'paint-painting',
  computers: 'pc-computers',
  carpentry: 'carp-carpentry',
  door: 'carp-door',
  cupboard: 'carp-cupboard',
  shelf: 'carp-shelf',
  tv: 'el-tv',
  tank: 'tank-tank',
  washers: 'app-wmrepair',
  cold: 'app-fridge',
  kitchen: 'app-microwave',
  furnish: 'clean-sofa',
  rooms: 'clean-bathroom',
  mason: 'mason-mason',
  mtiles: 'mason-floortile',
  mwalls: 'mason-plaster',
  mfloors: 'mason-step',
  glawn: 'garden-grass',
  ghedges: 'garden-hedge',
  gplants: 'garden-repot',
  garden: 'garden-garden',
  welding: 'weld-welding',
  wgates: 'weld-gate',
  wmetal: 'weld-furniture',
  helper: 'helper-helper',
  hmoving: 'helper-furniture',
  hclearing: 'helper-clear',
  cleaning: 'clean-cleaning',
};

/** The picture for a job (its own, else its group's), or for a drawing's key; undefined when there is none yet. */
export function workPicture(trade: string, job?: string): string | undefined {
  return (job ? JOB_PICTURES[trade]?.[job] : undefined) ?? ART_PICTURES[job ? workArt(trade, job) : trade];
}

/** A job's drawing: its group's when the group has one, else its trade's. */
export function workArt(trade: string, job: string): string {
  return WORK_GROUPS[trade]?.find((g) => g.jobs.includes(job))?.art ?? trade;
}

/**
 * SEARCH (A163, the owner, 3 December 2026: "a person has to search in all
 * job types and it is time consuming"). People type what they see, in their
 * own words, with spelling mistakes, and many in Urdu written in English
 * letters. So a job is found by more than its name: by its short line, by
 * everyday words for it (JOB_WORDS), by what a typed word means
 * (SEARCH_MEANS: nalka is a tap), and by a near spelling. Words that say
 * nothing about which job are skipped (SEARCH_SKIP: my, is, nahi, hai), and
 * words that only lean one way ("kharab", "problem", "lagana") push the
 * matching job up without being required (SEARCH_LEANS). The screens stay
 * English: only what somebody types into Search is read this way.
 * Everything here is plain lists, so the tests can read every word.
 */

/** A list written as "meaning meaning < typed typed typed". */
function table(lines: string[]): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const line of lines) {
    const [to, from] = line.split('<').map((x) => x.trim().split(/\s+/).filter(Boolean));
    for (const w of from) out[w] = [...new Set([...(out[w] ?? []), ...to])];
  }
  return out;
}

/** What a typed word means, in the words the jobs use. Roman Urdu and everyday English. */
export const SEARCH_MEANS = table([
  'tap < nalka nalki nalke nalkay tonti tunti toti faucet',
  'tap broken < tooti tuti',
  'water < pani paani',
  'heat hot < garam garm hot',
  'cool cold < thanda thandi thandak cold',
  'geyser < geezer gizer geaser gezar geyzer',
  'geyser heater < heater',
  'fan < pankha pankhay pankhe punkha pankhaa',
  'bijli < bijli bijlee bijle karant electricity',
  'light < batti bulb tubelight tube lights roshni',
  'switch < button batan',
  'socket < plug plugs',
  'wiring wire < taar taarein wire wires',
  'tank < tanki tanky tankee tankey',
  'drain sewerage < gutter gatar gattar nali naali nala sewer sewage',
  'toilet commode flush < kamod komod latrine wc',
  'bathroom < washroom ghusalkhana',
  'shower < fawara fuwara fawwara',
  'leak drip < leakage leek tapak tapakna tapakta tapakti ris risna',
  'block drain < choke choked clog clogged jam jammed',
  'ac < aircon airconditioner conditioner',
  'fridge < frij frig refrigerator',
  'washing < kapray kapre kapron dhone dhona dhonay',
  'stove < chulha choolha chula hob cooker',
  'battery < batri battry',
  'panel < plate plates',
  'wifi internet < net internet',
  'door < darwaza darwaaza darwaze darwazay darwazah',
  'window < khirki khidki khirkiyan',
  'lock < tala taala',
  'latch lock < kundi kunda chitkani',
  'cupboard wardrobe < almari almaari almirah',
  'drawer < daraz',
  'chair < kursi',
  'table < mez maiz',
  'bed < palang charpai',
  'curtain < parda parday parde',
  'mirror < sheesha shisha aaina aina',
  'mesh jaali mosquito < jali machar machhar',
  'paint repaint < rang rung safedi whitewash distemper colour color',
  'damp seepage < seelan silan nami',
  'wall < deewar diwar deewaar dewar',
  'floor < farsh',
  'roof ceiling < chhat chatt',
  'plaster < palastar',
  'brick < eent eentein',
  'clean < safai safayi saaf dhulai',
  'carpet rug < qaleen kaleen qalin dari',
  'mattress < gadda',
  'grass lawn < ghaas ghas',
  'plant < paudha paudhay pauda poday poda',
  'tree < darakht',
  'garden < mali maali bagh baghicha',
  'grill < jangla gril',
  'weld < welding welder',
  'helper < mazdoor mazdur labour labor',
  'furniture things < saman samaan',
  'noisy noise hum rattle < awaz awaaz shor sound loud',
  'slow < ahista aahista',
  'doorbell < bell ghanti',
  'earthing < shock jhatka earth',
  'tv < television lcd',
  'stabiliser < stabilizer',
  'breaker < trip tripping mcb fuse',
  'burnt spark < sparking chingari jala jali burning',
  'motor pump < moter',
  'service < sarvis servicing',
  'mason mistri < mistry raj',
  'overflow < overflowing',
  'burst < phat phata phati phatna',
  'carried moved move < uthana uthwana uthani uthwani',
]);

/** Words that push the matching job up without being required: they say how, not what. */
export const SEARCH_LEANS = table([
  'repair fault fix broken < kharab kharaab khraab problem problems issue masla faulty toota tooti damaged',
  'repair fix < theek thik sahi fix mend marammat',
  'install fit new < lagana lagwana lagani lagwani lagane lagwane lagao lagwao lagado lagwado naya nayi new',
  'low weak pressure < kam',
  'start < chalu chalta chalti chal chalna',
  'block fault closing < band',
]);

/** "Not", in the words people type: something has stopped, so the repair comes before the fitting. */
const SEARCH_NOT = new Set(['not', 'no', 'nahi', 'nahin', 'nai', 'ni', 'doesnt', 'doesn', 'wont', 'won', 'isnt', 'isn', 'stopped', 'dead']);
const NOT_LEANS = ['repair', 'fault', 'not'];

/** Words that say nothing about which job: left out of a search. */
export const SEARCH_SKIP = new Set(
  (
    'or and the a an my is of to in not no it its this that i we you me have has had with for from at on off some any can do does doesn doesnt dont won wont isn isnt ' +
    'will would please plz need needs want wants help get getting working work works there here very too also just up are was be been ' +
    'nahi nahin nai ni na ho raha rahi rahe hai hain he ka ki ke ko se mein par pe wala wali walay karna karwana karni karwani kar karo kardo chahiye chahie ' +
    'hona hota hoti gaya gayi gya gyi hua hui mera meri mere hamara hamari humara ghar aur ya bhi bohat bahut zyada aa aata aati kaam ek koi kuch yeh ye wo woh tha thi ab abhi jaldi jal jalti jalta lag lagta lagti'
  ).split(' '),
);

/**
 * What a kind of work is called, and its technician. A search for one of
 * these words lists all of that kind of work ("electrician", "mali"), which
 * a word that only appears in what it covers does not.
 */
export const TRADE_WORDS: Record<string, string> = {
  plumber: 'plumber plumbing sanitary',
  ac: 'ac',
  electrician: 'electrician electric electrical',
  ups: 'ups',
  solar: 'solar',
  appliances: 'appliance',
  cctv: 'cctv security',
  wifi: 'wifi internet network',
  carpentry: 'carpenter carpentry',
  painting: 'painter painting',
  computers: 'computer pc',
  cleaning: 'cleaner cleaning',
  mason: 'mason masonry mistri',
  garden: 'garden gardener gardening',
  welding: 'welder welding weld',
  helper: 'helper',
};

/**
 * Everyday words for a job, beyond its name and its short line: what
 * somebody sees or says when this is the problem. `jobs.test.mjs` fails if
 * a job named here is not a real job.
 */
export const JOB_WORDS: Record<string, Record<string, string>> = {
  plumber: {
    'Leaking tap repair or replacement': 'drip dripping loose wasting water',
    'Wash basin or kitchen sink fitting': 'washbasin new',
    'Shower, mixer or bathroom fittings': 'tap handle',
    'Flush tank repair': 'toilet commode cistern running water',
    'Flush tank float valve replacement': 'toilet overflow overflowing ball cistern',
    'Commode or toilet fitting': 'wc seat new',
    'Geyser installation': 'new heater fit',
    'Geyser service and descaling': 'clean cleaning',
    'Geyser repair': 'hot water heat heating cold pilot heater',
    'Water motor or pump fitting': 'new install',
    'Water motor repair': 'pump noise no water tank filling',
    'Blocked drain clearing': 'block choke clog water standing overflow smell sink basin kitchen bathroom toilet',
    'Main sewerage line blockage': 'gutter sewer manhole block overflow smell drain',
    'Hidden pipe leak': 'damp wet wall seepage ceiling dripping',
    'Water purifier (RO) filter change': 'ro',
    'Silicone sealing (bath, basin or sink)': 'sealant silicon gap',
    'Bathroom accessory fitting': 'hanger hook',
    'Burst or leaking pipe repair': 'leak water flooding drip',
    'New water pipe line': 'connection',
    'Instant electric geyser fitting': 'heater small',
    'Water tank installation': 'new roof',
    'Low water pressure in taps or shower': 'low weak slow flow',
  },
  ac: {
    'General service (both units)': 'ac cleaning clean dirty filter servicing',
    'Gas top-up': 'ac refill filling cooling less',
    'Water leaking from indoor unit': 'ac drip dripping leak',
    'PCB or electrical fault diagnosis': 'ac start turning error code blinking dead remote',
    'Split AC installation': 'new fit',
    'Split AC uninstallation': 'remove take down',
    'Dismantle and refit (shifting house)': 'ac shift move',
    'Outdoor unit stand or bracket': 'ac',
    'Stabiliser fitting': 'ac stabilizer voltage',
    'AC chemical wash': 'deep clean coil',
    'AC not cooling': 'cool warm hot air',
    'Noisy or shaking AC': 'noise sound vibration loud',
  },
  electrician: {
    'Ceiling fan installation': 'new hang',
    'Light or chandelier fitting': 'bulb led',
    'Switch or socket replacement': 'plug button spark sparking loose',
    'New socket or light point': 'plug extra',
    'Doorbell or intercom fitting': 'bell',
    'DB or breaker fault': 'trip tripping mcb fuse power bijli light gone cut',
    'Wiring fault tracing': 'power light gone bijli short circuit half',
    'Rewiring a room or a house': 'wire old new',
    'Generator or solar changeover switch': 'change over',
    'Water motor automatic switch': 'float auto',
    'TV wall mounting': 'led mount hang',
    'Ceiling fan repair': 'noise slow capacitor regulator dimmer',
    'Earthing': 'shock current earth',
  },
  solar: {
    'Panel cleaning (up to 5kW)': 'solar wash clean',
    'Panel cleaning (5kW to 10kW)': 'solar wash clean',
    'System check and written report': 'solar inspection',
    'Full maintenance service': 'solar',
    'Inverter or wiring fault': 'solar error power',
    'Solar producing less power': 'low output units production',
  },
  appliances: {
    'Washing machine service and clean': 'smell dirty',
    'Washing machine repair': 'spinning noise leak water stuck',
    'Fridge or freezer repair': 'cooling warm ice leak noise gas',
    'Microwave or electric oven repair': 'heating',
    'Water dispenser repair': 'cooling leak',
    'Kitchen hood (chimney) cleaning': 'grease exhaust',
    'Electric stove or hob repair': 'cooker induction',
  },
  cctv: {
    'Fitting a camera': 'cctv new install',
    'Fitting a set of four, with the recorder': 'cctv dvr nvr',
    'Moving or re-aiming a camera': 'cctv angle',
    'Setting it up on your phone': 'cctv camera mobile app online view',
    'Camera or recorder not working': 'cctv dvr blank offline picture video',
    'Video door phone fitting': 'intercom doorbell',
    'Smart door lock fitting': 'fingerprint digital',
  },
  wifi: {
    'Setting up a new router': 'wifi install internet',
    'Getting the signal to a room it does not reach': 'wifi weak range extender internet',
    'Running a network cable point': 'lan ethernet internet',
    'Internet keeps dropping': 'wifi slow disconnect router',
    'Printer, TV or other device not connecting': 'wifi connect',
  },
  painting: {
    'Single room repaint': 'paint',
    'Touch-up and patch work': 'paint crack hole',
    'Damp or seepage patch treatment': 'wall wet peeling',
    'Full flat or house repaint': 'paint',
    'Door or furniture polish': 'wood',
    'Gate or grill painting': 'paint rust',
  },
  computers: {
    'A slow machine, cleaned up': 'hang hanging laptop computer',
    'Windows reinstall': 'format install',
    'Will not start, or a hardware fault': 'dead turning display laptop computer',
    'Screen, keyboard or battery replacement': 'cracked keys',
    'Laptop or computer overheating': 'hot heat heating shutdown',
  },
  carpentry: {
    'Door lock or handle fitting': 'new change',
    'Door sticking or not closing': 'stuck jam tight',
    'Flat-pack furniture assembly': 'assemble',
    'Furniture repair': 'broken',
    'Mosquito mesh (jaali) for a window or door': 'net',
  },
  tank: {
    'Overhead water tank cleaning': 'roof dirty wash clean',
  },
  ups: {
    'UPS battery replacement': 'backup low inverter',
  },
  garden: {
    'Grass cutting': 'lawn mow mowing',
  },
  welding: {
    'Gate hinge or latch welded': 'broken weld',
    'Window grill repaired': 'weld',
  },
  helper: {
    'Furniture moved within the house': 'shift move heavy',
    'Loading or unloading a vehicle': 'load truck',
  },
};

/** A word without its ending, so "leaking", "leaks" and "leak" are one word. */
function stem(w: string): string {
  const undouble = (x: string) => (x.length > 3 && x[x.length - 1] === x[x.length - 2] && !'ls'.includes(x[x.length - 1]) ? x.slice(0, -1) : x);
  if (w.length > 7 && w.endsWith('ation')) return w.slice(0, -5);
  if (w.length > 5 && w.endsWith('ing')) return undouble(w.slice(0, -3));
  if (w.length > 4 && w.endsWith('ies')) return w.slice(0, -3) + 'y';
  if (w.length > 4 && w.endsWith('ed')) return undouble(w.slice(0, -2));
  if (w.length > 4 && /(s|x|z|ch|sh)es$/.test(w)) return w.slice(0, -2);
  if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) return w.slice(0, -1);
  return w;
}

/** The words of a text, lower case: "Wi-Fi" is wifi, and also wi and fi. */
function tokens(text: string, parts = true): string[] {
  const out: string[] = [];
  for (const raw of text.toLowerCase().split(/[^a-z0-9-]+/)) {
    const joined = raw.replace(/-/g, '');
    if (joined.length >= 2) out.push(joined);
    if (parts && raw.includes('-')) for (const part of raw.split('-')) if (part.length >= 2) out.push(part);
  }
  return out;
}

/** A text's words and their stems, once each, for matching against. */
function wordsOf(text: string): string[] {
  const set = new Set<string>();
  for (const t of tokens(text)) {
    set.add(t);
    set.add(stem(t));
  }
  return [...set];
}

/** How well a typed word fits a job's word: the same, its start, or a little more than it. */
function fits(q: string, t: string): number {
  if (q === t) return 1;
  if (q.length >= 3 && t.startsWith(q)) return 0.85;
  if (t.length >= 4 && q.length - t.length <= 3 && q.startsWith(t)) return 0.5;
  return 0;
}

/** Letters to change to turn one word into the other (a swap of two neighbours counts as one). */
function distance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev2: number[] = [];
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prev2[j - 2] + 1);
      row.push(v);
    }
    prev2 = prev;
    prev = row;
  }
  return prev[b.length];
}

/** The nearest of `known` to a misspelt word: same first letter, one letter out (two for a long word). */
function nearest(w: string, known: Iterable<string>, least: number): string[] {
  if (w.length < least) return [];
  const max = w.length >= 8 ? 2 : 1;
  let best = max + 1;
  let out: string[] = [];
  for (const k of known) {
    if (k[0] !== w[0] || k.length < least) continue;
    const d = distance(w, k, max);
    if (d < best) {
      best = d;
      out = [k];
    } else if (d === best && d <= max) out.push(k);
  }
  return best <= max ? out : [];
}

const NAME = 5;
const EVERYDAY = 4;
const CALLED = 4;
const LINE = 2.5;
const GROUP = 1.5;
const TRADE = 1;
/** A job is listed when it scores at least this share of the best one. */
const NEAR_THE_BEST = 0.7;
/** How many are shown when no job has every word. */
const CLOSEST = 6;

/**
 * Words Pechkas Support added for a job (A165): the job's id, as the database
 * sends it, to the phrases that mean it. They reach every phone from the
 * database (`search_words()`), so Search learns a word with no new copy of
 * the app.
 */
export type SearchWords = Record<string, string[]>;

/**
 * Words as the database keeps them (its `search_tidy()` is the same rule):
 * small letters a to z and single spaces, nothing else. Digits go, so a
 * phone number or a house number is never kept.
 */
export function searchTidy(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z]+/g, ' ')
    .trim();
}

/**
 * What the phone tells the database when Search found no job at all (A165):
 * the words tidied, and only when they could be a thing somebody looked for.
 * A sentence is not a search: nothing is sent, never a piece of it. The
 * database tidies and checks again (`search_missed()`, the same limits),
 * keeps no name with the words, and keeps nothing until that is switched on.
 */
export const MISS_MIN = 2;
export const MISS_MAX = 40;
export const MISS_WORDS = 6;
/** How long she must have stopped typing before her words count as a search that found nothing. */
export const MISS_AFTER_MS = 2500;

export function missWords(typed: string): string | null {
  const words = searchTidy(typed);
  if (words.length < MISS_MIN || words.length > MISS_MAX || words.split(' ').length > MISS_WORDS) return null;
  return words;
}

/** The added words, read carefully: anything of another shape is left out, never trusted. */
export function readSearchWords(data: unknown): SearchWords | null {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
  const out: SearchWords = {};
  for (const [id, phrases] of Object.entries(data as Record<string, unknown>)) {
    if (!/^\d+$/.test(id) || !Array.isArray(phrases)) continue;
    const good = phrases.filter((p): p is string => typeof p === 'string' && p.length > 0 && p.length <= 80);
    if (good.length) out[id] = good;
  }
  return out;
}

/**
 * What the database's `search_words()` answers: the added words, and whether
 * words that found nothing are being kept (`keep`). Only a clear true counts:
 * while it is off, or unknown, nothing typed in Search leaves the phone.
 */
export function readSearchAnswer(data: unknown): { keep: boolean; words: SearchWords } | null {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
  const words = readSearchWords((data as { words?: unknown }).words);
  if (!words) return null;
  return { keep: (data as { keep?: unknown }).keep === true, words };
}

type Indexed = { strong: [string[], number][]; first: string[]; called: string[]; trade: string[]; phrases: string[] };
const indexes = new WeakMap<object, { added: SearchWords | undefined; made: Indexed[] }>();

/** An added phrase as words to match: each as Search would look for it when typed. */
function addedWords(phrases: string[]): string[] {
  const set = new Set<string>();
  for (const phrase of phrases) for (const { alts } of asked(phrase).must) for (const a of alts) set.add(a);
  return [...set];
}

function indexOf<J extends { trade: string; name: string; id?: number }>(jobs: J[], tradeName: (slug: string) => string, added?: SearchWords): Indexed[] {
  const had = indexes.get(jobs);
  if (had && had.added === added) return had.made;
  const made = jobs.map((j) => {
    const phrases = (j.id != null && added?.[String(j.id)]) || [];
    return {
      strong: [
        [wordsOf(j.name), NAME],
        [wordsOf(JOB_WORDS[j.trade]?.[j.name] ?? ''), EVERYDAY],
        [addedWords(phrases), EVERYDAY],
        [wordsOf(JOB_LINES[j.trade]?.[j.name] ?? ''), LINE],
        [wordsOf(WORK_GROUPS[j.trade]?.find((g) => g.jobs.includes(j.name))?.title ?? ''), GROUP],
      ] as [string[], number][],
      first: wordsOf(j.name.split(/[^A-Za-z0-9-]+/).find((w) => w.length >= 2) ?? ''),
      called: wordsOf(TRADE_WORDS[j.trade] ?? ''),
      trade: wordsOf(`${tradeName(j.trade)} ${WORK_THINGS[j.trade] ?? ''}`),
      phrases: phrases.map(searchTidy),
    };
  });
  indexes.set(jobs, { added, made });
  return made;
}

/** What was typed, as the words to look for: each as itself and its stem, or as what Search knows it means. */
function asked(query: string): { must: { typed: string; alts: string[] }[]; leans: string[][] } {
  const q = query
    .toLowerCase()
    .replace(/\ba[./]c\b/g, 'ac')
    .replace(/\bair[ -]?condition(er|ing)?\b/g, 'ac')
    .replace(/\bt[./]v\b/g, 'tv')
    .replace(/\bwi[ -]fi\b/g, 'wifi');
  const must: { typed: string; alts: string[] }[] = [];
  const leans: string[][] = [];
  for (const w of tokens(q, false)) {
    const s = stem(w);
    if (SEARCH_NOT.has(w) && !leans.includes(NOT_LEANS)) leans.push(NOT_LEANS);
    if (SEARCH_NOT.has(w) || SEARCH_SKIP.has(w) || SEARCH_SKIP.has(s)) continue;
    const lean = SEARCH_LEANS[w] ?? SEARCH_LEANS[s];
    if (lean && !SEARCH_MEANS[w]) {
      leans.push(lean);
      continue;
    }
    // A word Search knows is looked for as what it means, never as itself: "rang" is paint, not the start of "range".
    must.push({ typed: w, alts: SEARCH_MEANS[w] ?? SEARCH_MEANS[s] ?? [...new Set([w, s])] });
  }
  return { must, leans };
}

/**
 * The jobs a search finds, best first, and whether they are only the closest
 * (`close`: no job had every word, so these have the most of them). A job
 * must fit every word typed that says what the thing is. A word may fit the
 * job's name (most), its everyday words, what its kind of work is called,
 * its short line or its group. Only a word that fits no job that way is
 * looked for in what a kind of work covers: so "geyser" lists the geyser
 * jobs and not every plumber's job, "plumber" lists the plumber's, and
 * "microwave" finds the kind of work that covers it. A word nothing fits is
 * tried as a near spelling ("gyser", "frige", "pankhe"). Nothing typed that
 * names a thing: no jobs.
 *
 * `added` is the words Pechkas Support added for a job (A165). They count as
 * the job's everyday words, and a search that is exactly an added phrase
 * always finds its job, first.
 */
export function searchJobs<J extends { trade: string; name: string; id?: number }>(
  query: string,
  jobs: J[],
  tradeName: (slug: string) => string,
  added?: SearchWords,
): { jobs: J[]; close: boolean } {
  if (!jobs.length) return { jobs: [], close: false };
  const index = indexOf(jobs, tradeName, added);
  const found = searchIn(query, jobs, index);
  // Exactly what Pechkas Support added: that job, whatever else the words might fit.
  const typed = searchTidy(query);
  const exact = typed ? jobs.filter((_, i) => index[i].phrases.includes(typed)) : [];
  if (!exact.length) return found;
  return { jobs: [...exact, ...found.jobs.filter((j) => !exact.includes(j))], close: false };
}

function searchIn<J>(query: string, jobs: J[], index: Indexed[]): { jobs: J[]; close: boolean } {
  const { must, leans } = asked(query);
  if (!must.length) return { jobs: [], close: false };
  const best = (alts: string[], words: string[]) => {
    let top = 0;
    for (const a of alts) for (const t of words) top = Math.max(top, fits(a, t));
    return top;
  };
  const strongOf = (alts: string[], job: Indexed) =>
    Math.max(alts.some((a) => job.called.includes(a)) ? CALLED : 0, ...job.strong.map(([words, weight]) => weight * best(alts, words)));

  // A word nobody fits is read as a near spelling: of a word Search knows, then of a job's own words.
  const spelt = must.map(({ typed: w, alts }) => {
    if (index.some((job) => strongOf(alts, job) > 0 || best(alts, job.trade) > 0)) return alts;
    const meant = nearest(w, Object.keys(SEARCH_MEANS), 4).flatMap((k) => SEARCH_MEANS[k]);
    if (meant.length) return [...new Set(meant)];
    const every = new Set<string>();
    for (const job of index) for (const words of [...job.strong.map(([x]) => x), job.called, job.trade]) for (const t of words) every.add(t);
    return nearest(w, every, 5);
  });

  const strong = spelt.map((alts) => index.map((job) => (alts.length ? strongOf(alts, job) : 0)));
  const anyStrong = strong.map((per) => per.some((x) => x > 0));
  const scored = index.map((job, i) => {
    let score = 0;
    let have = 0;
    spelt.forEach((alts, k) => {
      let x = strong[k][i];
      if (!x && alts.length && !anyStrong[k]) x = TRADE * best(alts, job.trade);
      if (x > 0) have++;
      score += x;
    });
    for (const alts of leans) score += 0.5 * strongOf(alts, job);
    // Among equals, a job that begins with the word comes first: "door" is Door lock before Video door phone.
    if (spelt.some((alts) => best(alts, job.first) >= 0.85)) score += 0.3;
    return { i, score, have };
  });
  const most = Math.max(...scored.map((x) => x.have));
  if (most === 0) return { jobs: [], close: false };
  const kept = scored.filter((x) => x.have === most);
  const top = Math.max(...kept.map((x) => x.score));
  const close = most < must.length;
  const list = kept.filter((x) => x.score >= NEAR_THE_BEST * top).sort((a, b) => b.score - a.score || a.i - b.i);
  return { jobs: (close ? list.slice(0, CLOSEST) : list).map((x) => jobs[x.i]), close };
}

/** The jobs a search finds, best first (see searchJobs). */
export function findJobs<J extends { trade: string; name: string; id?: number }>(query: string, jobs: J[], tradeName: (slug: string) => string, added?: SearchWords): J[] {
  return searchJobs(query, jobs, tradeName, added).jobs;
}

/**
 * Helper jobs are bought by time (A135): the customer chooses how long and
 * names her price for that time. The database keeps the same three choices
 * (jobs.work_hours, 2, 4 or 8).
 */
export const WORK_HOURS = [2, 4, 8] as const;
export type WorkHours = (typeof WORK_HOURS)[number];

/** The choice on Post a job's price step. */
export function hoursShort(h: number): string {
  return h === 2 ? '2 hours' : h === 4 ? 'Half a day' : h === 8 ? 'Full day' : `${h} hours`;
}

/** How long a timed job is, wherever the job is shown. */
export function hoursText(h: number): string {
  return h === 2 ? '2 hours' : h === 4 ? 'Half a day (4 hours)' : h === 8 ? 'A full day (8 hours)' : `${h} hours`;
}
